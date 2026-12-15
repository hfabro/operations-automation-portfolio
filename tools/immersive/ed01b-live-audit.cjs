const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events'),{randomInt}=require('node:crypto');
const root=path.resolve(process.argv[2]),out=process.env.REVIEW_OUTPUT,base='https://hfabro.github.io/operations-automation-portfolio/';
const pw=require(process.env.PLAYWRIGHT_MODULE),hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const api=async suffix=>{const res=await fetch('https://api.github.com/repos/hfabro/operations-automation-portfolio/'+suffix,{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(30000)});assert.equal(res.status,200,suffix);return res.json()};
async function deployment(wait=false){for(let i=0;i<(wait?18:1);i++){const [main,pages]=await Promise.all([api('branches/main'),api('pages/builds/latest')]);assert.equal(main.protected,true);assert.equal(main.commit.sha,'62d2106c09e659c19fe16cc83d7dade89ad96b52');if(pages.commit==='62d2106c09e659c19fe16cc83d7dade89ad96b52'&&pages.status==='built')return {main:main.commit.sha,protected:main.protected,pages:pages.commit,status:pages.status};if(wait)await new Promise(r=>setTimeout(r,5000))}throw Error('Exact Pages build not ready')}
const files=['tools/immersive-experience/ed-01/ED-01A-RESULT.md','tools/immersive-experience/ed-01/ED-01B-CONTRACT.md','tools/immersive-experience/ed-01/ED-01B-RESULT.md','tools/immersive/VALIDATION.md','tools/immersive/scene.js','work/industrial-facility/model.js','work/industrial-facility/services.js','work/industrial-facility/evidence.js','index.html','leadership/index.html','leadership/leadership.css','work/industrial-facility/index.html','work/industrial-facility/plant.js','work/industrial-facility/scene.bundle.js','work/workplace-planning/studio.html','work/workplace-planning/studio.js','work/workplace-planning/editor.js','work/workplace-planning/scene.bundle.js','scripts/spatial-default.js','enterprise/catalog-v1.json','sitemap.xml'];
const local=p=>fs.readFileSync(path.join(root,p));
async function verifyResponse(response,p){assert.equal(response.status(),200,p);const bytes=await response.body();assert.ok(bytes.equals(local(p)),p+' browser response bytes');return {path:p,bytes:bytes.length,sha256:hash(bytes)}}
const configs=[
 {name:'hall',route:'work/industrial-facility/',stage:'#plant-viewport',ready:'#plant-app:not([inert])',scene:'#plant-scene canvas',plan:'[data-mode="plan"]',button:'[data-mode="scene"]',message:'#plant-message',fallback:/3D could not start|3D is unavailable/,model:'#impact-result',expected:/34 of 50 kWth/,anchor:'#workbench'},
 {name:'workplace',route:'work/workplace-planning/studio.html',stage:'#spatial-stage',ready:'#studio-results',scene:'#spatial-canvas canvas',plan:'#view-plan',button:'#view-3d',message:'#scene-status',fallback:/3D is unavailable/,model:'#demand-strip',expected:/139/,anchor:'#workspace'}
];
const twoFrames=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const bundle=url=>new URL(url).pathname.endsWith('/scene.bundle.js');
const delayReady=async(p,c)=>{await p.locator(c.ready).waitFor();await p.locator(c.stage).scrollIntoViewIfNeeded()};
const firstFrame=async(p,c)=>{await p.locator(c.scene).waitFor();await p.locator(c.scene).scrollIntoViewIfNeeded();await p.waitForFunction(sel=>Number(document.querySelector(sel)?.dataset.frames)>0,c.scene)};
const state=async(p,c)=>{assert.equal(await p.locator(c.plan).getAttribute('aria-pressed'),'true');assert.equal(await p.locator(c.scene).count(),0);assert.match(await p.locator(c.model).innerText(),c.expected)};
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const report={release:'62d2106c09e659c19fe16cc83d7dade89ad96b52',candidate:'927b9a3bb57284c2486d7093b6764dc7009b00bd',tree:'f15e4ea9ed2bbaa0ce2b83668671d78b7a391e0e',before:await deployment(true),files:[],responses:[],profiles:[],failures:[],nonspatial:[]};
 for(const p of files){const res=await fetch(base+p+'?release=62d2106',{cache:'no-store',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(30000)});assert.equal(res.status,200,p);const bytes=Buffer.from(await res.arrayBuffer());assert.ok(bytes.equals(local(p)),p+' direct bytes');report.files.push({path:p,bytes:bytes.length,sha256:hash(bytes)})}
 try{
  const browser=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
   for(const route of ['', 'leadership/','work/industrial-planning/','work/workplace-planning/']){
    const page=await browser.newPage({viewport:{width:390,height:844}}),requests=[];
    try{
     page.on('request',r=>{if(bundle(r.url()))requests.push(r.url())});
     assert.equal((await page.goto(base+route)).status(),200);
     await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await twoFrames(page);
     assert.equal(requests.length,0);report.nonspatial.push(route||'/');
    }finally{await page.close()}
   }
   for(const c of configs){
    for(const width of [390,1440]){
     const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce',colorScheme:'light',hasTouch:width===390}),requests=[],errors=[];
     page.on('request',r=>{if(bundle(r.url()))requests.push(r.url());assert.ok(r.url().startsWith(base))});page.on('pageerror',e=>errors.push(e.message));
     try{
      const prefix=c.name==='hall'?'work/industrial-facility/':'work/workplace-planning/';
      const expected=[prefix+(c.name==='hall'?'plant.js':'studio.js'),...(c.name==='hall'?[]:[prefix+'editor.js']),'scripts/spatial-default.js',prefix+'scene.bundle.js'];
      const responseChecks=expected.map(p=>page.waitForResponse(r=>new URL(r.url()).pathname.endsWith('/'+p)).then(r=>verifyResponse(r,p)));
      const navigation=await page.goto(base+c.route+'?release=62d2106');report.responses.push({route:c.name,width,...await verifyResponse(navigation,prefix+(c.name==='hall'?'index.html':'studio.html'))});await page.locator(c.ready).waitFor();
      const before=await page.locator(c.stage).evaluate(el=>{const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:innerHeight}});
      if(before.top>=before.height){await twoFrames(page);assert.equal(requests.length,0,'offscreen should defer')}
      const started=Date.now();await delayReady(page,c);await firstFrame(page,c);
      const elapsed=Date.now()-started;
      for(const check of await Promise.all(responseChecks))report.responses.push({route:c.name,width,...check});
      assert.equal(await page.locator(c.button).getAttribute('aria-pressed'),'true');assert.equal(requests.length,1);
      assert.match(await page.locator(c.model).innerText(),c.expected);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      const data=await page.locator(c.scene).evaluate(n=>{const gl=n.getContext('webgl2');return {stats:{...n.dataset},width:n.width,height:n.height,error:gl.getError(),renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)}});
      assert.equal(data.error,0);assert.ok(Number(data.stats.frames)>0);
      if(c.name==='hall'){
       assert.equal(new URL(requests[0]).searchParams.get('v'),'20261215.ed01b');
       assert.equal(hash(local('work/industrial-facility/scene.bundle.js')),'20a0ccf389744f50340cd2f0c611aa4101151e6545b2bd54a6612cf389343ed1');
       assert.equal(data.stats.geometries,'3');assert.equal(data.stats.textures,'3');
      }
      await page.locator(c.stage).screenshot({path:path.join(out,c.name+'-'+width+'-default.png'),animations:'disabled'});
      if(c.name==='hall'&&width===1440){
       const camera=async key=>{const old=Number(await page.locator(c.scene).getAttribute('data-frames'));await page.locator('[data-camera="'+key+'"]').press('Enter');await page.waitForFunction(n=>Number(document.querySelector('#plant-scene canvas')?.dataset.frames)>n,old);await page.locator(c.stage).scrollIntoViewIfNeeded()};
       for(const key of ['laser','compressor']){
        await page.locator('#asset-choice').selectOption('aster:'+key);await camera('focus');await camera('in');
        await page.locator(c.stage).screenshot({path:path.join(out,'hall-1440-'+key+'.png'),animations:'disabled'});await camera('reset');
       }
      }
      await page.evaluate(fs.readFileSync(process.env.AXE_CORE_PATH,'utf8'));
      const axe=await page.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
      assert.deepEqual(axe,[]);
      await page.locator(c.plan).click();await state(page,c);await page.locator(c.stage).scrollIntoViewIfNeeded();await twoFrames(page);assert.equal(requests.length,1);await state(page,c);
      assert.deepEqual(errors,[]);
      assert.deepEqual(await page.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]),[[],[]]);
      report.profiles.push({route:c.name,width,entry:before,firstVisibleFrameMs:elapsed,bundleRequests:requests.length,axeViolations:axe.length,...data});
      console.log('DEFAULT_PASS',c.name,width,elapsed,'ms');
     }finally{await page.close()}
    }
    for(const kind of ['explicit-plan','no-webgl','blocked','cancel']){
     const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'}),requests=[],errors=[];
     page.on('request',r=>{if(bundle(r.url()))requests.push(r.url())});page.on('pageerror',e=>errors.push(e.message));
     let release,arrived;const gate=new Promise(r=>{release=r}),request=new Promise(r=>{arrived=r});
     try{
      if(kind==='no-webgl')await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:get.call(this,type,...args)}});
      if(kind==='blocked')await page.route('**/scene.bundle.js*',r=>r.abort(),{times:1});
      if(kind==='cancel')await page.route('**/scene.bundle.js*',async r=>{arrived();await gate;await r.continue()});
      await page.goto(base+c.route+(kind==='explicit-plan'?'?view=plan':'')+c.anchor,{waitUntil:'domcontentloaded'});
      await delayReady(page,c);
      if(kind==='explicit-plan'){await twoFrames(page);assert.equal(requests.length,0)}
      else if(kind==='cancel'){
       await request;await page.locator(c.plan).click();
       const response=page.waitForResponse(r=>bundle(r.url()));release();assert.ok((await response).ok());
       await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>new URL(e.name).pathname.endsWith('/scene.bundle.js')));await twoFrames(page);assert.equal(requests.length,1);
      }else{
       await page.waitForFunction(({id,re})=>new RegExp(re).test(document.querySelector(id).textContent),{id:c.message,re:c.fallback.source});assert.equal(requests.length,1);
      }
      await state(page,c);
      assert.deepEqual(errors,[]);
      report.failures.push({route:c.name,kind,requests:requests.length});console.log('FALLBACK_PASS',c.name,kind);
     }finally{release();await page.close()}
    }
   }
  }finally{await browser.close()}
  report.after=await deployment();report.passed=true;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS',report.profiles.length,'actual scene captures,',report.failures.length,'fallback cases,',report.nonspatial.length,'nonspatial routes');
 }finally{}
})().catch(e=>{console.error(e);process.exitCode=1});
