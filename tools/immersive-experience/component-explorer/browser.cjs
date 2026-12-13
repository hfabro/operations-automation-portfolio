// Actual staged homepage browser evidence, not full regression or release acceptance.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {spawn}=require('node:child_process'),{randomInt}=require('node:crypto');
const pw=require(process.env.PLAYWRIGHT_MODULE);
const root=path.resolve(__dirname,'../../..'),out=process.env.VISUAL_OUTPUT;
const port=randomInt(7600,7900),mount='/operations-automation-portfolio',url='http://127.0.0.1:'+port+mount+'/';
const report={revision:process.env.GITHUB_SHA,scope:'ephemeral actual homepage component integration; no release acceptance',cases:[]};
const server=spawn(process.execPath,['tools/serve.mjs'],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','pipe']});
let browser;
async function ready(){for(let i=0;i<80;i++){if(server.exitCode!==null)throw Error('preview exited');try{if((await fetch(url)).ok)return}catch{}await new Promise(r=>setTimeout(r,100))}throw Error('preview startup timeout')}
async function run(){
 fs.mkdirSync(out,{recursive:true});
 try{
  const gitHead=fs.readFileSync(path.join(root,'.git','HEAD'),'utf8').trim();
  let checkedRevision=gitHead;
  if(gitHead.startsWith('ref: ')){
   const ref=gitHead.slice(5);
   assert.equal(ref,'refs/heads/design/alloy-component-explorer');
   checkedRevision=fs.readFileSync(path.join(root,'.git',ref),'utf8').trim();
  }
  assert.match(checkedRevision,/^[0-9a-f]{40}$/);
  assert.equal(checkedRevision,report.revision);
  await ready();browser=await pw.chromium.launch();report.browser=browser.version();
  for(const [width,height] of [[320,844],[390,844],[720,900],[768,900],[1440,900]])for(const theme of ['light','dark']){
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,colorScheme:theme,reducedMotion:'reduce',hasTouch:width<500});
   const item={width,height,theme,states:[]};report.cases.push(item);const errors=[];
   page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)errors.push('HTTP '+r.status()+' '+r.url())});
   try{
    await page.goto(url,{waitUntil:'load'});await page.evaluate(()=>document.fonts.ready);
    const section=page.locator('#component-explorer'),nav=section.getByRole('navigation',{name:'Related reliability demonstrations'});
    assert.equal(await nav.getByRole('link').count(),2);
    assert.equal(await nav.getByRole('link',{name:'Explore the CMMS lifecycle →'}).getAttribute('href'),'demos/cmms-lifecycle/');
    assert.equal(await nav.getByRole('link',{name:'Compare repair and replacement →'}).getAttribute('href'),'work/repair-or-replace/#workbench');
    const initial=await page.evaluate(()=>Object.entries(sessionStorage));
    for(const state of ['assembled','exploded']){
     const label=section.locator('label[for=component-'+state+']');
     assert.ok((await label.boundingBox()).height>=44);
     await label.click();
     assert.ok(await section.locator('#component-'+state).isChecked());
     const figure=section.locator('#component-'+state+'-view'),other=section.locator('#component-'+(state==='assembled'?'exploded':'assembled')+'-view');
     assert.ok(await figure.isVisible());assert.ok(!(await other.isVisible()));
     const img=figure.locator('img');await img.evaluate(i=>i.decode());
     const geometry=await img.evaluate(i=>{const r=i.getBoundingClientRect(),k=Math.min(r.width/i.naturalWidth,r.height/i.naturalHeight);return {boxWidth:r.width,boxHeight:r.height,fittedWidth:i.naturalWidth*k,fittedHeight:i.naturalHeight*k,sourceWidth:i.naturalWidth,sourceHeight:i.naturalHeight}});
     assert.equal(geometry.sourceWidth,1100);assert.equal(geometry.sourceHeight,state==='assembled'?680:460);
     assert.ok(geometry.fittedWidth>=Math.min(width*.65,420),JSON.stringify(geometry));
     await section.evaluate(e=>e.scrollIntoView({block:'start'}));
     const boxes=await section.locator('.component-stage').boundingBox();
     const control=await label.boundingBox();
     const header=await page.locator('.site-header').boundingBox();
     item.lastGeometry={state,geometry,stage:boxes,control,header};
     assert.ok(control.y>=0&&control.y+control.height<=height+1,JSON.stringify(item.lastGeometry));
     assert.ok(boxes.y>=0&&boxes.y+boxes.height<=height+1,JSON.stringify(item.lastGeometry));
     await page.evaluate(fs.readFileSync(process.env.AXE_CORE_PATH,'utf8'));
     const violations=await page.evaluate(async()=> (await axe.run('#component-explorer',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})));
     assert.deepEqual(violations,[]);
     item.states.push({state,geometry,stage:boxes,violations});
     await page.screenshot({path:path.join(out,'component-'+width+'-'+theme+'-'+state+'.png'),animations:'disabled'});
    }
    await section.locator('#component-exploded').focus();await page.keyboard.press('ArrowLeft');assert.ok(await section.locator('#component-assembled').isChecked());
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.deepEqual(await page.evaluate(()=>Object.entries(sessionStorage)),initial);
    assert.deepEqual(errors,[]);
   }finally{await page.close()}
  }
  const plain=await browser.newPage({viewport:{width:390,height:844},javaScriptEnabled:false});
  try{await plain.goto(url);await plain.locator('label[for=component-exploded]').click();assert.ok(await plain.locator('#component-exploded-view').isVisible());assert.ok(await plain.locator('#component-explorer a[href="demos/cmms-lifecycle/"]').isVisible());report.noScript=true}finally{await plain.close()}
  report.passed=true;
 }finally{if(browser)await browser.close();server.kill();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n')}
}
run().catch(e=>{console.error(e);process.exitCode=1});
