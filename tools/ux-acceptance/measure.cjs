const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {mkdir,writeFile}=require('node:fs/promises');
const origins={baseline:process.env.BASELINE_ORIGIN||'http://127.0.0.1:4273',candidate:process.env.CANDIDATE_ORIGIN||'http://127.0.0.1:4274'};
const path='/operations-automation-portfolio/work/industrial-facility/';
const out='tmp/ux-acceptance/';
function collect(){
 window.audit={shifts:[],lcp:0};
 new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.audit.shifts.push({time:e.startTime,value:e.value,nodes:e.sources.map(s=>s.node?.id||s.node?.className||s.node?.nodeName)});}).observe({type:'layout-shift',buffered:true});
 new PerformanceObserver(list=>{for(const e of list.getEntries())window.audit.lcp=e.startTime;}).observe({type:'largest-contentful-paint',buffered:true});
}
const twoFrames=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
const geometry=page=>page.evaluate(()=>{
 const rect=selector=>{const node=document.querySelector(selector),r=node.getBoundingClientRect();return {y:r.top,height:r.height,display:getComputedStyle(node).display};};
 return {app:rect('#plant-app'),result:rect('#impact-result'),map:rect('#plant-viewport'),next:rect('.plant-next'),font:document.fonts.status,svg:document.querySelector('#plant-plan g').childElementCount};
});
async function init(browser,kind,width){
 const p=await browser.newPage({viewport:{width,height:900}});
 try{
  await p.addInitScript(collect);
  let release;
  const delayed=new Promise(resolve=>{release=resolve;});
  await p.route('**/plant.js*',async r=>{await delayed;await r.continue();});
  await p.goto(origins[kind]+path,{waitUntil:'commit'});
  await p.locator('.plant-next').waitFor({state:'attached'});
  await p.evaluate(()=>document.fonts.ready);
  await twoFrames(p);
  const before=await geometry(p);
  release();await p.waitForLoadState('load');
  await p.locator('#plant-plan g > *').first().waitFor({state:'attached'});
  await twoFrames(p);
  return {kind,width,before,after:await geometry(p),shifts:await p.evaluate(()=>window.audit.shifts)};
 }finally{await p.close();}
}
async function sample(browser,kind,width,slow,capture){
 const p=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:width<=390?2:1,colorScheme:width===320||width===1920?'dark':'light',reducedMotion:'reduce'});
 try{
  await p.addInitScript(collect);
  if(slow){
   const cdp=await p.context().newCDPSession(p);
   await cdp.send('Network.enable');
   await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular4g'});
   await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  }
  await p.goto(origins[kind]+path,{waitUntil:'load'});
  await p.waitForFunction(()=>window.audit.lcp>0);
  await twoFrames(p);
  const data=await p.evaluate(()=>{
   // CLS uses the largest session window, with up to one second between samples and five seconds' duration.
   let score=0,current=0,first=0,last=-Infinity;
   for(const e of window.audit.shifts){
    if(e.time-last>1000||e.time-first>5000){first=e.time;current=0;}
    current+=e.value;last=e.time;score=Math.max(score,current);
   }
   const requests=[performance.getEntriesByType('navigation')[0],...performance.getEntriesByType('resource')];
   return {cls:score,lcp:window.audit.lcp,shifts:window.audit.shifts,resources:requests.length,bytes:requests.reduce((n,e)=>n+e.encodedBodySize,0),bundle:requests.some(e=>e.name.includes('scene.bundle')),overflow:document.documentElement.scrollWidth>innerWidth};
  });
  const interaction=await p.evaluate(async()=>{
   const start=performance.now();
   document.querySelector('[data-mode=angled]').click();
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   return Math.round(performance.now()-start);
  });
  if(capture){
   await p.locator('[data-mode=plan]').click();
   await p.evaluate(()=>window.scrollTo(0,0));
   await p.screenshot({path:out+kind+'-'+width+'.jpg',quality:81});
  }
  return {kind,width,slow,...data,interaction};
 }finally{await p.close();}
}
(async()=>{
 await mkdir(out,{recursive:true});
 const channel=process.env.BROWSER_CHANNEL||(process.platform==='win32'?'msedge':undefined);
 const b=await chromium.launch({channel}), rows=[];
 try{
  if(process.argv.includes('--baseline')){
   for(const width of [390,1440]){const result=await init(b,'baseline',width);rows.push(result);console.log(JSON.stringify(result));}
   await writeFile(out+'initialization-before.json',JSON.stringify(rows,null,2));
   return;
  }
  for(const width of [390,1440])for(const kind of Object.keys(origins)){
   const result=await init(b,kind,width);console.log('initialization',JSON.stringify(result));
  }
  for(const width of [390,1440,320,768,1024,1920])for(let i=0;i<([390,1440].includes(width)?4:1);i++)for(const kind of Object.keys(origins)){
   const slow=i<3,result=await sample(b,kind,width,slow,i===3);rows.push(result);console.log(JSON.stringify(result));
  }
  await writeFile(out+'performance.json',JSON.stringify(rows,null,2));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
