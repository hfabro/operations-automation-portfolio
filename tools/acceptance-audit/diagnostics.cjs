const {chromium}=require(process.env.PLAYWRIGHT_MODULE);
const {writeFile}=require('node:fs/promises');
const assert=require('node:assert/strict');
const base='https://hfabro.github.io/operations-automation-portfolio/';
const aster=base+'work/industrial-facility/#workbench';
(async()=>{
 const browser=await chromium.launch({channel:'msedge'});
 const result={browser:browser.version(),loads:[],recovery:{}};
 for(const width of [390,1440]){
  for(const route of ['', 'business-intelligence/','work/industrial-facility/']){
   const p=await browser.newPage({viewport:{width,height:844},deviceScaleFactor:width===390?2:1});
   await p.addInitScript(()=>{
    window.perf={lcp:0,cls:0};
    new PerformanceObserver(list=>{for(const e of list.getEntries())window.perf.lcp=e.startTime;}).observe({type:'largest-contentful-paint',buffered:true});
    new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.perf.cls+=e.value;}).observe({type:'layout-shift',buffered:true});
   });
   await p.goto(base+route,{waitUntil:'load'});
   await p.waitForFunction(()=>window.perf.lcp>0);
   const stats=await p.evaluate(()=>{
    const files=[performance.getEntriesByType('navigation')[0],...performance.getEntriesByType('resource')];
    return {...window.perf,requests:files.length,encoded:files.reduce((sum,f)=>sum+f.encodedBodySize,0),scene:files.filter(f=>/scene\.bundle/.test(f.name)).length};
   });
   result.loads.push({width,route,...stats});
   if(!route)await p.locator('#review-paths').screenshot({path:'tmp/acceptance/review-paths-'+width+'.jpg',quality:75});
   await p.close();
  }
 }
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
 let fail=true;await p.route(/\/scene\.bundle\.js(?:\?|$)/,r=>fail?r.abort():r.continue());
 await p.goto(aster);
 const button=p.locator('[data-mode=scene]');
 await button.click();await p.getByText(/3D could not start/).waitFor();
 assert.equal(await p.locator('canvas').count(),0);
 fail=false;await button.click();const canvas=p.locator('canvas[data-frames]');
 await canvas.waitFor();
 const cdp=await p.context().newCDPSession(p);const heap=async()=>(await cdp.send('Runtime.getHeapUsage')).usedSize;
 const first=await heap();
 const samples=[];
 for(let i=0;i<24;i++) {
  const value=await p.evaluate(async()=>{
   const canvas=document.querySelector('canvas'),frame=canvas.dataset.frames,start=performance.now();
   document.querySelector('[data-camera=right]').click();
   return new Promise(resolve=>{function poll(){if(canvas.dataset.frames!==frame||performance.now()-start>3000)resolve(performance.now()-start);else requestAnimationFrame(poll);}requestAnimationFrame(poll);});
  });
  assert.ok(value<3000);samples.push(value);
 }
 const after=await heap();let recovered=0;
 for(let i=0;i<4;i++){await p.locator('[data-camera=left]').focus();await canvas.dispatchEvent('webglcontextlost');assert.equal(await p.locator('canvas').count(),0);assert.equal(await p.evaluate(()=>document.activeElement.dataset.mode),'plan');await button.click();await canvas.waitFor();recovered++;}
 result.recovery={abortFallback:true,cycles:recovered,orbitSamples:samples.map(Math.round),heapBefore:first,heapAfter:after,activeCanvas:await canvas.count()};
 await p.close();
 const zoom=await browser.newPage({viewport:{width:720,height:450},deviceScaleFactor:2});await zoom.goto(base);
 await zoom.keyboard.press('Tab');const focus=await zoom.evaluate(()=>document.activeElement.className);await zoom.keyboard.press('Enter');
 result.zoomProxy=await zoom.evaluate(()=>({width:innerWidth,height:innerHeight,visual:visualViewport.scale,dpr:devicePixelRatio,overflow:document.documentElement.scrollWidth>innerWidth,hash:location.hash}));result.zoomProxy.firstFocus=focus;
 await zoom.close();await browser.close();
 await writeFile('tmp/acceptance/diagnostics.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
})().catch(e=>{console.error(e);process.exit(1)});
