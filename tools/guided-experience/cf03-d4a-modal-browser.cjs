'use strict';
// Real public views and native decisions. The sole synthetic event reproduces
// a queued close notification from the preceding receipt, not a command.
const assert=require('node:assert/strict'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events'),{randomInt}=require('node:crypto');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright'),engine=process.env.BROWSER_ENGINE||'chromium',root=path.resolve(__dirname,'../..'),port=randomInt(8001,8199),mount='/operations-automation-portfolio',base='http://127.0.0.1:'+port+mount+'/';
const {exercise}=require('./cf02-memory.test.cjs');
const {mountScopedFixture}=require('./cf02-scoped-fixture.cjs');
const S=require('../bi-prototype/preview/aster-hall-service.js');
const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
let browser;
const ready=(page,id)=>page.waitForFunction(id=>history.state?.factoryRoute===id&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'),id);
const rev=async page=>Number((await page.locator('#hall-status').textContent()).match(/Journal revision (\d+)\./)?.[1]);
const exact=async(page,n)=>assert.equal(await rev(page),n,'exact native revision');
const open=async page=>assert.equal(await page.locator('#hall-preview').evaluate(e=>e.open),true);
const closed=async page=>assert.equal(await page.locator('#hall-preview').evaluate(e=>e.open),false);
const current=async page=>{await page.waitForFunction(()=>document.querySelector('#mode-label')?.textContent==='Guided evidence'&&!document.querySelector('#exec-app')?.hasAttribute('aria-busy'));await page.locator('#capture').click();await page.waitForFunction(()=>document.querySelector('#mode-label')?.textContent==='Captured session evidence'&&!document.querySelector('#exec-app')?.hasAttribute('aria-busy'));if(!await page.locator('#evidence-pack').evaluate(e=>e.open))await page.locator('#evidence-pack > summary').click();await page.waitForFunction(()=>document.querySelector('#evidence-pack-json')?.textContent.trim().length>0);return JSON.parse(await page.locator('#evidence-pack-json').textContent());};
async function deterministic(oracle){
 const page=await browser.newPage({viewport:{width:768,height:900},colorScheme:'dark',reducedMotion:'reduce'});
 try{
  const raw=oracle.release[3].raw;
  assert.equal(S.restore(raw).revision,4);
  await mountScopedFixture(page,base,base+'business-intelligence/aster-hall-service.html','hall',S.storageKey,{raw});
  await exact(page,4);
  await page.locator('[data-action="invoice"]').press('Enter');await open(page);
  const before=await page.evaluate(()=>({focus:document.activeElement?.id,context:document.querySelector('#hall-preview-context').textContent,evidence:document.querySelector('#hall-preview-evidence').textContent,raw:window.__cf02ScopedFixture.read()}));
  assert.equal(before.focus,'hall-confirm');assert.equal(before.raw,raw);assert.match(before.context,/expected journal revision 4/);
  await page.locator('#hall-preview').evaluate(d=>d.dispatchEvent(new Event('close')));
  await open(page);await exact(page,4);
  const after=await page.evaluate(()=>({focus:document.activeElement?.id,context:document.querySelector('#hall-preview-context').textContent,evidence:document.querySelector('#hall-preview-evidence').textContent,raw:window.__cf02ScopedFixture.read()}));
  await page.locator('#hall-confirm').press('Enter');
  const observed=await rev(page),stillOpen=await page.locator('#hall-preview').evaluate(e=>e.open);
  if(observed!==5||stillOpen)throw Error('D4A_STALE_CLOSE_REGRESSION expected revision 5 and closed dialog; actual revision '+observed+' open='+stillOpen);
  assert.deepEqual(after,before,'queued close preserves preview, focus and raw journal');
  assert.equal(await page.evaluate(()=>window.__cf02ScopedFixture.read()),oracle.release[4].raw,'exact native invoice checkpoint');
  console.log('D4A_DETERMINISTIC_PASS '+JSON.stringify({engine,revisionBefore:4,revisionAfter:5,rawParity:true,focusPreserved:true}));
 }finally{await page.close();}
}
async function journey(width,theme,touch,oracle){
 const page=await browser.newPage({viewport:{width,height:width<500?844:900},colorScheme:theme,hasTouch:touch,reducedMotion:'reduce',acceptDownloads:false});
 const errors=[],transfers=[];page.on('pageerror',e=>errors.push(e.message));page.on('download',()=>transfers.push('download'));page.on('filechooser',()=>transfers.push('filechooser'));
 const $=s=>page.locator(s),activate=l=>touch?l.tap():l.press('Enter'),action=a=>$('[data-action="'+a+'"]');
 const begin=async a=>{await activate(action(a));await open(page);};
 const commit=async n=>{await activate($('#hall-confirm'));await closed(page);await exact(page,n);};
 try{
  await page.goto(base+'enterprise/');await ready(page,'overview');await activate($('.enterprise-opening-actions a').first());await ready(page,'hall');
  // Actual native programmatic dismissal (not a fabricated close event).
  await begin('release');await exact(page,0);
  await page.evaluate(()=>{const d=document.querySelector('#hall-preview');return new Promise(resolve=>{d.addEventListener('close',()=>resolve(),{once:true});d.close();});});
  await closed(page);await exact(page,0);assert.equal(await page.evaluate(()=>document.activeElement?.dataset.action),'release');
  // Escape exercises the cancel path. Then rapid native button cancel/reopen,
  // without waiting for a prior close notification or delaying confirmation.
  await begin('release');await page.keyboard.press('Escape');await closed(page);await exact(page,0);
  await begin('release');await activate($('#hall-cancel'));await closed(page);await exact(page,0);assert.equal(await page.evaluate(()=>document.activeElement?.dataset.action),'release');
  await begin('release');await commit(1);
  await begin('stage');await commit(2);
  await begin('approve');await commit(3);
  await begin('receive-first');await commit(4);
  await begin('invoice');await exact(page,4);
  const before=await page.evaluate(()=>{const d=document.querySelector('#hall-preview');return {open:d.open,focus:document.activeElement?.id,preview:document.querySelector('#hall-preview-evidence').textContent,context:document.querySelector('#hall-preview-context').textContent};});
  assert.equal(before.focus,'hall-confirm');assert.match(before.context,/expected journal revision 4/);assert.match(before.preview,/Held[\s\S]*480\.00/);
  const after=await page.evaluate(()=>{const d=document.querySelector('#hall-preview');d.dispatchEvent(new Event('close'));return {open:d.open,focus:document.activeElement?.id,preview:document.querySelector('#hall-preview-evidence').textContent,context:document.querySelector('#hall-preview-context').textContent};});
  assert.deepEqual(after,before,'queued previous close must preserve current preview and focus');
  await exact(page,4);
  await activate($('#hall-confirm'));
  const observed=await rev(page),stillOpen=await $('#hall-preview').evaluate(e=>e.open);
  if(observed!==5||stillOpen)throw Error('D4A_STALE_CLOSE_REGRESSION expected revision 5 and closed dialog; actual revision '+observed+' open='+stillOpen);
  assert.match(await $('#hall-hold').textContent(),/Held/i);
  for(const [index,step] of oracle.release.entries())if(index>=5){await begin(step.action);await commit(index+1);}
  await exact(page,oracle.release.length);
  await activate(page.getByRole('link',{name:'Review executive evidence',exact:true}));await ready(page,'executive');const pack=await current(page);
  assert.equal(pack.ca01.financial.paid,48000);assert.equal(pack.ca01.verification,1);assert.equal(pack.evidenceFingerprint.value,'50b58747ec2743babb23e634caddecdd3528d0a58ad127520a83f5f7de616de2');
  await activate(page.getByRole('link',{name:'Inspect native CA-01 evidence',exact:true}));await ready(page,'hall');
  await activate($('#hall-reset'));await open(page);await activate($('#hall-cancel'));await closed(page);await exact(page,oracle.release.length);
  await activate($('#hall-reset'));await open(page);assert.equal(await $('#hall-confirm').textContent(),'Restart CA-01');await activate($('#hall-confirm'));await ready(page,'hall');assert.equal(await $('#hall-status').textContent(),'Only this CA-01 case was restarted.');await closed(page);
  await begin('monitor');assert.match(await $('#hall-preview-context').textContent(),/expected journal revision 0/);await commit(1);await activate(page.getByRole('link',{name:'Review executive evidence',exact:true}));await ready(page,'executive');const monitor=await current(page);
  assert.equal(monitor.ca01.financial.paid,0);assert.equal(monitor.ca01.verification,0);assert.equal(monitor.evidenceFingerprint.value,'62579457921bbd518e8352fd46ae9f9bc4e70df9130f31ce5f4bf24984d07def');
  assert.deepEqual(errors,[]);assert.deepEqual(transfers,[]);
  console.log('D4A_MODAL_PASS '+JSON.stringify({engine,width,theme,touch,revisionBefore:4,revisionAfter:5,releaseRevision:oracle.release.length,paid:pack.ca01.financial.paid,verified:pack.ca01.verification,releaseFingerprint:pack.evidenceFingerprint.value,monitorFingerprint:monitor.evidenceFingerprint.value,dismissal:true,escape:true,cancel:true,restart:true}));
 }finally{await page.close();}
}
async function teardown(){
 const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(base+'enterprise/');await ready(page,'overview');await page.locator('.enterprise-opening-actions a').first().click();await ready(page,'hall');
  await page.locator('[data-action="release"]').press('Enter');await open(page);await exact(page,0);
  // Actual browser history traversal unmounts a pending native confirmation.
  await page.goBack();await ready(page,'overview');assert.equal(await page.locator('#hall-preview').count(),0);
  await page.locator('.enterprise-opening-actions a').first().click();await ready(page,'hall');await exact(page,0);await closed(page);
  await page.locator('[data-action="monitor"]').press('Enter');await open(page);await page.locator('#hall-confirm').press('Enter');await closed(page);await exact(page,1);
  assert.deepEqual(errors,[]);console.log('D4A_TEARDOWN_PASS '+JSON.stringify({engine,uncommittedPreviewDiscarded:true,remountRevision:0,confirmedRevision:1}));
 }finally{await page.close();}
}
(async()=>{try{
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([c])=>{throw Error('Server exited '+c);})]);browser=await pw[engine].launch();const oracle=await exercise();
 await deterministic(oracle);await journey(768,'dark',false,oracle);await journey(390,'light',true,oracle);await teardown();
 }finally{if(browser)await browser.close();server.kill();}})().catch(e=>{console.error(e);process.exitCode=1;});
