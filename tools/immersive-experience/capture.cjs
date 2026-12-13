// Development-only browser proof; serves only exact, public composition inputs.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const crypto=require('node:crypto');
const cp=require('node:child_process');
const pw=require(process.env.PLAYWRIGHT_MODULE);
const root=path.resolve(__dirname,'../..');
const out=path.resolve(process.env.VISUAL_OUTPUT||path.join(root,'tmp','immersive-visual'));
const mount='/operations-automation-portfolio/';
const prefix='tools/immersive-experience/';
const pages=['a','b','c'].map(x=>prefix+'composition-'+x+'.html');
const inputs=[...pages,prefix+'offline-render/pump.webp','assets/showcase/aster-hall-r2.jpg'];
const bytes=new Map(inputs.map(p=>[p,fs.readFileSync(path.join(root,p))]));
const types={'.html':'text/html; charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg'};
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const key=url.pathname.startsWith(mount)?url.pathname.slice(mount.length):'';
 if(req.method!=='GET'||!bytes.has(key)||url.search){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':types[path.extname(key)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
 res.end(bytes.get(key));
});
function checkedRevision(){
 // CI checkout is detached at the integration revision. Verify the actual HEAD
 // against the event SHA without changing Git ownership/trust configuration.
 if(process.env.GITHUB_ACTIONS==='true'){
  const expected=process.env.GITHUB_SHA;
  assert.match(expected||'',/^[0-9a-f]{40}$/);
  const actual=fs.readFileSync(path.join(root,'.git','HEAD'),'utf8').trim();
  assert.equal(actual,expected,'checkout HEAD differs from event integration SHA');
  return actual;
 }
 return cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
}
async function main(){
 fs.mkdirSync(out,{recursive:true});
 let browser;
 const report={revision:null,scope:'isolated composition fixture; destination navigation and reference sites not tested',files:Object.fromEntries(inputs.map(k=>[k,hash(bytes.get(k))])),cases:[]};
 try{
  report.revision=checkedRevision();
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  browser=await pw.chromium.launch({timeout:30000});
  report.browser=browser.version();
  for(const name of ['a','b','c'])for(const [width,height] of [[320,844],[390,844],[1440,900]])for(const theme of ['light','dark']){
   const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,colorScheme:theme,reducedMotion:'reduce'});
   const page=await context.newPage();
   page.setDefaultTimeout(10000);
   page.setDefaultNavigationTimeout(15000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400)errors.push('HTTP '+r.status()+' '+r.url());});
   const url='http://127.0.0.1:'+server.address().port+mount+prefix+'composition-'+name+'.html';
   const entry={name,width,height,theme,errors,issues:[]};
   report.cases.push(entry);
   try{
    const r=await page.goto(url,{waitUntil:'load'});
    assert.equal(r.status(),200);
    await page.evaluate(()=>document.fonts.ready);
    await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
    entry.geometry=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,headings:document.querySelectorAll('h1').length,images:[...document.images].map(i=>({decoded:i.complete&&i.naturalWidth>0,width:i.naturalWidth,height:i.naturalHeight}))}));
    if(entry.geometry.scrollWidth>width+1)entry.issues.push('horizontal overflow');
    if(entry.geometry.headings!==1)entry.issues.push('heading count');
    if(!entry.geometry.images.length||entry.geometry.images.some(i=>!i.decoded))entry.issues.push('image decode');
    if(width!==320)await page.screenshot({path:path.join(out,name+'-'+width+'-'+theme+'.png'),animations:'disabled'});
    await page.keyboard.press('Tab');
    if(await page.locator(':focus').getAttribute('class')!=='skip-link')entry.issues.push('first focus is not skip link');
    else{
     await page.keyboard.press('Enter');
     if(new URL(page.url()).hash!=='#main')entry.issues.push('skip link does not reach main');
    }
   }catch(e){entry.issues.push(String(e));}
   finally{await context.close();}
  }
 }catch(e){report.fatal=String(e);throw e;}
 finally{
  try{if(browser)await browser.close();}
  finally{
   try{if(server.listening)await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});}
   finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');}
  }
 }
 const failures=report.cases.filter(c=>c.issues.length||c.errors.length);
 console.log(JSON.stringify({revision:report.revision,browser:report.browser,cases:report.cases.length,failures}));
 assert.equal(failures.length,0,'composition checks failed; inspect report and captures');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
