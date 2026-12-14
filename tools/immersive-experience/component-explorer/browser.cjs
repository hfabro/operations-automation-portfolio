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
  const motionHashes=["9564eae78481c379a4b0e2dda10d016fac98bc1d692a2423fdbfddadb1147f90","f1899806f00d5a59849a06c90eec956cd73cedaee5676394f643f062488f41ee","df1dac8b017a8b66f6f286d5dda6eba624187345b300a99688616c978652af78","95cdb67ff24dbc7eb2a60871f41bb1bf90465d53c1b699177e3236799551432a","ebfb6bcd6c567c03d23dada4b2af1a3eefd8d928ea534021d4b5f1836ccaa6a4","d991e1afb8e92601ad160c8d56b37b01e2523a13ad2c29e16bd1911ffbf9debc","29f816c6fd51ef83f4fb264d4c838ed13c133e909d5f2151685a69b03d8d78ec","26514c4f83a0f4da35e39e23c030e774e07c788f231108f3a8426797b800bf3a","4f46c5dea74679daf0ba404786e5fdcbf363c3a943d3de9e42af9d47f4fcbb53"];
  motionHashes.forEach((hash,i)=>expectedAssets['component-motion/motion-0'+i+'.webp']=hash);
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
    assert.equal(await section.locator('#component-motion-controls').isVisible(),false);
    assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').filter(x=>x.name.includes('/component-motion/')).length),0);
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

    const motion=section.locator('#component-motion-position'),motionStatus=section.locator('#component-motion-status');
    await section.locator('label[for=component-motion]').click();
    await page.waitForFunction(()=>document.querySelector('#component-motion-status').textContent==='View 1 of 9 is displayed.');
    assert.ok(await section.locator('#component-motion-view').isVisible());
    assert.equal(await section.locator('#component-assembled-view').isVisible(),false);
    assert.equal(await section.locator('#component-exploded-view').isVisible(),false);
    assert.ok(await section.locator('#component-motion-controls').isVisible());
    item.motionGeometry=[];
    for(let n=0;n<9;n++){
     await motion.evaluate((el,n)=>{el.value=String(n);el.dispatchEvent(new Event('input',{bubbles:true}))},n);
     await page.waitForFunction(n=>document.querySelector('#component-motion-status').textContent==='View '+(n+1)+' of 9 is displayed.'&&document.querySelector('#component-motion-subject img')?.naturalWidth===900,n);
     const g=await section.locator('#component-motion-subject').evaluate(el=>{
      const a=el.getBoundingClientRect(),img=el.querySelector('img'),b=img.getBoundingClientRect(),k=Math.min(b.width/img.naturalWidth,b.height/img.naturalHeight);
      return {subject:{left:a.left,right:a.right,top:a.top,bottom:a.bottom,width:a.width,height:a.height},image:{left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height},fitWidth:img.naturalWidth*k,fitHeight:img.naturalHeight*k,objectFit:getComputedStyle(img).objectFit};
     });
     assert.ok(g.objectFit==='contain'&&g.image.left>=g.subject.left-1&&g.image.right<=g.subject.right+1&&g.image.top>=g.subject.top-1&&g.image.bottom<=g.subject.bottom+1,JSON.stringify({n,width,theme,g}));
     assert.ok(g.fitWidth>=Math.min(width*.60,400)&&g.fitHeight<=g.subject.height+1,JSON.stringify({n,width,theme,g}));
     item.motionGeometry.push(g);
    }
    assert.ok(await section.locator('#component-motion-next').isDisabled());
    await motion.focus();await page.keyboard.press('Home');
    await page.waitForFunction(()=>document.querySelector('#component-motion-status').textContent==='View 1 of 9 is displayed.');
    await section.locator('#component-motion-next').click();
    await page.waitForFunction(()=>document.querySelector('#component-motion-status').textContent==='View 2 of 9 is displayed.');
    const motionViolations=await page.evaluate(async()=> (await axe.run('#component-explorer',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})));
    assert.deepEqual(motionViolations,[]);
    await section.evaluate(el=>el.scrollIntoView({block:'start'}));
    const opening=await section.evaluate(el=>{const box=s=>{const r=el.querySelector(s).getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height}};return {stage:box('.component-stage'),range:box('#component-motion-position'),buttons:box('.component-motion-actions'),viewport:innerHeight,headerBottom:Math.max(0,...['.site-header','.home-contents'].flatMap(s=>[...document.querySelectorAll(s)].filter(n=>getComputedStyle(n).position==='sticky').map(n=>n.getBoundingClientRect().bottom)))}});
    assert.ok(opening.range.top>=opening.headerBottom-1&&opening.buttons.bottom<=opening.viewport+1&&opening.stage.top>=opening.buttons.bottom-1&&opening.stage.bottom<=opening.viewport+1,JSON.stringify({width,theme,opening}));
    item.motion={states:9,violations:motionViolations,opening};
    if((width===390||width===1440)&&engine==='chromium'){
     await motion.evaluate(el=>{el.value='4';el.dispatchEvent(new Event('input',{bubbles:true}))});
     await page.waitForFunction(()=>document.querySelector('#component-motion-status').textContent==='View 5 of 9 is displayed.');
     await section.evaluate(el=>el.scrollIntoView({block:'start'}));
     const file='motion-integrated-'+width+'-'+theme+'.png';await page.screenshot({path:path.join(out,file),animations:'disabled'});capture(file);
    }
    await section.locator('label[for=component-assembled]').click();
    assert.ok(await section.locator('#component-assembled-view').isVisible());
    assert.equal(await section.locator('#component-motion-controls').isVisible(),false);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.deepEqual(await page.evaluate(()=>Object.entries(sessionStorage)),initial);
    assert.deepEqual(errors,[]);
   }finally{await page.close()}
  }
  const failure=await browser.newPage({viewport:{width:390,height:844}});
  try{
   await failure.route('**/component-motion/motion-00.webp',route=>route.abort());
   await failure.goto(url);await failure.locator('label[for=component-motion]').click();
   await failure.waitForFunction(()=>document.querySelector('#component-motion-status').textContent.includes('could not load'));
   await failure.unroute('**/component-motion/motion-00.webp');await failure.locator('#component-motion-retry').click();
   await failure.waitForFunction(()=>document.querySelector('#component-motion-status').textContent==='View 1 of 9 is displayed.');
   await failure.route('**/component-motion/motion-05.webp',async route=>{await new Promise(r=>setTimeout(r,250));await route.continue()});
   await failure.locator('#component-motion-position').evaluate(el=>{el.value='5';el.dispatchEvent(new Event('input',{bubbles:true}));el.value='6';el.dispatchEvent(new Event('input',{bubbles:true}))});
   await failure.waitForFunction(()=>document.querySelector('#component-motion-status').textContent==='View 7 of 9 is displayed.');
   await failure.waitForTimeout(350);assert.equal(await failure.locator('#component-motion-status').innerText(),'View 7 of 9 is displayed.');
   report.motionRecovery=true;report.motionLatestWins=true;
  }finally{await failure.close()}
  const plain=await browser.newPage({viewport:{width:390,height:844},javaScriptEnabled:false});
  try{await plain.goto(url);await plain.locator('label[for=component-exploded]').click();assert.ok(await plain.locator('#component-exploded-view').isVisible());assert.ok(await plain.locator('#component-explorer a[href="demos/cmms-lifecycle/"]').isVisible());const lens=plain.locator('[data-component-evidence="media"]');await lens.locator('summary').click();assert.ok(await lens.locator('.component-evidence-panel').isVisible());assert.equal(await lens.evaluate(el=>el.open),true);assert.equal(await plain.locator('label[for=component-motion]').isVisible(),false);report.noScript=true;report.noScriptEvidence=true}finally{await plain.close()}
  if(engine==='chromium')assert.equal(report.evidenceCaptures?.length,12,'Expected eight evidence and four integrated motion renders');
  report.passed=true;
 }finally{if(browser)await browser.close();server.kill();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n')}
}
run().catch(e=>{console.error(e);process.exitCode=1});
