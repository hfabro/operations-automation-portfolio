import factoryBootstrapPath from './factory-bootstrap-path.cjs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {selectBrowser} from './browser-engine.mjs';
const require=createRequire(import.meta.url),selection=selectBrowser(require(process.env.PLAYWRIGHT_MODULE||'playwright'));
const J=require('./bi-prototype/preview/journey-rules.js');
const root=fileURLToPath(new URL('../',import.meta.url)),port=process.env.TEST_PORT||'4696',url=`http://127.0.0.1:${port}/operations-automation-portfolio/business-intelligence/connected-journey.html`,key='portfolio-phase2-connected-v1',output=resolve(root,'tmp/bi-purchasing-recovery',selection.name);
const report={passed:false,engine:selection.name,checks:[],layouts:[],errors:[],transfers:[],policyViolations:[],toolPolicyViolations:[]},check=name=>report.checks.push(name);
const axe=await readFile(process.env.AXE_CORE_PATH||require.resolve('axe-core/axe.min.js'),'utf8');
let browser,server,context,page;
const keys=[key,'portfolio-phase2-machines-v1','portfolio-phase2-work-v1'];
const M=require('./bi-prototype/preview/machine-rules.js'),W=require('./bi-prototype/preview/work-rules.js'),S=require('./bi-prototype/preview/work-scenarios.js');
const sentinel=keys.map(k=>'legacy:'+k);
const stagePayload={requestId:'RECOVERY-REQUEST',itemId:'ITEM-FILTER',purposeId:'WORK-FILTER',quantity:1};
const first=J.dispatch(J.create(),{id:'stage:'+stagePayload.requestId,type:'stage',actor:'Requester',payload:stagePayload,expectedRevision:0});
const raw=J.serialize(first),changedPayload=JSON.parse(raw);
changedPayload.commands[0].payload.quantity+=1;
const changed=JSON.stringify(changedPayload);
const boundary=raw.padEnd(1048576,' '),oversized=boundary+' ';
assert.equal(boundary.length,1048576);assert.equal(oversized.length,1048577);
assert.deepEqual(J.restore(boundary),first);
assert.throws(()=>J.restore(oversized),/Checkpoint exceeds 1 MiB/);
assert.equal(J.restore(changed).revision,first.revision);
assert.notDeepEqual(J.restore(changed).requests,first.requests);
const noTransfer=async()=>assert.equal(await page.locator('#journey-download,#journey-saved-download,#journey-restore,#invoice-trail-download,input[type=file],a[download]').count(),0);
async function visibleRevision(revision){assert.match(await page.locator('#journal-revision').innerText(),new RegExp('Journal revision '+revision+' ·'));assert.equal(await page.locator('#journey-audit li').count(),revision);await noTransfer();}
async function audit(){await page.evaluate(axe);assert.deepEqual(await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))),[]);}
async function createPage(init){await context?.close();context=await browser.newContext({acceptDownloads:false});if(init)await context.addInitScript(init);page=await context.newPage();page.on('pageerror',error=>report.errors.push(error.message));for(const event of ['filechooser','download'])page.on(event,()=>report.transfers.push(event));await page.exposeFunction('recordPurchasingPolicy',item=>{if(selection.name==='webkit'&&item.phase==='screenshot'&&item.directive==='style-src-elem'&&item.blocked==='inline'&&!item.source)report.toolPolicyViolations.push(item);else report.policyViolations.push(item);});await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',event=>window.recordPurchasingPolicy({directive:event.violatedDirective,blocked:event.blockedURI,source:event.sourceFile,phase:window.__purchasingPhase||'runtime'})));}
async function ready(target=page,id='purchasing'){await target.waitForFunction(id=>history.state?.factoryRoute===id&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'),id);}
async function confirm(selector,pattern,accepted=true){let actual;await Promise.all([page.waitForEvent('dialog').then(async d=>{actual={type:d.type(),message:d.message()};if(accepted&&actual.type==='confirm'&&pattern.test(actual.message))await d.accept();else await d.dismiss();}),page.locator(selector).click()]);assert.equal(actual.type,'confirm');assert.match(actual.message,pattern);}
async function fillRequest(id=stagePayload.requestId){await page.selectOption('#journey-role','Requester');await page.fill('#journey-request-id',id);await page.selectOption('#journey-item',stagePayload.itemId);await page.selectOption('#journey-purpose',stagePayload.purposeId);await page.fill('#journey-quantity','1');}
async function openReal(denied=false){
 await createPage();await context.addInitScript(({keys,sentinel,denied})=>{
  const get=Storage.prototype.getItem,set=Storage.prototype.setItem;
  for(const store of [localStorage,sessionStorage])keys.forEach((k,i)=>{if(get.call(store,k)===null)set.call(store,k,sentinel[i]);});
  window.__recoverySentinels=()=>[localStorage,sessionStorage].map(store=>keys.map(k=>get.call(store,k)));
  if(denied)for(const method of ['getItem','setItem','removeItem'])Storage.prototype[method]=()=>{throw new DOMException('Unavailable','SecurityError');};
 },{keys,sentinel,denied});
 await page.goto(url);await ready();await noTransfer();
}
const sentinels=async()=>assert.deepEqual(await page.evaluate(()=>window.__recoverySentinels()),[sentinel,sentinel]);
const status=()=>page.locator('#journey-status').innerText();
// The fault fixture intercepts only the test page's bootstrap request. The real public
// application never receives these injected bytes or an inspection API. Controller,
// replay validators and native document forms are the maintained implementation.
async function openFixture(value=null,dependencies=[null,null]){
 await createPage();
 const project=new URL('../',url).href,script=project+factoryBootstrapPath;
 const body=[
 "const foundation=(await import('./factory-views/executive.js')).default,view=(await import('./factory-views/purchasing.js')).default;",
 "for(const ref of new Set([...foundation.scripts,...view.scripts])){const el=document.createElement('script');el.src=new URL('../'+ref,import.meta.url).href;el.async=false;await new Promise((yes,no)=>{el.onload=yes;el.onerror=no;document.head.append(el);});}",
 "const {mountJourney}=await import('../business-intelligence/connected-journey-controller.js');",
 "const {mountDocuments}=await import('../business-intelligence/connected-documents.js');",
 "const {mountInvoiceTrail}=await import('../business-intelligence/invoice-trail.js');",
 "const keys="+JSON.stringify(keys)+",initial="+JSON.stringify([value,...dependencies])+";",
 "const values=new Map(keys.map((k,i)=>[k,initial[i]])),validators=[Journey.restore,Machines.restore,WorkExecution.restore];",
 "let readDenied=false,writeDenied=false,journey,docs,trail;",
 "const root=document.getElementById('main'),markup=root.innerHTML;",
 "const read=k=>{if(!values.has(k))throw Error('Unregistered fixture source');if(readDenied&&k===keys[0])throw new DOMException('Unavailable','SecurityError');return values.get(k);};",
 "const storage=Object.freeze({getItem:read});",
 "function batch(expected,next){for(const [k,v] of Object.entries(expected))if(read(k)!==v)throw Error('Stale memory source: '+k);for(const [k,v] of Object.entries(next)){if(!Object.hasOwn(expected,k))throw Error('Missing expected source');if(v!==null)validators[keys.indexOf(k)](v);}if(Object.keys(next).length&&writeDenied)throw new DOMException('Full','QuotaExceededError');for(const [k,v] of Object.entries(next))values.set(k,v);}",
 "function mount(){journey=mountJourney(root,{native:globalThis,storage,batch,confirmChange:m=>window.confirm(m),reload:()=>{throw Error('Unexpected document reload');},resetCase(raw){batch({[keys[0]]:raw},{[keys[0]]:null});trail.dispose();docs.dispose();journey.dispose();root.innerHTML=markup;mount();}});docs=mountDocuments(root,{native:globalThis,ui:journey.ui,confirmChange:m=>window.confirm(m),volatile:true});trail=mountInvoiceTrail(root,{native:globalThis,ui:journey.ui,storage});}",
 "mount();window.__cf02RecoveryFixture=Object.freeze({snapshot:()=>keys.map(k=>values.get(k)),state:()=>Journey.serialize(journey.ui.getState()),replace:v=>values.set(keys[0],v),denyRead:()=>{readDenied=true;},denyWrite:()=>{writeDenied=true;},act:()=>journey.ui.act('stage',{},'blocked'),example:()=>journey.ui.replace(SimulationExamples.multiLine())});"
 ].join('\n');
 let intercepted=0;await page.route(script,route=>{assert.equal(route.request().frame().url(),url);intercepted++;return route.fulfill({status:200,contentType:'text/javascript',body});});
 await page.goto(url);await page.waitForFunction(()=>!!window.__cf02RecoveryFixture);assert.equal(intercepted,1);await page.unroute(script);await noTransfer();
}
const snapshot=()=>page.evaluate(()=>window.__cf02RecoveryFixture.snapshot());
const stored=async()=>(await snapshot())[0];
const state=()=>page.evaluate(()=>window.__cf02RecoveryFixture.state());
const change=raw=>page.evaluate(raw=>window.__cf02RecoveryFixture.replace(raw),raw);
const duringConfirm=raw=>page.evaluate(raw=>{window.confirmInvoked=false;window.confirm=()=>{window.confirmInvoked=true;window.__cf02RecoveryFixture.replace(raw);return true;};},raw);
try{
 await mkdir(output,{recursive:true});server=spawn(process.execPath,[resolve(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:port,BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','pipe']});await new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',code=>no(Error('Preview exited '+code)));});browser=await selection.type.launch(selection.options);
 // Original absent-source and memory-only oracles now apply to actual volatile entry,
 // including when browser persistence APIs are inaccessible.
 for(const denied of [false,true]){
  await openReal(denied);await visibleRevision(0);await fillRequest();
  await confirm('#journey-stage',/^Confirm this purchasing action\? /,false);await visibleRevision(0);
  await confirm('#journey-stage',/^Confirm this purchasing action\? /);await visibleRevision(1);
  assert.equal(await page.locator('#journey-request-select').inputValue(),stagePayload.requestId);await sentinels();
  const oldAudit=await page.locator('#journey-audit').textContent();
  await page.locator('#journey-reload').click();await visibleRevision(1);assert.equal(await page.locator('#journey-audit').textContent(),oldAudit);
  const reportLink=page.locator('.bi-story-start');assert.match(await reportLink.evaluate(a=>a.href),/business-report\.html\?source=current&measure=paid$/);
  await reportLink.click();await ready(page,'report');assert.match(await page.locator('#report-source').innerText(),/journal revision 1/);
  await page.locator('#report-workflow').click();await ready();await visibleRevision(1);assert.equal(await page.locator('#journey-audit').textContent(),oldAudit);await sentinels();
  const tab=await context.newPage();await tab.goto(url);await ready(tab);assert.match(await tab.locator('#journal-revision').innerText(),/Journal revision 0 ·/);await tab.close();
  await confirm('#journey-reset',/^Restart only this fictional purchasing journey\? /,false);await visibleRevision(1);
  await confirm('#journey-reset',/^Restart only this fictional purchasing journey\? /);await ready();await visibleRevision(0);await sentinels();
  await fillRequest();await confirm('#journey-stage',/^Confirm this purchasing action\? /);await visibleRevision(1);
  await page.reload();await ready();await visibleRevision(0);await sentinels();
 }
 check('Actual public absent source, cancellation, confirmation, current report round trip, explicit refresh, independent tab, restart and reload; browser storage denied or untouched');
 await openFixture();await fillRequest();await confirm('#journey-stage',/^Confirm this purchasing action\? /);assert.equal(await stored(),raw);assert.equal(await state(),raw);await visibleRevision(1);
 check('Absent injected source creates exactly one native replayable action');
 await change(changed);await fillRequest('REQ-STALE');await page.locator('#journey-stage').click();assert.match(await status(),/Saved source changed/);assert.equal(await state(),raw);assert.equal(await stored(),changed);
 assert.equal(await page.evaluate(()=>window.__cf02RecoveryFixture.example()),false);await page.locator('#journey-reset').click();assert.match(await status(),/Restart blocked/);await visibleRevision(1);assert.equal(await state(),raw);assert.equal(await stored(),changed);
 await page.locator('#journey-reload').click();assert.match(await status(),/Validated purchasing context refreshed/);assert.equal(await state(),J.serialize(J.restore(changed)));await fillRequest('REQ-AFTER-REFRESH');await confirm('#journey-stage',/^Confirm this purchasing action\? /);assert.equal(J.restore(await stored()).revision,2);
 check('Same-revision drift blocks commands, examples and restart; explicit refresh restores valid editing');
 await openFixture(raw);await change(null);await fillRequest('REQ-DELETED-SOURCE');await page.locator('#journey-stage').click();assert.match(await status(),/Saved source changed/);assert.equal(await state(),raw);assert.equal(await stored(),null);check('Deleted source blocks stale action');
 await openFixture(boundary);await visibleRevision(1);assert.equal(await stored(),boundary);check('Exactly 1 MiB remains valid and original raw bytes are retained; one byte over is rejected by native restore');
 for(const damaged of ['', '{invalid', oversized]){
  await openFixture(damaged);assert.match(await status(),/Saved source unavailable/);assert.equal(await page.locator('#journey-record').isVisible(),false);assert.equal(await page.locator('#journey-trace').isVisible(),false);const before=await state();
  assert.equal(await page.evaluate(()=>window.__cf02RecoveryFixture.act()),false);assert.equal(await page.evaluate(()=>window.__cf02RecoveryFixture.example()),false);assert.equal(await state(),before);assert.equal(await stored(),damaged);assert.throws(()=>J.restore(damaged));
  await confirm('#journey-reset',/^Replace only the damaged purchasing value/,false);assert.equal(await stored(),damaged);
  await change(raw);await page.locator('#journey-reload').click();assert.match(await status(),/Validated purchasing context refreshed/);assert.equal(await state(),raw);assert.equal(await stored(),raw);await visibleRevision(1);assert.equal(await page.locator('#journey-record').isVisible(),true);
 }
 check('Empty, malformed and oversized sources block commands and replacement; cancel retains raw bytes; explicit refresh admits valid source only');
 assert.deepEqual(J.restore(raw),J.restore(J.serialize(J.restore(raw))));
 await openFixture('{damaged');await confirm('#journey-reset',/^Replace only the damaged purchasing value/,false);assert.equal(await stored(),'{damaged');
 await confirm('#journey-reset',/^Replace only the damaged purchasing value/);assert.equal(await stored(),null);await visibleRevision(0);await fillRequest();await confirm('#journey-stage',/^Confirm this purchasing action\? /);assert.equal(await stored(),raw);check('Damaged-source restart requires confirmation and restores valid editing');
 for(const selector of ['#journey-reset','#load-document-example']){await openFixture(raw);await duringConfirm(changed);await page.locator(selector).click();assert.equal(await page.evaluate(()=>window.confirmInvoked),true);assert.match(await status(),/blocked|Stale memory source|Saved source changed/i);assert.equal(await state(),raw);assert.equal(await stored(),changed);}
 check('Restart and example replacement recheck exact source bytes after confirmation');
 await openFixture(raw);await page.evaluate(()=>window.__cf02RecoveryFixture.denyRead());await fillRequest('REQ-READ-FAIL');await page.locator('#journey-stage').click();assert.match(await status(),/cannot be checked/);assert.equal(await state(),raw);assert.equal(await stored(),raw);
 check('Unreadable current source blocks edits without changing retained bytes');
 await openFixture(raw);await page.evaluate(()=>window.__cf02RecoveryFixture.denyWrite());await fillRequest('REQ-WRITE-FAIL');await confirm('#journey-stage',/^Confirm this purchasing action\? /);assert.match(await status(),/Blocked: Full/);assert.equal(await state(),raw);assert.deepEqual(await snapshot(),[raw,null,null]);await visibleRevision(1);
 check('Atomic write failure retains original source and visible revision; no partially committed memory-only branch');
 const linked=S.ready(),maintenance=M.serialize(linked.maintenance),purchase=J.serialize(linked.journey);
 for(const selector of ['#journey-reset','#load-document-example']){
  await openFixture(purchase,[maintenance,W.serialize(W.create())]);
  if(selector==='#journey-reset')await confirm(selector,/^Restart only this fictional purchasing journey\? /);else await page.locator(selector).click();
  assert.match(await status(),/Linked maintenance or work evidence prevents purchasing-only replacement/);assert.deepEqual(await snapshot(),[purchase,maintenance,W.serialize(W.create())]);
 }
 check('Linked maintenance guard rejects purchasing-only restart and example replacement');
 for(const theme of ['light','dark'])for(const width of [320,375,390,768,1440]){await openFixture('');await page.emulateMedia({colorScheme:theme});await page.setViewportSize({width,height:1000});await audit();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);if(theme==='light'&&[390,1440].includes(width)){await page.evaluate(()=>window.__purchasingPhase='screenshot');await page.screenshot({path:resolve(output,'recovery-'+width+'.png'),fullPage:true});await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{window.__purchasingPhase='runtime';resolve();}))));}report.layouts.push({theme,width,passed:true});}check('Unavailable-source recovery controls pass ten responsive WCAG 2.2 AA automated screens');
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.transfers,[]);assert.deepEqual(report.policyViolations,[]);report.passed=true;console.log(JSON.stringify(report));
}catch(error){report.failure=error.stack;process.exitCode=1;console.error(error);}finally{await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();server?.kill();}
