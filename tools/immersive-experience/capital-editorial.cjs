// Matched native route study; model imported unchanged, no synthetic fixture.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {randomInt,createHash}=require('node:crypto');
const fs=require('node:fs');const path=require('node:path');
const {pathToFileURL}=require('node:url');
const pw=require(process.env.PLAYWRIGHT_MODULE);
const root=path.resolve(process.env.STUDY_ROOT||path.join(__dirname,'../..'));
const out=path.resolve(process.env.STUDY_OUTPUT);
const variant=process.env.STUDY_VARIANT||'candidate',engine=process.env.BROWSER_ENGINE||'chromium';
const port=randomInt(7900,8300),mount='/operations-automation-portfolio',base='http://127.0.0.1:'+port+mount;
const route=base+'/work/repair-or-replace/';
const server=spawn(process.execPath,['tools/serve.mjs'],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
const report={variant,engine,revision:process.env.STUDY_REVISION,cases:[],captures:[],scope:'native fictional capital case, lab screenshots and automated screening'};
const format=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
let browser;
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const {compare,costComponents,rates}=await import(pathToFileURL(path.join(root,'work/repair-or-replace/capital-model.js')).href);
 for(let i=0;i<100;i++){try{if((await fetch(route)).ok)break}catch{}if(i===99)throw Error('preview startup');await new Promise(r=>setTimeout(r,100))}
 browser=await pw[engine].launch();report.browser=browser.version();
 const axe=fs.readFileSync(process.env.AXE_CORE_PATH,'utf8');
 for(const [width,height] of [[320,844],[390,844],[768,900],[1440,900]])for(const theme of ['light','dark']){
  const page=await browser.newPage({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce',deviceScaleFactor:1,hasTouch:width<500});
  const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  try{
   await page.goto(route);await page.locator('#decision-controls').waitFor();await page.evaluate(()=>document.fonts.ready);
   const saved=await page.evaluate(()=>Object.entries(sessionStorage));
   const geometry=await page.evaluate(()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height}};return {heading:rect('h1'),chart:rect('#sensitivity'),range:rect('#hours'),rate:rect('#rate'),decision:rect('#decision'),viewport:innerHeight,overflow:document.documentElement.scrollWidth>innerWidth}});
   assert.equal(geometry.overflow,false);
   const capture=async(name,fullPage=false)=>{const file=variant+'-'+width+'-'+theme+'-'+name+'.png';await page.screenshot({path:path.join(out,file),animations:'disabled',fullPage});const b=fs.readFileSync(path.join(out,file));report.captures.push({file,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')})};
   if(engine==='chromium'&&(width===390||width===1440)){await capture('opening');await page.locator('#workbench').evaluate(el=>el.scrollIntoView({block:'start'}));await capture('workbench');await page.evaluate(()=>scrollTo(0,0))}
   if(variant==='candidate'){
    assert.ok(await page.locator('.capital-jumps a[href="#workbench"]').isVisible());
    assert.ok(geometry.chart.width>=Math.min(width*.72,480),JSON.stringify({width,theme,geometry,minimum:Math.min(width*.72,480)}));
    assert.ok(geometry.chart.left>=0&&geometry.chart.right<=width+1);
    assert.ok(geometry.range.height>=44&&geometry.rate.height>=44);
    if(width===1440)assert.ok(geometry.chart.top<height&&geometry.range.bottom<=height,JSON.stringify(geometry));
    assert.equal(await page.locator('#capital-break-even').textContent(),'42 h/yr');
   }
   let cases=0;
   for(const rate of rates)for(const hours of [0,compare(0,rate).breakEven,42,120]){
    await page.locator('#rate').selectOption(String(rate));
    await page.locator('#hours').evaluate((el,h)=>{el.value=String(h);el.dispatchEvent(new Event('input',{bubbles:true}))},hours);
    const m=compare(hours,rate),components=costComponents(hours,rate);
    assert.equal(await page.locator('#repair').textContent(),format.format(m.repairCost));assert.equal(await page.locator('#replace').textContent(),format.format(m.replacementCost));
    if(variant==='candidate')assert.equal(await page.locator('#capital-break-even').textContent(),m.breakEven+' h/yr');
    const rows=await page.locator('#cost-components tr').all();
    for(let i=0;i<3;i++)assert.deepEqual(await rows[i].locator('td').allTextContents(),[format.format(components.repair[i]),format.format(components.replacement[i])]);
    assert.ok((await page.locator('#decision').textContent()).includes(m.delta===0?'break even':(m.delta>0?'Replacement':'Repair')+' costs '+format.format(Math.abs(m.delta))+' less'));
    assert.equal(await page.locator('#plot .plot-series').count(),3);assert.equal(await page.locator('#plot .plot-active').count(),1);
    assert.ok((await page.locator('#chart-desc').textContent()).includes(m.breakEven+' hours'));
    cases++;
   }
   await page.locator('#hours').focus();await page.keyboard.press('Home');assert.equal(await page.locator('#hours').inputValue(),'0');
   await page.keyboard.press('End');assert.equal(await page.locator('#hours').inputValue(),'120');
   await page.evaluate(axe);const violations=await page.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));
   assert.deepEqual(violations,[]);assert.deepEqual(errors,[]);assert.deepEqual(await page.evaluate(()=>Object.entries(sessionStorage)),saved);assert.ok(requests.every(x=>x.startsWith(base+'/')));
   report.cases.push({width,height,theme,geometry,scenarios:cases,violations});
  }finally{await page.close()}
 }
 const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(route+'#workbench');assert.ok(await plain.locator('noscript p').isVisible());assert.equal(await plain.locator('#decision-controls').isVisible(),false);await plain.close();
 report.noScript=true;report.passed=true;assert.equal(report.cases.length,8);assert.equal(report.captures.length,engine==='chromium'?8:0);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();server.kill();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n')});
