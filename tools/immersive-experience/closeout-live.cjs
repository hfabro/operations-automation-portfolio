// Documentation-only successor. Read-only live verification; no publication.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE);
const root=path.resolve(process.argv[2]),out=process.env.LIVE_OUTPUT,release='8830a4b9f4046ce3e92265eb94289c60b7abf012',base='b8a7038983954822e7388751fec340a1144bae59',origin='https://hfabro.github.io/operations-automation-portfolio/';
const docs=['tools/immersive-experience/STATE.md','tools/redesign/STATE.md'];
const retained=['index.html','styles.css','assets/bright-home.css','assets/demo-workspace.css','assets/showcase/skid-vessel-perspective.webp','scripts/component-motion.js','work/repair-or-replace/index.html','work/repair-or-replace/capital.js','work/facility-utility-tracing/index.html','work/industrial-facility/index.html','demos/cmms-lifecycle/index.html','business-intelligence/management-overview.html','resume/index.html'];
const routes=['','work/','demos/','enterprise/executive/','business-intelligence/management-overview.html?review=1#management-review-guide','work/industrial-facility/#workbench','work/repair-or-replace/#workbench','work/facility-utility-tracing/#workbench'];
const report={revision:release,applicationBaseline:base,scope:'exact published documentation bytes and representative unchanged application smoke; not independent human/device acceptance',files:[],cases:[]};
const git=(...args)=>execFileSync('git',['-c','safe.directory='+root,'-C',root,...args],{maxBuffer:20*1024*1024});
const digest=x=>crypto.createHash('sha256').update(x).digest('hex');
const api=async p=>{const r=await fetch('https://api.github.com/repos/hfabro/operations-automation-portfolio/'+p,{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(30000)});assert.equal(r.status,200,p);return r.json()};
async function deployed(wait){
 for(let i=0;i<(wait?36:1);i++){
  const [main,pages]=await Promise.all([api('branches/main'),api('pages/builds/latest')]);
  assert.equal(main.protected,true);assert.equal(main.commit.sha,release);
  if(pages.commit===release&&pages.status==='built')return {main:main.commit.sha,pages:pages.commit,status:pages.status};
  if(pages.commit===release&&pages.status==='errored')throw Error('Pages build failed');
  if(wait)await new Promise(r=>setTimeout(r,10000));
 }
 throw Error('Exact Pages build not observed');
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});assert.deepEqual(git('diff','--name-only',base,release).toString().trim().split('\n').sort(),docs.slice().sort());
 report.before=await deployed(true);
 for(const file of [...docs,...retained]){
  const expected=fs.readFileSync(path.join(root,file));const previous=git('show',base+':'+file);
  assert.equal(expected.equals(previous),retained.includes(file),file+' changed boundary');
  const response=await fetch(origin+file+'?release='+release.slice(0,12),{cache:'no-store',signal:AbortSignal.timeout(30000)});
  assert.equal(response.status,200,file);const actual=Buffer.from(await response.arrayBuffer());assert.ok(actual.equals(expected),file+' live bytes');
  report.files.push({path:file,sha256:digest(actual),bytes:actual.length,unchangedApplication:retained.includes(file)});
 }
 const browser=await chromium.launch();report.browser=browser.version();
 try{
  for(const width of [390,1440])for(const route of routes){
   const page=await browser.newPage({viewport:{width,height:width===390?844:900},colorScheme:width===390?'dark':'light',reducedMotion:'reduce'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   try{
    const response=await page.goto(origin+route,{waitUntil:'load',timeout:30000});assert.equal(response.status(),200);assert.ok(await page.locator('h1').first().isVisible());assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
    if(route===''){await page.locator('#home-assets-panel .bright-product img').evaluate(i=>i.decode());assert.equal(await page.locator('a.home-aster').getAttribute('href'),'work/industrial-facility/#workbench');}
    report.cases.push({width,route,status:200,pageErrors:0,horizontalOverflow:false});
   }finally{await page.close()}
  }
 }finally{await browser.close()}
 report.after=await deployed(false);report.passed=true;
 console.log('CLOSEOUT_LIVE_PASS '+report.files.length+' byte matches (2 docs, 13 retained application); '+report.cases.length+' route profiles; exact main and Pages twice');
})().catch(e=>{report.failure=String(e);console.error(e);process.exitCode=1}).finally(()=>{fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n')});
