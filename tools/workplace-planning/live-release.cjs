// Isolated read-only deployed verification. Adapt only the test target, not production.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process');
const root=path.resolve(process.argv[2]),out=process.env.LIVE_OUTPUT,sha='520be6867f9bc710eec65711e056391130198a30',origin='https://hfabro.github.io/operations-automation-portfolio/',prefix='work/workplace-planning/';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const bytes=p=>fs.readFileSync(path.join(root,p));
const api=async suffix=>{const res=await fetch('https://api.github.com/repos/hfabro/operations-automation-portfolio/'+suffix,{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(30000)});assert.equal(res.status,200,suffix);return res.json()};
async function deployment(){
 const [main,pages]=await Promise.all([api('branches/main'),api('pages/builds/latest')]);
 assert.equal(main.protected,true);assert.equal(main.commit.sha,sha);assert.equal(pages.commit,sha);assert.equal(pages.status,'built');
 return {main:main.commit.sha,protected:main.protected,pages:pages.commit,status:pages.status};
}
function replaceOnce(s,from,to){assert.equal(s.split(from).length,2,'adapter anchor '+from.slice(0,90));return s.replace(from,to)}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const report={sha,tree:'d1f96caecbd8ab7a9ec3529737aa26e2c4b90382',before:await deployment(),files:[],routes:[]};
 for(const p of [prefix+'studio.html',prefix+'studio.js',prefix+'editor.js',prefix+'scene.bundle.js',prefix+'THREE-LICENSE.txt','index.html','business-intelligence/management-overview.html','tools/immersive-experience/STATE.md','tools/redesign/STATE.md']){
  const expected=bytes(p),res=await fetch(origin+p+'?release=520be68',{cache:'no-store',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(30000)});
  assert.equal(res.status,200,p);const actual=Buffer.from(await res.arrayBuffer());assert.ok(actual.equals(expected),p+' bytes');report.files.push({path:p,bytes:actual.length,sha256:hash(actual)});
 }
 // Copy the exact production regression to a temporary test file, replacing only
 // the loopback URL/server harness and adding browser-response/storage assertions.
 // All native recovery assertions, draw observation, aligned captures and error checks retained.
 const sourcePath=path.join(root,'tools/workplace-planning/frame-recovery-browser.cjs');
 let source=fs.readFileSync(sourcePath,'utf8');
 source=replaceOnce(source,"const url='http://127.0.0.1:'+port+mount+'/work/workplace-planning/studio.html';","const url='"+origin+prefix+"studio.html?release=520be68';");
 source=replaceOnce(source,"const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));","const errors=[],requests=[],responses=[];page.on('pageerror',e=>errors.push(e.message)); page.on('response',r=>{const u=new URL(r.url());if(u.origin===new URL(url).origin&&['studio.html','studio.js','editor.js','scene.bundle.js'].includes(u.pathname.split('/').pop())&&u.pathname.includes('/work/workplace-planning/')) responses.push(r);});");
 source=replaceOnce(source,"await page.goto(url);await page.locator('#studio-results').waitFor();","await page.goto(url);await page.locator('#studio-results').waitFor(); const storage=await page.evaluate(()=>JSON.stringify([Object.entries(localStorage).sort(),Object.entries(sessionStorage).sort()]));");
 source=replaceOnce(source,"version=studio[0].searchParams.get('v');assert.ok(version,'studio entry must be versioned');","version=studio[0].searchParams.get('v');assert.ok(version,'studio entry must be versioned');assert.equal(version,'20261214.frame1');");
 source=replaceOnce(source,"  assert.deepEqual(errors,[]);","  assert.deepEqual(errors,[]); assert.equal(await page.evaluate(()=>JSON.stringify([Object.entries(localStorage).sort(),Object.entries(sessionStorage).sort()])),storage,'no journal/storage mutation'); const evidence=[]; for(const name of ['studio.html','studio.js','editor.js','scene.bundle.js']){const matches=responses.filter(r=>new URL(r.url()).pathname.endsWith('/'+name));assert.equal(matches.length,1,name);const r=matches[0];assert.equal(r.status(),200,name);const actual=await r.body(),expected=require('node:fs').readFileSync(join(__dirname,'../../work/workplace-planning',name));assert.ok(actual.equals(expected),name+' actual browser response bytes');evidence.push({name,url:r.url(),bytes:actual.length,sha256:digest(actual)});} console.log('LIVE_BROWSER_BYTES '+JSON.stringify(evidence));");
 const start=source.indexOf('(async()=>{\n const server=spawn(');assert.ok(start>0);
 source=source.slice(0,start)+"(async()=>{const browser=await playwright.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{console.log('Live Chromium '+browser.version());await probe(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});\n";
 const temp=path.join(path.dirname(sourcePath),'frame-recovery-live-temporary.cjs');fs.writeFileSync(temp,source);
 const child=spawnSync(process.execPath,[temp,'candidate','live'],{env:{...process.env,FRAME_CAPTURE_DIR:out},encoding:'utf8',timeout:120000,maxBuffer:4*1024*1024});
 fs.unlinkSync(temp);fs.writeFileSync(path.join(out,'browser.log'),(child.stdout||'')+(child.stderr||''));console.log(child.stdout||'');console.error(child.stderr||'');assert.equal(child.status,0,child.error?.message||'native live recovery');
 const line=child.stdout.split('\n').find(s=>s.startsWith('LIVE_BROWSER_BYTES '));assert.ok(line);report.browserResponses=JSON.parse(line.slice('LIVE_BROWSER_BYTES '.length));report.recovery=JSON.parse(child.stdout.split('\n').find(s=>s.startsWith('CANDIDATE_RECOVERY_PASS ')).slice('CANDIDATE_RECOVERY_PASS '.length));
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE);const browser=await chromium.launch();
 try{
  for(const width of [1440,390])for(const p of ['index.html','business-intelligence/management-overview.html',prefix+'studio.html']){
   const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
   try{const res=await page.goto(origin+p+'?release=520be68');assert.equal(res.status(),200,p);await page.locator('main').first().waitFor();assert.deepEqual(errors,[]);const title=await page.title();assert.ok(title);report.routes.push({path:p,width,title,errors:errors.length});}finally{await page.close()}
  }
 }finally{await browser.close()}
 report.after=await deployment();report.passed=true;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS nine live byte matches, four actual browser responses, controlled recovery, six representative route checks, exact protected main/Pages twice');
})().catch(e=>{console.error(e);process.exitCode=1});
