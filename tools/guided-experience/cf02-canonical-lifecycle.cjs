'use strict';
// Real pages and real native UI only: no journal seeding or runtime test API.
const assert=require('node:assert/strict'),path=require('node:path'),{spawn}=require('node:child_process'),{createHash}=require('node:crypto');
const {exercise}=require('./cf02-memory.test.cjs');
const native=name=>require('../bi-prototype/preview/'+name+'.js');
const J=native('journey-rules'),M=native('machine-rules'),W=native('work-rules'),R=native('report-model'),H=native('aster-hall-service');
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright'),root=path.resolve(__dirname,'../..'),port=process.env.TEST_PORT||'4694',base='http://127.0.0.1:'+port+'/operations-automation-portfolio/';
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),money=c=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(c/100);
(async()=>{
 const oracle=await exercise();assert.equal(digest(oracle),'94b9c76a5cbe0737cfed813ff17fdbe982be2c4a3983d47c40cde63b11ecc4c0');
 const L=await import('../../enterprise/ladder/ladder-case.js'),S=await import('../../enterprise/replenishment/stock-case.js'),stock=S.createStockCase(native('aster-stock-policy'),J,R),{makeExecutive,sources}=await import('../../enterprise/executive/evidence.js');
 const {factoryRoutes}=await import('../../scripts/factory-routes.js');
 const keys=sources.map(s=>s.key),expected={...oracle.empty},F=L.fixture,SF=S.fixture;
 const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:port,BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','pipe']});
 let browser;
 try{
  await new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',code=>no(Error('Preview exited '+code)));});
  browser=await playwright.chromium.launch({args:['--no-sandbox']});
  const ctx=await browser.newContext({viewport:{width:390,height:900},reducedMotion:'reduce',acceptDownloads:false});
  const issues=[],docs=[];
  await ctx.exposeBinding('cf02LifeCSP',(_,value)=>issues.push({kind:'csp',value}));
  await ctx.addInitScript(keys=>{
   const get=Storage.prototype.getItem,set=Storage.prototype.setItem,remove=Storage.prototype.removeItem;
   for(const key of keys)for(const store of [localStorage,sessionStorage])set.call(store,key,'legacy:'+key);
   window.__lifeIdentity=Math.random();window.__lifeCalls=[];
   window.__lifeSentinels=()=>[localStorage,sessionStorage].map(store=>keys.map(key=>get.call(store,key)));
   for(const [name,fn] of [['getItem',get],['setItem',set],['removeItem',remove]])Storage.prototype[name]=function(key,...args){if(keys.includes(key))window.__lifeCalls.push([name,key]);return fn.call(this,key,...args);};
   document.addEventListener('securitypolicyviolation',e=>window.cf02LifeCSP({directive:e.violatedDirective,blocked:e.blockedURI}));
  },keys);
  const page=await ctx.newPage();page.on('pageerror',e=>issues.push({kind:'pageerror',value:e.message}));page.on('requestfailed',r=>issues.push({kind:'request',value:r.url()}));page.on('response',r=>{if(r.request().resourceType()==='document')docs.push(r.url());});page.on('download',()=>issues.push({kind:'download'}));page.on('filechooser',()=>issues.push({kind:'filechooser'}));
  const $=s=>page.locator(s),button=name=>page.getByRole('button',{name,exact:true}),dialog=()=>page.getByRole('dialog');
  const ready=async id=>{
   const result=await page.waitForFunction(id=>{const status=document.querySelector('.factory-session-notice [role=status]')?.textContent;return status?.startsWith('Navigation unavailable:')?status:history.state?.factoryRoute===id&&status?.startsWith('Temporary fictional simulation')?status:false;},id);
   assert.match(await result.jsonValue(),/^Temporary fictional simulation/);assert.deepEqual(await page.evaluate(()=>history.state),{factoryRoute:id});
  };
  await page.goto(base+'enterprise/');await ready('overview');const identity=await page.evaluate(()=>window.__lifeIdentity);
  const clean=async()=>{assert.equal(await page.evaluate(()=>window.__lifeIdentity),identity);assert.deepEqual(await page.evaluate(()=>window.__lifeCalls),[]);assert.deepEqual(await page.evaluate(()=>window.__lifeSentinels()),[keys.map(k=>'legacy:'+k),keys.map(k=>'legacy:'+k)]);assert.deepEqual(issues,[]);assert.equal(docs.length,1);};
  const go=async id=>{
   await $('.factory-session-notice a').first().click();await ready('overview');
   const href=base+factoryRoutes[id].path;
   const links=$('main a').filter({visible:true});const index=await links.evaluateAll((els,url)=>els.findIndex(a=>a.href===url||a.href.startsWith(url+'#')||a.href.startsWith(url+'?')),href);
   assert.ok(index>=0,'No canonical overview link to '+id);await links.nth(index).click();await ready(id);await clean();
  };
  const preview=async(label,role)=>{await page.getByLabel('Acting role').selectOption(role);await button(label).click();await dialog().waitFor();};
  const confirmModal=async()=>{await button('Confirm').click();await dialog().waitFor({state:'hidden'});};
  const confirmNative=async selector=>{page.once('dialog',d=>d.accept());await $(selector).click();};
  const json=async selector=>JSON.parse(await $(selector).textContent());
  const executive=makeExecutive({management:native('management-model'),examples:native('management-scenarios'),purchasing:J,maintenance:M,work:W,service:H,stockPolicy:native('aster-stock-policy'),reporting:R});
  const capture=async()=>{
   await go('executive');await $('#capture').click();await page.waitForFunction(()=>document.getElementById('mode-label').textContent==='Captured session evidence'&&!document.getElementById('exec-app').hasAttribute('aria-busy'));
   await $('#evidence-pack > summary').click();await page.waitForFunction(()=>document.getElementById('evidence-pack-json').textContent.trim().length>0);
   const actual=await json('#evidence-pack-json'),model=await executive({read:key=>expected[sources.find(s=>s.key===key).id],capturedAt:actual.capturedAt});
   // The visitor sees JSON evidence, so compare the complete JSON representation.
   // JSON has no signed zero; the native model and fingerprint remain unchanged.
   const serialized=JSON.parse(JSON.stringify(model));
   for(const key of Object.keys(serialized))assert.deepEqual(actual[key],serialized[key],'Executive native parity: '+key);
   const {capturedAt:ignored,...projection}=model;
   const ordered=value=>Array.isArray(value)?value.map(ordered):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,ordered(value[key])])):value;
   assert.equal(actual.evidenceFingerprint.value,digest(ordered(projection)),'Executive canonical evidence fingerprint');
   assert.equal(actual.evidenceFingerprint.algorithm,'SHA-256');
   await clean();return actual;
  };
  // Ladder: exact seven native decisions, including returned work.
  await go('ladder');await button('Load fictional finding').click();
  const identityFields={asset:F.asset,occurrence:F.occurrence},mapped={case:F.corrective,asset:F.asset,replacement:F.replacement};
  const ladderSteps=[
   ['inspect','Preview inspection',{...identityFields,identity:'qr',responses:L.guidedResponses,evidence:F.inspectionEvidence}],
   ['disposition','Preview disposition',{case:F.corrective,asset:F.asset,decision:'replace',evidence:F.inspectionEvidence}],
   ['stage','Preview work scope',{case:F.corrective,replacement:F.replacement,evidence:F.replacementEvidence}],
   ['perform','Preview work record',{...mapped,evidence:'ASTER-LAD-WORK-1'}],
   ['return','Preview return',{case:F.corrective,work:F.corrective+'-V1',evidence:'ASTER-LAD-RETURN-1'}],
   ['perform','Preview work record',{...mapped,evidence:'ASTER-LAD-WORK-2'}],
   ['verify','Preview verification',{case:F.corrective,work:F.corrective+'-V2',evidence:'ASTER-LAD-VERIFY-2'}]];
  const ladderTrace=[];
  for(const [i,[action,label,payload]] of ladderSteps.entries()){
   if(action==='disposition')await page.getByLabel('Disposition decision').selectOption('replace');
   await preview(label,L.roles[action]);if(i===0){await button('Cancel').click();await preview(label,L.roles[action]);}
   await confirmModal();const next=L.journal.preview(expected.ladder,L.journal.command(i,action,L.roles[action],payload));expected.ladder=next.raw;ladderTrace.push(next);
   assert.deepEqual(await json('#case-report'),L.report(next));
  }
  assert.equal(digest(ladderTrace),'e55e78b3ee0bbacd76bfb468499669070d61b38576f1d52a76e0963871a44895');await clean();
  // Stock: native financial and inventory trace, with independently scoped journal.
  await go('stock');const stockSteps=[['request','Record the stock request'],['stage','Stage coded purchase'],['approve','Approve purchase order'],['invoice','Stage supplier invoice'],['receive','Accept 2 bundles'],['receive','Accept 2 bundles'],['post','Post invoice'],['authorize','Authorize payment'],['pay','Record simulated payment'],['transfer','Confirm stock transfer',{quantity:1,unit:SF.unit}],['transfer','Confirm stock transfer',{quantity:3,unit:SF.unit}],['discrepancy','Record count discrepancy',{location:'central',count:1,unit:SF.unit}]];
  const stockTrace=[];
  for(const [i,[action,label,extra]] of stockSteps.entries()){
   if(action==='transfer')await page.getByLabel('Bundles to transfer').fill(String(extra.quantity));
   if(action==='discrepancy'){await page.getByText('Review a count difference',{exact:true}).click();await page.getByLabel('Observed bundles').fill('1');}
   await preview(label,S.roles[action]);await confirmModal();
   const next=stock.journal.preview(expected.stock,stock.journal.command(i,action,S.roles[action],{request:SF.request,stockPoint:SF.stockPoint,item:SF.item,...extra}));expected.stock=next.raw;stockTrace.push(next);
   assert.deepEqual(await json('#stock-report-evidence'),stock.report(next));
  }
  assert.equal(digest(stockTrace),'242a2da37bf360a92a93d0e83b5c95985d6d37136453b249f462609d2f40ba57');await clean();
  await go('hall');for(const step of oracle.release){
   await $('[data-action="'+step.action+'"]').click();await dialog().waitFor();
   assert.equal(await $('#hall-confirm').textContent(),'Confirm decision');
   await $('#hall-confirm').click();await dialog().waitFor({state:'hidden'});expected.ca01=step.raw;
   console.log('CF02_REAL_HALL_STEP '+JSON.stringify({action:step.action,revision:JSON.parse(step.raw).revision}));
  }
  assert.match(await $('#hall-outcome').innerText(),/settled[\s\S]*independent verification/i);assert.match(await $('#hall-totals').textContent(),/Paid\s*\$480\.00/);
  const hallPack=await capture();assert.equal(hallPack.ca01.financial.paid,48000);assert.equal(hallPack.ca01.verification,1);assert.equal(hallPack.sources.filter(row=>row.status==='available').length,3);
  console.log('CF02_REAL_HALL_PASS '+JSON.stringify({ladder:7,stock:12,hall:oracle.release.length,coverage:3}));
  // Lakeside maintenance release and atomic native handoff.
  await go('machine');const condition=M.analyze().cases[0].id,reviewNote='Fictional condition reviewed for the approved routine repair work package.';
  await page.selectOption('#machine-role','Maintenance reviewer');await $('#maintenance-note').fill(reviewNote);await confirmNative('#release-maintenance');
  const reviewed=M.dispatch(M.create(),{id:'MAINT-REVIEW-1',type:'review',actor:M.roles.review,payload:{caseId:condition,decision:'release',note:reviewNote}});
  expected.maintenance=M.serialize(reviewed);await page.selectOption('#machine-role','Maintenance planner');await confirmNative('#stage-maintenance');
  const handoff=M.handoff(reviewed,condition,J.create());expected.maintenance=M.serialize(handoff.maintenance);expected.purchasing=J.serialize(handoff.journey);assert.equal(expected.purchasing,oracle.lakeside[1].raw.purchasing);
  await go('purchasing');let state=handoff.journey;
  const commands=JSON.parse(oracle.lakeside.at(-1).raw.purchasing).commands.slice(state.revision);
  for(const [i,c] of commands.entries()){
   const p=c.payload;let id,selector;await page.selectOption('#journey-role',c.actor);
   if(c.type==='stage'){await $('#journey-request-id').fill(p.requestId);await page.selectOption('#journey-item',p.itemId);await page.selectOption('#journey-purpose',p.purposeId);await $('#journey-quantity').fill(String(p.quantity));id='stage:'+p.requestId;selector='#journey-stage';}
   else if(c.type==='approve'){await page.selectOption('#journey-request-select',p.requestId);await $('#approval-reason').fill(p.reason);id='approve:'+p.requestId;selector='#journey-approve';}
   else if(c.type==='receive'){await page.selectOption('#journey-po-select',p.poLineId);await $('#acceptance-reference').fill(p.receiptReference);await $('#acceptance-quantity').fill(String(p.quantity));id='receive:'+p.poLineId+':'+p.receiptReference;selector='#journey-receive';}
   else if(c.type==='import'){await page.selectOption('#journey-po-select',p.poLineId);await $('#journey-document-id').fill(p.documentId);await $('#journey-invoice-number').fill(p.number);await $('#journey-invoice-quantity').fill(String(p.quantity));await $('#journey-invoice-price').fill((p.priceCents/100).toFixed(2));id='import:'+p.documentId;selector='#journey-import';}
   else if(['post','authorize','pay'].includes(c.type)){await page.selectOption('#journey-document-select',p.documentId);id=c.type+':'+p.documentId;selector='#journey-'+c.type;}
   else throw Error('Uncovered command '+c.type);
   await confirmNative(selector);state=J.dispatch(state,{id,type:c.type,actor:c.actor,payload:p,expectedRevision:state.revision});expected.purchasing=J.serialize(state);
   const totals=R.select(R.compile(state),{costCenter:'all',account:'all',project:'all'}).totals;
   assert.deepEqual(totals,R.select(oracle.lakeside[i+2].report,{costCenter:'all',account:'all',project:'all'}).totals);
   for(const [measure,label] of [['openCommitment','Open commitment'],['invoiced','Posted invoices'],['unpaid','Unpaid balance'],['paid','Cash paid']])assert.equal(await $('#journey-metrics .metric').filter({hasText:label}).locator('strong').textContent(),money(totals[measure]));
  }
  assert.equal(commands.length,20);await go('report');assert.equal(await $('#report-kpis [data-measure="paid"] strong').textContent(),'$1,250.00');
  await $('#report-workflow').click();await ready('purchasing');await clean();
  await go('work');assert.equal(await $('#record-work').isDisabled(),false);
  const original=JSON.parse(oracle.work.recorded).commands[0],verification=JSON.parse(oracle.work.verified).commands.at(-1);
  await $('#work-reference').fill(original.payload.completionReference);await $('#work-performed-at').fill(original.payload.performedAt);await $('#work-note').fill(original.payload.note);
  const recorded=W.dispatch(W.create(),{...original,id:'WORK-EXECUTE-1',payload:{...original.payload,maintenanceCheckpoint:JSON.parse(expected.maintenance),purchasingCheckpoint:JSON.parse(expected.purchasing)}});
  await confirmNative('#record-work');assert.equal(await $('#accept-work').isDisabled(),true);
  await page.selectOption('#work-role','Maintenance verifier');await $('#work-review-reason').fill(verification.payload.reason);await confirmNative('#accept-work');
  const verified=W.dispatch(recorded,{...verification,id:'WORK-VERIFY-2'});expected.work=W.serialize(verified);
  assert.match(await $('#work-gates').innerText(),/Verified complete in simulation/);
  const full=await capture();assert.equal(full.sources.filter(row=>row.status==='available').length,6);assert.equal(full.lakeside.finance.totals.paid,125000);assert.equal(full.lakeside.work.verified.current,1);
  await go('stock');await button('Reset this stock case').click();await button('Cancel').click();assert.deepEqual(await json('#stock-report-evidence'),stock.report(stockTrace.at(-1)));
  await button('Reset this stock case').click();await confirmModal();expected.stock=null;const afterReset=await capture();assert.equal(afterReset.stock,null);assert.equal(afterReset.sources.filter(row=>row.status==='available').length,5);
  console.log('CF02_REAL_LIFECYCLE_PASS '+JSON.stringify({engine:browser.version(),ladder:7,stock:12,hall:oracle.release.length,purchasing:commands.length,verified:full.lakeside.work.verified.current,paid:full.lakeside.finance.totals.paid,ca01Paid:full.ca01.financial.paid,coverage:6,scopedResetCoverage:5,documentRequests:docs.length,legacyCalls:0,issues}));
  await ctx.close();
 }finally{await browser?.close();server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
