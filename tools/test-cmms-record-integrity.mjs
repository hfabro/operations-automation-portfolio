import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFile,mkdir} from 'node:fs/promises';
const require=createRequire(import.meta.url),pw=require(process.env.PLAYWRIGHT_MODULE||'playwright'),engine=process.env.BROWSER_ENGINE||'chromium';
const root=fileURLToPath(new URL('../',import.meta.url)),port=process.env.TEST_PORT||'4201',mount='/operations-automation-portfolio',base=process.env.SITE_URL||'http://127.0.0.1:'+port+mount;
let server,browser;
try{
 if(!process.env.SITE_URL){server=spawn(process.execPath,[fileURLToPath(new URL('./serve.mjs',import.meta.url))],{cwd:root,env:{...process.env,PORT:port,BASE_PATH:mount},stdio:['ignore','pipe','pipe']});await new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',c=>no(Error('Preview exited '+c)));});}
 browser=await pw[engine].launch(engine==='chromium'&&process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{});
 const url=base+'/demos/cmms-lifecycle/';
 const confirm=async(page,selector,cancel=false)=>{await page.locator(selector).click();await page.locator('[data-confirmation]').waitFor({state:'visible'});await page.locator(cancel?'[data-cancel]':'[data-confirm]').click();await page.locator('[data-confirmation]').waitFor({state:'hidden'});};
 const open=async page=>{if(!await page.locator('.cm-evidence').evaluate(n=>n.open))await page.locator('.cm-evidence summary').click();assert.equal(await page.locator('.cm-evidence').evaluate(n=>n.open),true,'Evidence disclosure must open on the first click');await page.locator('[data-sign-state]').waitFor({state:'visible'});};
 for(const width of [320,375,390,768,1440])for(const colorScheme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:844},colorScheme,reducedMotion:'reduce',hasTouch:width<=390}),page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(base))external.push(r.url());});
  await page.addInitScript(()=>{sessionStorage.setItem('cmms-unrelated','preserve');localStorage.setItem('cmms-unrelated','preserve');});
  await page.goto(url);await page.locator('[data-case="routine"]').waitFor();
  assert.equal(await page.locator('[data-canvas-app], [data-guide-start], [data-device-preview], textarea, input, select').count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  const device=page.locator('.sim-device-shell');await device.waitFor();await device.evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));
  const geometry=()=>device.evaluate(e=>{const r=e.getBoundingClientRect(),s=e.querySelector('.sim-device-screen');return {height:r.height,bottom:r.bottom,top:r.top,width:r.width,innerTop:s.scrollTop,innerHeight:s.clientHeight,extent:s.scrollHeight,outer:scrollY,overflow:getComputedStyle(s).overflowY,contain:getComputedStyle(s).overscrollBehaviorY,screenBottom:s.getBoundingClientRect().bottom,bezel:document.elementFromPoint(r.left+r.width/2,r.bottom-5)?.closest('.sim-device-shell')===e}});
  const g=await geometry();assert.ok(Math.abs(g.height-844*.82)<=1);assert.ok(g.width<=Math.min(width,430));assert.equal(g.overflow,'auto');assert.equal(g.contain,'contain');assert.ok(g.extent>g.innerHeight);assert.ok(g.top>=-1&&g.bottom<=845&&g.bezel,'complete frame must be visible');
  const bottoms=await page.locator('[data-step-actions] button').evaluateAll(ns=>ns.map(n=>n.getBoundingClientRect().bottom));
  if(width===390)assert.ok(Math.max(...bottoms)<=g.screenBottom,'opening choices below device viewport: '+bottoms);
  const screen=page.locator('#cmms-device');await screen.evaluate(n=>{n.scrollTop=0;n.focus({preventScroll:true})});await page.keyboard.press('PageDown');await page.waitForFunction(()=>document.querySelector('#cmms-device').scrollTop>20);assert.ok(Math.abs((await geometry()).outer-g.outer)<=1);await screen.evaluate(n=>{n.scrollTop=0});
  console.log('CM_DEVICE '+engine+' '+width+' '+colorScheme+' '+JSON.stringify(g));
  if(width===390&&colorScheme==='light')console.log(JSON.stringify({engine,width,openingChoicesBottom:bottoms}));
  if(process.env.G4B_CAPTURE_DIR&&[390,1440].includes(width)&&colorScheme==='light'){await mkdir(process.env.G4B_CAPTURE_DIR,{recursive:true});await page.screenshot({path:process.env.G4B_CAPTURE_DIR+'/'+engine+'-'+width+'-opening.png'});}
  await confirm(page,'[data-case="routine"]',true);assert.equal(await page.locator('[data-packet-status]').innerText(),'Awaiting plan');
  await page.locator('[data-case="routine"]').click();await page.keyboard.press('Escape');assert.equal(await page.locator('[data-packet-status]').innerText(),'Awaiting plan');
  for(const [caseName,disposition] of [['routine',null],['exception','Corrective work requested'],['exception','Accept with monitoring'],['exception','Returned for rework']]){
   await confirm(page,'[data-action="generate"][data-case="'+caseName+'"]');assert.equal(await page.locator('[data-packet-status]').innerText(),'In progress');
   const id=await page.locator('[data-occurrence-id]').textContent();assert.match(id,/PM-SYN-\d+ · AHU-M-04 Rev 3/);
   assert.equal(await page.locator('[data-step-heading]').evaluate(n=>n===document.activeElement),true);assert.ok(Math.abs((await geometry()).height-g.height)<=1);
   const original=await page.locator('[data-occurrence-id]').innerText();for(const mode of ['tablet','workspace','phone']){await page.locator('[data-cm-mode='+mode+']').click();assert.equal(await screen.getAttribute('data-cm-mode'),mode);assert.equal(await page.locator('[data-occurrence-id]').innerText(),original);assert.equal(await page.locator('[data-packet-status]').innerText(),'In progress');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);}assert.ok(Math.abs((await geometry()).height-g.height)<=1);
   await confirm(page,'[data-action="load"]');assert.match(await page.locator('[data-cm-objective]').innerText(),/signature records accountability, not a repair/);assert.match(await page.locator('[data-decision-evidence]').innerText(),caseName==='routine'?/2\.8 mm\/s/:/5\.8 mm\/s/);
   assert.equal(await page.locator('.cm-review dt').count(),4);assert.match(await page.locator('.cm-review').innerText(),/0\.62 in\. w\.c\./);if(disposition){assert.match(await page.locator('.cm-review').innerText(),/Simulated evidence captured/);assert.match(await page.locator('.cm-review-note').innerText(),/supervisor disposition required/);}await open(page);assert.equal(await page.locator('[data-task-list] article').count(),4);assert.equal(await page.locator('[data-sign-state]').innerText(),'Not signed');const tasks=await page.locator('[data-task-list]').innerText();
   await page.locator('[data-action="sign"]').focus();await page.keyboard.press('Enter');assert.match(await page.locator('[data-confirm-evidence]').innerText(),/4 task results/);await page.keyboard.press('Escape');await page.locator('[data-confirmation]').waitFor({state:'hidden'});assert.equal(await page.locator('[data-sign-state]').innerText(),'Not signed');
   await confirm(page,'[data-action="sign"]');assert.match(await page.locator('[data-cm-objective]').innerText(),/protect the evidence and route unresolved concerns/);assert.match(await page.locator('[data-sign-state]').innerText(),/Signed/);
   await confirm(page,'[data-action="submit"]',true);assert.equal(await page.locator('[data-packet-status]').innerText(),'In progress');
   await page.locator('[data-action="submit"]').click();await page.locator('[data-confirm]').dblclick({delay:10});assert.equal(page.url(),url,'Duplicate confirmation must not navigate away from the maintenance challenge');assert.equal(await page.locator('[data-packet-status]').innerText(),disposition?'Supervisor review':'Completed');assert.equal(await page.locator('[data-confirmation]').evaluate(n=>n.open),false,'Rapid duplicate confirmation opened an unintended next decision');
   if(disposition){assert.match(await page.locator('[data-decision-evidence]').innerText(),/T02: Issue found/);assert.match(await page.locator('[data-decision-evidence]').innerText(),/T03: 5\.8 mm\/s outside/);await confirm(page,'[data-disposition="'+disposition+'"]',true);assert.equal(await page.locator('[data-packet-status]').innerText(),'Supervisor review');
    if(process.env.G4B_CAPTURE_DIR&&[390,1440].includes(width)&&colorScheme==='light'&&disposition==='Corrective work requested'){await page.locator('.cm-evidence summary').click();const rect=await page.locator('.cm-decision').boundingBox();console.log(JSON.stringify({engine,width,reviewPanelHeight:rect.height}));await page.locator('.cm-decision').screenshot({path:process.env.G4B_CAPTURE_DIR+'/'+engine+'-'+width+'-review.png'});await open(page);}
    await confirm(page,'[data-disposition="'+disposition+'"]');assert.equal(await page.locator('[data-packet-status]').innerText(),disposition);}
   assert.equal(await page.locator('[data-step-actions] button').count(),0);assert.match(await page.locator('[data-cm-objective]').innerText(),/Mission complete/);assert.equal(await page.locator('[data-cm-debrief]').isVisible(),true);assert.equal(await page.locator('#cm-debrief-title').evaluate(e=>document.activeElement===e),true,'Final confirmation must focus the business outcome');assert.ok(await page.locator('#cm-debrief-title').evaluate(e=>{const r=e.getBoundingClientRect(),s=e.closest('.sim-device-screen').getBoundingClientRect();return r.top>=Math.max(0,s.top)-1&&r.bottom<=Math.min(innerHeight,s.bottom)+1}),'Outcome heading must be visible without test scrolling');console.log('DECISION_FEEDBACK_PASS '+engine+' '+width+' '+colorScheme+' '+caseName);console.log('CM_OUTCOME_REVEAL_PASS '+engine+' '+width+' '+colorScheme+' '+caseName+' '+(disposition||'routine'));assert.equal(await page.locator('[data-cm-result-checks]').innerText(),'4');assert.equal(await page.locator('[data-cm-result-issues]').innerText(),caseName==='routine'?'0':'2');const outcome=await page.locator('[data-cm-result-copy]').innerText();assert.match(outcome,caseName==='routine'?/does not guarantee future reliability/:disposition==='Corrective work requested'?/repair has not been verified/:disposition==='Accept with monitoring'?/risk elimination has not been verified/:/maintenance concern remains unresolved/);assert.equal(await page.locator('[data-task-list]').innerText(),tasks);assert.match(await page.locator('[data-packet-note]').innerText(),/packet is locked/);
   assert.equal((await page.locator('[data-history]').innerText()).match(/submitted/g)?.length,1);assert.equal(await page.locator('[data-occurrence-id]').textContent(),id);
   assert.deepEqual(await page.evaluate(()=>[sessionStorage.getItem('cmms-unrelated'),localStorage.getItem('cmms-unrelated')]),['preserve','preserve']);
   const before=await page.locator('main').innerText();page.once('dialog',d=>d.dismiss());await page.getByRole('button',{name:'Restart demo',exact:true}).click();assert.equal(await page.locator('main').innerText(),before);
   if(process.env.AXE_CORE_PATH&&[390,1440].includes(width)&&caseName==='routine'){await page.evaluate(await readFile(process.env.AXE_CORE_PATH,'utf8'));const v=await page.evaluate(async()=> (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));assert.deepEqual(v,[]);}
   assert.equal(await page.locator('[data-cm-debrief] a').getAttribute('href'),'../#demo-library');
   // Exercise terminal action duplicate-event protection without changing the
   // real prior double-click test or blocking deliberate keyboard activation.
   const leave=page.locator('[data-cm-debrief] a');
   const stayed=await leave.evaluate(n=>!n.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:2})));
   assert.equal(stayed,true,'Duplicate terminal navigation event must be cancelled');
   assert.equal(page.url(),url);
   const replay=page.locator('[data-cm-compare]');
   assert.equal(await replay.evaluate(n=>!n.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:2}))),true,'Duplicate replay event must be cancelled');
   assert.equal(await page.locator('[data-occurrence-id]').textContent(),id);
   const compare=page.locator('[data-cm-compare]');
   if(caseName==='routine'){page.once('dialog',d=>d.dismiss());await compare.click();assert.equal(await page.locator('[data-packet-status]').innerText(),'Completed');assert.equal(await page.locator('[data-cm-debrief]').isVisible(),true);assert.equal(await page.locator('[data-occurrence-id]').textContent(),id);}
   page.once('dialog',d=>d.accept());if(caseName==='routine')await compare.click();else await page.getByRole('button',{name:'Restart demo',exact:true}).click();assert.equal(await page.locator('[data-packet-status]').innerText(),'Awaiting plan');
   assert.equal(await page.locator('[data-step-actions] button').count(),2);assert.equal(await page.locator('[data-cm-debrief]').isVisible(),false);assert.equal(await page.locator('[data-cm-result-copy]').textContent(),'');
  }
  // A rapid, deliberate next decision must not be mistaken for a repeated confirmation.
  // 375px covers the reproduced WebKit focus-induced outer-page jump.
  // Use the representative compatibility journey unchanged, without pauses or intermediate clicks.
  for(const mode of width===1440?['phone','tablet','workspace']:['phone']){
   await page.reload();await page.locator('[data-case="exception"]').waitFor();
   if(mode!=='phone')await page.locator('[data-cm-mode='+mode+']').click();
   for(const selector of ['[data-case="exception"][data-action="generate"]','[data-action="load"]','[data-action="sign"]','[data-action="submit"]','[data-disposition="Corrective work requested"]']){await page.locator(selector).click();await page.locator('[data-confirm]').click({timeout:5000});}
   assert.equal(await page.locator('[data-packet-status]').innerText(),'Corrective work requested');assert.equal(await page.locator('[data-confirmation]').evaluate(n=>n.open),false);assert.equal(await page.locator('[data-step-actions] button').count(),0);
   console.log('CM_RAPID_PASS '+engine+' '+width+' '+colorScheme+' '+mode);
  }
  await page.reload();await page.locator('[data-case="routine"]').waitFor();assert.equal(await page.locator('[data-packet-status]').innerText(),'Awaiting plan');if(width<=390){await page.locator('[data-case="routine"]').tap();await page.locator('[data-confirm]').tap();assert.equal(await page.locator('[data-packet-status]').innerText(),'In progress');}assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await context.close();
 }
 const missing=await browser.newContext(),p=await missing.newPage();await p.route('**/cmms-lifecycle/demo-data.js',r=>r.abort());await p.goto(url);assert.match(await p.locator('[data-validation]').innerText(),/Scenario source is unavailable/);assert.equal(await p.locator('[data-step-actions] button').count(),0);await missing.close();
 const plain=await browser.newContext({javaScriptEnabled:false}),q=await plain.newPage();await q.goto(url);assert.match(await q.locator('noscript').innerText(),/JavaScript is required/);assert.equal(await q.locator('[data-step-actions] button').count(),0);await plain.close();
 console.log('PASS '+engine+': CMMS routine, all dispositions, confirmation, lock, exact evidence, restart, isolation, responsive and missing-source checks; detailed edit safeguards covered by native model tests.');
}finally{await browser?.close();server?.kill();}
