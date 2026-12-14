// Controlled regression: suppress only positive intersection notifications for
// the native spatial host after a real observed exit. No production injection.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {randomInt,createHash}=require('node:crypto');
const {join}=require('node:path');
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const editor=require('./editor-browser.cjs');
const mode=process.argv[2];
assert.ok(['baseline','candidate'].includes(mode));
const port=randomInt(8700,9000),mount='/operations-automation-portfolio';
const url='http://127.0.0.1:'+port+mount+'/work/workplace-planning/studio.html';
const digest=x=>createHash('sha256').update(x).digest('hex');
const frames=page=>page.locator('#spatial-canvas canvas').getAttribute('data-frames').then(Number);
const settle=page=>page.evaluate(()=>new Promise(resolve=>{let count=0;const tick=()=>++count>=12?resolve():requestAnimationFrame(tick);requestAnimationFrame(tick)}));
const box=page=>page.locator('#spatial-canvas').evaluate(el=>{const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height,viewport:[innerWidth,innerHeight]}});
async function probe(browser){
 const page=await browser.newPage({viewport:{width:1440,height:900},colorScheme:'light',reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const Native=window.IntersectionObserver;
  window.__frameFault={suppress:false,events:[]};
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
  const activated=await editor.activate(page,true);
  assert.ok(activated);
  const canvas=page.locator('#spatial-canvas canvas');
  await page.waitForFunction(()=>window.__frameFault.events.some(e=>e.intersecting&&!e.suppressed));
  await settle(page);
  const initialHash=digest(await canvas.screenshot());
  await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
  await page.waitForFunction(()=>{const es=window.__frameFault.events;return es.length&&es[es.length-1].intersecting===false});
  await settle(page);
  const offscreen=await box(page);assert.ok(offscreen.bottom<=0||offscreen.top>=offscreen.viewport[1],JSON.stringify(offscreen));
  const before=await frames(page);
  await page.evaluate(()=>{window.__frameFault.suppress=true;document.querySelector('[data-camera="top"]').click()});
  await settle(page);
  assert.equal(await frames(page),before,'offscreen invalidation must not draw');
  await canvas.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>window.__frameFault.events.some(e=>e.suppressed&&e.intersecting));
  const reentered=await box(page);assert.ok(reentered.bottom>0&&reentered.top<reentered.viewport[1]&&reentered.width>0);
  if(mode==='baseline'){
   await settle(page);assert.equal(await frames(page),before,'unchanged baseline did not reproduce stale-observer starvation');
   assert.equal(digest(await canvas.screenshot()),initialHash,'baseline canvas unexpectedly changed');
   console.log('BASELINE_REPRODUCED '+JSON.stringify({before,after:await frames(page),offscreen,reentered,events:await page.evaluate(()=>window.__frameFault.events)}));
  }else{
   await page.waitForFunction(n=>Number(document.querySelector('#spatial-canvas canvas').dataset.frames)>n,before);
   await settle(page);const recovered=await frames(page);
   const recoveredHash=digest(await canvas.screenshot());assert.notEqual(recoveredHash,initialHash,'recovered top view must change actual rendered pixels');
   await settle(page);assert.equal(await frames(page),recovered,'visible clean renderer must remain idle');
   await page.locator('[data-camera="angled"]').click();await canvas.scrollIntoViewIfNeeded();
   await page.waitForFunction(n=>Number(document.querySelector('#spatial-canvas canvas').dataset.frames)>n,recovered);
   await settle(page);const angled=await frames(page);assert.notEqual(digest(await canvas.screenshot()),recoveredHash,'native angled action must change actual pixels');
   await settle(page);assert.equal(await frames(page),angled,'no continuous render loop');
   await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await settle(page);
   const clean=await frames(page);
   await canvas.scrollIntoViewIfNeeded();await settle(page);
   assert.equal(await frames(page),clean,'clean scroll must not schedule a frame when observer is suppressed');
   console.log('CANDIDATE_RECOVERY_PASS '+JSON.stringify({before,recovered,angled,clean,after:await frames(page),offscreen,reentered,events:await page.evaluate(()=>window.__frameFault.events)}));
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
