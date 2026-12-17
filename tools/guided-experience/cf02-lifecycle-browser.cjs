'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events'),{randomInt,createHash}=require('node:crypto');
const {monitor}=require('./cf02-browser.cjs'),{exercise}=require('./cf02-memory.test.cjs');
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright'),root=path.resolve(__dirname,'../..'),port=randomInt(9400,9700);
const origin='http://127.0.0.1:'+port,base=origin+'/operations-automation-portfolio/',host=base+'tools/guided-experience/cf02-lifecycle-host.html',moduleURL=base+'tools/guided-experience/cf02-lifecycle-host.mjs',setup=base+'__cf02_lifecycle_setup';
const read=file=>fs.readFileSync(file,'utf8'),digest=x=>createHash('sha256').update(x).digest('hex');
const title='From critical finding to verified disposition',overview='Factory overview',open='Review the ladder corrective-action case',back='Return to the Aster Works hall';
const heading=(page,name)=>page.getByRole('heading',{name,exact:true}).waitFor();
const button=(page,name)=>page.getByRole('button',{name,exact:true});
const snap=page=>page.evaluate(()=>window.cf02Lifecycle.snapshot());
const audit=page=>page.evaluate(()=>window.__cf02Audit.inspect());
const dialog=page=>page.getByRole('dialog');
const wait=page=>page.waitForFunction(()=>!!window.cf02Lifecycle);
const report=async page=>JSON.parse(await page.locator('#case-report').textContent());
async function preview(page,label,role){await page.getByLabel('Acting role').selectOption(role);await button(page,label).click();await dialog(page).waitFor();}
async function confirm(page,revision){await button(page,'Confirm').click();await dialog(page).waitFor({state:'hidden'});if(revision!==undefined)assert.match(await page.locator('#case-status').innerText(),new RegExp('revision '+revision+'\\.'));}
async function checkFocus(page,selector){assert.equal(await page.locator(selector).evaluate(el=>el===document.activeElement),true,selector+' focus');}
(async()=>{
 const oracle=await exercise(),{registry}=await import('./cf02-proof-host.mjs'),L=await import('../../enterprise/ladder/ladder-case.js');
 const F=L.fixture,identity={asset:F.asset,occurrence:F.occurrence},mapped={case:F.corrective,asset:F.asset,replacement:F.replacement};
 const steps=[
 ['inspect',{...identity,identity:'qr',responses:L.guidedResponses,evidence:F.inspectionEvidence}],
 ['disposition',{case:F.corrective,asset:F.asset,decision:'replace',evidence:F.inspectionEvidence}],
 ['stage',{case:F.corrective,replacement:F.replacement,evidence:F.replacementEvidence}],
 ['perform',{...mapped,evidence:'ASTER-LAD-WORK-1'}],
 ['return',{case:F.corrective,work:F.corrective+'-V1',evidence:'ASTER-LAD-RETURN-1'}],
 ['perform',{...mapped,evidence:'ASTER-LAD-WORK-2'}],
 ['verify',{case:F.corrective,work:F.corrective+'-V2',evidence:'ASTER-LAD-VERIFY-2'}]];
 const native=steps.reduce((out,[action,payload],index)=>[...out,L.journal.preview(out.at(-1)?.raw??null,L.journal.command(index,action,L.roles[action],payload))],[]);
 assert.equal(digest(JSON.stringify(native)),'e55e78b3ee0bbacd76bfb468499669070d61b38576f1d52a76e0963871a44895','Retain exact D3b ladder trace');
 const Stock=await import('../../enterprise/replenishment/stock-case.js'),nativeRule=name=>require('../bi-prototype/preview/'+name+'.js');
 const stock=Stock.createStockCase(nativeRule('aster-stock-policy'),nativeRule('journey-rules'),nativeRule('report-model')),SF=Stock.fixture;
 const stockScope={request:SF.request,stockPoint:SF.stockPoint,item:SF.item};
 const stockSteps=[['request','Record the stock request'],['stage','Stage coded purchase'],['approve','Approve purchase order'],['invoice','Stage supplier invoice'],['receive','Accept 2 bundles'],['receive','Accept 2 bundles'],['post','Post invoice'],['authorize','Authorize payment'],['pay','Record simulated payment'],['transfer','Confirm stock transfer',{quantity:1,unit:SF.unit}],['transfer','Confirm stock transfer',{quantity:3,unit:SF.unit}],['discrepancy','Record count discrepancy',{location:'central',count:1,unit:SF.unit}]];
 const stockNative=stockSteps.reduce((out,[action,,extra],index)=>[...out,stock.journal.preview(out.at(-1)?.raw??null,stock.journal.command(index,action,Stock.roles[action],{...stockScope,...extra}))],[]);
 const stockTitle='From an empty stock point to a reconciled refill',stockOpen='Review the stock replenishment case';
 const stockReport=async page=>JSON.parse(await page.locator('#stock-report-evidence').textContent());
 const verifySources=async(page,ladder,stockRaw)=>assert.deepEqual(await snap(page),{...oracle.empty,ladder,stock:stockRaw},'Only the two admitted sources may change');
 const checkStock=async(page,index,ladder)=>{
  await verifySources(page,ladder,stockNative[index].raw);const result=await stockReport(page);assert.deepEqual(result,stock.report(stockNative[index]));
  assert.equal(result.inventory.central+result.inventory.point,SF.openingCentral+result.inventory.received);
  if(index===3||index===4){assert.equal(result.invoice.status,'Held');assert.equal(await button(page,'Post invoice').count(),0);}
  if(index===5)assert.equal(result.invoice.status,'Ready');
  if(index===8){assert.equal(result.requestStatus,'Open');assert.deepEqual([result.finances.invoiced,result.finances.paid,result.finances.unpaid],[4800,4800,0]);}
  if(index>=10){assert.deepEqual(result.inventory,{central:2,point:4,total:6,received:4,transferred:4,outstanding:0});assert.deepEqual([result.finances.invoiced,result.finances.paid,result.finances.unpaid],[4800,4800,0]);}
 };
 const doStock=async(page,index,ladder)=>{
  const [action,label,extra]=stockSteps[index];if(action==='transfer')await page.getByLabel('Bundles to transfer').fill(String(extra.quantity));
  if(action==='discrepancy'){await page.getByText('Review a count difference',{exact:true}).click();await page.getByLabel('Observed bundles').fill('1');}
  await preview(page,label,Stock.roles[action]);const before=await snap(page);assert.equal(before.stock,index?stockNative[index-1].raw:null);
  const count=await page.evaluate(()=>window.cf02Lifecycle.writes());await page.locator('#stock-confirm').evaluate(el=>{el.click();el.click();});
  await dialog(page).waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>window.cf02Lifecycle.writes()),count+1,'Exactly one write per confirmed stock action');
  await checkStock(page,index,ladder);
 };
 assert.equal(digest(JSON.stringify(stockNative)),'242a2da37bf360a92a93d0e83b5c95985d6d37136453b249f462609d2f40ba57','Retain D3c stock trace');
 assert.equal(digest(JSON.stringify(oracle)),'94b9c76a5cbe0737cfed813ff17fdbe982be2c4a3983d47c40cde63b11ecc4c0','Retain D3 core trace');
 const Hall=nativeRule('aster-hall-service'),hallTitle='CA-01 compressor service';
 const hallTrace=oracle.release;
 const seeds=Object.fromEntries(registry.map(({id,key})=>[key,id==='ladder'?native.at(-1).raw:id==='stock'?oracle.distinct.stock:id==='ca01'?oracle.monitor.raw:oracle.work.sources[id]]));
 seeds['cf02-unrelated-sentinel']='unchanged';assert.ok(Object.values(seeds).every(x=>typeof x==='string'));
 // Test server routes only two fixture files. Compose from a fixed, checked-in canonical main,
 // not visitor input, remote content, or runtime HTML fetched into the application.
 const canonical=read(path.join(root,'enterprise/ladder/index.html'));
 const match=canonical.match(/<main id="main"[^>]*>([\s\S]*?)<\/main>/);assert.ok(match,'Canonical ladder main');
 let markup=match[1];const link='href="../../enterprise/#sites"',copy='This case has its own journal in the temporary factory session.';
 assert.equal(markup.split(link).length,3);assert.equal(markup.split(copy).length,2);
 markup=markup.replaceAll(link,link+' data-factory-route="overview"').replace(copy,'This test case has its own temporary in-memory journal.');
 const shell=read(path.join(__dirname,'cf02-lifecycle-host.html')),marker='<!-- CANONICAL_LADDER_MAIN -->';
 assert.equal(shell.split(marker).length,2);
 const stockCanonical=read(path.join(root,'enterprise/replenishment/index.html')),stockMatch=stockCanonical.match(/<main id="main"[^>]*>([\s\S]*?)<\/main>/);
 assert.ok(stockMatch,'Canonical stock main');const stockMarker='<!-- CANONICAL_STOCK_MAIN -->';assert.equal(shell.split(stockMarker).length,2);
 const stockLink='href="../#sites"';assert.equal(stockMatch[1].split(stockLink).length,2);assert.equal(stockMatch[1].split(copy).length,2);
 const stockMarkup=stockMatch[1].replace(stockLink,link+' data-factory-route="overview"').replace(copy,'This test case has its own temporary in-memory journal.');
 const hallCanonical=read(path.join(root,'business-intelligence/aster-hall-service.html')),hallMatch=hallCanonical.match(/<main id="main"[^>]*>([\s\S]*?)<\/main>/);
 assert.ok(hallMatch,'Canonical Hall generated main');
 const hallMarker='<!-- CANONICAL_HALL_MAIN -->';assert.equal(shell.split(hallMarker).length,2);
 // Rebase native links from the generated BI document to the harness directory, preserving destinations.
 const publicHall=base+'business-intelligence/aster-hall-service.html';
 let hallMarkup=hallMatch[1].replace(/href="([^"]+)"/g,(_,href)=>{
  if(href.startsWith('#'))return 'href="'+href+'"';
  const target=new URL(href,publicHall);
  return 'href="'+target.pathname+target.search+target.hash+'"';
 });
 hallMarkup='<nav aria-label="Pilot navigation"><a href="../../enterprise/#sites" data-factory-route="overview">Return to factory overview</a></nav>'+hallMarkup;
 const machineCanonical=read(path.join(root,'business-intelligence/machine-intelligence.html')),machineMatch=machineCanonical.match(/<main id="main"[^>]*>([\s\S]*?)<\/main>/);
 assert.ok(machineMatch,'Canonical machine main');const machineMarker='<!-- CANONICAL_MACHINE_MAIN -->';assert.equal(shell.split(machineMarker).length,2);
 const machineMarkup='<nav aria-label="Pilot navigation"><a href="../../enterprise/#sites" data-factory-route="overview">Return to factory overview</a></nav>'+machineMatch[1].replace(/href="([^"]+)"/g,(_,href)=>{if(href.startsWith('#'))return 'href="'+href+'"';const u=new URL(href.replaceAll('&amp;','&'),base+'business-intelligence/machine-intelligence.html');return 'href="'+u.pathname+u.search.replaceAll('&','&amp;')+u.hash+'"';});
 const reportCanonical=read(path.join(root,'business-intelligence/business-report.html')),reportMatch=reportCanonical.match(/<main id="main"[^>]*>([\s\S]*?)<\/main>/);
 assert.ok(reportMatch,'Canonical report main');const reportMarker='<!-- CANONICAL_REPORT_MAIN -->';assert.equal(shell.split(reportMarker).length,2);
 const reportMarkup='<nav aria-label="Pilot navigation"><a href="../../enterprise/#sites" data-factory-route="overview">Return to factory overview</a></nav>'+reportMatch[1].replace(/href="([^"]+)"/g,(_,href)=>{if(href.startsWith('#'))return 'href="'+href+'"';const u=new URL(href.replaceAll('&amp;','&'),base+'business-intelligence/business-report.html');return 'href="'+u.pathname+u.search.replaceAll('&','&amp;')+u.hash+'"';});
 const workCanonical=read(path.join(root,'business-intelligence/work-execution.html')),workMatch=workCanonical.match(/<main id="main"[^>]*>([\s\S]*?)<\/main>/);
 assert.ok(workMatch,'Canonical work main');const workMarker='<!-- CANONICAL_WORK_MAIN -->';assert.equal(shell.split(workMarker).length,2);
 const workMarkup='<nav aria-label="Pilot navigation"><a href="../../enterprise/#sites" data-factory-route="overview">Return to factory overview</a></nav>'+workMatch[1].replace(/href="([^"]+)"/g,(_,href)=>{if(href.startsWith('#'))return 'href="'+href+'"';const u=new URL(href.replaceAll('&amp;','&'),base+'business-intelligence/work-execution.html');return 'href="'+u.pathname+u.search.replaceAll('&','&amp;')+u.hash+'"';});
 const purchaseCanonical=read(path.join(root,'business-intelligence/connected-journey.html')),purchaseMatch=purchaseCanonical.match(/<main id="main"[^>]*>([\s\S]*?)<\/main>/);
 assert.ok(purchaseMatch,'Canonical purchasing main');const purchaseMarker='<!-- CANONICAL_PURCHASING_MAIN -->';assert.equal(shell.split(purchaseMarker).length,2);
 const purchaseMarkup='<nav aria-label="Pilot navigation"><a href="../../enterprise/#sites" data-factory-route="overview">Return to factory overview</a></nav>'+purchaseMatch[1].replace(/href="([^"]+)"/g,(_,href)=>{if(href.startsWith('#'))return 'href="'+href+'"';const u=new URL(href.replaceAll('&amp;','&'),base+'business-intelligence/connected-journey.html');return 'href="'+u.pathname+u.search.replaceAll('&','&amp;')+u.hash+'"';});
 const intakeMarkup=name=>{
  const canonical=read(path.join(root,'business-intelligence',name+'.html')),match=canonical.match(/<main id="main"[^>]*>([\s\S]*?)<\/main>/);assert.ok(match,'Canonical intake main: '+name);
  return '<nav aria-label="Pilot navigation"><a href="../../enterprise/#sites" data-factory-route="overview">Return to factory overview</a></nav>'+match[1].replace(/href="([^"]+)"/g,(_,href)=>{if(href.startsWith('#'))return 'href="'+href+'"';const u=new URL(href.replaceAll('&amp;','&'),base+'business-intelligence/'+name+'.html');return 'href="'+u.pathname+u.search.replaceAll('&','&amp;')+u.hash+'"';});
 };
 const inboxMarker='<!-- CANONICAL_INBOX_MAIN -->',batchMarker='<!-- CANONICAL_BATCH_MAIN -->';
 assert.equal(shell.split(inboxMarker).length,2);assert.equal(shell.split(batchMarker).length,2);
 const executiveCanonical=read(path.join(root,'enterprise/executive/index.html')),executiveMatch=executiveCanonical.match(/<main id="main"[^>]*>([\s\S]*?)<\/main>/);
 const executiveMarker='<!-- CANONICAL_EXECUTIVE_MAIN -->';assert.ok(executiveMatch);assert.equal(shell.split(executiveMarker).length,2);
 const executiveMarkup='<nav aria-label="Pilot navigation"><a href="../../enterprise/#sites" data-factory-route="overview">Return to factory overview</a></nav>'+executiveMatch[1].replace(/href="([^"]+)"/g,(_,href)=>{if(href.startsWith('#'))return 'href="'+href+'"';const u=new URL(href.replaceAll('&amp;','&'),base+'enterprise/executive/');return 'href="'+u.pathname+u.search.replaceAll('&','&amp;')+u.hash+'"';});
 const managementMarker='<!-- CANONICAL_MANAGEMENT_MAIN -->',financeMarker='<!-- CANONICAL_FINANCE_MAIN -->';
 assert.equal(shell.split(managementMarker).length,2);assert.equal(shell.split(financeMarker).length,2);
 const methodsMarker='<!-- CANONICAL_METHODS_MAIN -->';assert.equal(shell.split(methodsMarker).length,2);
 const showcaseMarker='<!-- CANONICAL_SHOWCASE_MAIN -->';assert.equal(shell.split(showcaseMarker).length,2);
 const documentHTML=shell.replace(showcaseMarker,intakeMarkup('index')).replace(methodsMarker,intakeMarkup('data-and-methods')).replace(managementMarker,intakeMarkup('management-overview')).replace(financeMarker,intakeMarkup('finance-resolution')).replace(executiveMarker,executiveMarkup).replace(marker,markup).replace(stockMarker,stockMarkup).replace(hallMarker,hallMarkup).replace(machineMarker,machineMarkup).replace(reportMarker,reportMarkup).replace(workMarker,workMarkup).replace(purchaseMarker,purchaseMarkup).replace(inboxMarker,intakeMarkup('document-inbox')).replace(batchMarker,intakeMarkup('invoice-batch'));
 const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','inherit']});
 let browser;
 try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('Preview exited '+code)})]);
  browser=await playwright.chromium.launch();
  const ctx=await browser.newContext({viewport:{width:390,height:900},reducedMotion:'reduce',acceptDownloads:false});
  assert.equal((await ctx.request.get(host)).status(),404);
  const exact=route=>new URL(route.request().url()).pathname===new URL(host).pathname;
  await ctx.route(host+'*',route=>exact(route)?route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:documentHTML}):route.continue());
  await ctx.route(moduleURL,route=>route.fulfill({status:200,contentType:'text/javascript; charset=utf-8',body:read(path.join(__dirname,'cf02-lifecycle-host.mjs'))}));
  await ctx.route(setup,route=>route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:'<!doctype html><title>Isolated setup</title>'}));
  const errors=[],failures=[],transfers=[],requests=[],events=[];
  const measured=async page=>{
   await page.goto(setup);await page.evaluate(values=>{for(const storage of [localStorage,sessionStorage])for(const [key,value] of Object.entries(values))storage.setItem(key,value);},seeds);
   await page.addInitScript(monitor,Object.keys(seeds));
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{const s=m.text();if(s.startsWith('CF02_LIFECYCLE_EVENT '))events.push(JSON.parse(s.slice(21)));if(/Content Security Policy|Refused to/i.test(s))errors.push(s);});
   page.on('request',r=>requests.push({url:r.url(),method:r.method()}));page.on('requestfailed',r=>failures.push(r.url()));
   page.on('download',()=>transfers.push('download'));page.on('filechooser',()=>transfers.push('filechooser'));
  };
  const clean=async page=>{const observation=await audit(page);assert.deepEqual(observation.events,[]);assert.deepEqual(observation.sentinels,{local:seeds,session:seeds});};
  const p=await ctx.newPage();await measured(p);await p.goto(host);await wait(p);await heading(p,overview);assert.deepEqual(await snap(p),oracle.empty);
  await p.getByRole('link',{name:open}).click();await heading(p,title);await checkFocus(p,'h1');
  assert.equal(p.url(),host+'?view=ladder');assert.deepEqual(await p.evaluate(()=>history.state),{factoryRoute:'ladder'});
  await button(p,'Load fictional finding').click();await preview(p,'Preview inspection','Inspector');
  assert.deepEqual(await snap(p),oracle.empty);
  await p.evaluate(()=>window.cf02Lifecycle.remember());await p.goBack();await heading(p,overview);await checkFocus(p,'[data-factory-route="ladder"]');
  assert.equal(await dialog(p).count(),0);assert.deepEqual(await snap(p),oracle.empty);
  await p.goForward();await heading(p,title);await checkFocus(p,'h1');assert.equal(await dialog(p).isVisible(),false);
  assert.match(await p.evaluate(raw=>window.cf02Lifecycle.stale(raw),native[0].raw),/revoked/);assert.deepEqual(await snap(p),oracle.empty);
  await button(p,'Load fictional finding').click();await preview(p,'Preview inspection','Inspector');await p.keyboard.press('Escape');await dialog(p).waitFor({state:'hidden'});assert.deepEqual(await snap(p),oracle.empty);
  await preview(p,'Preview inspection','Inspector');await confirm(p,1);
  const verifiedStep=async(index)=>{assert.equal((await snap(p)).ladder,native[index].raw,'one native command per confirmation');assert.deepEqual(await report(p),L.report(native[index]));};
  await verifiedStep(0);
  // Navigate without swallowing native fragments, unrelated anchors or modified clicks.
  const nativeClicks=await p.evaluate(()=>{const root=document.getElementById('main'),target=root.querySelector('a[href="#evidence"]'),unrelated=root.querySelector('a[href="../../demos/ladder-inspection/"]'),admitted=root.querySelector('[data-factory-route="overview"]');const test=(el,options={})=>{const event=new MouseEvent('click',{bubbles:true,cancelable:true,button:0,...options});let prevented;const stop=e=>{if(e===event){prevented=e.defaultPrevented;e.preventDefault();}};document.addEventListener('click',stop,{once:true});el.dispatchEvent(event);return prevented;};return [test(target),test(unrelated),test(admitted,{ctrlKey:true}),test(admitted,{metaKey:true}),test(admitted,{shiftKey:true}),test(admitted,{altKey:true})];});assert.deepEqual(nativeClicks,[false,false,false,false,false,false]);
  const toOverview=async(page,route)=>{await page.locator('a[data-factory-route="overview"]').first().click();await heading(page,overview);await checkFocus(page,'[data-factory-route="'+route+'"]');};
  const toCase=async(page,route)=>{await page.locator('a[data-factory-route="'+route+'"]').click();await heading(page,route==='ladder'?title:stockTitle);await checkFocus(page,'h1');};
  const foreignReset=async(page,route,ladder,stockRaw)=>{
   const keys={ladder:L.key,stock:Stock.key},bytes={ladder,stock:stockRaw},other=route==='ladder'?'stock':'ladder';
   for(const expected of [{[keys[other]]:bytes[other]},{[keys[route]]:bytes[route],[keys[other]]:bytes[other]}]){
    const count=await page.evaluate(()=>window.cf02Lifecycle.writes());assert.match(await page.evaluate(x=>window.cf02Lifecycle.attemptReset(x),expected),/Reset outside mounted source/);assert.equal(await page.evaluate(()=>window.cf02Lifecycle.writes()),count);await verifySources(page,ladder,stockRaw);
   }
  };
  await toOverview(p,'ladder');await toCase(p,'stock');await verifySources(p,native[0].raw,null);
  await foreignReset(p,'stock',native[0].raw,null);
  await preview(p,'Record the stock request','Requester');await button(p,'Cancel').click();await verifySources(p,native[0].raw,null);
  await doStock(p,0,native[0].raw);await doStock(p,1,native[0].raw);
  // Pending stock dialog is canceled by real history; detached confirmation cannot write.
  await preview(p,'Approve purchase order','Purchasing approver');await p.evaluate(()=>window.cf02Lifecycle.remember());
  await p.goBack();await heading(p,overview);await checkFocus(p,'[data-factory-route="stock"]');await p.goForward();await heading(p,stockTitle);
  assert.equal(await dialog(p).isVisible(),false);assert.match(await p.evaluate(raw=>window.cf02Lifecycle.stale(raw),stockNative[2].raw),/revoked/);await checkStock(p,1,native[0].raw);
  // Same-document history and separate journals survive switching both ways.
  await toOverview(p,'stock');await toCase(p,'ladder');await verifiedStep(0);await verifySources(p,native[0].raw,stockNative[1].raw);
  await foreignReset(p,'ladder',native[0].raw,stockNative[1].raw);
  // Repeated actual mounts via admitted link and real history. Confirmed commands survive.
  for(let cycle=0;cycle<3;cycle++){await p.getByRole('link',{name:back,exact:true}).click();await heading(p,overview);await checkFocus(p,'[data-factory-route="ladder"]');await p.goBack();await heading(p,title);await verifiedStep(0);}
  await p.getByLabel('Disposition decision').selectOption('replace');await preview(p,'Preview disposition','Safety reviewer');await confirm(p,2);await verifiedStep(1);
  for(const [index,label,role] of [[2,'Preview work scope','Facilities planner'],[3,'Preview work record','Technician'],[4,'Preview return','Independent verifier'],[5,'Preview work record','Technician'],[6,'Preview verification','Independent verifier']]){
   await preview(p,label,role);await confirm(p,index+1);await verifiedStep(index);
  }
  assert.deepEqual((await report(p)).work.map(x=>x.status),['Returned','Verified']);
  assert.deepEqual([(await report(p)).measures.criticalResponses,(await report(p)).measures.verifiedCases,(await report(p)).measures.financialAmount],[2,1,null]);
  await verifySources(p,native.at(-1).raw,stockNative[1].raw);
  await toOverview(p,'ladder');await toCase(p,'stock');await checkStock(p,1,native.at(-1).raw);
  for(let index=2;index<stockSteps.length;index++){
   if(index===2){
    // Stale confirmation after a native out-of-band valid update: no partial overwrite.
    await preview(p,stockSteps[index][1],Stock.roles.approve);await p.evaluate(raw=>window.cf02Lifecycle.seed('stock',raw),stockNative[index].raw);const count=await p.evaluate(()=>window.cf02Lifecycle.writes());
    await button(p,'Confirm').click();assert.match(await p.locator('#stock-review-error').innerText(),/saved case changed/);
    assert.equal(await p.evaluate(()=>window.cf02Lifecycle.writes()),count);await button(p,'Cancel').click();await checkStockAfterRemount();continue;
   }
   if(index===9){await p.getByLabel('Bundles to transfer').fill('5');await p.getByLabel('Acting role').selectOption('Restocker');await button(p,'Confirm stock transfer').click();assert.match(await p.locator('#stock-status').innerText(),/exceeds/);await checkStock(p,8,native.at(-1).raw);}
   await doStock(p,index,native.at(-1).raw);
  }
  async function checkStockAfterRemount(){await toOverview(p,'stock');await toCase(p,'stock');await checkStock(p,2,native.at(-1).raw);assert.equal(await button(p,'Approve purchase order').count(),0);}
  const completedStock=stockNative.at(-1).raw;assert.deepEqual((await stockReport(p)).discrepancy,stock.report(stockNative.at(-1)).discrepancy);
  // Reset stock after its full journey; confirm ladder bytes and all other sources remain unchanged.
  await foreignReset(p,'stock',native.at(-1).raw,completedStock);
  await button(p,'Reset this stock case').click();await button(p,'Cancel').click();await verifySources(p,native.at(-1).raw,completedStock);
  await button(p,'Reset this stock case').click();await p.evaluate(()=>window.cf02Lifecycle.remember());await confirm(p);await checkFocus(p,'#stock-reset');await verifySources(p,native.at(-1).raw,null);
  assert.match(await p.evaluate(raw=>window.cf02Lifecycle.stale(raw),stockNative[0].raw),/revoked/);await verifySources(p,native.at(-1).raw,null);
  await doStock(p,0,native.at(-1).raw);await toOverview(p,'stock');await toCase(p,'ladder');await verifiedStep(6);
  // CA01 shares the host, never the purchasing/work authority of Lakeside or stock.
  const hallBase=await snap(p);assert.deepEqual(hallBase,{...oracle.empty,ladder:native.at(-1).raw,stock:stockNative[0].raw});
  const hallOpen=async()=>{await p.getByRole('link',{name:'Review CA-01 compressor service',exact:true}).click();await heading(p,hallTitle);await checkFocus(p,'h1');};
  const verifyHall=async raw=>assert.deepEqual(await snap(p),{...hallBase,ca01:raw},'Hall can change only its own journal');
  const hallButton=action=>p.locator('[data-action="'+action+'"]');
  const hallDecision=async(action,raw)=>{
    const prior=await snap(p),count=await p.evaluate(()=>window.cf02Lifecycle.writes());
    await hallButton(action).click();await dialog(p).waitFor();await verifyHall(prior.ca01);
    await p.locator('#hall-confirm').evaluate(el=>{el.click();el.click();});
    await dialog(p).waitFor({state:'hidden'});await verifyHall(raw);
    assert.equal(await p.evaluate(()=>window.cf02Lifecycle.writes()),count+1,'One Hall write for one confirmation');
  };
  const hallReset=async(raw)=>{
    const before=await snap(p),count=await p.evaluate(()=>window.cf02Lifecycle.writes());
    for(const expected of [{[L.key]:before.ladder},{[Hall.storageKey]:raw,[Stock.key]:before.stock}]){
      assert.match(await p.evaluate(x=>window.cf02Lifecycle.attemptReset(x),expected),/Reset outside mounted source/);
      assert.equal(await p.evaluate(()=>window.cf02Lifecycle.writes()),count);await verifyHall(raw);
    }
    await p.locator('#hall-reset').click();await dialog(p).waitFor();await button(p,'Cancel').click();await verifyHall(raw);
    await p.locator('#hall-reset').click();await p.evaluate(()=>window.cf02Lifecycle.remember());
    await p.locator('#hall-confirm').click();await dialog(p).waitFor({state:'hidden'});
    await verifyHall(null);await checkFocus(p,'#hall-step-heading');
    assert.match(await p.evaluate(raw=>window.cf02Lifecycle.stale(raw),oracle.monitor.raw),/revoked/);await verifyHall(null);
  };
  await toOverview(p,'ladder');await hallOpen();await verifyHall(null);
  await hallButton('monitor').click();await dialog(p).waitFor();await button(p,'Cancel').click();await verifyHall(null);
  await hallDecision('monitor',oracle.monitor.raw);assert.match(await p.locator('#hall-step-heading').innerText(),/Monitoring selected/);assert.equal(await hallButton('stage').count(),0);
  assert.throws(()=>Hall.preview(Hall.restore(oracle.monitor.raw),'stage',Hall.roles.stage),/release/);await verifyHall(oracle.monitor.raw);
  await hallReset(oracle.monitor.raw);
  // Pending release canceled on real history navigation; stale detached confirm cannot write.
  await hallButton('release').click();await p.evaluate(()=>window.cf02Lifecycle.remember());
  await p.goBack();await heading(p,overview);await checkFocus(p,'[data-factory-route="hall"]');
  await p.goForward();await heading(p,hallTitle);assert.equal(await dialog(p).isVisible(),false);
  assert.match(await p.evaluate(raw=>window.cf02Lifecycle.stale(raw),hallTrace[0].raw),/revoked/);await verifyHall(null);
  for(let index=0;index<hallTrace.length;index++){
    const step=hallTrace[index];await hallDecision(step.action,step.raw);
    assert.deepEqual(Hall.evidenceReport(Hall.restore((await snap(p)).ca01)),step.report);
    if(step.action==='invoice'){
      assert.match(await p.locator('#hall-step-evidence').innerText(),/Held/);assert.equal(await hallButton('post').count(),0);
    }
    if(step.action==='receive-second')assert.match(await p.locator('#hall-step-evidence').innerText(),/Ready/);
    if(step.action==='pay')assert.match(await p.locator('#hall-totals').textContent(),/Paid\s*\$480\.00/);
    if(step.action==='perform'){
      const count=await p.evaluate(()=>window.cf02Lifecycle.writes());assert.match(await p.evaluate(()=>window.cf02Lifecycle.wrongHallActor()),/actor/);
      assert.equal(await p.evaluate(()=>window.cf02Lifecycle.writes()),count);await verifyHall(step.raw);
    }
    if(index===3||index===6){
      await toOverview(p,'hall');await hallOpen();await verifyHall(step.raw);
      await p.goBack();await heading(p,overview);await p.goForward();await heading(p,hallTitle);await verifyHall(step.raw);
      assert.equal(await hallButton(hallTrace[index+1].action).count(),1);
    }
  }
  const hallFinal=hallTrace.at(-1);assert.equal(hallFinal.report.finances.costRows[0].paid,48000);assert.equal(hallFinal.report.latestVerified,1);
  assert.deepEqual(hallFinal.report.verificationSources.map(x=>x.celsius),[85,86]);
  assert.match(await p.locator('#hall-outcome').innerText(),/settled[\s\S]*independent verification/i);
  // Real native fragment navigation and scope: open details and reveal canonical work heading.
  await p.evaluate(()=>{location.hash='work-heading';});await p.waitForFunction(()=>{const target=document.getElementById('work-heading');return !!target&&[...function*(n){for(let x=n;x;x=x.parentElement)if(x.tagName==='DETAILS')yield x;}(target)].every(x=>x.open);});
  await verifyHall(hallFinal.raw);await p.goBack();await verifyHall(hallFinal.raw);assert.equal(new URL(p.url()).hash,'');
  await hallReset(hallFinal.raw);await toOverview(p,'hall');await toCase(p,'ladder');await verifiedStep(6);
  const final=await snap(p);await verifySources(p,native.at(-1).raw,stockNative[0].raw);
  const tab=await ctx.newPage();await measured(tab);await tab.goto(host+'?view=ladder');await wait(tab);await heading(tab,title);assert.deepEqual(await snap(tab),oracle.empty);
  await button(tab,'Load fictional finding').click();await preview(tab,'Preview inspection','Inspector');await confirm(tab,1);assert.equal((await snap(tab)).ladder,native[0].raw);
  assert.deepEqual(await snap(p),final);
  await button(p,'Reset this case').click();await button(p,'Cancel').click();assert.deepEqual(await snap(p),final);
  await button(p,'Reset this case').click();await p.evaluate(()=>window.cf02Lifecycle.remember());
  // Out-of-band native fixture update after preview makes the exact reset precondition stale.
  await p.evaluate(raw=>window.cf02Lifecycle.seed('ladder',raw),native[0].raw);await button(p,'Confirm').click();
  assert.match(await p.locator('#review-error').innerText(),/Stale memory source/);assert.equal((await snap(p)).ladder,native[0].raw);
  await button(p,'Cancel').click();await p.getByRole('link',{name:back,exact:true}).click();await p.getByRole('link',{name:open}).click();await heading(p,title);
  await button(p,'Reset this case').click();await p.evaluate(()=>window.cf02Lifecycle.remember());await confirm(p);
  await checkFocus(p,'#reset-case');assert.equal((await snap(p)).ladder,null);assert.equal((await snap(p)).stock,stockNative[0].raw);
  assert.match(await p.evaluate(raw=>window.cf02Lifecycle.stale(raw),native[0].raw),/revoked/);assert.equal((await snap(p)).ladder,null);
  assert.equal((await snap(tab)).ladder,native[0].raw);await verifySources(tab,native[0].raw,null);await verifySources(p,null,stockNative[0].raw);
  await clean(p);await clean(tab);await p.reload();await wait(p);await heading(p,title);assert.deepEqual(await snap(p),oracle.empty);await clean(p);
  // Real cross-document back. Browser decides BFCache eligibility; record real flags.
  await button(p,'Load fictional finding').click();await preview(p,'Preview inspection','Inspector');await confirm(p,1);await clean(p);
  await p.goto(setup);await p.goBack();await wait(p);await heading(p,title);assert.deepEqual(await snap(p),oracle.empty);await clean(p);
  // Separate synthetic lifecycle event branch tests disposal/reconstruction, not actual BFCache.
  await button(p,'Load fictional finding').click();await preview(p,'Preview inspection','Inspector');await confirm(p,1);
  await p.evaluate(()=>{window.cf02Lifecycle.remember();window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));});
  assert.match(await p.evaluate(raw=>window.cf02Lifecycle.stale(raw),native[0].raw),/disposed/);
  await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await heading(p,title);assert.deepEqual(await snap(p),oracle.empty);assert.match(await p.evaluate(raw=>window.cf02Lifecycle.stale(raw),native[0].raw),/disposed/);await clean(p);await clean(tab);
  // D3e first subgate: native review and atomic two-journal handoff.
  const Machine=nativeRule('machine-rules'),Journey=nativeRule('journey-rules');
  const machine=await ctx.newPage();await measured(machine);await machine.goto(host);await wait(machine);
  const protectedState={ladder:native.at(-1).raw,stock:stockNative.at(-1).raw,ca01:hallFinal.raw};
  for(const [id,raw]of Object.entries(protectedState))await machine.evaluate(({id,raw})=>window.cf02Lifecycle.seed(id,raw),{id,raw});
  await machine.getByRole('link',{name:'Review Lakeside machine condition'}).click();await machine.locator('#stage-maintenance').waitFor();
  const expectMachine=async(maintenance,purchasing)=>assert.deepEqual(await snap(machine),{...oracle.empty,...protectedState,maintenance,purchasing});
  await expectMachine(null,null);assert.equal(await machine.locator('#stage-maintenance').isDisabled(),true);
  await machine.selectOption('#machine-role','Maintenance planner');assert.equal(await machine.locator('#release-maintenance').isDisabled(),true);
  await machine.selectOption('#machine-role','Maintenance reviewer');
  const reviewNote='Fictional condition reviewed for the approved routine repair work package.';
  await machine.locator('#maintenance-note').fill(reviewNote);
  machine.once('dialog',d=>d.dismiss());await machine.locator('#release-maintenance').click();await expectMachine(null,null);
  machine.once('dialog',d=>d.accept());await machine.locator('#release-maintenance').click();
  const condition=Machine.analyze().cases[0].id;
  const reviewed=Machine.dispatch(Machine.create(),{id:'MAINT-REVIEW-1',type:'review',actor:Machine.roles.review,payload:{caseId:condition,decision:'release',note:reviewNote}}),reviewRaw=Machine.serialize(reviewed);
  await expectMachine(reviewRaw,null);
  await machine.selectOption('#machine-role','Maintenance planner');machine.once('dialog',d=>d.dismiss());await machine.locator('#stage-maintenance').click();await expectMachine(reviewRaw,null);
  const emptyPurchase=Journey.serialize(Journey.create());await machine.evaluate(raw=>window.cf02Lifecycle.seed('purchasing',raw),emptyPurchase);
  const staleCount=await machine.evaluate(()=>window.cf02Lifecycle.writes());machine.once('dialog',d=>d.accept());await machine.locator('#stage-maintenance').click();
  assert.match(await machine.locator('#machine-status').innerText(),/Stale memory source/);
  assert.equal(await machine.evaluate(()=>window.cf02Lifecycle.writes()),staleCount);await expectMachine(reviewRaw,emptyPurchase);
  await machine.locator('#machine-refresh').click();const next=Machine.handoff(reviewed,condition,Journey.create());
  const nextMaintenance=Machine.serialize(next.maintenance),nextPurchase=Journey.serialize(next.journey);
  const writeCount=await machine.evaluate(()=>window.cf02Lifecycle.writes());machine.once('dialog',d=>d.accept());await machine.locator('#stage-maintenance').click();
  await expectMachine(nextMaintenance,nextPurchase);assert.equal(await machine.evaluate(()=>window.cf02Lifecycle.writes()),writeCount+2);
  machine.once('dialog',d=>d.accept());await machine.locator('#stage-maintenance').click();await expectMachine(nextMaintenance,nextPurchase);
  assert.equal(await machine.evaluate(()=>window.cf02Lifecycle.writes()),writeCount+2,'Duplicate handoff is idempotent');
  assert.equal(nextPurchase,oracle.lakeside[1].raw.purchasing,'D3 purchasing raw exact parity');
  assert.deepEqual(Machine.bridge(next.maintenance,next.journey),oracle.lakeside[1].bridge);
  assert.match(await machine.locator('#maintenance-bridge').innerText(),/No PO created/);
  await machine.getByRole('link',{name:'Return to factory overview'}).click();await heading(machine,overview);await checkFocus(machine,'[data-factory-route="machine"]');await machine.goBack();await machine.locator('#stage-maintenance').waitFor();await expectMachine(nextMaintenance,nextPurchase);
  const exactMachine=await ctx.newPage();await measured(exactMachine);await exactMachine.goto(host);await wait(exactMachine);
  // The D3 oracle ran Lakeside after the Hall released-service journey.
  // Recreate that exact six-source starting checkpoint, not an empty Hall source.
  for(const [id,raw] of Object.entries(oracle.lakeside[0].raw))if(raw!==null)await exactMachine.evaluate(({id,raw})=>window.cf02Lifecycle.seed(id,raw),{id,raw});
  assert.deepEqual(await snap(exactMachine),oracle.lakeside[0].raw,'Exact D3 starting checkpoint before handoff');
  await exactMachine.getByRole('link',{name:'Review Lakeside machine condition'}).click();await exactMachine.selectOption('#machine-role','Maintenance planner');
  exactMachine.once('dialog',d=>d.accept());await exactMachine.locator('#stage-maintenance').click();
  assert.deepEqual(await snap(exactMachine),oracle.lakeside[1].raw);await expectMachine(nextMaintenance,nextPurchase);
  await clean(machine);await clean(exactMachine);await exactMachine.reload();await wait(exactMachine);await exactMachine.locator('#stage-maintenance').waitFor();assert.deepEqual(await snap(exactMachine),oracle.empty);await clean(exactMachine);
  await exactMachine.close(); // Retain the live machine session for the combined native UI journey.
  // Report subgate: exact D3 fixture checkpoints, not claims of new purchasing UI execution.
  const reportPage=await ctx.newPage();await measured(reportPage);await reportPage.goto(host);await wait(reportPage);
  const reportOracle=nativeRule('report-model'),format=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
  const initial=oracle.lakeside[0].raw;
  for(const [id,raw] of Object.entries(initial))if(raw!==null)await reportPage.evaluate(({id,raw})=>window.cf02Lifecycle.seed(id,raw),{id,raw});
  await reportPage.getByRole('link',{name:'Inspect Lakeside financial report'}).click();await reportPage.locator('#report-current').waitFor();
  const assertReport=async(raw,totals)=>{
   assert.deepEqual(await snap(reportPage),raw);
   assert.equal(await reportPage.locator('#report-current').getAttribute('aria-pressed'),'true');
   for(const measure of ['openCommitment','invoiced','unpaid','paid'])assert.equal(await reportPage.locator('#report-kpis [data-measure="'+measure+'"] strong').textContent(),format(totals[measure]));
  };
  const firstReport=reportOracle.compile(Journey.create());await assertReport(initial,reportOracle.select(firstReport,{costCenter:'all',account:'all',project:'all'}).totals);
  let countReport=await reportPage.evaluate(()=>window.cf02Lifecycle.writes());
  assert.match(await reportPage.evaluate(x=>window.cf02Lifecycle.attemptReset(x),{['portfolio-phase2-machines-v1']:initial.maintenance}),/Reset outside mounted source/);
  await reportPage.locator('#report-example').click();await reportPage.locator('[data-checkpoint="settled"]').click();
  assert.equal(await reportPage.locator('#report-kpis [data-measure="paid"] strong').textContent(),'$3,750.00');
  await reportPage.locator('#report-workflow').click();assert.match(await reportPage.locator('#report-source').innerText(),/not admitted/);
  assert.equal(await reportPage.evaluate(()=>window.cf02Lifecycle.writes()),countReport);assert.deepEqual(await snap(reportPage),initial);
  await reportPage.locator('#report-current').click();
  const complete=oracle.lakeside.at(-1);
  await reportPage.evaluate(raw=>window.cf02Lifecycle.seed('purchasing',raw),complete.raw.purchasing);
  countReport=await reportPage.evaluate(()=>window.cf02Lifecycle.writes());
  await reportPage.locator('#report-workflow').click();assert.match(await reportPage.locator('#report-source').innerText(),/changed since this report/);
  await reportPage.locator('#report-refresh').click();const expectedReport={...initial,purchasing:complete.raw.purchasing},totals=reportOracle.select(complete.report,{costCenter:'all',account:'all',project:'all'}).totals;
  await assertReport(expectedReport,totals);
  await reportPage.locator('[data-measure="paid"]').click();assert.match(await reportPage.locator('#selected-measure').innerText(),/\$1,250\.00/);
  await reportPage.locator('#report-evidence button').first().click();assert.match(await reportPage.locator('#report-lineage').innerText(),/Source request/);
  await reportPage.locator('[data-measure="openCommitment"]').click();assert.equal(await reportPage.locator('#report-lineage').innerText(),'');
  await reportPage.getByRole('link',{name:'Return to factory overview'}).click();await heading(reportPage,overview);await checkFocus(reportPage,'[data-factory-route="report"]');await reportPage.goBack();await reportPage.locator('#report-current').waitFor();await assertReport(expectedReport,totals);
  assert.equal(await reportPage.evaluate(()=>window.cf02Lifecycle.writes()),countReport);await clean(reportPage);await reportPage.close();
  // Work subgate: purchasing checkpoints are explicit fixtures until purchasing UI admission.
  const Work=nativeRule('work-rules'),Context=nativeRule('work-context'),WorkExample=nativeRule('work-scenarios');
  const workPage=await ctx.newPage();await measured(workPage);await workPage.goto(host);await wait(workPage);
  const startWork={...oracle.lakeside[1].raw,ladder:native.at(-1).raw,stock:stockNative.at(-1).raw};
  for(const [id,raw]of Object.entries(startWork))if(raw!==null)await workPage.evaluate(({id,raw})=>window.cf02Lifecycle.seed(id,raw),{id,raw});
  await workPage.getByRole('link',{name:'Record and verify Lakeside work'}).click();await workPage.locator('#work-gates .work-gate').first().waitFor();
  const workCount=()=>workPage.evaluate(()=>window.cf02Lifecycle.writes());
  const expectWork=async expected=>assert.deepEqual(await snap(workPage),expected);
  await expectWork(startWork);assert.equal(await workPage.locator('#record-work').isDisabled(),true);
  assert.equal(await workPage.locator('#accept-work').isDisabled(),true);
  const readyWork={...startWork,purchasing:oracle.lakeside.at(-1).raw.purchasing,maintenance:oracle.lakeside.at(-1).raw.maintenance};
  await workPage.evaluate(raw=>window.cf02Lifecycle.seed('purchasing',raw),readyWork.purchasing);
  const beforeReplacement=await workCount();
  workPage.once('dialog',d=>d.accept());await workPage.locator('#load-work-example').click();
  assert.match(await workPage.locator('#work-status').innerText(),/Stale memory source/);await expectWork(readyWork);assert.equal(await workCount(),beforeReplacement);
  await workPage.locator('#refresh-work-context').click();
  assert.equal(await workPage.locator('#record-work').isDisabled(),false);
  const original=JSON.parse(oracle.work.recorded).commands[0],verification=JSON.parse(oracle.work.verified).commands.at(-1);
  await workPage.locator('#work-reference').fill(original.payload.completionReference);
  await workPage.locator('#work-performed-at').fill(original.payload.performedAt);
  await workPage.locator('#work-note').fill(original.payload.note);
  workPage.once('dialog',d=>d.dismiss());await workPage.locator('#record-work').click();await expectWork(readyWork);assert.equal(await workCount(),beforeReplacement);
  // UI uses its own native command identity; all payload, resulting record and ordering are checked.
  const uiExecution={...original,id:'WORK-EXECUTE-1'};
  const recorded=Work.dispatch(Work.create(),uiExecution),recordedRaw=Work.serialize(recorded);
  workPage.once('dialog',d=>d.accept());await workPage.locator('#record-work').click();await expectWork({...readyWork,work:recordedRaw});
  assert.equal(await workCount(),beforeReplacement+1);
  assert.deepEqual(recorded.work,Work.restore(oracle.work.recorded).work);
  assert.match(await workPage.locator('#work-gates').innerText(),/Awaiting independent verification/);
  assert.equal(await workPage.locator('#accept-work').isDisabled(),true);
  await workPage.selectOption('#work-role','Maintenance verifier');await workPage.locator('#work-review-reason').fill(verification.payload.reason);
  workPage.once('dialog',d=>d.dismiss());await workPage.locator('#accept-work').click();await expectWork({...readyWork,work:recordedRaw});
  const uiVerification={...verification,id:'WORK-VERIFY-2'},verified=Work.dispatch(recorded,uiVerification),verifiedRaw=Work.serialize(verified);
  workPage.once('dialog',d=>d.accept());await workPage.locator('#accept-work').click();const verifiedSources={...readyWork,work:verifiedRaw};await expectWork(verifiedSources);
  assert.equal(await workCount(),beforeReplacement+2);assert.deepEqual(verified.reviews,Work.restore(oracle.work.verified).reviews);
  assert.deepEqual(Context.inspect(verified,{maintenance:Machine.restore(readyWork.maintenance),purchasing:Journey.restore(readyWork.purchasing)}).verified,{current:1,retained:0,unavailable:0});
  assert.match(await workPage.locator('#work-gates').innerText(),/Verified complete in simulation/);
  assert.equal(await workPage.locator('#accept-work').isDisabled(),true);assert.equal(await workPage.locator('#record-work').isDisabled(),true);
  await workPage.getByRole('link',{name:'Return to factory overview'}).click();await heading(workPage,overview);await checkFocus(workPage,'[data-factory-route="work"]');
  await workPage.goBack();await workPage.locator('#work-gates .work-gate').first().waitFor();await expectWork(verifiedSources);
  assert.match(await workPage.locator('#work-gates').innerText(),/Verified complete in simulation/);
  const beforeExample=await workCount();
  workPage.once('dialog',d=>d.dismiss());await workPage.locator('#load-work-example').click();await expectWork(verifiedSources);assert.equal(await workCount(),beforeExample);
  const example=WorkExample.ready(),emptyWork=Work.serialize(Work.create()),exampleSources={...verifiedSources,maintenance:Machine.serialize(example.maintenance),purchasing:Journey.serialize(example.journey),work:emptyWork};
  workPage.once('dialog',d=>d.accept());await workPage.locator('#load-work-example').click();await expectWork(exampleSources);
  assert.equal(await workCount(),beforeExample+Object.keys(exampleSources).filter(id=>exampleSources[id]!==verifiedSources[id]).length);
  assert.match(await workPage.locator('#work-material-context').innerText(),/1 \/ 1/);assert.match(await workPage.locator('#work-gates').innerText(),/No completion recorded/);
  const exampleCount=await workCount();workPage.once('dialog',d=>d.accept());await workPage.locator('#load-work-example').click();await expectWork(exampleSources);assert.equal(await workCount(),exampleCount);
  await clean(workPage);await workPage.reload();await wait(workPage);await workPage.locator('#work-gates .work-gate').first().waitFor();await expectWork(oracle.empty);await clean(workPage);await workPage.close();
  // Continue the actual maintenance review and atomic handoff session; no Lakeside fixture writes.
  const purchase=machine;
  const protectedPurchase={...oracle.empty,...protectedState,maintenance:nextMaintenance,purchasing:nextPurchase};
  assert.deepEqual(await snap(purchase),protectedPurchase);
  await purchase.getByRole('link',{name:'Return to factory overview'}).click();await heading(purchase,overview);
  await purchase.getByRole('link',{name:'Continue Lakeside purchasing'}).click();await purchase.locator('#journey-coding dl').waitFor();
  assert.equal(await purchase.evaluate(()=>typeof window.JourneyUI),'undefined','No pilot global UI');
  const purchaseWrites=()=>purchase.evaluate(()=>window.cf02Lifecycle.writes());
  let purchaseState=Journey.restore(protectedPurchase.purchasing);
  const confirmPurchase=async selector=>{purchase.once('dialog',d=>d.accept());await purchase.locator(selector).click();};
  const beforeBlock=await purchaseWrites();
  await purchase.locator('#load-document-example').click();assert.match(await purchase.locator('#journey-status').innerText(),/Linked maintenance or work evidence/);
  await confirmPurchase('#journey-reset');assert.match(await purchase.locator('#journey-status').innerText(),/Linked maintenance or work evidence/);
  assert.deepEqual(await snap(purchase),protectedPurchase);assert.equal(await purchaseWrites(),beforeBlock);
  const purchaseCommands=JSON.parse(oracle.lakeside.at(-1).raw.purchasing).commands.slice(purchaseState.revision),purchaseTrace=[];
  for(const [index,command] of purchaseCommands.entries()){
   const p=command.payload;let id,selector;
   await purchase.selectOption('#journey-role',command.actor);
   if(command.type==='stage'){
    await purchase.locator('#journey-request-id').fill(p.requestId);await purchase.selectOption('#journey-item',p.itemId);await purchase.selectOption('#journey-purpose',p.purposeId);await purchase.locator('#journey-quantity').fill(String(p.quantity));id='stage:'+p.requestId;selector='#journey-stage';
   }else if(command.type==='approve'){
    await purchase.selectOption('#journey-request-select',p.requestId);await purchase.locator('#approval-reason').fill(p.reason);id='approve:'+p.requestId;selector='#journey-approve';
   }else if(command.type==='receive'){
    await purchase.selectOption('#journey-po-select',p.poLineId);await purchase.locator('#acceptance-reference').fill(p.receiptReference);await purchase.locator('#acceptance-quantity').fill(String(p.quantity));id='receive:'+p.poLineId+':'+p.receiptReference;selector='#journey-receive';
   }else if(command.type==='import'){
    await purchase.selectOption('#journey-po-select',p.poLineId);await purchase.locator('#journey-document-id').fill(p.documentId);await purchase.locator('#journey-invoice-number').fill(p.number);await purchase.locator('#journey-invoice-quantity').fill(String(p.quantity));await purchase.locator('#journey-invoice-price').fill((p.priceCents/100).toFixed(2));id='import:'+p.documentId;selector='#journey-import';
   }else if(['post','authorize','pay'].includes(command.type)){
    await purchase.selectOption('#journey-document-select',p.documentId);id=command.type+':'+p.documentId;selector='#journey-'+command.type;
   }else throw Error('Uncovered purchasing command '+command.type);
   const before=await purchaseWrites(),oldRaw=Journey.serialize(purchaseState);
   if(index===0){purchase.once('dialog',d=>d.dismiss());await purchase.locator(selector).click();assert.equal(await purchaseWrites(),before);assert.deepEqual(await snap(purchase),{...protectedPurchase,purchasing:oldRaw});}
   const expected=Journey.dispatch(purchaseState,{id,type:command.type,actor:command.actor,payload:p,expectedRevision:purchaseState.revision});
   await confirmPurchase(selector);purchaseState=expected;
   const raw=Journey.serialize(purchaseState),checkpoint=oracle.lakeside[index+2];
   assert.deepEqual(await snap(purchase),{...protectedPurchase,purchasing:raw});
   assert.equal(await purchaseWrites(),before+1);
   const nativeCheckpoint=Journey.restore(checkpoint.raw.purchasing);
   const normalize=state=>{const {commands,...rest}=state;return {...rest,commands:commands.map(({id,fingerprint,...fields})=>fields)};};
   assert.deepEqual(normalize(purchaseState),normalize(nativeCheckpoint),'D3 domain parity '+index);
   const compiled=reportOracle.compile(purchaseState),totals=reportOracle.select(compiled,{costCenter:'all',account:'all',project:'all'}).totals;
   assert.deepEqual(totals,reportOracle.select(checkpoint.report,{costCenter:'all',account:'all',project:'all'}).totals);
   for(const [measure,label] of [['openCommitment','Open commitment'],['invoiced','Posted invoices'],['unpaid','Unpaid balance'],['paid','Cash paid']])assert.equal(await purchase.locator('#journey-metrics .metric').filter({hasText:label}).locator('strong').textContent(),format(totals[measure]));
   purchaseTrace.push({type:command.type,raw,totals});
   if(index===1){await purchase.getByRole('link',{name:'Return to factory overview'}).click();await heading(purchase,overview);await purchase.goBack();await purchase.locator('#journey-coding dl').waitFor();assert.deepEqual(await snap(purchase),{...protectedPurchase,purchasing:raw});}
  }
  assert.equal(purchaseTrace.length,20);const finalPurchase={...protectedPurchase,purchasing:Journey.serialize(purchaseState)};
  await purchase.getByRole('link',{name:'Return to factory overview'}).click();await heading(purchase,overview);
  await purchase.getByRole('link',{name:'Inspect Lakeside financial report'}).click();await purchase.locator('#report-current').waitFor();
  assert.equal(await purchase.locator('#report-kpis [data-measure="paid"] strong').textContent(),'$1,250.00');
  const beforeReturn=await purchaseWrites();await purchase.locator('#report-workflow').click();await purchase.locator('#journey-coding dl').waitFor();assert.equal(await purchaseWrites(),beforeReturn);assert.deepEqual(await snap(purchase),finalPurchase);
  // D3 manual imports have no source-inbox receipt. Preserve the native refusal.
  const Trail=nativeRule('invoice-trail-rules'),manualId=purchaseState.documents.at(-1).id;
  await assert.rejects(Trail.build(finalPurchase.purchasing,manualId),/no retained source-inbox fingerprint receipt/);
  await purchase.locator('#journey-document-select').selectOption(manualId);
  await purchase.waitForFunction(()=>document.getElementById('invoice-trail-status').textContent.includes('no retained source-inbox fingerprint receipt'));
  assert.equal(await purchase.locator('#invoice-trail-content').isVisible(),false);
  assert.deepEqual(await snap(purchase),finalPurchase);assert.equal(await purchaseWrites(),beforeReturn);
  // Continue into native work execution and independent verification in the same instance.
  await purchase.getByRole('link',{name:'Return to factory overview'}).click();await heading(purchase,overview);
  await purchase.getByRole('link',{name:'Record and verify Lakeside work'}).click();await purchase.locator('#work-gates .work-gate').first().waitFor();
  assert.deepEqual(await snap(purchase),finalPurchase);assert.equal(await purchaseWrites(),beforeReturn);
  assert.equal(await purchase.locator('#record-work').isDisabled(),false);
  await purchase.locator('#work-reference').fill(original.payload.completionReference);
  await purchase.locator('#work-performed-at').fill(original.payload.performedAt);
  await purchase.locator('#work-note').fill(original.payload.note);
  const combinedExecution=Work.dispatch(Work.create(),{...uiExecution,payload:{...uiExecution.payload,maintenanceCheckpoint:JSON.parse(finalPurchase.maintenance),purchasingCheckpoint:JSON.parse(finalPurchase.purchasing)}});
  const combinedRecorded={...finalPurchase,work:Work.serialize(combinedExecution)};
  await confirmPurchase('#record-work');assert.deepEqual(await snap(purchase),combinedRecorded);assert.equal(await purchaseWrites(),beforeReturn+1);
  assert.equal(await purchase.locator('#accept-work').isDisabled(),true);
  await purchase.selectOption('#work-role','Maintenance verifier');await purchase.locator('#work-review-reason').fill(verification.payload.reason);
  const combinedVerified=Work.dispatch(combinedExecution,uiVerification),combinedFinal={...finalPurchase,work:Work.serialize(combinedVerified)};
  await confirmPurchase('#accept-work');assert.deepEqual(await snap(purchase),combinedFinal);assert.equal(await purchaseWrites(),beforeReturn+2);
  assert.deepEqual(Context.inspect(combinedVerified,{maintenance:Machine.restore(finalPurchase.maintenance),purchasing:Journey.restore(finalPurchase.purchasing)}).verified,{current:1,retained:0,unavailable:0});
  assert.match(await purchase.locator('#work-gates').innerText(),/Verified complete in simulation/);
  await purchase.getByRole('link',{name:'Return to factory overview'}).click();await heading(purchase,overview);
  await purchase.goBack();await purchase.locator('#work-gates .work-gate').first().waitFor();assert.deepEqual(await snap(purchase),combinedFinal);assert.equal(await purchaseWrites(),beforeReturn+2);
  await clean(purchase);await purchase.close();
  // Independent, source-receipted fixture from the existing invoice-trail browser oracle.
  // Never manufacture receipt identity for D3's native manual imports.
  const receiptSamples=nativeRule('inbox-samples'),receiptContext=nativeRule('inbox-context'),receiptInbox=nativeRule('inbox-rules');
  const receiptBase=receiptSamples.journal(),receiptBaseline=Journey.serialize(receiptBase);
  const receiptOrigin=await receiptContext.capture(receiptBaseline),receiptSample=receiptContext.example(receiptOrigin,receiptBase.erp.lines[0].id)[0];
  const receiptPair=[receiptSample,{...receiptSample,id:'OTHER',order:1,content:receiptSample.content.replace(/^Invoice: .*$/m,'Invoice: OTHER-INVOICE')}];
  const receiptImport=await receiptInbox.stage(await receiptInbox.prepareCurrent(receiptPair,receiptBaseline),receiptBaseline,'AP');
  let receiptState=Journey.restore(receiptImport.checkpoint);
  const invoiceId=receiptState.documents.at(-1).id,otherInvoice=receiptState.documents[0].id;
  assert.notEqual(invoiceId,otherInvoice);
  for(const type of ['post','authorize','pay'])receiptState=Journey.dispatch(receiptState,{id:'OTHER-'+type,type,actor:Journey.roles[type],payload:{documentId:otherInvoice}});
  const receiptRaw=Journey.serialize(receiptState),invoiceModel=await Trail.build(receiptRaw,invoiceId);
  assert.equal(invoiceModel.financial.paidNetCents,0);assert.equal(invoiceModel.financial.pending.calculatedNetCents,125000);
  const invoiceSources={...oracle.empty,...protectedState,purchasing:receiptRaw};
  const invoicePage=await ctx.newPage();await measured(invoicePage);await invoicePage.goto(host);await wait(invoicePage);
  for(const [id,raw] of Object.entries(invoiceSources))if(raw!==null)await invoicePage.evaluate(({id,raw})=>window.cf02Lifecycle.seed(id,raw),{id,raw});
  const invoiceWrites=()=>invoicePage.evaluate(()=>window.cf02Lifecycle.writes()),invoiceCount=await invoiceWrites();
  await invoicePage.getByRole('link',{name:'Continue Lakeside purchasing'}).click();
  await invoicePage.locator('#journey-document-select').selectOption(invoiceId);
  const invoiceLink=invoicePage.locator('#invoice-trail-financial a');
  await invoicePage.waitForFunction(id=>!document.getElementById('invoice-trail-content').hidden&&document.querySelector('#invoice-trail-financial a')?.href.includes(encodeURIComponent(id)),invoiceId);
  assert.equal(await invoiceLink.getAttribute('href'),base+'business-intelligence/'+invoiceModel.report.href);
  await invoiceLink.click();await invoicePage.locator('#report-invoice-entry').waitFor({state:'visible'});
  assert.equal(await invoicePage.locator('#report-document-detail h3').first().textContent(),invoiceId+' · '+invoiceStateStatus());
  function invoiceStateStatus(){return receiptState.documents.at(-1).status;}
  assert.equal(await invoicePage.locator('#report-kpis [data-measure="paid"] strong').textContent(),'$1,250.00');
  assert.match(await invoicePage.locator('#report-invoice-entry').innerText(),/whole current journal/);
  assert.deepEqual(await snap(invoicePage),invoiceSources);assert.equal(await invoiceWrites(),invoiceCount);
  assert.deepEqual(await invoicePage.evaluate(()=>({query:location.search,hash:location.hash,state:history.state})),{query:'?view=report',hash:'',state:{factoryRoute:'report'}});
  await invoicePage.locator('#report-workflow').click();
  await invoicePage.waitForFunction(id=>document.getElementById('journey-document-select')?.value===id,invoiceId);
  assert.deepEqual(await snap(invoicePage),invoiceSources);assert.equal(await invoiceWrites(),invoiceCount);
  assert.deepEqual(await invoicePage.evaluate(()=>({query:location.search,hash:location.hash,state:history.state})),{query:'?view=purchasing',hash:'',state:{factoryRoute:'purchasing'}});
  await invoicePage.waitForFunction(()=>!document.getElementById('invoice-trail-content').hidden);
  const changedReceipt=JSON.stringify(JSON.parse(receiptRaw),null,2);
  await invoicePage.evaluate(raw=>window.cf02Lifecycle.seed('purchasing',raw),changedReceipt);
  const changedCount=await invoiceWrites();
  await invoiceLink.click();
  await invoicePage.waitForFunction(()=>document.getElementById('invoice-trail-status').textContent.includes('Purchasing changed'));
  assert.equal(await invoicePage.evaluate(()=>location.search),'?view=purchasing');
  assert.deepEqual(await snap(invoicePage),{...invoiceSources,purchasing:changedReceipt});assert.equal(await invoiceWrites(),changedCount);
  await clean(invoicePage);await invoicePage.close();
  // Separate unlinked document editor scenario, exact native replay and cancellation.
  const editorPage=await ctx.newPage();await measured(editorPage);await editorPage.goto(host);await wait(editorPage);
  const editorBase={...oracle.empty,ca01:hallFinal.raw,ladder:native.at(-1).raw,stock:stockNative.at(-1).raw};
  for(const [id,raw] of Object.entries(editorBase))if(raw!==null)await editorPage.evaluate(({id,raw})=>window.cf02Lifecycle.seed(id,raw),{id,raw});
  await editorPage.getByRole('link',{name:'Continue Lakeside purchasing'}).click();await editorPage.locator('#journey-coding dl').waitFor();
  const editorConfirm=async selector=>{editorPage.once('dialog',d=>d.accept());await editorPage.locator(selector).click();};
  await editorConfirm('#load-document-example');let docState=nativeRule('simulation-examples').multiLine();
  const checkEditor=async()=>assert.deepEqual(await snap(editorPage),{...editorBase,purchasing:Journey.serialize(docState)});
  await checkEditor();await editorPage.locator('#load-supplier-revision').click();
  const doc=docState.documents[0],payload={documentId:doc.id,expectedVersion:doc.versions.length,pricesCents:[...doc.lines.map(l=>docState.erp.lines.find(po=>po.id===l.poLineId).priceCents)],declaredNetCents:doc.lines.reduce((sum,l)=>sum+l.quantity*docState.erp.lines.find(po=>po.id===l.poLineId).priceCents,0),reason:await editorPage.locator('#correction-reason').inputValue(),sourceLabel:await editorPage.locator('#correction-source').inputValue()};
  const proposal={id:'correction:'+doc.id+':v'+doc.versions.length+':'+docState.revision,type:'proposeCorrection',actor:'AP',payload};
  await editorConfirm('#propose-correction');docState=Journey.dispatch(docState,proposal);await checkEditor();
  assert.equal(await editorPage.locator('#approve-correction').isDisabled(),true);
  await editorPage.selectOption('#journey-role','Purchasing approver');
  const pending=docState.documents[0].pendingCorrection;
  const rejection={id:'review:'+doc.id+':'+pending.proposedRevision,type:'reviewCorrection',actor:'Purchasing approver',payload:{documentId:doc.id,decision:'reject',reason:await editorPage.locator('#correction-review-reason').inputValue()}};
  await editorConfirm('#reject-correction');docState=Journey.dispatch(docState,rejection);await checkEditor();
  assert.equal(docState.documents[0].versions.length,1);
  await editorPage.selectOption('#journey-role','AP');await editorPage.locator('#withdraw-reason').fill('Fictional duplicate document withdrawal.');
  editorPage.once('dialog',d=>d.dismiss());await editorPage.locator('#withdraw-document').click();await checkEditor();
  await editorConfirm('#withdraw-document');docState=Journey.dispatch(docState,{id:'withdraw:'+doc.id,type:'withdraw',actor:'AP',payload:{documentId:doc.id,reason:'Fictional duplicate document withdrawal.'}});await checkEditor();
  // Reopen the unlinked example; independent approval after a real remount.
  await editorConfirm('#load-document-example');docState=nativeRule('simulation-examples').multiLine();await checkEditor();
  await editorPage.locator('#load-supplier-revision').click();await editorConfirm('#propose-correction');docState=Journey.dispatch(docState,proposal);await checkEditor();
  const editorWrites=()=>editorPage.evaluate(()=>window.cf02Lifecycle.writes()),beforeApproval=await editorWrites();
  await editorPage.getByRole('link',{name:'Return to factory overview'}).click();await heading(editorPage,overview);
  await editorPage.goBack();await editorPage.locator('#journey-coding dl').waitFor();await checkEditor();assert.equal(await editorWrites(),beforeApproval);
  await editorPage.locator('#correction-workspace > summary').click();
  await editorPage.selectOption('#journey-role','Purchasing approver');
  const approval={...rejection,payload:{...rejection.payload,decision:'approve'}};
  await editorConfirm('#approve-correction');docState=Journey.dispatch(docState,approval);await checkEditor();assert.equal(await editorWrites(),beforeApproval+1);
  assert.equal(docState.documents[0].versions.length,2);
  assert.throws(()=>Journey.dispatch(docState,{...proposal,id:'STALE-VERSION-PROBE',expectedRevision:docState.revision}),/stale document version/);
  // Simulate a newer valid source arriving while a version-one editor is mounted.
  const approvedRaw=Journey.serialize(docState),oldEditorRaw=Journey.serialize(nativeRule('simulation-examples').multiLine());
  await editorPage.getByRole('link',{name:'Return to factory overview'}).click();await heading(editorPage,overview);
  await editorPage.evaluate(raw=>window.cf02Lifecycle.seed('purchasing',raw),oldEditorRaw);
  await editorPage.getByRole('link',{name:'Continue Lakeside purchasing'}).click();await editorPage.locator('#journey-coding dl').waitFor();
  await editorPage.locator('#correction-workspace > summary').click();await editorPage.selectOption('#journey-role','AP');await editorPage.locator('#load-supplier-revision').click();
  await editorPage.evaluate(raw=>window.cf02Lifecycle.seed('purchasing',raw),approvedRaw);
  const staleEditorCount=await editorWrites();await editorPage.locator('#propose-correction').click();
  assert.match(await editorPage.locator('#journey-status').innerText(),/changed after this view loaded/);await checkEditor();assert.equal(await editorWrites(),staleEditorCount);
  await clean(editorPage);await editorPage.close();
  // Source intake shares the purchasing authority; source fixtures are explicit, never visitor transfers.
  const intakePage=await ctx.newPage();await measured(intakePage);await intakePage.goto(host);await wait(intakePage);
  const intakeBase={...oracle.empty,...protectedState},intakeWrites=()=>intakePage.evaluate(()=>window.cf02Lifecycle.writes());
  for(const [id,raw] of Object.entries(intakeBase))if(raw!==null)await intakePage.evaluate(({id,raw})=>window.cf02Lifecycle.seed(id,raw),{id,raw});
  const idleInbox=()=>intakePage.waitForFunction(()=>!document.getElementById('inbox-results').hidden&&document.getElementById('inbox-results').getAttribute('aria-busy')==='false');
  const captureInbox=async()=>{await intakePage.locator('#inbox-capture').click();await intakePage.locator('#inbox-captured').waitFor({state:'visible'});};
  const previewInbox=async()=>{await intakePage.locator('#inbox-context-example').click();await idleInbox();};
  const overviewFrom=async page=>{await page.getByRole('link',{name:'Return to factory overview'}).click();await heading(page,overview);};
  const beforeIntake=await intakeWrites();
  await intakePage.getByRole('link',{name:'Inspect source invoice inbox'}).click();await idleInbox();
  assert.equal(await intakePage.locator('[data-inbox-measure=sources] strong').textContent(),'13');
  await intakePage.locator('#inbox-ubl-example').click();await idleInbox();
  assert.equal(await intakePage.locator('[data-inbox-measure=sources] strong').textContent(),'9');
  assert.equal(await intakePage.locator('[data-inbox-measure=extraction] strong').textContent(),'2');
  assert.deepEqual(await snap(intakePage),intakeBase);assert.equal(await intakeWrites(),beforeIntake);
  await intakePage.locator('#inbox-capture').click();
  await intakePage.waitForFunction(()=>document.getElementById('inbox-context-status').textContent.includes('No saved purchasing journal'));
  assert.equal(await intakePage.locator('#inbox-captured').isVisible(),false);
  assert.deepEqual(await snap(intakePage),intakeBase);
  // Native seed supplies approved PO context only; actual original staging is through the visitor's AP control.
  await intakePage.evaluate(raw=>window.cf02Lifecycle.seed('purchasing',raw),receiptBaseline);
  const intakeRaw={...intakeBase,purchasing:receiptBaseline};
  await captureInbox();await previewInbox();
  assert.deepEqual(await snap(intakePage),intakeRaw);
  const expectedStage=await receiptInbox.stage(await receiptInbox.prepareCurrent([receiptSample],receiptBaseline),receiptBaseline,'AP');
  const preStageWrites=await intakeWrites();
  await intakePage.locator('#inbox-stage-role').selectOption('Treasury');
  assert.equal(await intakePage.locator('#inbox-stage-button').isDisabled(),true);
  await intakePage.locator('#inbox-stage-role').selectOption('AP');
  const dismissStage=intakePage.waitForEvent('dialog').then(d=>d.dismiss());
  await intakePage.locator('#inbox-stage-button').click();await dismissStage;
  await intakePage.waitForFunction(()=>!document.getElementById('inbox-stage-button').disabled);
  assert.deepEqual(await snap(intakePage),intakeRaw);assert.equal(await intakeWrites(),preStageWrites);
  const acceptStage=intakePage.waitForEvent('dialog').then(d=>d.accept());
  await intakePage.locator('#inbox-stage-button').click();await acceptStage;
  await intakePage.locator('#inbox-invoice-handoffs a').first().waitFor({state:'visible'});
  const stagedIntake={...intakeRaw,purchasing:expectedStage.checkpoint};
  assert.deepEqual(await snap(intakePage),stagedIntake);assert.equal(await intakeWrites(),preStageWrites+1);
  const stagedId=expectedStage.documentIds[0];
  await intakePage.getByRole('link',{name:'Follow this invoice in purchasing →'}).click();
  await intakePage.waitForFunction(id=>document.getElementById('journey-document-select')?.value===id&&!document.getElementById('invoice-trail-content').hidden,stagedId);
  await intakePage.getByRole('link',{name:'Open this invoice in the BI report →'}).click();
  await intakePage.locator('#report-invoice-entry').waitFor({state:'visible'});
  assert.equal(await intakePage.locator('#report-document-detail h3').first().textContent(),stagedId+' · '+Journey.restore(expectedStage.checkpoint).documents.find(d=>d.id===stagedId).status);
  await intakePage.locator('#report-workflow').click();
  await intakePage.waitForFunction(id=>document.getElementById('journey-document-select')?.value===id,stagedId);
  assert.deepEqual(await snap(intakePage),stagedIntake);assert.equal(await intakeWrites(),preStageWrites+1);
  await overviewFrom(intakePage);await intakePage.getByRole('link',{name:'Inspect source invoice inbox'}).click();await idleInbox();await captureInbox();
  // Reuse the same original source via the existing test fixture provider, not a public upload path.
  await intakePage.evaluate(rows=>{const old=window.InboxContext;window.InboxContext={...old,example:()=>rows};window.restoreIntakeProvider=()=>{window.InboxContext=old;delete window.restoreIntakeProvider;};},[receiptSample]);
  await previewInbox();await intakePage.evaluate(()=>window.restoreIntakeProvider());
  assert.equal(await intakePage.locator('[data-inbox-measure=documents] strong').textContent(),'0');
  await intakePage.locator('#inbox-stage-button').click();
  await intakePage.waitForFunction(()=>document.getElementById('inbox-stage-summary').textContent.includes('Existing imports verified'));
  assert.deepEqual(await snap(intakePage),stagedIntake);assert.equal(await intakeWrites(),preStageWrites+1);
  // Pause the native fingerprint computation, then navigate away before it completes.
  await captureInbox();await previewInbox();
  await intakePage.evaluate(()=>{const digest=crypto.subtle.digest.bind(crypto.subtle);let first=true;window.intakeHashPaused=false;crypto.subtle.digest=async(...args)=>{if(first){first=false;window.intakeHashPaused=true;await new Promise(resolve=>{window.releaseIntakeHash=resolve;});}return digest(...args);};window.restoreIntakeHash=()=>{crypto.subtle.digest=digest;};});
  await intakePage.locator('#inbox-stage-button').click();await intakePage.waitForFunction(()=>window.intakeHashPaused);
  await overviewFrom(intakePage);
  await intakePage.evaluate(()=>{window.restoreIntakeHash();window.releaseIntakeHash();});
  await intakePage.getByRole('link',{name:'Review structured invoice batch'}).click();
  assert.equal(await intakePage.locator('#stage-batch').isDisabled(),true);
  assert.deepEqual(await snap(intakePage),stagedIntake);assert.equal(await intakeWrites(),preStageWrites+1);
  // Guided replacement must refuse linked maintenance/work even when purchasing has a valid journal.
  await intakePage.evaluate(raw=>window.cf02Lifecycle.seed('maintenance',raw),finalPurchase.maintenance);
  const linkedIntake={...stagedIntake,maintenance:finalPurchase.maintenance};
  const linkedCount=await intakeWrites();await intakePage.locator('#batch-example').click();await intakePage.locator('#stage-batch').click();
  assert.match(await intakePage.locator('#batch-status').innerText(),/Linked maintenance or work evidence prevents purchasing-only replacement/);
  assert.deepEqual(await snap(intakePage),linkedIntake);assert.equal(await intakeWrites(),linkedCount);
  await clean(intakePage);await intakePage.close();
  // A separate unlinked fixture exercises absent and current batch sources without touching the five other journals.
  const batchPage=await ctx.newPage();await measured(batchPage);await batchPage.goto(host);await wait(batchPage);
  for(const [id,raw] of Object.entries(intakeBase))if(raw!==null)await batchPage.evaluate(({id,raw})=>window.cf02Lifecycle.seed(id,raw),{id,raw});
  const batchWrites=()=>batchPage.evaluate(()=>window.cf02Lifecycle.writes()),Batch=nativeRule('batch-rules'),batchExample=nativeRule('batch-scenarios').example();
  const batchPreview=Batch.prepare(batchExample.journey,batchExample.csv,batchExample.batchId),batchExpected=Journey.serialize(Batch.stage(batchPreview,batchExample.journey));
  await batchPage.getByRole('link',{name:'Review structured invoice batch'}).click();await batchPage.locator('#batch-example').click();
  const batchCount=await batchWrites();
  batchPage.once('dialog',d=>d.dismiss());await batchPage.locator('#stage-batch').click();
  assert.deepEqual(await snap(batchPage),intakeBase);assert.equal(await batchWrites(),batchCount);
  batchPage.once('dialog',d=>d.accept());await batchPage.locator('#stage-batch').click();
  const batchFinal={...intakeBase,purchasing:batchExpected};
  assert.deepEqual(await snap(batchPage),batchFinal);assert.equal(await batchWrites(),batchCount+1);
  await batchPage.locator('#stage-batch').click();assert.deepEqual(await snap(batchPage),batchFinal);assert.equal(await batchWrites(),batchCount+1);
  // Invalid bytes must be rejected by the session validator, not admitted as stale data.
  const malformedCount=await batchWrites();
  await assert.rejects(batchPage.evaluate(()=>window.cf02Lifecycle.seed('purchasing','{invalid')),/JSON|SyntaxError|property name/i);
  assert.deepEqual(await snap(batchPage),batchFinal);assert.equal(await batchWrites(),malformedCount);
  await batchPage.locator('#batch-current').click();const changedBatch=JSON.stringify(JSON.parse(batchExpected),null,2);
  assert.notEqual(changedBatch,batchExpected);assert.equal(Journey.serialize(Journey.restore(changedBatch)),batchExpected);
  await batchPage.evaluate(raw=>window.cf02Lifecycle.seed('purchasing',raw),changedBatch);
  const changedBatchCount=await batchWrites();await batchPage.locator('#stage-batch').click();
  assert.match(await batchPage.locator('#batch-status').innerText(),/Preview this batch again/);
  assert.deepEqual(await snap(batchPage),{...batchFinal,purchasing:changedBatch});assert.equal(await batchWrites(),changedBatchCount);
  assert.throws(()=>Batch.parse('wrong,columns\n1,2'));
  await clean(batchPage);await batchPage.close();
  // Executive capture replays actual six-source memory; no synthetic aggregate or silent fallback.
  {
  const executivePage=await ctx.newPage();await measured(executivePage);await executivePage.goto(host);await wait(executivePage);
  const {makeExecutive}=await import('../../enterprise/executive/evidence.js');
  const orderedEvidence=value=>Array.isArray(value)?value.map(orderedEvidence):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,orderedEvidence(value[key])])):value;
  const executiveModel=makeExecutive({management:nativeRule('management-model'),examples:nativeRule('management-scenarios'),purchasing:Journey,maintenance:Machine,work:Work,service:Hall,stockPolicy:nativeRule('aster-stock-policy'),reporting:nativeRule('report-model')});
  const executiveRead=async()=>JSON.parse(await executivePage.locator('#evidence-pack-json').textContent());
  const executiveWrites=()=>executivePage.evaluate(()=>window.cf02Lifecycle.writes());
  const openExecutive=async()=>{await executivePage.getByRole('link',{name:'Review executive evidence'}).click();await executivePage.locator('#exec-app').waitFor({state:'visible'});await executivePage.locator('#evidence-pack > summary').click();await executivePage.waitForFunction(()=>document.getElementById('evidence-pack-json').textContent.length>0);};
  const assertExecutive=async(raw,current=true)=>{
    const pack=await executiveRead(),{dictionary,metrics,reportBase,evidenceFingerprint,reviewSelection,settlement,capturedAt,...actual}=pack;
    const values=Object.fromEntries(registry.map(({id,key})=>[key,raw[id]]));
    const expected=current?await executiveModel({read:key=>values[key],capturedAt}):await executiveModel();
    const {capturedAt:ignored,...projection}=expected;
    assert.deepEqual(actual,JSON.parse(JSON.stringify(projection)));assert.equal(evidenceFingerprint.value,digest(JSON.stringify(orderedEvidence(projection))));
    assert.deepEqual(await snap(executivePage),raw);return pack;
  };
  const captureExecutive=async()=>{await executivePage.locator('#capture').click();await executivePage.waitForFunction(()=>!document.getElementById('capture').disabled);assert.equal(await executivePage.locator('#status').textContent(),'');};
  await openExecutive();await assertExecutive(oracle.empty,false);assert.equal(await executiveWrites(),0);
  await captureExecutive();const absentPack=await assertExecutive(oracle.empty);assert.equal(absentPack.sources.every(row=>row.status==='absent'),true);assert.equal(absentPack.lakeside.finance,null);assert.equal(await executiveWrites(),0);
  const partial={...oracle.empty,ladder:native.at(-1).raw};
  await executivePage.evaluate(raw=>window.cf02Lifecycle.seed('ladder',raw),partial.ladder);await captureExecutive();
  const partialPack=await assertExecutive(partial);assert.equal(partialPack.sources.filter(row=>row.status==='available').length,1);
  const complete=combinedFinal;
  assert.ok(Object.values(complete).every(raw=>typeof raw==='string'));
  for(const [id,raw] of Object.entries(complete))await executivePage.evaluate(({id,raw})=>window.cf02Lifecycle.seed(id,raw),{id,raw});
  const completeCount=await executiveWrites();await captureExecutive();const completePack=await assertExecutive(complete);
  assert.equal(completePack.sources.filter(row=>row.status==='available').length,6);
  assert.equal(completePack.lakeside.finance.totals.paid,125000);assert.equal(completePack.ca01.financial.paid,48000);
  assert.equal(await executiveWrites(),completeCount);
  // Pause fingerprint digest after capture; valid source drift must refuse publication and preserve prior pack.
  const pauseExecutive=()=>executivePage.evaluate(()=>{const digest=crypto.subtle.digest.bind(crypto.subtle);let first=true;window.execHashPaused=false;crypto.subtle.digest=async(...args)=>{if(first){first=false;window.execHashPaused=true;await new Promise(resolve=>{window.releaseExecHash=resolve;});}return digest(...args);};window.restoreExecHash=()=>{crypto.subtle.digest=digest;};});
  await pauseExecutive();await executivePage.locator('#capture').click();await executivePage.waitForFunction(()=>window.execHashPaused);
  const drift={...complete,purchasing:JSON.stringify(JSON.parse(complete.purchasing),null,2)};
  await executivePage.evaluate(raw=>window.cf02Lifecycle.seed('purchasing',raw),drift.purchasing);
  const driftCount=await executiveWrites();
  await executivePage.evaluate(()=>{window.restoreExecHash();window.releaseExecHash();});
  await executivePage.waitForFunction(()=>!document.getElementById('capture').disabled);
  assert.match(await executivePage.locator('#status').textContent(),/Stale memory source/);assert.deepEqual(await executiveRead(),completePack);
  assert.deepEqual(await snap(executivePage),drift);assert.equal(await executiveWrites(),driftCount);
  await captureExecutive();await assertExecutive(drift);
  // Revoked pending capture must not update the next route or resurrect an old instance.
  await pauseExecutive();await executivePage.locator('#capture').click();await executivePage.waitForFunction(()=>window.execHashPaused);
  await overviewFrom(executivePage);await executivePage.evaluate(()=>{window.restoreExecHash();window.releaseExecHash();});
  await openExecutive();await assertExecutive(drift,false);await captureExecutive();await assertExecutive(drift);
  assert.equal(await executiveWrites(),driftCount);
  // Reset ladder via its own mounted source authority; capture shows absent instead of guided replacement.
  await overviewFrom(executivePage);await executivePage.getByRole('link',{name:open,exact:true}).click();await heading(executivePage,title);
  const ladderResetCount=await executiveWrites();
  await executivePage.locator('#reset-case').click();await dialog(executivePage).waitFor();await button(executivePage,'Confirm').click();await dialog(executivePage).waitFor({state:'hidden'});
  const resetEvidence={...drift,ladder:null};assert.deepEqual(await snap(executivePage),resetEvidence);assert.equal(await executiveWrites(),ladderResetCount+1);
  await toOverview(executivePage,'ladder');await openExecutive();await captureExecutive();const resetPack=await assertExecutive(resetEvidence);assert.equal(resetPack.sources.find(row=>row.id==='ladder').status,'absent');
  const isolatedExecutive=await ctx.newPage();await measured(isolatedExecutive);await isolatedExecutive.goto(host);await wait(isolatedExecutive);
  await isolatedExecutive.getByRole('link',{name:'Review executive evidence'}).click();await isolatedExecutive.locator('#exec-app').waitFor({state:'visible'});
  await isolatedExecutive.locator('#capture').click();await isolatedExecutive.waitForFunction(()=>!document.getElementById('capture').disabled);assert.match(await isolatedExecutive.locator('#coverage').textContent(),/^0 \/ 6/);
  assert.deepEqual(await snap(isolatedExecutive),oracle.empty);assert.deepEqual(await snap(executivePage),resetEvidence);
  await clean(isolatedExecutive);await isolatedExecutive.close();await clean(executivePage);await executivePage.close();
  }
  // Management source discovery and Finance handoff share the same three-source authority.
  {
  const financePage=await ctx.newPage();await measured(financePage);await financePage.goto(host);await wait(financePage);
  const F=nativeRule('finance-resolution-rules'),Policy=nativeRule('policy-review-rules'),Management=nativeRule('management-model'),Examples=nativeRule('management-scenarios'),fixture=Examples.example(),raw=Journey.serialize(fixture.purchasing);
  const state={...oracle.empty,...protectedState,purchasing:raw,maintenance:Machine.serialize(fixture.maintenance),work:Work.serialize(fixture.work)};
  for(const [id,value] of Object.entries(state))if(value!==null)await financePage.evaluate(({id,value})=>window.cf02Lifecycle.seed(id,value),{id,value});
  const count=()=>financePage.evaluate(()=>window.cf02Lifecycle.writes()),before=await count();
  await financePage.getByRole('link',{name:'Review management evidence'}).click();await financePage.locator('#management-current').click();
  const expected=Management.compile(fixture);
  assert.match(await financePage.locator('#management-status').textContent(),/All three sources validated/);
  assert.match(await financePage.locator('#management-coding').textContent(),new RegExp('Coding holds: '+expected.procurement.codingHolds.length));
  assert.deepEqual(await snap(financePage),state);assert.equal(await count(),before);
  const hold=financePage.locator('#management-coding-holds details').filter({hasText:'MGMT-CODING-HOLD'});
  await hold.locator('summary').click();const review=hold.getByRole('link',{name:'Review this captured mapping in Finance →'});await review.waitFor();
  assert.match(await review.getAttribute('href'),new RegExp('checkpoint='+digest(raw)));
  await review.click();await financePage.locator('#resolution-content').waitFor({state:'visible'});assert.match(await financePage.locator('#resolution-original').textContent(),/MGMT-CODING-HOLD/);
  const approve=async(newId)=>{await financePage.selectOption('#resolution-account','6105 · Equipment repairs');await financePage.selectOption('#resolution-allocation','split');await financePage.fill('#resolution-to','2026-12-01');await financePage.locator('#resolution-propose').click();await financePage.selectOption('#resolution-role','Finance approver');assert.equal(await financePage.locator('#resolution-approve').isDisabled(),true);await financePage.selectOption('#resolution-person','PERSON-B');await financePage.locator('#resolution-approve').click();await financePage.selectOption('#resolution-role','Requester');if(newId)await financePage.fill('#resolution-new-id',newId);await financePage.locator('#resolution-create').click();assert.equal(await financePage.locator('#resolution-create').isDisabled(),true);};
  await approve();const reviewState=F.create(raw,'MGMT-CODING-HOLD','current');reviewState.finance=Policy.restore(await financePage.locator('#resolution-journal').textContent());
  const requestId=await financePage.locator('#resolution-new-id').inputValue(),date=await financePage.locator('#resolution-on').inputValue(),nextRaw=Journey.serialize(F.draft(reviewState,date,requestId));
  await financePage.locator('#resolution-open').click();await financePage.locator('#resolution-cancel').click();assert.deepEqual(await snap(financePage),state);assert.equal(await count(),before);
  await financePage.locator('#resolution-open').click();await financePage.locator('#resolution-confirm').click();
  await financePage.locator('#journey-request-select').waitFor();assert.equal(await financePage.locator('#journey-request-select').inputValue(),requestId);
  const after={...state,purchasing:nextRaw};assert.deepEqual(await snap(financePage),after);assert.equal(await count(),before+1);
  assert.equal(new URL(financePage.url()).search,'?view=purchasing');assert.equal(await financePage.evaluate(()=>JSON.stringify(history.state)),JSON.stringify({factoryRoute:'purchasing'}));
  await toOverview(financePage,'purchasing');await financePage.getByRole('link',{name:'Review executive evidence'}).click();await financePage.locator('#exec-app').waitFor({state:'visible'});
  await financePage.locator('#capture').click();await financePage.waitForFunction(()=>!document.getElementById('capture').disabled);await financePage.locator('#evidence-pack > summary').click();await financePage.waitForFunction(()=>document.getElementById('evidence-pack-json').textContent.length>0);
  const pack=JSON.parse(await financePage.locator('#evidence-pack-json').textContent());
  assert.equal(pack.sources.find(row=>row.id==='purchasing').revision,Journey.restore(nextRaw).revision);assert.equal(pack.sources.filter(row=>row.status==='available').length,6);
  assert.deepEqual(await snap(financePage),after);assert.equal(await count(),before+1);
  await toOverview(financePage,'executive');await financePage.getByRole('link',{name:'Review management evidence'}).click();await financePage.locator('#management-current').click();
  assert.match(await financePage.locator('#management-coding').textContent(),/Coding holds: 0.*Retained original holds: 1/);
  assert.equal(await financePage.getByRole('link',{name:'Review this captured mapping in Finance →'}).count(),0);assert.deepEqual(await snap(financePage),after);
  // Exact duplicate guided handoff must be idempotent, but a conflicting replacement must be refused.
  await toOverview(financePage,'management');await financePage.getByRole('link',{name:'Resolve a Finance coding hold'}).click();await financePage.locator('#resolution-example').click();await financePage.locator('#resolution-content').waitFor({state:'visible'});await approve();await financePage.locator('#resolution-open').click();await financePage.locator('#resolution-confirm').click();await financePage.locator('#journey-request-select').waitFor();assert.equal(await financePage.locator('#journey-request-select').inputValue(),requestId);assert.deepEqual(await snap(financePage),after);assert.equal(await count(),before+1);
  await toOverview(financePage,'purchasing');await financePage.getByRole('link',{name:'Resolve a Finance coding hold'}).click();await financePage.locator('#resolution-example').click();await financePage.locator('#resolution-content').waitFor({state:'visible'});await approve('MGMT-CODING-HOLD-OTHER');await financePage.locator('#resolution-open').click();
  assert.match(await financePage.locator('#resolution-status').textContent(),/Linked maintenance or work evidence prevents purchasing-only replacement/);assert.deepEqual(await snap(financePage),after);assert.equal(await count(),before+1);
  // Fresh source with a pending handoff, then dependency drift: no purchase mutation.
  await financePage.evaluate(raw=>window.cf02Lifecycle.seed('purchasing',raw),raw);
  const staleBase=await snap(financePage),staleCount=await count();
  await toOverview(financePage,'finance');await financePage.getByRole('link',{name:'Resolve a Finance coding hold'}).click();await financePage.locator('#resolution-current').click();await financePage.locator('#resolution-content').waitFor({state:'visible'});await approve();
  await financePage.locator('#resolution-open').click();const prettyMaintenance=JSON.stringify(JSON.parse(staleBase.maintenance),null,2);
  await financePage.evaluate(raw=>window.cf02Lifecycle.seed('maintenance',raw),prettyMaintenance);
  await financePage.locator('#resolution-confirm').click();assert.match(await financePage.locator('#resolution-status').textContent(),/Stale memory source/);
  const drifted={...staleBase,maintenance:prettyMaintenance};assert.deepEqual(await snap(financePage),drifted);assert.equal(await count(),staleCount+1);
  await toOverview(financePage,'finance');await financePage.getByRole('link',{name:'Resolve a Finance coding hold'}).click();
  await financePage.evaluate(()=>{const digest=crypto.subtle.digest.bind(crypto.subtle);let first=true;window.financeHashPaused=false;crypto.subtle.digest=async(...args)=>{if(first){first=false;window.financeHashPaused=true;await new Promise(resolve=>{window.releaseFinanceHash=resolve;});}return digest(...args);};window.restoreFinanceHash=()=>{crypto.subtle.digest=digest;};});
  await financePage.locator('#resolution-current').click();await financePage.waitForFunction(()=>window.financeHashPaused);await toOverview(financePage,'finance');
  await financePage.evaluate(()=>{window.restoreFinanceHash();window.releaseFinanceHash();});
  await financePage.getByRole('link',{name:'Resolve a Finance coding hold'}).click();assert.equal(await financePage.locator('#resolution-content').isVisible(),false);assert.deepEqual(await snap(financePage),drifted);assert.equal(await count(),staleCount+1);
  await clean(financePage);await financePage.close();
  // A real source-receipted journal exercises management discovery, stale fingerprint and exact document handoff.
  const indexPage=await ctx.newPage();await measured(indexPage);await indexPage.goto(host);await wait(indexPage);
  await indexPage.evaluate(raw=>window.cf02Lifecycle.seed('purchasing',raw),receiptRaw);
  const indexed={...oracle.empty,purchasing:receiptRaw},indexWrites=await indexPage.evaluate(()=>window.cf02Lifecycle.writes());
  const openIndex=async()=>{await indexPage.getByRole('link',{name:'Review management evidence'}).click();await indexPage.locator('#management-current').click();await indexPage.locator('#management-source-invoice-content').waitFor({state:'visible'});};
  await openIndex();const rows=indexPage.locator('#management-source-invoice-rows tr');
  assert.equal(await rows.count(),2);assert.deepEqual(await snap(indexPage),indexed);
  const firstRow=rows.filter({hasText:invoiceId});await firstRow.getByRole('link',{name:/Open BI document detail/}).click();
  await indexPage.locator('#report-document-detail').waitFor({state:'visible'});assert.match(await indexPage.locator('#report-document-detail').textContent(),new RegExp(invoiceId));assert.deepEqual(await snap(indexPage),indexed);
  await toOverview(indexPage,'report');await openIndex();
  const pretty=JSON.stringify(JSON.parse(receiptRaw),null,2);
  await indexPage.evaluate(raw=>window.cf02Lifecycle.seed('purchasing',raw),pretty);
  await rows.filter({hasText:invoiceId}).getByRole('link',{name:/Open purchasing trail/}).click();
  assert.equal(await indexPage.locator('#management-source-invoice-status').textContent(),'Session purchasing changed. Refresh the management overview before following invoice evidence.');
  assert.deepEqual(await snap(indexPage),{...indexed,purchasing:pretty});assert.equal(await indexPage.evaluate(()=>window.cf02Lifecycle.writes()),indexWrites+1);
  await clean(indexPage);await indexPage.close();
  }
  // Methods inspection uses exact current purchasing bytes; absent is explicitly empty, not a guided example.
  {
  const methodsPage=await ctx.newPage();await measured(methodsPage);await methodsPage.goto(host);await wait(methodsPage);
  const Methods=nativeRule('data-methods-model'),Export=nativeRule('data-methods-export');
  const openMethods=async()=>{await methodsPage.getByRole('link',{name:'Inspect data and methods'}).click();await methodsPage.locator('#methods-source').waitFor();};
  const inspectMethods=async(raw)=>{await methodsPage.locator('#methods-source').selectOption('current');await methodsPage.locator('#methods-refresh').click();await methodsPage.waitForFunction(()=>document.getElementById('handoff-controls').getAttribute('aria-busy')==='false');const state=raw===null?Journey.create():Journey.restore(raw),expected=Methods.inspect(state),projection=await Export.prepare(state,'current');assert.match(await methodsPage.locator('#handoff-table-summary').textContent(),new RegExp(projection.manifest.source.checkpointSha256.slice(0,12)));await methodsPage.locator('#methods-measure').selectOption('paid');assert.ok((await methodsPage.locator('#measure-value').textContent()).includes(new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(expected.totals.paid/100)));};
  await openMethods();await inspectMethods(null);assert.match(await methodsPage.locator('#methods-status').textContent(),/No saved purchasing journal/);assert.deepEqual(await snap(methodsPage),oracle.empty);
  for(const [id,raw] of Object.entries(combinedFinal))await methodsPage.evaluate(({id,raw})=>window.cf02Lifecycle.seed(id,raw),{id,raw});
  const before=await methodsPage.evaluate(()=>window.cf02Lifecycle.writes());await inspectMethods(combinedFinal.purchasing);assert.deepEqual(await snap(methodsPage),combinedFinal);
  const paused=()=>methodsPage.evaluate(()=>{const digest=crypto.subtle.digest.bind(crypto.subtle);let first=true;window.methodsHashPaused=false;crypto.subtle.digest=async(...args)=>{if(first){first=false;window.methodsHashPaused=true;await new Promise(resolve=>{window.releaseMethodsHash=resolve;});}return digest(...args);};window.restoreMethodsHash=()=>{crypto.subtle.digest=digest;};});
  await paused();await methodsPage.locator('#methods-refresh').click();await methodsPage.waitForFunction(()=>window.methodsHashPaused);
  const pretty=JSON.stringify(JSON.parse(combinedFinal.purchasing),null,2);await methodsPage.evaluate(raw=>window.cf02Lifecycle.seed('purchasing',raw),pretty);
  await methodsPage.evaluate(()=>{window.restoreMethodsHash();window.releaseMethodsHash();});await methodsPage.waitForFunction(()=>document.getElementById('methods-status').textContent.includes('Source changed'));
  const changed={...combinedFinal,purchasing:pretty};assert.equal(await methodsPage.locator('#methods-content').isVisible(),false);assert.deepEqual(await snap(methodsPage),changed);
  await inspectMethods(pretty);await paused();await methodsPage.locator('#methods-refresh').click();await methodsPage.waitForFunction(()=>window.methodsHashPaused);await toOverview(methodsPage,'methods');await methodsPage.evaluate(()=>{window.restoreMethodsHash();window.releaseMethodsHash();});await openMethods();await inspectMethods(pretty);
  assert.deepEqual(await snap(methodsPage),changed);assert.equal(await methodsPage.evaluate(()=>window.cf02Lifecycle.writes()),before+1);await clean(methodsPage);await methodsPage.close();
  }
  // Showcase review uses exact native current records and a scoped, cancellable capture.
  {
  const showcasePage=await ctx.newPage();await measured(showcasePage);await showcasePage.goto(host);await wait(showcasePage);
  const Review=nativeRule('evidence-review-rules'),Report=nativeRule('report-model'),Context=nativeRule('work-context'),Samples=nativeRule('work-samples');
  const openShowcase=async()=>{await showcasePage.getByRole('link',{name:'Inspect BI showcase'}).click();await showcasePage.locator('#showcase-progress a').first().waitFor();await showcasePage.locator('#evidence-review summary').click();};
  const build=raw=>{
    const p=raw.purchasing===null?Journey.create():Journey.restore(raw.purchasing),m=raw.maintenance===null?Machine.create():Machine.restore(raw.maintenance),w=raw.work===null?Work.create():Work.restore(raw.work);
    const source=(id,state)=>raw[id]===null?{availability:'absent',savedRevision:null,snapshotOrigin:'unsaved-empty-default'}:{availability:'saved',savedRevision:state.revision,snapshotOrigin:'validated-saved-journal'};
    return {format:'SIMULATED-CONNECTED-BUSINESS-EVIDENCE',version:1,fictional:true,description:'Separate model snapshots from the current validated journals. Do not sum full-state snapshots across time or treat financial stages as separate purchases. journalSources identifies saved sources and labels unsaved empty defaults.',journalSources:{purchasing:source('purchasing',p),maintenance:source('maintenance',m),work:source('work',w)},purchasing:{namespace:'CURRENT-PURCHASING-JOURNAL',checkpoint:JSON.parse(Journey.serialize(p)),model:Report.compile(p)},maintenance:{namespace:'CURRENT-MAINTENANCE-JOURNAL',checkpoint:JSON.parse(Machine.serialize(m)),costBridge:Machine.bridge(m,p)},machine:{namespace:'SYN-MACHINE-1',model:Machine.analyze()},work:{namespace:'CURRENT-WORK-JOURNAL',contextEvidence:Context.inspect(w,{purchasing:raw.purchasing===null?null:p,maintenance:raw.maintenance===null?null:m}),checkpoint:JSON.parse(Work.serialize(w)),workRecords:w.work,verificationDecisions:w.reviews,verificationObservations:Machine.analyze(Samples.snapshot())}};
  };
  const review=async raw=>{const bundle=build(raw),expected=Review.review(JSON.parse(JSON.stringify(bundle)));await showcasePage.locator('#evidence-review-start').click();await showcasePage.waitForFunction(()=>document.getElementById('evidence-review').dataset.reviewState==='matched');assert.equal(await showcasePage.locator('#evidence-review-hash').textContent(),digest(JSON.stringify(bundle,null,2)+'\n'));assert.deepEqual(await showcasePage.locator('#evidence-review-checks li').allTextContents(),expected.checks);assert.deepEqual(await showcasePage.locator('#evidence-review-sources tr').allTextContents(),expected.sources.map(source=>source.label+(source.availability==='saved'?'Saved journal':'Unsaved empty default')+(source.savedRevision===null?'Not saved':String(source.savedRevision))));assert.deepEqual(await snap(showcasePage),raw);};
  const writes=()=>showcasePage.evaluate(()=>window.cf02Lifecycle.writes());
  await openShowcase();await review(oracle.empty);assert.equal(await writes(),0);
  const partial={...oracle.empty,purchasing:combinedFinal.purchasing};await showcasePage.evaluate(raw=>window.cf02Lifecycle.seed('purchasing',raw),partial.purchasing);await review(partial);assert.equal(await writes(),1);
  for(const [id,raw] of Object.entries(combinedFinal))if(id!=='purchasing')await showcasePage.evaluate(({id,raw})=>window.cf02Lifecycle.seed(id,raw),{id,raw});
  const before=await writes();await review(combinedFinal);
  const pause=()=>showcasePage.evaluate(()=>{const digest=crypto.subtle.digest.bind(crypto.subtle);window.showcaseHashes=0;crypto.subtle.digest=async(...args)=>{window.showcaseHashes++;await new Promise(resolve=>{window.releaseShowcaseHash=resolve;});return digest(...args);};window.restoreShowcaseHash=()=>{crypto.subtle.digest=digest;};});
  const startPaused=async()=>{await pause();await showcasePage.locator('#evidence-review-start').click();await showcasePage.waitForFunction(()=>window.showcaseHashes===1);};
  const release=()=>showcasePage.evaluate(()=>{window.restoreShowcaseHash();window.releaseShowcaseHash();});
  await startPaused();await showcasePage.locator('#evidence-review-clear').click();await release();assert.equal(await showcasePage.locator('#evidence-review').getAttribute('data-review-state'),'empty');
  await startPaused();await showcasePage.locator('#showcase-refresh').click();await release();assert.equal(await showcasePage.locator('#evidence-review').getAttribute('data-review-state'),'empty');
  await startPaused();const pretty=JSON.stringify(JSON.parse(combinedFinal.purchasing),null,2);await showcasePage.evaluate(raw=>window.cf02Lifecycle.seed('purchasing',raw),pretty);await release();await showcasePage.waitForFunction(()=>document.getElementById('evidence-review').dataset.reviewState==='held');assert.match(await showcasePage.locator('#evidence-review-status').textContent(),/Stale memory source/);
  const changed={...combinedFinal,purchasing:pretty};assert.deepEqual(await snap(showcasePage),changed);
  await startPaused();await toOverview(showcasePage,'showcase');await openShowcase();await release();assert.equal(await showcasePage.locator('#evidence-review').getAttribute('data-review-state'),'empty');
  await review(changed);await toOverview(showcasePage,'showcase');await openShowcase();await startPaused();await release();await showcasePage.waitForFunction(()=>document.getElementById('evidence-review').dataset.reviewState==='matched');assert.equal(await showcasePage.evaluate(()=>window.showcaseHashes),1);
  assert.deepEqual(await snap(showcasePage),changed);assert.equal(await writes(),before+1);
  await showcasePage.locator('#showcase-progress a').last().click();await showcasePage.locator('#selected-measure').waitFor();assert.equal(new URL(showcasePage.url()).search,'?view=report');assert.match(await showcasePage.locator('#selected-measure').textContent(),/Cash paid/);assert.deepEqual(await snap(showcasePage),changed);assert.equal(await writes(),before+1);
  await clean(showcasePage);await showcasePage.close();
  }
  assert.ok(events.some(e=>e.type==='popstate'&&e.trusted),'Real popstate observed');
  assert.ok(events.some(e=>e.type==='pagehide'&&!e.trusted&&e.persisted)&&events.some(e=>e.type==='pageshow'&&!e.trusted&&e.persisted),'Synthetic branch recorded separately');
  assert.equal(p.frames().length,1);assert.equal(tab.frames().length,1);
  assert.ok(requests.every(x=>new URL(x.url).origin===origin&&x.method==='GET'),JSON.stringify(requests));assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);assert.deepEqual(transfers,[]);
  // Native no-script entry remains navigable. The unchanged E3a suite covers direct persisted behavior.
  const nojs=await browser.newContext({javaScriptEnabled:false});const direct=await nojs.newPage();await direct.goto(base+'enterprise/ladder/');
  assert.equal(await direct.locator('#ladder-startup').isVisible(),true);assert.equal(await direct.getByRole('link',{name:back,exact:true}).getAttribute('href'),'../../enterprise/#sites');await nojs.close();
  const result={engine:browser.version(),sourceMarkupDigest:digest(match[1]),stockMarkupDigest:digest(stockMatch[1]),nativeTraceDigest:digest(JSON.stringify(native)),stockTraceDigest:digest(JSON.stringify(stockNative)),hallMarkupDigest:digest(hallMatch[1]),machineMarkupDigest:digest(machineMatch[1]),maintenanceHandoffPilot:true,maintenanceStaleSecondSourceRejected:true,maintenanceDuplicateNoWrites:true,maintenanceD3HandoffParity:true,reportMarkupDigest:digest(reportMatch[1]),reportReadOnlyPilot:true,reportD3CheckpointParity:true,reportStaleHandoffRefused:true,workMarkupDigest:digest(workMatch[1]),workFixtureCheckpointPilot:true,workNativeRecordAndReviewParity:true,workStaleReplacementRefused:true,workConfirmedReplacementAtomic:true,purchaseMarkupDigest:digest(purchaseMatch[1]),purchaseUITraceDigest:digest(JSON.stringify(purchaseTrace)),purchaseUICommands:purchaseTrace.length,purchaseD3DomainParity:true,purchaseLinkedReplacementRefused:true,documentEditorRejectionAndWithdrawal:true,documentEditorApprovalAfterRemount:true,documentStaleVersionRefused:true,documentStaleMountedSourceRefused:true,combinedMaintenancePurchasingReportWork:true,invoiceSpecificReadOnlyRoundTrip:true,manualImportTrailRefused:true,invoiceReceiptStaleLinkRefused:true,combinedVerifiedCurrent:1,intakeTextAndUBL:true,intakeAbsentSourceRefused:true,intakeStageAndReceiptRoundTrip:true,intakeDuplicateNoWrite:true,intakeLateStageRevoked:true,batchLinkedReplacementRefused:true,batchConfirmedStageAndDuplicate:true,batchStaleSourceRefused:true,malformedSourceRejectedWithoutWrite:true,executiveAbsentPartialCompleteParity:true,executiveExplicitCapture:true,executiveStaleCaptureRefused:true,executiveLateCaptureRevoked:true,executiveScopedResetParity:true,executiveTabIsolation:true,managementNativeParity:true,financeConfirmedCurrentHandoff:true,financeCancellationNoWrite:true,financeLinkedReplacementRefused:true,financeDuplicateNoWrite:true,financeStaleDependencyRefused:true,financeLateCaptureRevoked:true,financeExecutiveRecapture:true,managementReceiptHandoff:true,managementStaleReceiptRefused:true,methodsAbsentAndCurrentParity:true,methodsStaleCaptureRefused:true,methodsLateCaptureRevoked:true,showcaseAbsentPartialCurrentParity:true,showcaseClearAndRefreshRevoked:true,showcaseStaleCaptureRefused:true,showcaseLateCaptureRevoked:true,showcaseOneReviewHandler:true,showcaseReadOnlyReportHandoff:true,hallTraceDigest:digest(JSON.stringify(hallTrace)),hallMonitorConfirmed:true,hallReleaseCommands:11,hallPaidCents:48000,hallVerified:1,hallScopedReset:true,hallWrongActorRefused:true,hallFragmentNavigation:true,confirmedCommands:7,stockTraceCommands:12,stockUIConfirmed:11,stockStaleFixtureCommand:1,stockAndLadderCoexistence:true,foreignAndMultiResetRefused:true,unrelatedSourcesUnchanged:true,stockConservation:true,stockFinancialGates:true,nativeLinkBehavior:true,repeatMountCycles:3,sameDocumentHistory:true,staleCallbackRefused:true,cancelledConfirmation:true,exactResetPrecondition:true,scopedReset:true,twoTabs:true,reloadClean:true,crossDocumentBackClean:true,realLifecycle:events.filter(x=>x.trusted),syntheticLifecycle:events.filter(x=>!x.trusted),actualBFCacheRestore:events.some(x=>x.trusted&&x.type==='pageshow'&&x.persisted),noScriptDirect:true,legacyValuesPreserved:14,measuredStorageEvents:0,errors,failures,transfers,requests:requests.length};
  console.log('CF02_LIFECYCLE_PASS '+JSON.stringify(result));if(process.env.CF02_PROOF_OUTPUT){fs.mkdirSync(process.env.CF02_PROOF_OUTPUT,{recursive:true});fs.writeFileSync(path.join(process.env.CF02_PROOF_OUTPUT,'lifecycle-proof.json'),JSON.stringify(result,null,2));fs.writeFileSync(path.join(process.env.CF02_PROOF_OUTPUT,'ladder-native-trace.json'),JSON.stringify(native,null,2));fs.writeFileSync(path.join(process.env.CF02_PROOF_OUTPUT,'stock-native-trace.json'),JSON.stringify(stockNative,null,2));fs.writeFileSync(path.join(process.env.CF02_PROOF_OUTPUT,'hall-native-trace.json'),JSON.stringify({monitor:oracle.monitor,release:hallTrace},null,2));}
  await ctx.close();
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
