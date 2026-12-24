'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{once}=require('node:events'),{randomInt}=require('node:crypto'),path=require('node:path'),fs=require('node:fs/promises');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=process.env.WORKPLACE_REVIEW_ROOT||path.resolve(__dirname,'../..');
const out=process.env.WORKPLACE_CAPTURE_DIR;
const port=randomInt(19000,21000),mount='/operations-automation-portfolio';
const median=values=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)];
async function main(){
 const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
 try{
  await once(server.stdout,'data');
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'});
  try{
   const page=await browser.newPage({viewport:{width:1440,height:960},colorScheme:'light',deviceScaleFactor:1});
   await page.goto('http://127.0.0.1:'+port+mount+'/work/workplace-planning/studio.html#workspace',{waitUntil:'domcontentloaded'});
   await page.locator('#decision-inspect').click();
   const stage=page.locator('#spatial-canvas'),canvas=stage.locator('canvas');
   await page.locator('#spatial-stage').scrollIntoViewIfNeeded(); await canvas.waitFor({state:'visible',timeout:15000}); await stage.scrollIntoViewIfNeeded(); await page.waitForFunction(()=>Number(document.querySelector('#spatial-canvas canvas')?.dataset.frames)>0);
   const stats=()=>canvas.evaluate(el=>({frames:Number(el.dataset.frames),drawCalls:Number(el.dataset.drawCalls),triangles:Number(el.dataset.triangles),geometries:Number(el.dataset.geometries),textures:Number(el.dataset.textures),submissionMs:Number(el.dataset.submissionMs)}));
   const camera=async action=>{
    const prev=(await stats()).frames;
    await page.locator('[data-camera="'+action+'"]').evaluate(el=>el.click());
    await page.waitForFunction(n=>Number(document.querySelector('#spatial-canvas canvas')?.dataset.frames)>n,prev);
    return stats();
   };
   const samples=[];
   for(let i=0;i<6;i++){samples.push(await camera('left'));samples.push(await camera('right'));}
   const framed=await camera('frame');
   const idleStart=(await stats()).frames; await page.waitForTimeout(500);const idleEnd=(await stats()).frames;
   assert.equal(idleEnd,idleStart,'Demand-driven idle frame count');
   if(out){await fs.mkdir(out,{recursive:true});await stage.screenshot({path:path.join(out,'full-frame.png')});}
   for(let i=0;i<6;i++)await camera('in');
   for(let i=0;i<4;i++)await camera('pan-right');
   const zoomed=await camera('down');
   if(out)await stage.screenshot({path:path.join(out,'furniture-detail.png')});
   await camera('frame');
   assert.ok(framed.drawCalls<100);
   const receipt={framed,zoomed,idleFrames:idleEnd-idleStart,samples,medianSubmissionMs:median(samples.map(x=>x.submissionMs)),scope:'local renderer submission time, not measured GPU frame rate'};
   if(out)await fs.writeFile(path.join(out,'render-receipt.json'),JSON.stringify(receipt,null,2));
   console.log(JSON.stringify(receipt));
  }finally{await browser.close();}
 }finally{server.kill();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
