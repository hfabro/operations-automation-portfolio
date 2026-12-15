'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events'),{randomInt}=require('node:crypto');
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),port=randomInt(7300,7600),mount='/operations-automation-portfolio',base='http://127.0.0.1:'+port+mount+'/business-intelligence/';
const playwright=require(process.env.PLAYWRIGHT_MODULE);
const J=require(path.join(root,'tools/bi-prototype/preview/journey-rules.js')),X=require(path.join(root,'tools/bi-prototype/preview/batch-scenarios.js'));
const key='portfolio-phase2-connected-v1';
(async()=>{fs.mkdirSync(out,{recursive:true});const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
try{await once(server.stdout,'data');const browser=await playwright.chromium.launch();const results=[];
try{const page=await browser.newPage({viewport:{width:390,height:900},hasTouch:true,reducedMotion:'reduce',acceptDownloads:false}),errors=[],downloads=[],external=[];
page.on('pageerror',e=>errors.push(e.message));page.on('download',d=>downloads.push(d.suggestedFilename()));page.on('request',q=>{if(!q.url().startsWith(new URL(base).origin))external.push(q.url())});
const noTransfer=()=>page.locator('input[type=file],a[download],#inbox-download,#inbox-extract,#inbox-source-download,#inbox-receipts-download,#download-batch-template,#download-batch-preview').count();
const ready=()=>page.waitForFunction(()=>!document.getElementById('inbox-results').hidden&&document.getElementById('inbox-results').getAttribute('aria-busy')==='false');
const metric=n=>page.locator('[data-inbox-measure='+n+'] strong').innerText();
try{
 await page.goto(base+'invoice-intake.html');await page.locator('#sort-sample').click();assert.match(await page.locator('#queue-caption').innerText(),/15 of 15/);assert.equal(await noTransfer(),0);results.push({route:'invoice-intake',rows:15});
 await page.goto(base+'invoice-batch.html');assert.match(await page.locator('#batch-counts').innerText(),/8 documents · 9 lines · 1 ready · 7 held/);assert.equal(await page.locator('#batch-csv').getAttribute('readonly'),'');assert.equal(await noTransfer(),0);
 await page.locator('#stage-batch').click();assert.match(await page.locator('#batch-status').innerText(),/staged atomically/);const staged=J.restore(await page.evaluate(k=>sessionStorage.getItem(k),key));assert.equal(staged.documents.length,8);assert.equal(staged.documents.reduce((n,d)=>n+d.lines.length,0),9);assert.equal(staged.erp.lines.flatMap(l=>l.invoices||[]).length,0);
 await page.locator('#stage-batch').click();assert.match(await page.locator('#batch-status').innerText(),/already staged/);results.push({route:'invoice-batch',documents:8,lines:9,ready:1,held:7,repeatIdempotent:true});
 await page.goto(base+'document-inbox.html');await ready();assert.equal(await metric('sources'),'13');assert.equal(await metric('documents'),'8');assert.equal(await metric('ready'),'1');assert.equal(await metric('corrections'),'1');assert.equal(await noTransfer(),0);
 await page.getByRole('button',{name:'fictional-price-revision-2.txt',exact:true}).click();assert.ok(await page.locator('#inbox-source-lines').isVisible());assert.ok(await page.locator('#inbox-fields tr').count()>0);
 await page.locator('#inbox-role').selectOption('Purchasing approver');await page.locator('#inbox-approve').click();await ready();assert.equal(await metric('ready'),'2');
 await page.locator('#inbox-ubl-example').click();await ready();assert.equal(await metric('sources'),'9');assert.equal(await metric('documents'),'6');assert.equal(await metric('ready'),'1');
 await page.getByRole('button',{name:'ubl-ready.xml',exact:true}).click();assert.ok(await page.locator('#inbox-source-lines').isVisible());assert.equal(await noTransfer(),0);
 await page.screenshot({path:path.join(out,'inbox-390.png'),animations:'disabled'});
 // Legacy journal ownership preserved until the separate volatile-state migration.
 await page.evaluate(({k,raw})=>sessionStorage.setItem(k,raw),{k:key,raw:J.serialize(X.example().journey)});
 await page.locator('#inbox-capture').click();await page.waitForFunction(()=>!document.getElementById('inbox-captured').hidden);await page.locator('#inbox-context-example').click();await ready();assert.equal(await metric('sources'),'1');assert.equal(await noTransfer(),0);
 assert.deepEqual(errors,[]);assert.deepEqual(downloads,[]);assert.deepEqual(external,[]);results.push({route:'document-inbox',textSources:13,xmlSources:9,independentApproval:true,connectedSample:true});
}finally{await page.close();}}finally{await browser.close();}
fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({results,limitations:'Focused Chromium development smoke only; legacy session journals remain and browser regression migration is pending.'},null,2));console.log('PASS three curated invoice intake journeys');
}finally{server.kill();}})().catch(e=>{console.error(e);process.exitCode=1});
