import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {selectBrowser} from './browser-engine.mjs';
import {openManagementFixture} from './guided-experience/cf02-management-fixture.mjs';
const require = createRequire(import.meta.url), root = fileURLToPath(new URL('../', import.meta.url));
const selection = selectBrowser(require(process.env.PLAYWRIGHT_MODULE || 'playwright'));
const J = require('./bi-prototype/preview/journey-rules.js'), S = require('./bi-prototype/preview/inbox-samples.js');
const C = require('./bi-prototype/preview/inbox-context.js'), Inbox = require('./bi-prototype/preview/inbox-rules.js');
const Trail = require('./bi-prototype/preview/invoice-trail-rules.js');
const axe = await readFile(process.env.AXE_CORE_PATH || require.resolve('axe-core/axe.min.js'), 'utf8');
const port = process.env.TEST_PORT || '4457', prefix = process.env.BI_BASE_URL || `http://127.0.0.1:${port}/operations-automation-portfolio/business-intelligence/`;
const output = resolve(root, 'tmp/bi-invoice-trail', selection.name), key = 'portfolio-phase2-connected-v1', others = ['portfolio-phase2-machines-v1','portfolio-phase2-work-v1'];
const report = {passed: false, engine: selection.name, checks: [], layouts: [], errors: [], transfers: [], policyViolations: [], toolPolicyViolations: []}, checked = name => report.checks.push(name);
const ready = (page,status='Ready') => page.waitForFunction(status => !document.getElementById('invoice-trail-content').hidden && document.getElementById('invoice-trail-status').textContent.includes(' · '+status+' · session revision '),status);
const money = (c,currency='USD') => new Intl.NumberFormat('en-US',{style:'currency',currency,currencyDisplay:'code'}).format(c/100);
const noTransfer = async page => assert.equal(await page.locator('#invoice-trail-download,#journey-download,#journey-saved-download,#journey-restore,input[type=file],a[download]').count(),0);
async function evidence(page,raw) {
 const selected=await page.locator('#journey-document-select').inputValue(),model=await Trail.build(raw,selected),d=model.document,f=model.financial;
 const pairs=async id=>Object.fromEntries(await page.locator('#'+id+' dl').evaluateAll(lists=>lists.flatMap(list=>[...list.querySelectorAll('dt')].map(dt=>[dt.textContent,dt.nextElementSibling.textContent]))));
 assert.deepEqual(await pairs('invoice-trail-source'),{'Document':d.id,'Original source SHA-256':model.receipt.sourceSha256,'Origin checkpoint SHA-256':model.receipt.contextSha256,'Original / current net':money(model.receipt.originalImport.declaredNetCents,model.receipt.originalImport.currency)+' / '+money(d.declaredNetCents,d.currency),'Current retained version':String(d.currentVersion)});
 assert.deepEqual(await pairs('invoice-trail-financial'),{'Unposted calculated line value':money(f.pending.calculatedNetCents,f.pending.currency),'This invoice · posted USD':money(f.postedNetCents),'This invoice · unpaid USD':money(f.unpaidNetCents),'This invoice · paid USD':money(f.paidNetCents)});
 const lines=page.locator('#invoice-trail-coding li');assert.equal(await lines.count(),model.lines.length);
 for(const [index,line] of model.lines.entries()){const text=await lines.nth(index).innerText();assert.ok(text.includes(line.poLineId));if(line.account)assert.ok(text.includes(line.sourceRequestId+' → '+line.workOrder+' → '+line.account));for(const allocation of line.allocations)if(allocation.costCenter)assert.ok(text.includes(allocation.costCenter+' · current invoice-line allocation '+money(allocation.netCents,allocation.currency)));if(line.policy)assert.ok(text.includes(line.policy.ruleId+' v'+line.policy.ruleVersion+' · '+line.policy.masterVersion));}
 assert.equal(await page.locator('#invoice-trail-action strong').innerText(),model.next.owner);assert.ok((await page.locator('#invoice-trail-action').innerText()).includes(model.next.message));assert.equal(new URL(await page.getByRole('link',{name:'Open this invoice in the BI report →',exact:true}).getAttribute('href'),page.url()).href,new URL(model.report.href,page.url()).href);assert.ok((await page.locator('#invoice-trail-financial').innerText()).includes(model.report.scope));await noTransfer(page);return model;
}

const {installZeroAudit}=require('./guided-experience/cf02-zero-audit.cjs');
const R=require('./bi-prototype/preview/report-model.js');
const seedsFor=raw=>Object.fromEntries(['portfolio-theme',key,...others,'portfolio-aster-hall-service-v1','portfolio-aster-ladder-v1','portfolio-aster-stock-v1','cf02-unrelated'].map(k=>[k,k===key&&raw!==undefined?raw:'legacy:'+k]));
const readAudit=page=>page.evaluate(()=>window.__cf02ZeroAudit.inspect());
async function prepareLegacy(page,raw){
 const setup=new URL('../__cf02_invoice_setup',prefix).href,seeds=seedsFor(raw);
 await page.route(setup,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Isolated legacy setup</title>'}));await page.goto(setup);await page.evaluate(({local,session})=>{for(const [k,v]of Object.entries(local))localStorage.setItem(k,v);for(const [k,v]of Object.entries(session))sessionStorage.setItem(k,v);},{local:seedsFor(),session:seeds});
 await page.addInitScript(installZeroAudit,{keys:Object.keys(seeds),denied:false});await page.addInitScript(()=>{window.__invoiceDocumentIdentity=Math.random();});
}
async function audit(page,raw){const result=await readAudit(page),seeds=seedsFor(raw);assert.deepEqual(result.events,[]);assert.deepEqual(result.sentinels,{localStorage:seedsFor(),sessionStorage:seeds});}
async function canonical(page,id){const status=await page.waitForFunction(id=>{const text=document.querySelector('.factory-session-notice [role=status]')?.textContent;return text?.startsWith('Navigation unavailable:')?text:history.state?.factoryRoute===id&&text?.startsWith('Temporary fictional simulation')?text:false;},id);assert.match(await status.jsonValue(),/^Temporary fictional simulation/);assert.deepEqual(await page.evaluate(()=>history.state),{factoryRoute:id});assert.equal(new URL(page.url()).search,'');}
async function watch(page) {page.on('pageerror',error=>report.errors.push(error.message));page.on('response',response=>{if(response.status()>=400)report.errors.push(response.url()+' '+response.status());});for(const event of ['filechooser','download'])page.on(event,()=>report.transfers.push(event));await page.exposeFunction('recordTrailPolicy',item=>{if(selection.name==='webkit'&&item.phase==='screenshot'&&item.directive==='style-src-elem'&&item.blocked==='inline'&&!item.source)report.toolPolicyViolations.push(item);else report.policyViolations.push(item);});await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',event=>window.recordTrailPolicy({directive:event.violatedDirective,blocked:event.blockedURI,source:event.sourceFile,phase:window.__trailPhase||'runtime'})));}
let browser,server;
await mkdir(output,{recursive:true});
try {
 if(!process.env.BI_BASE_URL) {server=spawn(process.execPath,[resolve(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:port,BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','pipe']});await new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',code=>no(Error('Preview exited '+code)));});}
 browser=await selection.type.launch(selection.options);report.browser=browser.version();

 // Canonical coverage replaces cross-document sessionStorage restoration with two
 // explicitly approved, received and source-staged invoices in one native document.
 // Fixture-only coverage below retains exact old raw-source adversarial oracles.
 for(const theme of ['light','dark']){
  const ctx=await browser.newContext({colorScheme:theme,reducedMotion:'reduce',acceptDownloads:false});
  const page=await ctx.newPage();await watch(page);await prepareLegacy(page);
  await page.goto(prefix+'connected-journey.html');await canonical(page,'purchasing');
  const identity=await page.evaluate(()=>window.__invoiceDocumentIdentity);
  const assertClean=async()=>{await audit(page);assert.equal(await page.evaluate(()=>window.__invoiceDocumentIdentity),identity);assert.equal(new URL(page.url()).search,'');};
  let state=J.create();
  const confirm=async selector=>{page.once('dialog',d=>d.accept());await page.locator(selector).click();};
  async function action(type,payload,id,selector){
   await page.selectOption('#journey-role',J.roles[type]);
   const expected=J.dispatch(state,{id,type,actor:J.roles[type],payload,expectedRevision:state.revision});
   await confirm(selector);state=expected;
   assert.match(await page.locator('#journal-revision').innerText(),new RegExp('Journal revision '+state.revision+'\\b'));
   assert.equal(await page.locator('#journey-audit li').count(),state.audit.length);
   await assertClean();
  }
  for(const [requestId,purposeId] of [['INBOX-REPAIR','WORK-REPAIR'],['INBOX-CAPITAL','WORK-CAP']]){
   const p={requestId,itemId:'ITEM-PUMP',purposeId,quantity:2};
   await page.fill('#journey-request-id',requestId);await page.selectOption('#journey-item',p.itemId);await page.selectOption('#journey-purpose',purposeId);await page.fill('#journey-quantity','2');
   await action('stage',p,'stage:'+requestId,'#journey-stage');
   const approval={requestId,reason:'Fictional inbox demonstration authorization'};
   await page.selectOption('#journey-request-select',requestId);await page.fill('#approval-reason',approval.reason);await action('approve',approval,'approve:'+requestId,'#journey-approve');
   const poLineId=state.requests.find(r=>r.id===requestId).poLineId,receiptReference='TRAIL-ACCEPT-'+requestId;
   await page.selectOption('#journey-po-select',poLineId);await page.fill('#acceptance-reference',receiptReference);await page.fill('#acceptance-quantity','2');
   await action('receive',{poLineId,receiptReference,quantity:2},'receive:'+poLineId+':'+receiptReference,'#journey-receive');
  }
  async function stageReceipt(poLineId){
   const raw=J.serialize(state),captured=await C.capture(raw),sample=C.example(captured,poLineId)[0];
   const expected=await Inbox.stage(await Inbox.prepareCurrent([sample],raw),raw,'AP');
   assert.equal(expected.newDocuments,1);
   await page.locator('main a[href$="document-inbox.html#context-heading"]').click();await canonical(page,'inbox');
   await page.locator('#inbox-capture').click();await page.locator('#inbox-captured').waitFor({state:'visible'});
   await page.selectOption('#inbox-context-po',poLineId);await page.locator('#inbox-context-example').click();
   await page.waitForFunction(()=>!document.getElementById('inbox-results').hidden&&document.getElementById('inbox-results').getAttribute('aria-busy')==='false');
   await page.selectOption('#inbox-stage-role','AP');await confirm('#inbox-stage-button');
   const card=page.locator('#inbox-invoice-handoffs>div').first();await card.waitFor({state:'visible'});
   state=J.restore(expected.checkpoint);const selected=expected.documentIds[0],receipt=expected.receipts[0];
   assert.equal(receipt.sourceSha256,createHash('sha256').update(sample.content,'utf8').digest('hex'));
   assert.match(await card.innerText(),/Fingerprint retained/);assert.ok((await card.innerText()).includes(receipt.originalImport.number));
   const summary=page.locator('.inbox-receipt-panel summary');if(!(await summary.locator('..').evaluate(e=>e.open)))await summary.click();
   await page.locator('#inbox-receipts').getByRole('button',{name:receipt.originalImport.number,exact:true}).click();
   const detail=await page.locator('#inbox-receipt-detail').innerText();assert.match(detail,/Inspect the built-in source in the inbox/);assert.doesNotMatch(detail,/download|reattach/i);assert.ok(detail.includes(receipt.sourceSha256));assert.deepEqual(JSON.parse(await page.locator('#inbox-receipt-detail pre').textContent()),receipt.originalImport);
   assert.equal(await page.locator('#inbox-stage-button').isDisabled(),true);const duplicate=await Inbox.stage(await Inbox.prepareCurrent([sample],expected.checkpoint),expected.checkpoint,'AP');assert.equal(duplicate.alreadyStaged,true);assert.equal(duplicate.checkpoint,expected.checkpoint);
   const purchaseLink=card.getByRole('link',{name:'Follow this invoice in purchasing →',exact:true}),reportLink=card.getByRole('link',{name:'Open this invoice in the BI report →',exact:true});
   const intent=new URL(await purchaseLink.getAttribute('href'),page.url()),reportIntent=new URL(await reportLink.getAttribute('href'),page.url());assert.equal(intent.searchParams.get('invoice'),selected);assert.equal(intent.hash,'#invoice-trail');assert.equal(reportIntent.searchParams.get('invoice'),selected);assert.equal(reportIntent.searchParams.get('source'),'current');
   await purchaseLink.click();await canonical(page,'purchasing');await ready(page);assert.equal(await page.locator('#journey-document-select').inputValue(),selected);
   assert.equal((await evidence(page,J.serialize(state))).receipt.sourceSha256,receipt.sourceSha256);await assertClean();return selected;
  }
  async function settle(id){
   await page.selectOption('#journey-document-select',id);await ready(page);
   await page.selectOption('#journey-role','Requester');assert.equal(await page.locator('#journey-post').isDisabled(),true);assert.equal(await page.locator('#journey-authorize').isDisabled(),true);assert.equal(await page.locator('#journey-pay').isDisabled(),true);
   for(const [type,status,paid,unpaid] of [['post','Posted',0,125000],['authorize','Authorized',0,125000],['pay','Paid',125000,0]]){
    await action(type,{documentId:id},type+':'+id,'#journey-'+type);await ready(page,status);
    const model=await evidence(page,J.serialize(state));assert.equal(model.financial.paidNetCents,paid);assert.equal(model.financial.unpaidNetCents,unpaid);
   }
  }
  const first=await stageReceipt(state.erp.lines[0].id);await settle(first);
  const target=await stageReceipt(state.erp.lines[1].id);assert.notEqual(target,first);assert.equal(state.documents.at(-1).id,target);
  const readyModel=await evidence(page,J.serialize(state));assert.equal(readyModel.financial.paidNetCents,0);assert.equal(readyModel.financial.pending.calculatedNetCents,125000);
  checked(theme+': two native source-staged receipts, non-first selected identity, exact fingerprint, original import and duplicate refusal');
  for(const width of [320,390,1440]){
   await page.setViewportSize({width,height:1000});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);await page.evaluate(axe);
   const violations=await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(row=>({id:row.id,nodes:row.nodes.map(n=>n.target)})));
   assert.deepEqual(violations,[],theme+' '+width);await page.evaluate(()=>window.__trailPhase='screenshot');await page.screenshot({path:resolve(output,theme+'-'+width+'.png'),fullPage:true});await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{window.__trailPhase='runtime';resolve();}))));report.layouts.push({theme,width});
  }
  checked(theme+': responsive native trail and original axe coverage');
  await settle(target);assert.equal(state.documents.filter(d=>d.status==='Paid').length,2);
  checked(theme+': native role and post/authorize/pay gates retain exact financial stages');
  // Stale asynchronous destination: the source changes while the report view is loading.
  const reportLink=page.getByRole('link',{name:'Open this invoice in the BI report →',exact:true}),beforeURL=page.url();
  let release,held;const waiting=new Promise(resolve=>{held=resolve;}),gate=new Promise(resolve=>{release=resolve;});
  await page.route(/\/scripts\/factory-views\/report\.js\?v=[a-f0-9]{16}$/,async route=>{held();await gate;await route.continue();});
  await reportLink.focus();await page.keyboard.press('Enter');await Promise.race([waiting,new Promise((_,reject)=>{const timer=setTimeout(()=>reject(Error('Versioned report request was not intercepted')),15000);timer.unref();})]);
  const p={requestId:'TRAIL-DRIFT',itemId:'ITEM-FILTER',purposeId:'WORK-FILTER',quantity:1};
  await page.selectOption('#journey-role','Requester');await page.fill('#journey-request-id',p.requestId);await page.selectOption('#journey-item',p.itemId);await page.selectOption('#journey-purpose',p.purposeId);await page.fill('#journey-quantity','1');
  await action('stage',p,'stage:'+p.requestId,'#journey-stage');const changedAudit=await page.locator('#journey-audit').textContent();release();
  await page.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Handoff held:'));
  assert.equal(page.url(),beforeURL);assert.equal(await page.locator('#journey-audit').textContent(),changedAudit);await page.unroute(/\/scripts\/factory-views\/report\.js\?v=[a-f0-9]{16}$/);
  await page.locator('#invoice-trail-refresh').click();await ready(page,'Paid');
  checked(theme+': stale async native destination is refused without overwriting current purchasing');
  await reportLink.focus();await page.keyboard.press('Enter');await canonical(page,'report');await page.locator('#report-invoice-entry').waitFor({state:'visible'});
  assert.ok((await page.locator('#report-document-detail').innerText()).includes(target));assert.match(await page.locator('#report-invoice-entry').innerText(),/whole current journal/);assert.match(await page.locator('[data-measure=paid]').innerText(),/2,500/);
  const bi=R.compile(state);assert.equal(bi.sourceCheckpoint.commands.length,state.revision);assert.equal(bi.costRows.reduce((sum,row)=>sum+row.paid,0),250000);assert.equal(await page.locator('#report-kpis [data-measure=paid]').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#download-bi-model,#download-bi-evidence,#report-checkpoint,input[type=file],a[download]').count(),0);
  await page.locator('#report-workflow').focus();await page.keyboard.press('Enter');await canonical(page,'purchasing');await ready(page,'Paid');assert.equal(await page.locator('#journey-document-select').inputValue(),target);assert.equal(await page.locator('#journey-audit').textContent(),changedAudit);await evidence(page,J.serialize(state));await assertClean();
  checked(theme+': exact invoice report round trip retains wider KPI totals and private canonical history');
  // Fresh documents must ignore contrary legacy values, even a valid historical invoice.
  const fresh=await ctx.newPage();await watch(fresh);await prepareLegacy(fresh,J.serialize(state));await fresh.goto(prefix+'connected-journey.html?invoice='+encodeURIComponent(target)+'#invoice-trail');
  await fresh.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.includes('not present in this temporary session'));await audit(fresh,J.serialize(state));
  await fresh.goto(prefix+'connected-journey.html?request=R&invoice=I');await fresh.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.includes('Choose one purchasing record identity'));await audit(fresh,J.serialize(state));
  await fresh.goto(prefix+'connected-journey.html');await canonical(fresh,'purchasing');assert.equal(await fresh.locator('#journey-document-select option').count(),0);await audit(fresh,J.serialize(state));await fresh.close();
  await assertClean();assert.equal(await page.locator('#journey-document-select').inputValue(),target);
  checked(theme+': independent fresh entry rejects missing/ambiguous identities and ignores valid legacy bytes');
  await page.reload();await canonical(page,'purchasing');assert.equal(await page.locator('#journey-document-select option').count(),0);await audit(page);
  checked(theme+': reload starts clean, all legacy operational/appearance sentinels unchanged');await ctx.close();
 }
 // Retain historical raw-byte replay and deliberately damaged inputs only through
 // the existing isolated controller fixture, never the published factory transport.
 const base=S.journal(),baseline=J.serialize(base),captured=await C.capture(baseline),sample=C.example(captured,base.erp.lines[0].id)[0];
 const pair=[sample,{...sample,id:'OTHER',order:1,content:sample.content.replace(/^Invoice: .*$/m,'Invoice: OTHER-INVOICE')}];
 const imported=await Inbox.stage(await Inbox.prepareCurrent(pair,baseline),baseline,'AP');let state=J.restore(imported.checkpoint),target=state.documents.at(-1).id;
 for(const type of ['post','authorize','pay'])state=J.dispatch(state,{id:'FIXTURE-'+type,type,actor:J.roles[type],payload:{documentId:target}});
 const paidRaw=J.serialize(state),ctx=await browser.newContext({acceptDownloads:false,reducedMotion:'reduce'}),page=await ctx.newPage();await watch(page);
 await openManagementFixture(page,prefix+'connected-journey.html?invoice='+encodeURIComponent(target)+'#invoice-trail',{initial:{[key]:paidRaw,[others[0]]:'preserve-maintenance',[others[1]]:'preserve-work'},entry:'purchasing'});
 const saved=()=>page.evaluate(key=>window.__cf02ManagementFixture.read(key),key),replace=raw=>page.evaluate(({key,raw})=>window.__cf02ManagementFixture.replace(key,raw),{key,raw}),navigate=(id,query)=>page.evaluate(({id,query})=>window.__cf02ManagementFixture.navigate(id,query),{id,query});
 await ready(page,'Paid');assert.equal(await page.locator('#journey-document-select').inputValue(),target);await evidence(page,paidRaw);assert.equal(await saved(),paidRaw);
 const changed=JSON.stringify(JSON.parse(paidRaw),null,2);await replace(changed);const beforeURL=page.url();await page.getByRole('link',{name:'Open this invoice in the BI report →',exact:true}).focus();await page.keyboard.press('Enter');
 await page.waitForFunction(()=>document.getElementById('invoice-trail-status').textContent.includes('Purchasing changed'));assert.equal(page.url(),beforeURL);assert.equal(await page.locator('#invoice-trail-content').isVisible(),false);assert.equal(await saved(),changed);
 checked('fixture: stale same-revision raw bytes block keyboard handoff and preserve newer source');
 await replace(paidRaw);await navigate('purchasing','?invoice=MISSING');await page.waitForFunction(()=>document.getElementById('invoice-trail-status').textContent.includes('linked invoice was not found'));await page.selectOption('#journey-role','AP');await page.waitForFunction(()=>document.getElementById('invoice-trail-status').textContent.includes('linked invoice was not found'));assert.equal(await page.locator('#invoice-trail-content').isVisible(),false);await page.selectOption('#journey-document-select',target);await ready(page,'Paid');
 checked('fixture: missing linked invoice never substitutes a trail until explicit selection');
 await navigate('report','?source=current&invoice=MISSING');await page.locator('#report-invoice-entry').waitFor({state:'visible'});assert.match(await page.locator('#report-invoice-entry').innerText(),/No other document detail is substituted/);assert.equal((await page.locator('#report-document-detail').innerText()).trim(),'');
 for(const raw of [null,'damaged']){await replace(raw);await navigate('report','?source=current&invoice='+encodeURIComponent(target));await page.waitForFunction(()=>document.getElementById('report-source').textContent.includes('unavailable'));assert.equal(await page.locator('#financial-heading').isVisible(),false);assert.equal(await saved(),raw);assert.equal(await page.locator('#download-bi-model,#download-bi-evidence,#report-checkpoint,input[type=file],a[download]').count(),0);}
 checked('fixture: missing, absent and damaged report sources refuse guided substitution');
 await replace(paidRaw);await navigate('purchasing','?invoice='+encodeURIComponent(target));await ready(page,'Paid');
 await page.evaluate(()=>{const digest=crypto.subtle.digest.bind(crypto.subtle);let first=true;window.hashPaused=false;crypto.subtle.digest=async(...args)=>{if(first){first=false;window.hashPaused=true;await new Promise(resolve=>{window.releaseHash=resolve;});}return digest(...args);};});
 await page.locator('#invoice-trail-refresh').click();await page.waitForFunction(()=>window.hashPaused);await replace(paidRaw+'\n');await page.evaluate(()=>window.releaseHash());await page.waitForFunction(()=>document.getElementById('invoice-trail-status').textContent.includes('changed during validation'));assert.equal(await page.locator('#invoice-trail-content').isVisible(),false);assert.equal(await saved(),paidRaw+'\n');assert.deepEqual(await page.evaluate(ks=>ks.map(k=>window.__cf02ManagementFixture.read(k)),others),['preserve-maintenance','preserve-work']);await noTransfer(page);await ctx.close();
 checked('fixture: delayed digest rejects raw drift and preserves unrelated journals');
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.policyViolations,[]);assert.deepEqual(report.transfers,[]);report.passed=true;console.log('PASS '+selection.name+': '+report.checks.length+' invoice-walkthrough browser groups; '+report.layouts.length+' accessible layouts.');
}catch(error){report.failure=error.stack;process.exitCode=1;console.error(error);}
finally{await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2)+'\n');if(browser)await browser.close();if(server)server.kill();}
