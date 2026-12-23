import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { selectBrowser } from '../browser-engine.mjs';
import { catalog } from './catalog.mjs';

const require = createRequire(import.meta.url);
const selected = selectBrowser(require(process.env.PLAYWRIGHT_MODULE || 'playwright'));
const axe = await readFile(process.env.AXE_CORE_PATH || require.resolve('axe-core/axe.min.js'), 'utf8');
const mount = '/operations-automation-portfolio';
const port = randomInt(9100, 9400);
const base = `http://127.0.0.1:${port}${mount}/`;
const enterprise = base + 'enterprise/';
const keys = ['maintenance','purchasing','work'].map(id => catalog.journals.find(entry => entry.id === id).key);
const capture = process.env.ASTER_E1_CAPTURE_DIR;

async function audit(page) {
  await page.evaluate(axe);
  const violations = await page.evaluate(async () => (await window.axe.run(document, {
    runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},
  })).violations.map(item => [item.id, item.nodes.map(node => node.target)]));
  assert.deepEqual(violations, [], 'Enterprise automated accessibility');
}

async function ledger(page) {
  return page.evaluate(ids => ids.map(key => sessionStorage.getItem(key)), keys);
}

async function outputFile(page, trigger) {
  const [download] = await Promise.all([page.waitForEvent('download'), trigger.click()]);
  return [download.suggestedFilename(), JSON.parse(await readFile(await download.path(), 'utf8'))];
}

async function verifyReadOnlyEntry(browser) {
  const context = await browser.newContext({ viewport:{width:390,height:850}, hasTouch:true, acceptDownloads:true });
  const page = await context.newPage();
  for (const path of ['', 'work/', 'demos/']) {
    await page.goto(base + path);
    if(path===''){const panel=page.locator('#tour-office details.tour-evidence');if(!(await panel.evaluate(el=>el.open)))await panel.locator(':scope > summary').tap();}
    const entry = path === 'demos/'
      ? page.getByRole('navigation', {name:'More portfolio routes'}).getByRole('link', {name:'Aster Works overview', exact:true})
      : page.getByRole('link', {name:'Aster Works overview', exact:true});
    assert.equal(await entry.evaluate(link => link.href), enterprise);
    await entry.tap();
    await page.waitForURL(enterprise);
    assert.deepEqual(await ledger(page), [null, null, null]);
  }
  const expected = ['sample-maintenance', 'sample-purchasing', 'sample-work'];
  await page.evaluate(({ids,values}) => ids.forEach((key, index) => sessionStorage.setItem(key, values[index])),
    {ids:keys,values:expected});
  await page.reload();
  // The maintained reference projection remains available to the test harness,
  // but is no longer offered as a visitor file-transfer action.
  assert.equal(await page.getByRole('link', {name:'Download the reference catalog (JSON)'}).count(),0);
  assert.equal(await page.locator('a[download],a[href$="catalog-v1.json"],input[type="file"]').count(),0);
  assert.ok(await page.getByRole('link',{name:'Inspect source records and methods'}).isVisible());
  const response = await page.request.get(enterprise+'catalog-v1.json');
  assert.equal(response.status(),200);
  assert.deepEqual(await response.json(),catalog);
  assert.deepEqual(await ledger(page),expected);
  assert.equal(await page.evaluate(() => localStorage.length),0);
  const review=page.getByRole('link', { name:'Review a completed example', exact:true });
  assert.equal(await review.evaluate(e=>e.href),base+catalog.workflow.review.url);
  await review.tap();
  await page.waitForFunction(()=>history.state?.factoryRoute==='management'&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
  assert.equal(page.url(),base+'business-intelligence/management-overview.html#management-review-guide');
  assert.equal(await page.locator('#management-review-guide').getAttribute('open'),'');assert.equal(await page.locator('#management-review-guide').isVisible(),true);
  assert.match(await page.locator('#management-review-scope').innerText(), /guided snapshot SYN-MANAGEMENT-1/i);
  assert.deepEqual(await ledger(page), expected);
  await context.close();

  const plain = await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:850},reducedMotion:'reduce'});
  const native = await plain.newPage();
  await native.goto(enterprise);
  await native.getByRole('link',{name:'Sites',exact:true}).press('Enter');
  await native.waitForURL(enterprise+'#sites');
  await native.getByRole('link',{name:/Larkspur Campus.*Open the planning studio/i}).press('Enter');
  await native.waitForURL(base + catalog.sites[1].link.url);
  await plain.close();
}

async function verifyRendering(browser) {
  const all = [];
  for (const colorScheme of ['light','dark']) {
    const context = await browser.newContext({colorScheme,reducedMotion:'reduce'});
    await context.addInitScript(() => {
      window.e1Policy = [];
      addEventListener('securitypolicyviolation', event => window.e1Policy.push(event.violatedDirective));
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    for (const width of [320,390,768,1440]) {
      const requests = [];
      const track = request => requests.push(request.url());
      page.on('request',track);
      await page.setViewportSize({width,height:940});
      const response = await page.goto(enterprise);
      assert.equal(response.status(),200);
      assert.equal(await page.getByRole('heading',{name:'Aster Works',level:1}).count(), 1);
      assert.equal(await page.locator('.enterprise-sites a').count(),3);
      assert.equal(await page.locator('.enterprise-roles a').count(),6);
      await page.locator('#site-evidence summary').click();
      const hallImage=page.locator('.enterprise-visual img');
      // The retained hall photo is below the entry points and lazily loaded.
      assert.equal(await hallImage.count(),1);
      await hallImage.scrollIntoViewIfNeeded();
      await page.waitForFunction(()=>{
        const image=document.querySelector('.enterprise-visual img');
        return image?.complete && image.naturalWidth>0;
      },null,{timeout:8000});
      assert.equal(await hallImage.evaluate(image=>image.currentSrc),base+'assets/showcase/aster-hall-r2.jpg');
      page.off('request',track);
      await page.evaluate(()=>scrollTo(0,0));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),width);
      const lakeside=page.locator('#sites').getByRole('link',{name:/Lakeside operations.*Start the Lakeside workflow/i});
      assert.ok(await lakeside.isVisible());
      assert.equal(await lakeside.evaluate(link=>link.href),base+catalog.workflow.start.url);
      assert.equal(await page.locator('html').getAttribute('data-theme'),colorScheme);
      assert.deepEqual(await page.evaluate(() => window.e1Policy), []);
      assert.ok(requests.every(url=>url.startsWith(base) && !/scene\.bundle|catalog-v1|business-intelligence\//.test(url)),requests.join('\n'));
      if (width === 320 || width === 1440) await audit(page);
      if (capture && (width === 390 || width === 1440)) {
        await page.screenshot({path:resolve(capture,`e1-${colorScheme}-${width}.jpg`),quality:84});
        await page.locator('#workflow-title').scrollIntoViewIfNeeded();
        await page.screenshot({path:resolve(capture,`e1-workflow-${colorScheme}-${width}.jpg`),quality:84});
      }
      all.push(`${width} ${colorScheme}`);
    }
    assert.deepEqual(errors,[]);
    await context.close();
  }
  return all;
}

async function verifyLakeside(browser) {
  const context = await browser.newContext({viewport:{width:1440,height:940},acceptDownloads:false});
  const page = await context.newPage();
  const errors = [], transfers = [], documents = [];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('download',()=>transfers.push('download'));
  page.on('filechooser',()=>transfers.push('filechooser'));
  page.on('response',r=>{if(r.request().resourceType()==='document')documents.push(r.url());});
  const native = name => require('../bi-prototype/preview/'+name+'.js');
  const M=native('machine-rules'), J=native('journey-rules'), W=native('work-rules'), R=native('report-model');
  const {factoryRoutes,resolveFactoryTarget}=await import('../../scripts/factory-routes.js');
  const {makeExecutive,sources}=await import('../../enterprise/executive/evidence.js');
  const executive=makeExecutive({management:native('management-model'),examples:native('management-scenarios'),purchasing:J,maintenance:M,work:W,service:native('aster-hall-service'),stockPolicy:native('aster-stock-policy'),reporting:R});
  const legacyKeys=sources.map(s=>s.key),sentinels=legacyKeys.map(k=>'legacy:'+k);
  const $=selector=>page.locator(selector), money=c=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(c/100);
  const ready=async id=>{
    const result=await page.waitForFunction(id=>{
      const status=document.querySelector('.factory-session-notice [role=status]')?.textContent;
      return status?.startsWith('Navigation unavailable:')?status:history.state?.factoryRoute===id&&status?.startsWith('Temporary fictional simulation')?status:false;
    },id);
    assert.match(await result.jsonValue(),/^Temporary fictional simulation/);
    assert.deepEqual(await page.evaluate(()=>history.state),{factoryRoute:id});
  };
  const follow=async(link,id,intent)=>{
    const href=await link.evaluate(a=>a.href);
    if(intent)assert.equal(href,base+intent);
    const target=resolveFactoryTarget(href,page.url(),base);
    assert.equal(target.kind,'route');assert.equal(target.route,id);
    await link.click();await ready(id);assert.equal(page.url(),target.historyURL);
  };
  const confirm=async(selector,message,accept=true)=>{
    assert.equal(await $(selector).isEnabled(),true,selector+' must be eligible');
    let actual;
    await Promise.all([
      page.waitForEvent('dialog').then(async d=>{
        actual={type:d.type(),message:d.message()};
        if(accept&&actual.type==='confirm'&&actual.message===message)await d.accept();else await d.dismiss();
      }),
      $(selector).click()
    ]);
    assert.deepEqual(actual,{type:'confirm',message});
  };
  const unchanged=async()=>{
    assert.deepEqual(await page.evaluate(keys=>[localStorage,sessionStorage].map(store=>keys.map(k=>store.getItem(k))),legacyKeys),[sentinels,sentinels]);
    assert.deepEqual(transfers,[]);assert.deepEqual(errors,[]);
  };
  const connected=async()=>{await unchanged();assert.equal(documents.length,1);assert.equal(await page.evaluate(()=>window.__enterpriseJourneyIdentity),'lakeside-test');};
  try {
    await page.goto(enterprise+'#workflow');await ready('overview');
    assert.deepEqual(await ledger(page),[null,null,null]);
    await page.evaluate(({keys,values})=>{
      window.__enterpriseJourneyIdentity='lakeside-test';
      for(const store of [localStorage,sessionStorage])keys.forEach((k,i)=>store.setItem(k,values[i]));
    },{keys:legacyKeys,values:sentinels});
    await follow(page.getByRole('link',{name:'Start at the pump condition',exact:true}),'machine',catalog.workflow.start.url);
    assert.match(await $('#condition-summary').innerText(),/2 episodes/);
    const condition=M.analyze().cases[0].id;
    const note=await $('#maintenance-note').inputValue();
    await page.selectOption('#machine-role',M.roles.review);
    assert.equal(await $('#stage-maintenance').isDisabled(),true);
    const reviewMessage='Confirm this maintenance review? No purchase order or work record is created.';
    await confirm('#release-maintenance',reviewMessage,false);
    assert.match(await $('#condition-summary').innerText(),/Maintenance review required/);
    assert.match(await $('#maintenance-bridge').innerText(),/No purchasing handoff/);
    await page.selectOption('#machine-role',M.roles.prepare);
    assert.equal(await $('#stage-maintenance').isDisabled(),true);
    assert.equal(await $('#release-maintenance').isDisabled(),true);
    await page.selectOption('#machine-role',M.roles.review);
    await confirm('#release-maintenance',reviewMessage);
    const reviewed=M.dispatch(M.create(),{id:'MAINT-REVIEW-1',type:'review',actor:M.roles.review,payload:{caseId:condition,decision:'release',note}});
    assert.match(await $('#condition-summary').innerText(),/Released to approved work package/);
    await page.selectOption('#machine-role',M.roles.prepare);
    const handoffMessage='Confirm the linked maintenance and coded purchasing handoff? This stages the requisition only; no PO, payment or work is created.';
    await confirm('#stage-maintenance',handoffMessage,false);
    assert.match(await $('#maintenance-bridge').innerText(),/No purchasing handoff/);
    await confirm('#stage-maintenance',handoffMessage);
    const handoff=M.handoff(reviewed,condition,J.create());
    const maintenance=handoff.maintenance;
    let state=handoff.journey;
    assert.match(await $('#maintenance-bridge').innerText(),/CODE-002/);
    assert.equal(state.requests.length,1);
    const requestId=state.requests[0].id;
    assert.equal(requestId,'REQ-'+condition);
    assert.equal(requestId,'REQ-COND-PUMP-04-VIB-20261115');
    assert.ok((await $('#maintenance-bridge').innerText()).includes(requestId));
    await follow(page.getByRole('link',{name:'Open purchasing workflow'}),'purchasing',factoryRoutes.purchasing.path);
    await connected();
    const compareMetrics=async()=>{
      const totals=R.select(R.compile(state),{costCenter:'all',account:'all',project:'all'}).totals;
      for(const [measure,label] of [['openCommitment','Open commitment'],['invoiced','Posted invoices'],['unpaid','Unpaid balance'],['paid','Cash paid']])
        assert.equal(await $('#journey-metrics .metric').filter({hasText:label}).locator('strong').textContent(),money(totals[measure]));
    };
    const act=async(role,type,payload,id,accept=true)=>{
      await page.selectOption('#journey-role',role);
      const next=J.dispatch(state,{id,type,actor:role,payload,expectedRevision:state.revision});
      await confirm('#journey-'+type,'Confirm this purchasing action? '+next.audit.at(-1).message,accept);
      if(accept)state=next;
      await compareMetrics();
    };
    await page.selectOption('#journey-role','Requester');
    assert.equal(await $('#journey-approve').isDisabled(),true);
    await page.selectOption('#journey-role','Purchasing approver');
    await page.selectOption('#journey-request-select',requestId);
    const reason=await $('#approval-reason').inputValue();
    await act('Purchasing approver','approve',{requestId,reason},'approve:'+requestId,false);
    assert.equal(await $('#journey-approve').isEnabled(),true);
    await act('Purchasing approver','approve',{requestId,reason},'approve:'+requestId);
    const line=state.erp.lines[0];
    await page.selectOption('#journey-po-select',line.id);
    await page.selectOption('#journey-role','AP');
    await $('#journey-invoice-quantity').fill('1');
    const docId=(await $('#journey-document-id').inputValue()).trim().toUpperCase();
    const invoiceNumber=await $('#journey-invoice-number').inputValue();
    await act('AP','import',{documentId:docId,poLineId:line.id,supplierId:line.supplier,number:invoiceNumber,quantity:1,priceCents:125000,currency:'USD'},'import:'+docId);
    assert.match(await $('#journey-document-detail').innerText(),/Held/);
    assert.equal(await $('#journey-post').isDisabled(),true);
    await page.selectOption('#journey-role','Receiving');
    await $('#acceptance-quantity').fill('1');
    const receiptReference=(await $('#acceptance-reference').inputValue()).trim().toUpperCase();
    await act('Receiving','receive',{poLineId:line.id,receiptReference,quantity:1},'receive:'+line.id+':'+receiptReference);
    assert.match(await $('#journey-document-detail').innerText(),/Ready/);
    assert.equal(await $('#journey-post').isDisabled(),true);
    for(const [role,action] of [['AP','post'],['Payment approver','authorize'],['Treasury','pay']]){
      await page.selectOption('#journey-role',role);
      await page.selectOption('#journey-document-select',docId);
      await act(role,action,{documentId:docId},action+':'+docId);
    }
    assert.match(await $('#journey-document-detail').innerText(),/Paid/);
    await follow($('.bi-story-start'),'report','business-intelligence/business-report.html?source=current&measure=paid');
    await connected();
    assert.equal(await $('#report-kpis [data-measure="paid"] strong').textContent(),'$1,250.00');
    await $('#report-evidence button').first().click();
    assert.ok((await $('#report-lineage').innerText()).includes(requestId));
    const model=R.compile(state);
    assert.equal(await $('#report-evidence tr').count(),model.costRows.length);
    assert.equal(await $('#download-bi-model,#download-bi-evidence,#report-checkpoint,input[type=file],a[download]').count(),0);
    assert.equal(model.costRows.reduce((sum,row)=>sum+row.paid,0),125000);
    await follow($('.bi-story-continue'),'work',factoryRoutes.work.path);
    await connected();
    await page.selectOption('#work-role',W.roles.execute);
    assert.equal(await $('#accept-work').isDisabled(),true);
    const workMessage='Confirm this recorded work or independent review? Purchasing and maintenance remain unchanged.';
    const execution={caseId:condition,completionReference:await $('#work-reference').inputValue(),performedAt:await $('#work-performed-at').inputValue(),note:await $('#work-note').inputValue(),maintenanceCheckpoint:JSON.parse(M.serialize(maintenance)),purchasingCheckpoint:JSON.parse(J.serialize(state))};
    const recorded=W.dispatch(W.create(),{id:'WORK-EXECUTE-1',type:'execute',actor:W.roles.execute,payload:execution});
    await confirm('#record-work',workMessage,false);
    assert.equal(await $('#record-work').isEnabled(),true);
    await confirm('#record-work',workMessage);
    assert.equal(await $('#accept-work').isDisabled(),true);
    await page.selectOption('#work-role',W.roles.verify);
    assert.equal(await $('#record-work').isDisabled(),true);
    const verified=W.dispatch(recorded,{id:'WORK-VERIFY-2',type:'verify',actor:W.roles.verify,payload:{caseId:condition,workId:W.latest(recorded,condition).id,decision:'accept',reason:await $('#work-review-reason').inputValue(),sourceSnapshotId:W.policy.sourceSnapshotId}});
    await confirm('#accept-work',workMessage);
    assert.match(await $('#work-gates').innerText(),/Verified complete/);
    await follow($('.bi-story-continue'),'management',catalog.workflow.steps[4].url);
    assert.match(await $('#management-status').innerText(),/Current session/);
    const summary=$('#management-work-summary > div').filter({has:page.getByText('Verified work · current context',{exact:true})});
    assert.equal(await summary.locator('strong').innerText(),'1');
    await connected();
    await follow($('.factory-session-notice a').first(),'overview');
    const links=$('main a').filter({visible:true});
    const href=base+factoryRoutes.executive.path;
    const index=await links.evaluateAll((els,url)=>els.findIndex(a=>a.href===url||a.href.startsWith(url+'#')||a.href.startsWith(url+'?')),href);
    assert.ok(index>=0,'No executive link');
    await follow(links.nth(index),'executive');
    await $('#capture').click();
    await page.waitForFunction(()=>document.getElementById('mode-label').textContent==='Captured session evidence'&&!document.getElementById('exec-app').hasAttribute('aria-busy'));
    await $('#evidence-pack > summary').click();
    await page.waitForFunction(()=>document.getElementById('evidence-pack-json').textContent.trim().length>0);
    const actual=JSON.parse(await $('#evidence-pack-json').textContent());
    const raw={maintenance:M.serialize(maintenance),purchasing:J.serialize(state),work:W.serialize(verified)};
    const expected=await executive({read:key=>raw[sources.find(s=>s.key===key).id]??null,capturedAt:actual.capturedAt});
    const serialized=JSON.parse(JSON.stringify(expected));
    for(const key of Object.keys(serialized))assert.deepEqual(actual[key],serialized[key],'Executive native parity: '+key);
    assert.equal(actual.sources.filter(s=>s.status==='available').length,3);
    assert.equal(actual.lakeside.finance.totals.paid,125000);
    assert.equal(actual.lakeside.work.verified.current,1);
    await connected();
    await page.goto(enterprise);
    await ready('overview');
    await page.reload();
    await ready('overview');
    assert.equal(await page.evaluate(()=>window.__enterpriseJourneyIdentity),undefined);
    await unchanged();
    await follow(page.getByRole('link',{name:'Review a completed example',exact:true}),'management',catalog.workflow.review.url);
    assert.match(await $('#management-review-scope').innerText(),/guided snapshot SYN-MANAGEMENT-1/i);
    assert.equal(await $('#management-review-guide').getAttribute('open'),'');
    await unchanged();
    await page.goto(enterprise);
    const facilityLaunch=page.getByRole('link',{name:/Aster Hall.*Trace facility utilities/i});
    await facilityLaunch.click();
    await page.waitForURL(base+catalog.sites[0].link.url);
    await unchanged();
    return {paidCents:125000,verifiedCurrent:1,journalPreserved:true,nativeReplay:true,legacySentinels:legacyKeys.length};
  } finally {
    await context.close();
  }
}

if (capture) await mkdir(capture,{recursive:true});
const server = spawn(process.execPath,[fileURLToPath(new URL('../serve.mjs',import.meta.url))],{
  env:{...process.env,PORT:String(port),BASE_PATH:mount},
});
let browser;
try {
  const start = await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Preview exited');})]);
  assert.match(start[0].toString(), /Local preview/);
  browser = await selected.type.launch(selected.options);
  const layouts = await verifyRendering(browser);
  await verifyReadOnlyEntry(browser);
  const lakeside = selected.name === 'chromium' ? await verifyLakeside(browser) : 'Native journey replay in the compatibility job';
  console.log(JSON.stringify({engine:selected.name,layouts,lakeside}));
} finally {
  await browser?.close();
  server.kill();
}
