'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events'),{randomInt}=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=process.env.REMAINING_VISUAL_CAPTURE,root=path.resolve(__dirname,'../..'),port=randomInt(21000,23000),mount='/operations-automation-portfolio';
const targets=[
 ['03-Capital','work/repair-or-replace/','img[src*="capital-review-desktop"]'],
 ['08-Crew','demos/toolbox-talks/','img[src*="crew-briefing-desktop"]'],
 ['09-Fleet','demos/forklift-fleet/','img[src*="fleet-staging-desktop"]'],
 ['10-Connected','demos/connected-operations/','img[src*="production-review-desktop"]'],
 ['11-Facilities','demos/facility-leaks/','img[src*="facilities-desk-desktop"]'],
 ['12-Financial','work/facilities-decision-support/','.case-visual img']
];
(async()=>{
 const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
 const receipt=[];
 try{
  await once(server.stdout,'data');
  const browser=await chromium.launch(process.platform==='win32'?{channel:process.env.BROWSER_CHANNEL||'msedge'}:{});
  try{
   if(out)await fs.mkdir(out,{recursive:true});
   for(const [name,route,selector] of targets)for(const width of [390,1440])for(const colorScheme of ['light','dark']){
    const context=await browser.newContext({viewport:{width,height:width===390?844:900},colorScheme,reducedMotion:'reduce'});
    try{
     const page=await context.newPage(),errors=[];
     page.on('pageerror',e=>errors.push(e.message));
     await page.goto('http://127.0.0.1:'+port+mount+'/'+route,{waitUntil:'domcontentloaded'});
     const art=page.locator(selector).first();
     await art.waitFor({state:'visible',timeout:12000});
     await art.evaluate(e=>e.decode());
     const dimensions=await art.evaluate(e=>({width:e.naturalWidth,height:e.naturalHeight,displayWidth:e.getBoundingClientRect().width,displayHeight:e.getBoundingClientRect().height}));
     assert.ok(dimensions.width>0);
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
     assert.deepEqual(errors,[]);
     if(out&&colorScheme==='light')await art.screenshot({path:path.join(out,name+'-'+width+'.png')});
     receipt.push({name,width,colorScheme,dimensions,passed:true});
    }finally{await context.close();}
   }
  }finally{await browser.close();}
 }finally{
  server.kill();
  if(out)await fs.writeFile(path.join(out,'remaining-visual-receipt.json'),JSON.stringify(receipt,null,2));
  console.log(JSON.stringify(receipt));
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
