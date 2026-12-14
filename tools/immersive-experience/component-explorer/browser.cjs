// Actual committed homepage component evidence; not independent or deployed acceptance.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {spawn}=require('node:child_process'),{randomInt,createHash}=require('node:crypto');
const pw=require(process.env.PLAYWRIGHT_MODULE);
const root=path.resolve(__dirname,'../../..'),out=process.env.VISUAL_OUTPUT;
const port=randomInt(7600,7900),mount='/operations-automation-portfolio',url='http://127.0.0.1:'+port+mount+'/';
const report={revision:process.env.GITHUB_SHA,scope:'actual committed homepage component integration; no release acceptance',cases:[]};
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
   assert.ok(['refs/heads/design/alloy-component-integration','refs/heads/design/alloy-current'].includes(ref));
   checkedRevision=fs.readFileSync(path.join(root,'.git',ref),'utf8').trim();
  }
  assert.match(checkedRevision,/^[0-9a-f]{40}$/);
  assert.equal(checkedRevision,report.revision);
  const expectedAssets={'component-assembled.webp':'3aca23017c9c631c3bde647810ca4480a67be57f690373e9f7cb87fd489ad0f2','component-exploded.webp':'2a9c4046d82a404a3765f9371f2da7882b3f14a66669de270ca29eb8cd4c9739'};
  report.assets={};
  for(const [name,expected] of Object.entries(expectedAssets)){
   const bytes=fs.readFileSync(path.join(root,'assets/showcase',name)),actual=createHash('sha256').update(bytes).digest('hex');
   assert.equal(actual,expected);report.assets[name]={bytes:bytes.length,sha256:actual};
  }
  await ready();const engine=process.env.BROWSER_ENGINE||'chromium';assert.ok(['chromium','firefox','webkit'].includes(engine));browser=await pw[engine].launch();report.engine=engine;report.browser=browser.version();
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
    // Native evidence disclosures must work independently of the image view.
    const lenses=section.locator('.component-evidence-detail');assert.equal(await lenses.count(),4);
    item.evidenceLenses=[];item.expandedTargets=[];
    for(const key of ['housing','media','seals','cover']){
     const lens=section.locator('[data-component-evidence="'+key+'"]'),summary=lens.locator('summary'),panel=lens.locator('.component-evidence-panel');
     assert.equal(await lens.evaluate(el=>el.open),false);
     const closedBox=await summary.boundingBox();assert.ok(closedBox.height>=44&&closedBox.width>=44,JSON.stringify({key,closedBox}));
     if(width<500)await summary.tap();else await summary.click();
     assert.equal(await lens.evaluate(el=>el.open),true);assert.ok(await panel.isVisible());
     assert.equal(await panel.locator('strong').allTextContents().then(v=>v.join('|')),'Evidence to review|Decision boundary');
     assert.ok((await panel.locator('.component-evidence-question').innerText()).endsWith('?'));
     await summary.focus();await page.keyboard.press('Enter');
     assert.equal(await lens.evaluate(el=>el.open),false);assert.equal(await panel.isVisible(),false);
     assert.equal(await summary.evaluate(el=>el===document.activeElement),true);
     item.evidenceLenses.push({key,opened:true,keyboardClosed:true,closedBox});
    }
    for(let n=0;n<4;n++)await lenses.nth(n).locator('summary').click();
    assert.equal(await section.locator('.component-evidence-detail[open]').count(),4);
    // Measure actual expanded targets, with each brought fully into the viewport.
    // Retain the original all-open scope; never filter out target-size violations.
    for(let n=0;n<4;n++){
     const summary=lenses.nth(n).locator('summary');
     await summary.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest'}));
     const target=await summary.evaluate(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {key:el.parentElement.dataset.componentEvidence,width:r.width,height:r.height,top:r.top,bottom:r.bottom,viewport:innerHeight,display:s.display,hit:hit===el||el.contains(hit)}});
     if(width<=680){
      const clearance=await summary.evaluate(el=>{const r=el.getBoundingClientRect(),nav=document.querySelector('[data-back-to-top]');if(!nav)return null;const n=nav.getBoundingClientRect();return {gap:n.left-r.right,position:getComputedStyle(nav).position,visible:getComputedStyle(nav).visibility!=='hidden'};});
      assert.ok(clearance&&clearance.position==='fixed'&&clearance.gap>=4,JSON.stringify({key:target.key,clearance}));
      target.floatingNavClearance=clearance;
     }
     item.expandedTargets.push(target);
     assert.ok(target.width>=44&&target.height>=44&&target.top>=0&&target.bottom<=target.viewport+1&&target.hit,JSON.stringify(target));
    }
    await section.locator('.component-context').evaluate(el=>el.scrollIntoView({block:'start'}));
    const openViolations=await page.evaluate(async()=> (await axe.run('#component-explorer',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary,any:n.any.map(c=>({id:c.id,data:c.data,message:c.message}))}))})));
    item.expandedViolations=openViolations;assert.deepEqual(openViolations,[]);
    const capture=(name)=>{const bytes=fs.readFileSync(path.join(out,name));assert.ok(bytes.length>1000&&bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a');(report.evidenceCaptures??=[]).push({name,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')})};
    if((width===390||width===1440)&&engine==='chromium'){
     const name='evidence-'+width+'-'+theme+'.png';
     // Detail capture only: exclude sticky/fixed overlays from this cropped record.
     // Normal viewport evidence below retains all overlays and actual interaction.
     await section.locator('.component-context').screenshot({path:path.join(out,name),animations:'disabled',style:'.site-header,.home-contents,.back-to-top{visibility:hidden!important}'});
     capture(name);
    }
    for(let n=0;n<4;n++)await lenses.nth(n).locator('summary').click();
    assert.equal(await section.locator('.component-evidence-detail[open]').count(),0);assert.ok(await section.locator('#component-assembled').isChecked());
    if((width===390||width===1440)&&engine==='chromium'){
     await lenses.first().locator('summary').click();
     assert.equal(await section.locator('.component-evidence-detail[open]').count(),1);
     await section.locator('.component-context').evaluate(el=>{const bottom=Math.max(0,...['.site-header','.home-contents'].flatMap(selector=>[...document.querySelectorAll(selector)].filter(node=>getComputedStyle(node).position==='sticky'&&node.getBoundingClientRect().height>0).map(node=>node.getBoundingClientRect().bottom)));window.scrollTo({top:scrollY+el.getBoundingClientRect().top-bottom-12,behavior:'instant'})});
     const name='evidence-single-'+width+'-'+theme+'.png';
     await page.screenshot({path:path.join(out,name),animations:'disabled'});capture(name);
     await lenses.first().locator('summary').click();
     assert.equal(await section.locator('.component-evidence-detail[open]').count(),0);
    }

    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.deepEqual(await page.evaluate(()=>Object.entries(sessionStorage)),initial);
    assert.deepEqual(errors,[]);
   }finally{await page.close()}
  }
  const plain=await browser.newPage({viewport:{width:390,height:844},javaScriptEnabled:false});
  try{await plain.goto(url);await plain.locator('label[for=component-exploded]').click();assert.ok(await plain.locator('#component-exploded-view').isVisible());assert.ok(await plain.locator('#component-explorer a[href="demos/cmms-lifecycle/"]').isVisible());const lens=plain.locator('[data-component-evidence="media"]');await lens.locator('summary').click();assert.ok(await lens.locator('.component-evidence-panel').isVisible());assert.equal(await lens.evaluate(el=>el.open),true);report.noScript=true;report.noScriptEvidence=true}finally{await plain.close()}
  if(engine==='chromium')assert.equal(report.evidenceCaptures?.length,8,'Expected eight desktop/mobile light/dark detail and normal viewport renders');
  report.passed=true;
 }finally{if(browser)await browser.close();server.kill();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n')}
}
run().catch(e=>{console.error(e);process.exitCode=1});
