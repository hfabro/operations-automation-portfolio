'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{once}=require('node:events'),fs=require('node:fs/promises'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [out,receiptFile]=process.argv.slice(2);if(!out||!receiptFile)throw Error('Provide staged package and receipt path');
const routes=[
 ['Kanban','demos/digital-kanban/'],['Ladder','demos/ladder-inspection/'],['Capital','work/repair-or-replace/'],
 ['Contractor','demos/contractor-intake/'],['Condition','demos/condition-to-action/'],['CMMS','demos/cmms-lifecycle/'],
 ['Assurance','demos/compliance-workflow/'],['Crew','demos/toolbox-talks/'],['Fleet','demos/forklift-fleet/'],
 ['Connected','demos/connected-operations/'],['Facilities','demos/facility-leaks/'],['Financial','work/facilities-decision-support/'],
 ['Roadmap','demos/smart-factory-roadmap/'],['Building','demos/building-operations/'],
 ['Continuity','work/facility-utility-tracing/review.html'],['Workplace','work/workplace-planning/studio.html?view=plan'],['Capacity','work/industrial-planning/']
];
(async()=>{
 const server=spawn(process.execPath,[path.join(__dirname,'../pages-publication/serve.mjs'),out],{stdio:['ignore','pipe','inherit']});
 const records=[];
 try{
  const [line]=await once(server.stdout,'data'); const base=line.toString().trim();
  const browser=await chromium.launch(process.platform==='win32'?{channel:process.env.BROWSER_CHANNEL||'msedge'}:{});
  try{
   for(const width of [390,1440]){
    const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
    try{
     const p=await ctx.newPage();
     await p.goto(base+'work/',{waitUntil:'domcontentloaded'});
     for(const target of ['demos/contractor-intake/','demos/condition-to-action/'])assert.equal(await p.locator('a[href$="'+target+'"]').count(),1);
     await p.goto(base+'demos/',{waitUntil:'domcontentloaded'});
     assert.equal(await p.locator('a[href$="work/facility-utility-tracing/review.html"]').count(),1);
     for(const [label,route] of routes){
      const errors=[],failed=[];const bad=e=>errors.push(e.message),response=r=>{if(r.status()>=400)failed.push(r.url())};
      p.on('pageerror',bad);p.on('response',response);
      const result=await p.goto(base+route,{waitUntil:'networkidle',timeout:60000});
      assert.equal(result.status(),200,label);
      await p.locator('h1').first().waitFor({state:'visible'});
      assert.equal(await p.locator('main').count(),1,label);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label);
      assert.deepEqual(errors,[],label);assert.deepEqual(failed,[],label);
      if(label==='Contractor'||label==='Condition')await p.locator('nav[aria-label="Interactive system series"]').waitFor();
      records.push({label,width,passed:true});
      p.off('pageerror',bad);p.off('response',response);
     }
    }finally{await ctx.close();}
   }
  }finally{await browser.close();}
 }finally{server.kill();await fs.writeFile(receiptFile,JSON.stringify(records,null,2));console.log(JSON.stringify(records));}
})().catch(e=>{console.error(e);process.exitCode=1;});
