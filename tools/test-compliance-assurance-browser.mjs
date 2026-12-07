import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFile,mkdir} from 'node:fs/promises';
import {selectBrowser} from './browser-engine.mjs';
const require=createRequire(import.meta.url),selection=selectBrowser(require(process.env.PLAYWRIGHT_MODULE||'playwright')),engine=selection.name;
const root=fileURLToPath(new URL('../',import.meta.url)),port=process.env.TEST_PORT||'4202',mount='/operations-automation-portfolio',base=process.env.SITE_URL||'http://127.0.0.1:'+port+mount,url=base+'/demos/compliance-workflow/';
let server,browser;
try{
 if(!process.env.SITE_URL){server=spawn(process.execPath,[fileURLToPath(new URL('./serve.mjs',import.meta.url))],{cwd:root,env:{...process.env,PORT:port,BASE_PATH:mount},stdio:['ignore','pipe','pipe']});await new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',c=>no(Error('Preview exited '+c)));});}
 browser=await selection.type.launch(selection.options);
 const choose=async(page,q,cancel=false)=>{await page.locator(q).click();await page.locator('[data-confirmation]').waitFor({state:'visible'});await page.locator(cancel?'[data-cancel]':'[data-confirm]').click();await page.locator('[data-confirmation]').waitFor({state:'hidden'});};
 const audit=async page=>{assert.ok(process.env.AXE_CORE_PATH,'AXE_CORE_PATH is required for assurance acceptance');await page.evaluate(await readFile(process.env.AXE_CORE_PATH,'utf8'));const v=await page.evaluate(async()=> (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));assert.deepEqual(v,[]);};
 for(const width of [320,390,768,1440])for(const colorScheme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:844},colorScheme,reducedMotion:'reduce',hasTouch:width<=390}),page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(base))external.push(r.url());});
  await context.addInitScript(()=>{sessionStorage.setItem('assurance-unrelated','preserve');localStorage.setItem('assurance-unrelated','preserve');});
  await page.goto(url+'#compliance-device');await page.locator('[data-case="pass"]').waitFor();assert.equal(await page.locator(':target').getAttribute('id'),'compliance-device');assert.equal(await page.locator('input,textarea,select,[data-canvas-app],[data-device-preview],[data-guide-start]').count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  const bottoms=await page.locator('[data-step-actions] button').evaluateAll(ns=>ns.map(n=>n.getBoundingClientRect().bottom));if(width===390)assert.ok(Math.max(...bottoms)<=844,'Opening choices below viewport: '+bottoms);if(width===390&&colorScheme==='light')console.log(JSON.stringify({engine,width,openingChoicesBottom:bottoms}));
  if(process.env.G4B_CAPTURE_DIR&&engine==='chromium'&&[390,1440].includes(width)&&colorScheme==='light'){await mkdir(process.env.G4B_CAPTURE_DIR,{recursive:true});await page.screenshot({path:process.env.G4B_CAPTURE_DIR+'/'+width+'-opening.png'});}
  assert.equal(await page.locator('[data-progress] li').count(),4);assert.equal(await page.locator('[data-progress] button,[data-progress] a,[data-progress] input').count(),0);
  await page.locator('[data-progress] li').last().click();assert.equal(await page.locator('[data-occurrence-status]').innerText(),'Not generated');
  await choose(page,'[data-case="pass"]',true);assert.equal(await page.locator('[data-occurrence-status]').innerText(),'Not generated');
  await page.locator('[data-case="pass"]').focus();await page.keyboard.press('Enter');await page.keyboard.press('Escape');await page.locator('[data-confirmation]').waitFor({state:'hidden'});assert.equal(await page.locator('[data-case="pass"]').evaluate(n=>n===document.activeElement),true);
  let previousId=null;
  for(const c of ['pass','exception']){
   await choose(page,'[data-case="'+c+'"]');assert.equal(await page.locator('[data-occurrence-status]').innerText(),'Scheduled');assert.match(await page.locator('[data-validation]').innerText(),/Occurrence QA-OCC-\d+ generated from the master/);assert.equal(await page.locator('[data-step-heading]').evaluate(n=>n===document.activeElement),true);
   const id=(await page.locator('[data-facts]').innerText()).match(/QA-OCC-\d+/)[0];assert.notEqual(id,previousId);previousId=id;
   await choose(page,'[data-action="assign"]');assert.equal(await page.locator('[data-occurrence-status]').innerText(),'In progress');assert.equal(await page.locator('[data-validation]').innerText(),'Accountable owner recorded: Quality Assurance.');assert.match(await page.locator('[data-comparison]').innerText(),/not yet recorded/);
   await choose(page,'[data-action="review"]',true);assert.match(await page.locator('[data-comparison]').innerText(),/not yet recorded/);
   await choose(page,'[data-action="review"]');assert.match(await page.locator('[data-validation]').innerText(),/reviewed; lifecycle decision still pending/);assert.match(await page.locator('[data-comparison]').innerText(),/Review recorded/);assert.equal(await page.locator('.qa-reading').count(),2);
   assert.match(await page.locator('[data-reference="100"]').innerText(),/\+2 Pa error/);assert.match(await page.locator('[data-reference="350"]').innerText(),c==='pass'?/-3 Pa error/:/\+12 Pa error/);
   const outcome=c==='pass'?'Complete':'Exception open';assert.equal(await page.locator('[data-outcome]').count(),1);assert.equal(await page.locator('[data-outcome]').getAttribute('data-outcome'),outcome);
   if(c==='exception'){assert.match(await page.locator('.qa-summary').innerText(),/closure blocked/);assert.equal(await page.locator('[data-outcome="Complete"]').count(),0);}
   if(width===390||width===1440){assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);await audit(page);}
   if(process.env.G4B_CAPTURE_DIR&&engine==='chromium'&&[390,1440].includes(width)&&colorScheme==='light'&&c==='exception'){const rect=await page.locator('.qa-decision').boundingBox();console.log(JSON.stringify({engine,width,reviewPanelHeight:rect.height}));await page.locator('.qa-decision').screenshot({path:process.env.G4B_CAPTURE_DIR+'/'+width+'-review.png'});}
   await choose(page,'[data-action="submit"]',true);assert.equal(await page.locator('[data-occurrence-status]').innerText(),'In progress');await page.locator('[data-action="submit"]').click();await page.locator('[data-confirm]').dblclick({delay:10});assert.equal(await page.locator('[data-occurrence-status]').innerText(),outcome);assert.equal(await page.locator('[data-validation]').innerText(),c==='pass'?'Occurrence completed and locked.':'Exception recorded and locked; the obligation remains unresolved.');assert.equal(await page.locator('[data-confirmation]').evaluate(n=>n.open),false);assert.equal(await page.locator('[data-step-actions] button').count(),0);
   await page.locator('.qa-evidence summary').click();assert.equal(await page.locator('[data-history] article').count(),2);assert.match(await page.locator('[data-record-summary]').innerText(),new RegExp(id));assert.equal(await page.locator('[data-events] li').filter({hasText:'submitted'}).count(),1);assert.match(await page.locator('[data-follow-up]').innerText(),c==='pass'?/No follow-up required/:/Open · Owner Quality Assurance.*no notification sent/);
   const before=await page.locator('main').innerText();page.once('dialog',d=>d.dismiss());await page.getByRole('button',{name:'Restart demo',exact:true}).click();assert.equal(await page.locator('main').innerText(),before);
   page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Restart demo',exact:true}).click();assert.equal(await page.locator('[data-occurrence-status]').innerText(),'Not generated');assert.equal(await page.locator('[data-history] article').count(),2);assert.equal(await page.locator('[data-events] li').count(),0);if(await page.locator('.qa-evidence').evaluate(n=>n.open))await page.locator('.qa-evidence summary').click();
  }
  await page.reload();await page.locator('[data-case="pass"]').waitFor();assert.equal(await page.locator('[data-occurrence-status]').innerText(),'Not generated');
  if(width<=390){await page.locator('[data-case="exception"]').tap();await page.locator('[data-confirm]').tap();assert.equal(await page.locator('[data-occurrence-status]').innerText(),'Scheduled');}
  assert.deepEqual(await page.evaluate(()=>[sessionStorage.getItem('assurance-unrelated'),localStorage.getItem('assurance-unrelated')]),['preserve','preserve']);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await context.close();
 }
 const missing=await browser.newContext(),p=await missing.newPage();await p.route('**/independent-fixture.js?*',r=>r.abort());await p.goto(url);assert.match(await p.locator('[data-validation]').innerText(),/Scenario source is unavailable/);assert.equal(await p.locator('[data-step-actions] button').count(),0);await missing.close();
 const plain=await browser.newContext({javaScriptEnabled:false}),q=await plain.newPage();await q.goto(url);assert.match(await q.locator('noscript').innerText(),/JavaScript is required/);assert.equal(await q.locator('[data-step-actions] button').count(),0);await plain.close();
 console.log('PASS '+engine+': independent assurance workflow; exact comparison, controlled ownership, confirmation, locked outcomes, restart, archive, isolation, responsive, accessibility and missing-source checks.');
}finally{await browser?.close();server?.kill();}
