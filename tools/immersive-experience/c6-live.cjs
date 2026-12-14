// Exact authorized production release; read-only diagnostics.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE);
const release='b8a7038983954822e7388751fec340a1144bae59',base='69b8a3d91b2cbf42d1f8aaeaa98f5aa7811bcef5',root=path.resolve(process.argv[2]),out=process.env.LIVE_OUTPUT,origin='https://hfabro.github.io/operations-automation-portfolio/';
const report={revision:release,scope:'exact live file bytes and representative read-only browser journeys; no human/device/field acceptance',files:[],cases:[],journeys:[]};
const git=(...args)=>execFileSync('git',['-c','safe.directory='+root,'-C',root,...args],{encoding:'utf8'}).trim();
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const api=async suffix=>{const r=await fetch('https://api.github.com/repos/hfabro/operations-automation-portfolio/'+suffix,{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(30000)});assert.equal(r.status,200,suffix);return r.json()};
async function deployed(wait){
 for(let i=0;i<(wait?40:1);i++){const [main,pages]=await Promise.all([api('branches/main'),api('pages/builds/latest')]);assert.equal(main.protected,true);assert.equal(main.commit.sha,release);if(pages.commit===release&&pages.status==='built')return {main:main.commit.sha,pages:pages.commit,status:pages.status};if(pages.commit===release&&pages.status==='errored')throw Error('Pages build failed');if(wait)await new Promise(r=>setTimeout(r,10000));}
 throw Error('Exact Pages build not observed');
}
const routes=['','work/','demos/','enterprise/executive/','business-intelligence/management-overview.html?review=1#management-review-guide','work/industrial-facility/#workbench','work/repair-or-replace/#workbench','work/facility-utility-tracing/#workbench','demos/cmms-lifecycle/','resume/'];
(async()=>{
 fs.mkdirSync(out,{recursive:true});report.before=await deployed(true);
 const changed=git('diff','--name-only',base,release).split('\n');assert.equal(changed.length,136);
 const files=changed.filter(p=>!p.startsWith('.')&&!p.startsWith('tools/')&&/\.(html|css|js|webp|md)$/.test(p));
 assert.equal(files.filter(p=>p.endsWith('.webp')).length,15);
 // Match exact decoded response bytes, with cache busting to avoid intermediary staleness.
 for(const file of files){
  const expected=fs.readFileSync(path.join(root,file));const res=await fetch(origin+file+'?release='+release.slice(0,12),{cache:'no-store',signal:AbortSignal.timeout(30000)});
  assert.equal(res.status,200,file);const actual=Buffer.from(await res.arrayBuffer());assert.ok(actual.equals(expected),file+' live bytes');
  report.files.push({path:file,bytes:actual.length,sha256:digest(actual)});
 }
 console.log('LIVE_BYTES_PASS '+report.files.length);
 const browser=await chromium.launch();report.browser=browser.version();
 try {
  for(const width of [390,1440])for(const route of routes){
   const page=await browser.newPage({viewport:{width,height:width===390?844:900},colorScheme:width===390?'dark':'light',reducedMotion:'reduce',deviceScaleFactor:1,hasTouch:width===390});const errors=[];page.on('pageerror',e=>errors.push(e.message));
   try{
    const r=await page.goto(origin+route,{waitUntil:'load',timeout:30000});assert.equal(r.status(),200,route);assert.ok(await page.locator('h1').first().isVisible(),route);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+' horizontal overflow');
    if(route===''){
     await page.locator('#home-assets-panel .bright-product img').evaluate(i=>i.decode());
     const claim=page.locator('.home-intro-grid>.home-experience');assert.ok(await claim.isVisible());assert.equal(await claim.textContent(),'20 years in manufacturing and operations, including 15 years in direct production operations.');
     for(const choice of ['workflows','evidence','assets']){
      await page.locator('label[for=home-'+choice+']').click();assert.ok(await page.locator('#home-'+choice).isChecked());assert.ok(await page.locator('#home-'+choice+'-panel').isVisible());await page.locator('#home-'+choice+'-panel .bright-product img').evaluate(i=>i.decode());
      report.journeys.push({width,choice,decoded:true});
     }
     assert.equal(await page.locator('a.home-aster').getAttribute('href'),'work/industrial-facility/#workbench');
     await page.evaluate(()=>scrollTo(0,0));
     const file='home-'+width+'.png';await page.screenshot({path:path.join(out,file),animations:'disabled'});report.journeys.push({width,capture:file,sha256:digest(fs.readFileSync(path.join(out,file)))});
    }
    assert.deepEqual(errors,[]);report.cases.push({width,route,status:r.status(),horizontalOverflow:false,pageErrors:0});
   }finally{await page.close()}
  }
 }finally{await browser.close()}
 report.after=await deployed(false);report.passed=true;console.log('LIVE_ACCEPTANCE_PASS '+report.files.length+' byte matches; '+report.cases.length+' responsive route checks; exact Pages and main twice');
})().catch(e=>{report.failure=String(e);console.error(e);process.exitCode=1}).finally(()=>{fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n')});
