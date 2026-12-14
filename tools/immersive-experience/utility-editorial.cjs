// Matched layout proof; unchanged original fictional model and renderer.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {randomInt,createHash}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const pw=require(process.env.PLAYWRIGHT_MODULE);
const root=path.resolve(process.env.STUDY_ROOT||path.join(__dirname,'../..')),out=path.resolve(process.env.STUDY_OUTPUT);
const variant=process.env.STUDY_VARIANT||'candidate',engine=process.env.BROWSER_ENGINE||'chromium';
const port=randomInt(7900,8300),mount='/operations-automation-portfolio',base='http://127.0.0.1:'+port+mount;
const route=base+'/work/facility-utility-tracing/';
const server=spawn(process.execPath,['tools/serve.mjs'],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
const report={variant,engine,revision:process.env.STUDY_REVISION,cases:[],captures:[],scope:'original fictional case, layout and existing model reconciliation only'};
let browser;
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 assert.equal(fs.readFileSync(path.join(root,'.git','HEAD'),'utf8').trim(),report.revision);
 const {simulate}=await import(pathToFileURL(path.join(root,'work/facility-utility-tracing/facility-model.js')).href);
 for(let i=0;i<100;i++){try{if((await fetch(route)).ok)break}catch{}if(i===99)throw Error('preview startup');await new Promise(r=>setTimeout(r,100))}
 browser=await pw[engine].launch();report.browser=browser.version();
 const axe=fs.readFileSync(process.env.AXE_CORE_PATH,'utf8');
 for(const [width,height] of [[320,844],[390,844],[768,900],[1440,900]])for(const theme of ['light','dark']){
  const page=await browser.newPage({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce',deviceScaleFactor:1,hasTouch:width<500});
  const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  try{
   await page.goto(route);await page.locator('#decision-controls').waitFor();await page.evaluate(()=>document.fonts.ready);
   const saved=await page.evaluate(()=>Object.entries(sessionStorage));
   const geometry=await page.evaluate(()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height}};return {heading:rect('h1'),diagram:rect('#network'),selector:rect('#station'),plan:rect('#plan'),spatial:rect('#spatial'),evidence:rect('#loads'),evidencePanel:rect('section.panel.utility-evidence, #loads'),scenarioPanel:rect('#decision-controls>.panel:first-child'),schematicPanel:rect('#facility-view'),overflow:document.documentElement.scrollWidth>innerWidth}});
   assert.equal(geometry.overflow,false);
   if(variant==='candidate'){
    assert.ok(await page.locator('.utility-jumps a[href="#workbench"]').isVisible());
    assert.ok(geometry.diagram.width>=Math.min(width*.78,530),JSON.stringify({width,theme,geometry}));
    assert.ok(geometry.diagram.left>=0&&geometry.diagram.right<=width+1);
    for(const c of ['selector','plan','spatial'])assert.ok(geometry[c].height>=44,JSON.stringify({width,theme,c,geometry}));
    if(width>960){
     assert.ok(geometry.evidencePanel.right<=geometry.schematicPanel.left+1,JSON.stringify({width,theme,geometry,reason:'evidence must stay beside schematic'}));
     assert.ok(geometry.evidencePanel.top>=geometry.scenarioPanel.bottom-1&&geometry.evidencePanel.top-geometry.scenarioPanel.bottom<=36,JSON.stringify({width,theme,geometry,reason:'evidence must follow scenario without large gap'}));
     assert.ok(geometry.evidence.top<geometry.diagram.bottom,JSON.stringify({width,theme,geometry,reason:'evidence must begin before schematic ends'}));
     assert.ok(geometry.evidence.left>=geometry.evidencePanel.left&&geometry.evidence.right<=geometry.evidencePanel.right+1,JSON.stringify({width,theme,geometry,reason:'table containment'}));
    }else assert.ok(geometry.evidence.top>=geometry.diagram.bottom-1,JSON.stringify({width,theme,geometry}));
   }
   const capture=async(name)=>{const file=variant+'-'+width+'-'+theme+'-'+name+'.png';await page.screenshot({path:path.join(out,file),animations:'disabled'});const bytes=fs.readFileSync(path.join(out,file));report.captures.push({file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')})};
   if(engine==='chromium'&&(width===390||width===1440)){await capture('opening');await page.locator('#facility-view').evaluate(el=>el.scrollIntoView({block:'start'}));await capture('schematic');await page.evaluate(()=>scrollTo(0,0))}
   let cases=0;
   for(const option of await page.locator('#station option').evaluateAll(options=>options.map(o=>o.value))){
    await page.locator('#station').selectOption(option);
    const expected=simulate(option).filter(n=>n.demand);
    const rows=await page.locator('#loads tr').all();
    assert.equal(rows.length,expected.length);
    for(let i=0;i<rows.length;i++){
     assert.ok((await rows[i].locator('th').textContent()).startsWith(expected[i].label));
     assert.deepEqual(await rows[i].locator('td').allTextContents(),[expected[i].demand+' kWth',expected[i].supplied?'Supplied':'Outage']);
    }
    await page.locator('#spatial').press('Enter');assert.equal(await page.locator('#spatial').getAttribute('aria-pressed'),'true');
    for(let i=0;i<3;i++)await page.locator('#rotate').press('Enter');
    await page.locator('#plan').press('Enter');assert.equal(await page.locator('#plan').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('#rotate').isVisible(),false);cases++;
   }
   await page.evaluate(axe);const violations=await page.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));
   assert.deepEqual(violations,[]);assert.deepEqual(errors,[]);assert.deepEqual(await page.evaluate(()=>Object.entries(sessionStorage)),saved);assert.ok(requests.every(x=>x.startsWith(base+'/')));
   report.cases.push({width,height,theme,geometry,scenarios:cases,violations});
  }finally{await page.close()}
 }
 const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(route+'#workbench');assert.ok(await plain.locator('noscript p').isVisible());assert.equal(await plain.locator('#decision-controls').isVisible(),false);await plain.close();
 report.noScript=true;report.passed=true;assert.equal(report.cases.length,8);assert.equal(report.captures.length,engine==='chromium'?8:0);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();server.kill();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n')});
