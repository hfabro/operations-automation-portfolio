const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events');
const root=path.resolve(process.argv[2]),out=process.env.REVIEW_OUTPUT,base='https://hfabro.github.io/operations-automation-portfolio/',url=base+'leadership/';
const pw=require(process.env.PLAYWRIGHT_MODULE),hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const api=async suffix=>{const res=await fetch('https://api.github.com/repos/hfabro/operations-automation-portfolio/'+suffix,{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(30000)});assert.equal(res.status,200,suffix);return res.json()};
async function deployment(){const [main,pages]=await Promise.all([api('branches/main'),api('pages/builds/latest')]);assert.equal(main.protected,true);assert.equal(main.commit.sha,'3be6a3b93347ed4d5d3f228eeb7460f1e64a9d67');assert.equal(pages.commit,'3be6a3b93347ed4d5d3f228eeb7460f1e64a9d67');assert.equal(pages.status,'built');return {main:main.commit.sha,protected:main.protected,pages:pages.commit,status:pages.status}}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const report={release:'3be6a3b93347ed4d5d3f228eeb7460f1e64a9d67',tree:'094c1a1ca939c8a82260707a1a8c92762b21910f',before:await deployment(),files:[],profiles:[],routes:[],browserResponses:[]};
 for(const p of ['leadership/index.html','leadership/leadership.css','enterprise/catalog-v1.json','index.html','about/index.html','resume/index.html','enterprise/executive/index.html','business-intelligence/management-overview.html','work/workplace-planning/studio.html','work/workplace-planning/scene.bundle.js','sitemap.xml']){
  const res=await fetch(base+p+'?release=3be6a3b',{cache:'no-store',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(30000)});
  assert.equal(res.status,200,p);const actual=Buffer.from(await res.arrayBuffer());assert.ok(actual.equals(fs.readFileSync(path.join(root,p))),p+' bytes');report.files.push({path:p,bytes:actual.length,sha256:hash(actual)});
 }
 for(const engine of ['chromium','firefox','webkit']){
  const browser=await pw[engine].launch();
  try{
   const profiles=engine==='chromium'?[[320,'light'],[390,'light'],[390,'dark'],[768,'light'],[1440,'light'],[1440,'dark']]:[[390,'light'],[1440,'dark']];
   for(const [width,theme] of profiles){
    const page=await browser.newPage({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    try{
     const css=page.waitForResponse(r=>new URL(r.url()).pathname.endsWith('/leadership/leadership.css'));const res=await page.goto(url);assert.equal(res.status(),200);const style=await css;assert.equal(style.status(),200);for(const [response,file] of [[res,'leadership/index.html'],[style,'leadership/leadership.css']]){const bytes=await response.body();assert.ok(bytes.equals(fs.readFileSync(path.join(root,file))),file+' actual browser bytes');report.browserResponses.push({engine,width,theme,file,sha256:hash(bytes)});}
     await page.locator('#review-title').waitFor();await page.locator('.leadership-figure img').evaluate(img=>img.decode());
     const state=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,h1:document.querySelectorAll('h1').length,lanes:document.querySelectorAll('.leadership-lane').length,theme:document.documentElement.dataset.theme,hero:document.querySelector('.leadership-hero').getBoundingClientRect().height,robots:document.querySelector('meta[name=robots]').content}));
     assert.ok(state.scroll<=width+1,JSON.stringify(state));assert.equal(state.h1,1);assert.equal(state.lanes,6);assert.match(state.robots,/noindex/);
     await page.evaluate(fs.readFileSync(process.env.AXE_CORE_PATH,'utf8'));const axe=await page.evaluate(async()=>{const r=await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}});return r.violations.map(x=>({id:x.id,nodes:x.nodes.map(n=>n.target)}))});
     assert.deepEqual(axe,[]);
     await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.className),'skip-link');
     await page.keyboard.press('Enter');assert.equal(new URL(page.url()).hash,'#main');
     await page.locator('.leadership-hero .button-primary').click();assert.equal(new URL(page.url()).hash,'#evidence');
     await page.locator('.theme-toggle').click();const changed=await page.evaluate(()=>document.documentElement.dataset.theme);assert.notEqual(changed,state.theme);
     assert.deepEqual(errors,[]);
     if(engine==='chromium'&&(width===390||width===1440)){
      await page.locator('.theme-toggle').click();await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(out,engine+'-'+width+'-'+theme+'.png'),fullPage:true,animations:'disabled'});
     }
     if(engine==='chromium'&&width===1440&&theme==='light'){
      const urls=await page.locator('.leadership-links a, .leadership-close a, .leadership-hero a').evaluateAll(a=>[...new Set(a.map(x=>x.href).filter(x=>!x.includes('/leadership/')))]);
      for(const dest of urls){
       const target=await page.context().request.get(dest);assert.equal(target.status(),200,dest);
       const fragment=new URL(dest).hash.slice(1);if(fragment){const html=await target.text();assert.ok(html.includes('id="'+fragment+'"'),dest+' fragment');}
       report.routes.push({url:dest.replace(base,''),status:target.status()});
      }
     }
     report.profiles.push({engine,width,theme,state,axeViolations:axe.length,errors:errors.length,keyboard:true,themeSwitch:true});console.log('PROFILE_PASS',engine,width,theme);
    }finally{await page.close()}
   }
  }finally{await browser.close()}
 }
 report.after=await deployment();report.passed=true;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS',report.profiles.length,'profiles',report.routes.length,'native destinations');
})().catch(e=>{console.error(e);process.exitCode=1});
