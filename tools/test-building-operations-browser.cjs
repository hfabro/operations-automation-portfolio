const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');const engine=process.env.BROWSER_ENGINE||'chromium';const port=process.env.TEST_PORT||'4327';const base='http://127.0.0.1:'+port;let browser,server;
(async()=>{server=spawn(process.execPath,[path.join(__dirname,'serve.mjs')],{env:{...process.env,PORT:port}});await once(server.stdout,'data');browser=await pw[engine].launch(engine==='chromium'&&process.platform==='win32'?{channel:'msedge'}:{});
 const metrics=async page=>Promise.all(['active','priority','work'].map(n=>page.locator('[data-kpi-'+n+']').innerText().then(Number)));
 const openEvidence=async page=>{const d=page.locator('.bo-evidence');if(!await d.evaluate(n=>n.open))await d.locator('summary').first().click();};
 async function decide(page,action,cancel=false){await page.locator('[data-action="'+action+'"]').click();await page.locator('[data-confirmation]').waitFor({state:'visible'});await page.locator(cancel?'[data-cancel]':'[data-confirm]').click();}
 for(const width of [320,390,768,1440])for(const colorScheme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:844},colorScheme,reducedMotion:'reduce',hasTouch:width<=390}),page=await context.newPage(),errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(base))external.push(r.url())});
  await page.addInitScript(()=>{sessionStorage.setItem('g4a-unrelated','preserve');localStorage.setItem('g4a-unrelated','preserve')});
  await page.goto(base+'/demos/building-operations/');await page.locator('[data-step-actions] button').first().waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  assert.equal(await page.locator('[data-canvas-app], [data-guide-start], [data-submit-report], textarea, input[type=file]').count(),0);
  const opening=await page.locator('[data-step-actions] button').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().bottom));if(Math.max(...opening)>844&&process.env.G4A_CAPTURE_DIR){await fs.mkdir(process.env.G4A_CAPTURE_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.G4A_CAPTURE_DIR,'opening-diagnostic.png'),fullPage:true});console.log(JSON.stringify({opening,width}));}assert.ok(Math.max(...opening)<=844,'opening choices in viewport');
  const exposed=await page.locator('main button, main select, main summary, main a').evaluateAll(nodes=>nodes.filter(n=>{for(let p=n.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS'&&!p.open&&n!==p.querySelector(':scope > summary'))return false;return n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden'}).length);
  if(width===390&&colorScheme==='light')console.log(JSON.stringify({engine,width,openingChoicesBottom:opening,exposedControls:exposed}));
  for(const [id,label,oracle] of [['OPS-1042','Review Building · AHU-02',[[4,2,1],[4,2,2],[3,1,1]]],['MCH-221','Machine · PKG-04-SL',[[3,1,1],[3,1,2],[2,0,1]]]]){
   if(id==='OPS-1042'){const start=page.getByRole('button',{name:label,exact:true});if(width===320){await start.focus();await page.keyboard.press('Enter')}else if(width===390)await start.tap();else await start.click();}else{await openEvidence(page);await page.locator('[data-case-switch]').getByRole('button',{name:label,exact:true}).click();}
   assert.match(await page.locator('[data-case-facts]').innerText(),new RegExp(id));assert.deepEqual(await metrics(page),oracle[0]);
   if(process.env.G4A_CAPTURE_DIR&&colorScheme==='light'&&[390,1440].includes(width)){
    await fs.mkdir(process.env.G4A_CAPTURE_DIR,{recursive:true});await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:path.join(process.env.G4A_CAPTURE_DIR,engine+'-'+id+'-'+width+'-active.png')});
   }

   assert.equal(await page.locator('[data-markers] [aria-current=true]').getAttribute('data-select'),id);
   // The management-first experience deliberately leaves the optional legacy visual closed.
   assert.equal(await page.locator('.bo-legacy-inspection').evaluate(n=>n.open),false,'optional inspection remains collapsed during management decisions');
   assert.equal(await page.locator('[data-board-case]').innerText(),'Case '+id,'selected management record matches the decision');
   assert.equal(await page.locator('[data-board-state]').innerText(),'Open','management record state is visible');
   assert.equal(await page.locator('[data-oversight],.bo-oversight').first().isVisible(),true);
   const otherQueue=await page.locator('[data-queue] [data-select]').evaluateAll((nodes,id)=>nodes.filter(n=>n.dataset.select!==id).map(n=>({id:n.dataset.select,text:n.textContent})),id);

   await decide(page,'acknowledge',true);assert.match(await page.locator('[data-case-facts]').innerText(),/Open$/);
   await page.locator('[data-action="acknowledge"]').click();await page.keyboard.press('Escape');assert.match(await page.locator('[data-case-facts]').innerText(),/Open$/);
   await decide(page,'acknowledge');assert.deepEqual(await metrics(page),oracle[0]);
   assert.equal(await page.locator('[data-step-heading]').evaluate(n=>n===document.activeElement),true);
   await decide(page,'work');assert.deepEqual(await metrics(page),oracle[1]);
   await page.locator('[data-action="resolve"]').click();assert.match(await page.locator('[data-confirm-copy]').innerText(),/Modeled follow-up reviewed; synthetic condition closure accepted/);
   await page.locator('[data-confirm]').dblclick({delay:10});assert.deepEqual(await metrics(page),oracle[2]);assert.equal(await page.locator('[data-step-actions] button').count(),0);
   assert.match(await page.locator('[data-guided-note]').innerText(),/Modeled follow-up/);
   await openEvidence(page);const history=await page.locator('[data-history]').innerText();assert.equal(history,'Acknowledged → Work requested → Resolved');
   assert.deepEqual(await page.locator('[data-queue] [data-select]').evaluateAll((nodes,id)=>nodes.filter(n=>n.dataset.select!==id).map(n=>({id:n.dataset.select,text:n.textContent})),id),otherQueue,'unrelated queue records retain displayed identity, owner, status and condition');
   await page.locator('[data-status-filter]').selectOption('all');await page.locator('[data-queue] [data-select="'+id+'"]').click();
   assert.match(await page.locator('[data-detail-note]').innerText(),/synthetic condition closure accepted/);assert.equal(await page.locator('[data-action]').count(),0,'resolved history is read only');

   page.once('dialog',d=>d.dismiss());await page.getByRole('button',{name:'Restart demo',exact:true}).click();assert.equal(await page.locator('[data-history]').innerText(),history);
   if(width===390&&colorScheme==='light'&&process.env.G4A_CAPTURE_DIR){await fs.mkdir(process.env.G4A_CAPTURE_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.G4A_CAPTURE_DIR,engine+'-'+id+'-resolved.png')});}
   page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Restart demo',exact:true}).click();assert.deepEqual(await metrics(page),oracle[0]);
  }
  // UI F-05: empty Building/Quality, exact return, read-only other record and stale preview.
  await openEvidence(page);await page.locator('[data-case-switch]').getByRole('button',{name:'Building · AHU-02',exact:true}).click();
  await page.locator('[data-type-filter]').selectOption('Quality');assert.match(await page.locator('[data-queue]').innerText(),/No records match/);assert.equal(await page.locator('[data-detail-id]').innerText(),'No eligible record selected');assert.equal(await page.locator('[data-action]').count(),0);
  await page.getByRole('button',{name:'Return to guided case',exact:true}).click();assert.deepEqual(await metrics(page),[4,2,1]);
  await page.locator('[data-queue] [data-select="OPS-1039"]').click();assert.equal(await page.locator('[data-action]').count(),0);assert.match(await page.locator('[data-detail-id]').innerText(),/OPS-1039/);
  await page.getByRole('button',{name:'Return to guided case',exact:true}).click();await page.locator('[data-action="acknowledge"]').click();
  await page.locator('[data-view-filter]').evaluate(n=>{n.value='machine';n.dispatchEvent(new Event('change',{bubbles:true}))});
  await page.locator('[data-confirm]').click();assert.match(await page.locator('[data-confirm-message]').innerText(),/Decision held[\s\S]*changed/);await page.locator('[data-cancel]').click();
  await page.getByRole('button',{name:'Return to guided case',exact:true}).click();assert.match(await page.locator('[data-case-facts]').innerText(),/Open$/);
  if(process.env.AXE_CORE_PATH&&width===390&&colorScheme==='light'){await page.evaluate(await fs.readFile(process.env.AXE_CORE_PATH,'utf8'));const violations=await page.evaluate(async()=> (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));assert.deepEqual(violations,[]);}
  assert.deepEqual(await page.evaluate(()=>[sessionStorage.getItem('g4a-unrelated'),localStorage.getItem('g4a-unrelated')]),['preserve','preserve']);
  await page.reload();assert.equal(await page.locator('[data-step-actions] button').count(),2,'reload resets in-memory cases');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await context.close();
 }
 const missing=await browser.newContext(),missingPage=await missing.newPage();
 await missingPage.route('**/building-operations/demo-data.js',route=>route.abort());await missingPage.goto(base+'/demos/building-operations/');
 assert.match(await missingPage.locator('[data-action-message]').innerText(),/Scenario source is unavailable/);assert.equal(await missingPage.locator('[data-step-actions] button').count(),0);await missing.close();
 console.log(engine+': both guided cases, independent metrics, F-05, cancellation, duplicate, stale, restart, keyboard, responsive and isolation passed.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.kill()});
