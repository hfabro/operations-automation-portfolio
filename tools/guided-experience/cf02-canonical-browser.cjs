'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),port=process.env.TEST_PORT||'4692',base='http://127.0.0.1:'+port+'/operations-automation-portfolio/';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const keys=['portfolio-phase2-connected-v1','portfolio-phase2-machines-v1','portfolio-phase2-work-v1','portfolio-aster-hall-service-v1','portfolio-aster-ladder-v1','portfolio-aster-stock-v1'];
(async()=>{
 const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:port,BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','pipe']});
 let browser;
 try{
  await new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',code=>no(Error('Preview exited '+code)));});
  browser=await chromium.launch({args:['--no-sandbox']});
  const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce',acceptDownloads:false});
  const errors=[],policy=[],failures=[],documents=[],transfers=[];
  await ctx.addInitScript(keys=>{
   const original=Storage.prototype.setItem,read=Storage.prototype.getItem,remove=Storage.prototype.removeItem;
   for(const key of keys)original.call(sessionStorage,key,'legacy-sentinel:'+key);
   window.__factoryLegacyCalls=[];
   for(const [name,fn] of [['setItem',original],['getItem',read],['removeItem',remove]])Storage.prototype[name]=function(key,...args){if(keys.includes(key))window.__factoryLegacyCalls.push([name,key]);return fn.call(this,key,...args);};
   window.__factorySentinels=()=>keys.map(key=>read.call(sessionStorage,key));
   window.__factoryDocumentIdentity=Math.random();
  },keys);
  const page=await ctx.newPage();page.on('pageerror',error=>errors.push(error.message));page.on('requestfailed',request=>failures.push(request.url()+': '+request.failure()?.errorText));page.on('response',response=>{if(response.request().resourceType()==='document')documents.push(response.url());});for(const event of ['download','filechooser'])page.on(event,()=>transfers.push(event));
  await page.exposeFunction('recordFactoryCSP',value=>policy.push(value));await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',event=>window.recordFactoryCSP({directive:event.violatedDirective,blocked:event.blockedURI})));
  const diagnostic=target=>target.evaluate(()=>({url:location.href,historyRoute:history.state?.factoryRoute,notice:document.querySelector('.factory-session-notice [role=status]')?.textContent,coding:document.querySelector('#journey-coding')?.textContent,revision:document.querySelector('#journal-revision')?.textContent,journeyStatus:document.querySelector('#journey-status')?.textContent,itemOptions:document.querySelector('#journey-item')?.options.length,purposeOptions:document.querySelector('#journey-purpose')?.options.length,native:Object.fromEntries(['Journey','ERP','Coding','BusinessReport','Machines','WorkExecution','AsterHallService','AsterStockPolicy'].map(k=>[k,typeof globalThis[k]]))}));
  const ready=async(route,target=page)=>{
   try{
    const status=await target.waitForFunction(route=>{const message=document.querySelector('.factory-session-notice [role=status]')?.textContent;return message?.startsWith('Navigation unavailable:')?message:history.state?.factoryRoute===route&&message?.startsWith('Temporary fictional simulation')?message:false;},route);
    assert.match(await status.jsonValue(),/^Temporary fictional simulation/);
   }catch(error){console.error('CF02_ROUTE_DIAGNOSTIC '+JSON.stringify({route,...await diagnostic(target),errors,policy,failures}));throw error;}
  };
  const shell=async()=>{assert.equal(await page.locator('body > header.site-header').count(),1);assert.equal(await page.locator('main').count(),1);assert.equal(await page.locator('.factory-session-notice').count(),1);assert.equal(await page.locator('body > footer').count(),1);assert.deepEqual(await page.evaluate(()=>window.__factoryLegacyCalls),[]);assert.deepEqual(await page.evaluate(()=>window.__factorySentinels()),keys.map(key=>'legacy-sentinel:'+key));};
  await page.goto(base+'enterprise/index.html#sites');await ready('overview');assert.equal(page.url(),base+'enterprise/#sites');assert.equal(await page.evaluate(()=>document.activeElement.id),'sites');await shell();
  const identity=await page.evaluate(()=>window.__factoryDocumentIdentity);
  await page.locator('main a[href$="/enterprise/executive/"]').first().click();await ready('executive');await page.locator('#exec-app').waitFor({state:'visible'});assert.match(await page.title(),/Executive evidence review/);assert.equal(await page.evaluate(()=>window.__factoryDocumentIdentity),identity);
  await page.locator('#capture').click();await page.waitForFunction(()=>document.getElementById('coverage').textContent.startsWith('0 / 6'));await shell();
  await page.locator('.factory-session-notice a').first().click();await ready('overview');await page.locator('main a[href$="connected-journey.html#journey-heading"]').first().click();await ready('purchasing');await page.locator('#journey-coding dl').waitFor();assert.equal(page.url(),base+'business-intelligence/connected-journey.html#journey-heading');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'journey-heading');assert.match(await page.title(),/Connected purchasing/);
  await page.locator('#journey-request-id').fill('D3H-PILOT-REQUEST');
  // A dismissed native confirmation must leave the journal empty.
  let dismissed=0,accepted=0;
  page.once('dialog',async dialog=>{dismissed++;assert.match(dialog.message(),/Confirm this purchasing action/);await dialog.dismiss();});
  await page.locator('#journey-stage').click();assert.equal(dismissed,1);assert.equal(await page.locator('#journey-request-select option').count(),0);
  page.once('dialog',async dialog=>{accepted++;assert.match(dialog.message(),/Confirm this purchasing action/);await dialog.accept();});
  await page.locator('#journey-stage').click();assert.equal(accepted,1);await page.waitForFunction(()=>Array.from(document.querySelectorAll('#journey-request-select option')).some(x=>x.value==='D3H-PILOT-REQUEST'));
  const record=await page.locator('#journey-audit').textContent();assert.ok(record);await shell();
  await page.locator('.factory-session-notice a').first().click();await ready('overview');await page.locator('main a[href$="/enterprise/executive/"]').first().click();await ready('executive');await page.locator('#exec-app').waitFor({state:'visible'});await page.locator('#capture').click();await page.waitForFunction(()=>document.getElementById('coverage').textContent.startsWith('1 / 6'));await page.locator('#evidence-pack > summary').click();await page.waitForFunction(()=>document.getElementById('evidence-pack').open&&document.getElementById('evidence-pack-json').textContent.trim().length>0);const pack=JSON.parse(await page.locator('#evidence-pack-json').textContent());assert.equal(pack.sources.find(x=>x.id==='purchasing').revision,1);
  await page.goBack();await ready('overview');await page.goBack();await ready('purchasing');assert.equal(await page.locator('#journey-audit').textContent(),record);await page.goForward();await ready('overview');
  assert.equal(await page.evaluate(()=>window.__factoryDocumentIdentity),identity);assert.equal(documents.length,1);assert.deepEqual(await page.evaluate(()=>history.state),{factoryRoute:'overview'});
  // Denied history must not unmount a working session.
  await page.evaluate(()=>{window.__realPush=history.pushState;history.pushState=()=>{throw Error('history denied');};});
  await page.locator('main a[href$="/enterprise/executive/"]').first().click();await page.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]').textContent.includes('history denied'));
  assert.equal(await page.locator('#enterprise-title').count(),1);assert.equal(await page.getByRole('link',{name:'Open destination in a new session'}).isVisible(),true);await page.evaluate(()=>{history.pushState=window.__realPush;});
  await page.locator('main a[href$="connected-journey.html#journey-heading"]').first().click();await ready('purchasing');assert.equal(await page.locator('#journey-audit').textContent(),record);
  await page.reload();await ready('purchasing');try{await page.locator('#journey-coding dl').waitFor();}catch(error){console.error('CF02_RELOAD_DIAGNOSTIC '+JSON.stringify({...await diagnostic(page),errors,policy,failures}));throw error;}assert.equal(await page.locator('#journey-request-select option').count(),0);assert.notEqual(await page.evaluate(()=>window.__factoryDocumentIdentity),identity);assert.deepEqual(await page.evaluate(()=>[AsterHallPolicy,AsterStockPolicy].map(policy=>({id:policy.id,master:Journey.forProfile(policy.id).create().master.version}))),[{id:'ASTER-HALL-CA01-POLICY-1',master:'ASTER-HALL-CA01-POLICY-1'},{id:'ASTER-HALL-STOCK-POLICY-1',master:'ASTER-HALL-STOCK-POLICY-1'}]);await shell();
  // Modified activation opens the native destination in a fresh document.
  await page.locator('.factory-session-notice a').first().click();await ready('overview');
  const popupPromise=ctx.waitForEvent('page');
  await page.locator('main a[href$="/enterprise/executive/"]').first().click({modifiers:['Control']});
  const popup=await popupPromise;await ready('executive',popup);await popup.locator('#exec-app').waitFor({state:'visible'});
  assert.equal(page.url(),base+'enterprise/');assert.notEqual(await popup.evaluate(()=>window.__factoryDocumentIdentity),await page.evaluate(()=>window.__factoryDocumentIdentity));
  await popup.locator('#capture').click();await popup.waitForFunction(()=>document.getElementById('coverage').textContent.startsWith('0 / 6'));await popup.close();
  const direct=await ctx.newPage();await direct.goto(base+'enterprise/executive/index.html?role=finance#review-evidence');await ready('executive',direct);await direct.locator('#exec-app').waitFor({state:'visible'});
  assert.equal(direct.url(),base+'enterprise/executive/#review-evidence');assert.equal(await direct.locator('#role').inputValue(),'finance');assert.equal(await direct.evaluate(()=>document.activeElement.id),'review-evidence');
  await direct.locator('.factory-session-notice a').first().click();await ready('overview',direct);await direct.goBack();await ready('executive',direct);assert.equal(await direct.evaluate(()=>document.activeElement.id),'review-evidence');await direct.goForward();await ready('overview',direct);await direct.close();
  // Gate the native digest in test only. A user focus move or departure must revoke deferred fragment focus.
  const delayed=await ctx.newPage();delayed.on('pageerror',error=>errors.push(error.message));delayed.on('requestfailed',request=>failures.push(request.url()+': '+request.failure()?.errorText));
  await delayed.addInitScript(()=>{
   const original=crypto.subtle.digest.bind(crypto.subtle),gate={armed:true,pending:false,settled:0,release:null};window.__execDigestGate=gate;
   crypto.subtle.digest=async(...args)=>{const hold=gate.armed;if(hold)gate.armed=false;const bytes=await original(...args);if(hold){await new Promise(resolve=>{gate.release=resolve;gate.pending=true;});gate.pending=false;gate.settled++;}return bytes;};
  });
  await delayed.goto(base+'enterprise/executive/index.html?role=finance#review-evidence');await delayed.waitForFunction(()=>window.__execDigestGate.pending&&document.querySelector('#exec-app')?.hidden);
  await delayed.keyboard.press('Tab');const movedFocus=await delayed.evaluate(()=>{const el=document.activeElement;return {tag:el.tagName,id:el.id,href:el.getAttribute('href')};});assert.notEqual(movedFocus.tag,'BODY');
  await delayed.evaluate(()=>window.__execDigestGate.release());await ready('executive',delayed);assert.deepEqual(await delayed.evaluate(()=>{const el=document.activeElement;return {tag:el.tagName,id:el.id,href:el.getAttribute('href')};}),movedFocus);
  await delayed.locator('.factory-session-notice a').first().click();await ready('overview',delayed);
  await delayed.evaluate(()=>{window.__execDigestGate.armed=true;});await delayed.goBack();await delayed.waitForFunction(()=>window.__execDigestGate.pending&&document.querySelector('#exec-app')?.hidden);
  await delayed.locator('.factory-session-notice a').first().click();await ready('overview',delayed);const departedFocus=await delayed.evaluate(()=>document.activeElement.id);
  await delayed.evaluate(()=>window.__execDigestGate.release());await delayed.waitForFunction(()=>window.__execDigestGate.settled===2);await delayed.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.equal(await delayed.locator('#exec-app').count(),0);assert.equal(await delayed.evaluate(()=>document.activeElement.id),departedFocus);assert.equal(await delayed.evaluate(()=>history.state.factoryRoute),'overview');await ready('overview',delayed);await delayed.close();
  // Actual invoice source receipt round trip; defer a destination module, then change the native journal.
  const invoice=await ctx.newPage();invoice.on('pageerror',error=>errors.push(error.message));invoice.on('requestfailed',request=>failures.push(request.url()+': '+request.failure()?.errorText));
  await invoice.goto(base+'business-intelligence/connected-journey.html');await ready('purchasing',invoice);
  const invoiceIdentity=await invoice.evaluate(()=>window.__factoryDocumentIdentity),i=s=>invoice.locator(s);
  const confirm=async selector=>{invoice.once('dialog',d=>d.accept());await i(selector).click();};
  await i('#journey-request-id').fill('INVOICE-GUARD-1');await i('#journey-item').selectOption('ITEM-FILTER');await i('#journey-purpose').selectOption('WORK-FILTER');await i('#journey-quantity').fill('1');await confirm('#journey-stage');
  await i('#journey-role').selectOption('Purchasing approver');await i('#journey-request-select').selectOption('INVOICE-GUARD-1');await confirm('#journey-approve');
  await i('main a[href$="document-inbox.html#context-heading"]').click();await ready('inbox',invoice);
  await i('#inbox-capture').click();await i('#inbox-captured').waitFor();await i('#inbox-context-example').click();
  await invoice.waitForFunction(()=>!document.getElementById('inbox-results').hidden&&document.getElementById('inbox-results').getAttribute('aria-busy')==='false');
  await i('#inbox-stage-role').selectOption('AP');await confirm('#inbox-stage-button');await i('#inbox-invoice-handoffs a').first().waitFor();
  const handoff=new URL(await i('#inbox-invoice-handoffs a').first().getAttribute('href'),invoice.url()),invoiceId=handoff.searchParams.get('invoice');assert.ok(invoiceId);
  await i('#inbox-invoice-handoffs a').first().click();await ready('purchasing',invoice);assert.equal(await i('#journey-document-select').inputValue(),invoiceId);await i('#invoice-trail-content').waitFor();
  assert.equal(new URL(invoice.url()).search,'');assert.deepEqual(await invoice.evaluate(()=>history.state),{factoryRoute:'purchasing'});
  const reportLink=i('#invoice-trail-financial a');const beforeURL=invoice.url();
  let release,held;const waiting=new Promise(resolve=>{held=resolve;});const gate=new Promise(resolve=>{release=resolve;});
  await invoice.route(/\/scripts\/factory-views\/report\.js\?v=[a-f0-9]{16}$/,async route=>{held();await gate;await route.continue();});
  await reportLink.click();await Promise.race([waiting,new Promise((_,reject)=>{const timer=setTimeout(()=>reject(Error('Versioned report request was not intercepted')),15000);timer.unref();})]);
  await i('#journey-role').selectOption('Requester');await i('#journey-request-id').fill('INVOICE-GUARD-2');await confirm('#journey-stage');const changedAudit=await i('#journey-audit').textContent();assert.match(changedAudit,/INVOICE-GUARD-2/);
  release();await invoice.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Handoff held:'));
  assert.equal(invoice.url(),beforeURL);assert.equal(await i('#journey-audit').textContent(),changedAudit);
  await invoice.unroute(/\/scripts\/factory-views\/report\.js\?v=[a-f0-9]{16}$/);
  await i('#invoice-trail-refresh').click();await i('#invoice-trail-content').waitFor();await reportLink.click();await ready('report',invoice);
  assert.equal(new URL(invoice.url()).search,'');assert.match(await i('#report-document-detail').innerText(),new RegExp(invoiceId));
  await i('#report-workflow').click();await ready('purchasing',invoice);await i('#invoice-trail-content').waitFor();assert.equal(await i('#journey-document-select').inputValue(),invoiceId);
  assert.equal(await invoice.evaluate(()=>window.__factoryDocumentIdentity),invoiceIdentity);assert.deepEqual(await invoice.evaluate(()=>window.__factoryLegacyCalls),[]);assert.deepEqual(await invoice.evaluate(()=>window.__factorySentinels()),keys.map(key=>'legacy-sentinel:'+key));await invoice.close();
  // D12: orient the mounted guide, not the native static node discarded on initial entry.
  const guided=await ctx.newPage();guided.on('pageerror',error=>errors.push(error.message));
  const guideURL=base+'business-intelligence/management-overview.html',fragment='#management-review-guide';
  await guided.goto(guideURL+'?review=1'+fragment);await ready('management',guided);
  assert.equal(guided.url(),guideURL+fragment);assert.equal(await guided.locator(fragment).getAttribute('open'),'');
  assert.equal(await guided.locator('#management-example').getAttribute('aria-pressed'),'true');
  assert.ok(await guided.evaluate(()=>document.activeElement===document.querySelector('#management-review-guide > summary')),'native guide summary focus');
  const orientation=()=>guided.evaluate(()=>{const r=document.querySelector('#management-review-guide > summary').getBoundingClientRect(),header=document.querySelector('body > header.site-header'),b=header.getBoundingClientRect(),sticky=['sticky','fixed'].includes(getComputedStyle(header).position)?Math.max(0,b.bottom):0;return {top:r.top,bottom:r.bottom,viewport:innerHeight,sticky};});
  const fit=await orientation();assert.ok(fit.top>=fit.sticky-1&&fit.bottom<=fit.viewport+1,JSON.stringify(fit));
  await guided.keyboard.press('Tab');assert.ok(await guided.evaluate(()=>document.activeElement===document.querySelector('#management-review-guide .management-review-stops a')),'native Tab reaches the first guide stop');
  const guideHistory=await guided.evaluate(()=>history.length);
  await guided.locator('.management-review-stops a').first().click();await ready('management',guided);assert.equal(new URL(guided.url()).hash,'#finance-heading');assert.equal(await guided.evaluate(()=>document.activeElement.id),'finance-heading');
  await guided.goBack();await ready('management',guided);assert.equal(guided.url(),guideURL+fragment);assert.equal(await guided.evaluate(()=>history.length),guideHistory+1);assert.ok(await guided.evaluate(()=>document.activeElement===document.querySelector('#management-review-guide > summary')),'native guide summary focus');await guided.close();
  const closed=await ctx.newPage();
  await closed.goto(guideURL+fragment);await ready('management',closed);
  const closedState=()=>closed.evaluate(()=>{const guide=document.querySelector('#management-review-guide'),a=document.activeElement;return {summary:a===guide.querySelector('summary'),open:guide.open,tabindex:guide.getAttribute('tabindex'),metric:a===document.querySelector('[data-measure="ordered"]'),first:a===guide.querySelector('.management-review-stops a')};});
  const checkClosed=async()=>{let state=await closedState();assert.equal(state.summary,true);assert.equal(state.open,false);assert.equal(state.tabindex,null);await closed.keyboard.press('Tab');assert.equal((await closedState()).metric,true);await closed.keyboard.press('Shift+Tab');assert.equal((await closedState()).summary,true);await closed.keyboard.press('Enter');assert.equal((await closedState()).open,true);await closed.keyboard.press('Tab');assert.equal((await closedState()).first,true);};
  await checkClosed();
  await closed.reload();await ready('management',closed);await checkClosed();
  await closed.close();
  const invalid=await ctx.newPage();await invalid.goto(base+'business-intelligence/connected-journey.html?request=R&invoice=I');await invalid.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.includes('Choose one purchasing record identity'));assert.deepEqual(await invalid.evaluate(()=>window.__factoryLegacyCalls),[]);await invalid.close();
  console.log('CF02_INVOICE_GUARD_PASS '+JSON.stringify({receipt:true,exactInvoice:invoiceId,asyncDriftHeld:true,roundTrip:true,ambiguousRefused:true,privateHistory:true,legacyCalls:0}));
  const nojs=await browser.newContext({javaScriptEnabled:false});const fallback=await nojs.newPage();await fallback.goto(base+'enterprise/');assert.equal(await fallback.locator('#enterprise-title').isVisible(),true);await fallback.locator('main a[href$="/enterprise/executive/"]').first().click();assert.equal(await fallback.locator('h1').count(),1);await nojs.close();
  assert.deepEqual(errors,[]);assert.deepEqual(policy,[]);assert.deepEqual(failures,[]);assert.deepEqual(transfers,[]);
  console.log('CF02_CANONICAL_PILOT_PASS '+JSON.stringify({engine:browser.version(),threeCanonicalRoutes:true,aliasAndFragment:true,historyPrivacy:true,purchasingNativeStage:true,executiveCurrentCapture:true,deniedHistoryRecovery:true,confirmationCancellation:true,modifiedLinkFreshTab:true,executiveFragmentFocus:true,executiveHistoryFocus:true,userFocusPreserved:true,lateInitialFocusRevoked:true,reloadClean:true,legacyCalls:0,legacySentinels:6,noScript:true,errors,policy,failures,transfers}));
  await ctx.close();
 }finally{await browser?.close();server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
