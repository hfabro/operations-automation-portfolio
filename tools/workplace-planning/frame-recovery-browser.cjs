// Controlled regression: suppress only positive intersection notifications for
// the native spatial host after a real observed exit. No production injection.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {randomInt,createHash}=require('node:crypto');
const {join}=require('node:path');
const {mkdir,writeFile}=require('node:fs/promises');
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const editor=require('./editor-browser.cjs');
const mode=process.argv[2], captureLabel=process.argv[3]||mode;
const captureDir=process.env.FRAME_CAPTURE_DIR;
assert.ok(['baseline','candidate'].includes(mode));
const port=randomInt(8700,9000),mount='/operations-automation-portfolio';
const url='http://127.0.0.1:'+port+mount+'/work/workplace-planning/studio.html?view=plan';
const digest=x=>createHash('sha256').update(x).digest('hex');
const frames=page=>page.locator('#spatial-canvas canvas').getAttribute('data-frames').then(Number);
const settle=page=>page.evaluate(()=>new Promise(resolve=>{let count=0;const tick=()=>++count>=12?resolve():requestAnimationFrame(tick);requestAnimationFrame(tick)}));
const box=page=>page.locator('#spatial-canvas').evaluate(el=>{const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height,viewport:[innerWidth,innerHeight]}});
const draws=page=>page.evaluate(()=>window.__frameFault.drawCalls);
const closeBox=(a,b)=>['top','bottom','left','right','width','height'].every(k=>Math.abs(a[k]-b[k])<=1);
async function captureAligned(page,label){
 // Hold document geometry constant for visual comparison; retain real PNGs
 // rather than inferring new GPU work from a screenshot hash alone.
 await page.locator('#spatial-canvas canvas').evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
 await settle(page);
 const rect=await box(page);
 assert.ok(rect.top>=0&&rect.bottom<=rect.viewport[1]+1&&rect.left>=0&&rect.right<=rect.viewport[0]+1,JSON.stringify(rect));
 const before={frame:await frames(page),draws:await draws(page)};
 const png=await page.locator('#spatial-canvas canvas').screenshot({animations:'disabled'});
 const afterRect=await box(page);
 assert.ok(closeBox(rect,afterRect),'capture shifted canvas geometry');
 if(captureDir){await mkdir(captureDir,{recursive:true});await writeFile(join(captureDir,captureLabel+'-'+label+'.png'),png);}
 return {rect:afterRect,hash:digest(png),before,after:{frame:await frames(page),draws:await draws(page)}};
}
async function probe(browser){
 const page=await browser.newPage({viewport:{width:1440,height:900},colorScheme:'light',reducedMotion:'reduce'});
 const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>requests.push(new URL(r.url())));
 const moduleRequests=name=>requests.filter(url=>url.pathname.endsWith('/work/workplace-planning/'+name));
 await page.addInitScript(()=>{
  const Native=window.IntersectionObserver;
  window.__frameFault={suppress:false,events:[],drawCalls:0};
  // Test-only observation of actual WebGL draw entry points on the native
  // studio canvas. Invoke each original method with unchanged arguments.
  const proto=window.WebGL2RenderingContext?.prototype;
  for(const name of ['drawArrays','drawElements','drawRangeElements','drawArraysInstanced','drawElementsInstanced']){
   const original=proto?.[name];
   if(typeof original!=='function')continue;
   proto[name]=function(...args){
    const result=Reflect.apply(original,this,args);
    if(this.canvas?.parentElement?.id==='spatial-canvas')window.__frameFault.drawCalls++;
    return result;
   };
  }
  window.IntersectionObserver=class extends Native{
   constructor(callback,options){
    super((entries,observer)=>{
     const allowed=entries.filter(entry=>{
      if(entry.target.id!=='spatial-canvas')return true;
      const suppressed=window.__frameFault.suppress&&entry.isIntersecting;
      window.__frameFault.events.push({time:performance.now(),intersecting:entry.isIntersecting,suppressed,ratio:entry.intersectionRatio});
      return !suppressed;
     });
     if(allowed.length)callback(allowed,observer);
    },options);
   }
  };
 });
 try{
  await page.goto(url);await page.locator('#studio-results').waitFor();
  assert.equal(moduleRequests('scene.bundle.js').length,0,'explicit Plan must not request the scene');
  let version;
  if(mode==='candidate'){
   const studio=moduleRequests('studio.js'),editorModule=moduleRequests('editor.js');
   assert.equal(studio.length,1);assert.equal(editorModule.length,1);
   version=studio[0].searchParams.get('v');assert.ok(version,'studio entry must be versioned');
   assert.equal(editorModule[0].searchParams.get('v'),version,'editor must share the entry cache version');
  }
  const activated=await editor.activate(page,true);
  if(mode==='candidate'){
   const scene=moduleRequests('scene.bundle.js');assert.equal(scene.length,1);
   assert.equal(scene[0].searchParams.get('v'),version,'activated scene must share the module cache version');
  }
  assert.ok(activated);
  const canvas=page.locator('#spatial-canvas canvas');
  await page.waitForFunction(()=>window.__frameFault.events.some(e=>e.intersecting&&!e.suppressed));
  await settle(page);
  const initial=await captureAligned(page,'initial');
  assert.ok(initial.after.draws>0,'native WebGL2 draws must be observable');
  await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
  await page.waitForFunction(()=>{const es=window.__frameFault.events;return es.length&&es[es.length-1].intersecting===false});
  await settle(page);
  const offscreen=await box(page);assert.ok(offscreen.bottom<=0||offscreen.top>=offscreen.viewport[1],JSON.stringify(offscreen));
  const before=await frames(page), beforeDraws=await draws(page);
  await page.evaluate(()=>{window.__frameFault.suppress=true;document.querySelector('[data-camera="top"]').click()});
  await settle(page);
  assert.equal(await frames(page),before,'offscreen invalidation must not advance frame');
  assert.equal(await draws(page),beforeDraws,'offscreen invalidation must not submit WebGL draws');
  await canvas.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>window.__frameFault.events.some(e=>e.suppressed&&e.intersecting));
  const reentered=await box(page);assert.ok(reentered.bottom>0&&reentered.top<reentered.viewport[1]&&reentered.width>0);
  if(mode==='baseline'){
   await settle(page);assert.equal(await frames(page),before,'unchanged baseline did not reproduce stale-observer starvation');
   const stale=await captureAligned(page,'stale');
   assert.equal(await frames(page),before,'baseline frame advanced during aligned capture');
   assert.equal(await draws(page),beforeDraws,'baseline submitted new WebGL draws despite stale observer');
   assert.ok(closeBox(initial.rect,stale.rect),'baseline captures must align');
   // PNG equality is not a rendering liveness assertion. A preserved
   // framebuffer is not guaranteed after offscreen compositing.
   console.log('BASELINE_REPRODUCED '+JSON.stringify({before,beforeDraws,after:await frames(page),afterDraws:await draws(page),initial,stale,offscreen,reentered,events:await page.evaluate(()=>window.__frameFault.events)}));
  }else{
   await page.waitForFunction(n=>Number(document.querySelector('#spatial-canvas canvas').dataset.frames)>n,before);
   const topView=await captureAligned(page,'recovered-top');
   const recovered=await frames(page),recoveredDraws=await draws(page);
   assert.ok(recovered>before&&recoveredDraws>beforeDraws,'recovery must submit real WebGL draws and advance frame');
   assert.ok(closeBox(initial.rect,topView.rect),'initial and recovered views must align');
   assert.notEqual(topView.hash,initial.hash,'aligned top view must change rendered pixels');
   await settle(page);assert.equal(await frames(page),recovered,'visible clean renderer must remain idle');
   assert.equal(await draws(page),recoveredDraws,'visible idle must submit no WebGL draws');
   await page.locator('[data-camera="angled"]').click();await canvas.scrollIntoViewIfNeeded();
   await page.waitForFunction(n=>Number(document.querySelector('#spatial-canvas canvas').dataset.frames)>n,recovered);
   const angleView=await captureAligned(page,'recovered-angled');
   const angled=await frames(page),angledDraws=await draws(page);
   assert.ok(angled>recovered&&angledDraws>recoveredDraws,'native angled action must submit real draws');
   assert.ok(closeBox(topView.rect,angleView.rect),'top and angled captures must align');
   assert.notEqual(angleView.hash,topView.hash,'native angled action must change aligned pixels');
   await settle(page);assert.equal(await frames(page),angled,'no continuous render loop');
   assert.equal(await draws(page),angledDraws,'idle GPU must submit no draws');
   await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await settle(page);
   const clean=await frames(page),cleanDraws=await draws(page);
   await canvas.scrollIntoViewIfNeeded();await settle(page);
   assert.equal(await frames(page),clean,'clean scroll must not schedule a frame when observer is suppressed');
   assert.equal(await draws(page),cleanDraws,'clean scroll must not submit GPU draws');
   console.log('CANDIDATE_RECOVERY_PASS '+JSON.stringify({before,beforeDraws,recovered,recoveredDraws,angled,angledDraws,clean,cleanDraws,after:await frames(page),afterDraws:await draws(page),initial,topView,angleView,offscreen,reentered,events:await page.evaluate(()=>window.__frameFault.events)}));
  }
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
}
(async()=>{
 const server=spawn(process.execPath,[join(__dirname,'../serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
 try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('Preview exited '+code)})]);
  const browser=await playwright.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{console.log('Chromium '+browser.version()+' '+mode);await probe(browser)}finally{await browser.close()}
 }finally{server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
