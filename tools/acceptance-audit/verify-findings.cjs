const {chromium}=require(process.env.PLAYWRIGHT_MODULE);
const {readFile,writeFile}=require('node:fs/promises');
const b='https://hfabro.github.io/operations-automation-portfolio/';
(async()=>{
 const browser=await chromium.launch({channel:'msedge'}), result={links:[],shifts:[]};
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const hub=b+'demos/plant-operations-hub/';
 for(const [route,fragment] of [['facility-leaks','admin'],['toolbox-talks','admin'],['ehs-control','report']]){
  await page.goto(hub);
  const a=page.locator('a[href="../'+route+'/#'+fragment+'"]').first();
  const href=await a.getAttribute('href');let label=(await a.innerText()).trim();
  const target=a.evaluate(e=>e.target);
  const pending=await target==='_blank'?page.waitForEvent('popup',{timeout:6000}):null;
  await a.click({timeout:5000});
  const popup=pending?await pending:null; const dest=popup||page;
  await dest.waitForURL('**/'+route+'/#'+fragment);
  result.links.push({href,label,destination:dest.url(),actual:await dest.evaluate(()=>({target:!!document.querySelector(':target'),y:scrollY,heading:document.querySelector('h1').innerText}))});
  if(popup)await popup.close();
 }
 for(const width of [390,1440]) {
  const p=await browser.newPage({viewport:{width,height:844}});
  await p.addInitScript(()=>{
   window.shift=[];
   new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.shift.push({value:e.value,targets:e.sources.map(s=>s.node?.id||s.node?.className||s.node?.nodeName)});}).observe({type:'layout-shift',buffered:true});
  });
  await p.goto(b+'work/industrial-facility/');
  await p.locator('#plant-app').waitFor();
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  result.shifts.push({width,rows:await p.evaluate(()=>window.shift)});
  await p.goto('https://www.aboutamazon.com/amazon-ergo',{waitUntil:'domcontentloaded'});
  await p.screenshot({path:'tmp/acceptance/ergo-opening-'+width+'.jpg',quality:73});
  await p.close();
 }
 await writeFile('tmp/acceptance/findings.json',JSON.stringify(result,null,2));
 console.log(JSON.stringify(result));
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
