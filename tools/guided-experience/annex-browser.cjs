// Focused test of unlinked annex adapter; no public route is created or served from tools/.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {randomInt}=require('node:crypto');
const {readFile}=require('node:fs/promises');
const {join}=require('node:path');
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const engine=process.env.BROWSER_ENGINE||'chromium';
const mount='/operations-automation-portfolio';
const port=randomInt(9400,9700),base='http://127.0.0.1:'+port+mount,preview=base+'/__annex-preview/';
const shell=kind=>'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Annex adapter test</title><link rel="stylesheet" href="'+mount+'/assets/annex-guide.css?v=20261207.annexr1"></head><body><main><h1>Independent fictional teaching case</h1><section id="system" data-kind="'+kind+'" aria-label="Annex workflow"><p>Interactive guide requires JavaScript. No record has been created.</p></section></main><script type="module" src="'+mount+'/__annex-preview/entry.js"></script></body></html>';
const csp="default-src 'self'; base-uri 'none'; object-src 'none'; frame-src 'none'; form-action 'none'; script-src 'self'; style-src 'self'; connect-src 'none'";
const storage=page=>page.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]);
async function install(context){
 await context.route(url=>url.origin===new URL(base).origin&&url.pathname.startsWith(mount+'/__annex-preview/'),route=>{
   const path=new URL(route.request().url()).pathname;
   if(path===mount+'/__annex-preview/entry.js')return route.fulfill({contentType:'text/javascript',body:'import {mountAnnexGuide} from "'+mount+'/scripts/annex-guide.mjs?v=20261207.annexr1";const root=document.getElementById("system");mountAnnexGuide(root,{kind:root.dataset.kind});'});
   const kind=path===mount+'/__annex-preview/intake/'?'intake':path===mount+'/__annex-preview/condition/'?'condition':null;
   if(!kind)return route.fulfill({status:404,body:'Not found'});
   return route.fulfill({contentType:'text/html',headers:{'Content-Security-Policy':csp,'Cache-Control':'no-store'},body:shell(kind)});
 });
}
async function ready(page,kind,hash=''){
 await page.goto(preview+kind+'/'+hash);
 await page.locator('[data-annex-mounted=true]').waitFor();
}
async function audit(page){
 assert.ok(await page.locator('.annex-guide').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Guide must not horizontally overflow');
 if(!process.env.AXE_CORE_PATH)return;
 await page.evaluate(await readFile(process.env.AXE_CORE_PATH,'utf8'));
 const violations=await page.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
 assert.deepEqual(violations,[]);
}
const field=(page,key)=>page.locator('[data-annex-field="'+key+'"]');
const control=(page,key)=>page.locator('[data-annex-'+key+']');
const status=page=>page.locator('#annex-case-title').innerText();
async function confirm(page){await control(page,'confirm').click();}
async function record(page,value){await page.locator('[data-annex-field=evidence][value="'+value+'"]').check();await control(page,'prepare').click();await confirm(page)}
async function intake(page){
 await ready(page,'intake');
 await audit(page);
 await page.evaluate(()=>sessionStorage.setItem('annex-test-sentinel','retain'));
 const before=await storage(page);
 await control(page,'prepare').click();
 assert.match(await control(page,'error').innerText(),/Choose the role/);
 await field(page,'route').selectOption('receiving-lead');
 await control(page,'prepare').click();
 assert.match(await control(page,'error').innerText(),/Confirm the stated observation/);
 await field(page,'observed').check();
 await page.getByText('Optional fictional evidence reference',{exact:true}).click();
 await field(page,'reference').check();
 await control(page,'prepare').click();
 assert.equal(await status(page),'Not submitted');
 await audit(page);
 await control(page,'cancel').click();
 assert.ok(await field(page,'observed').isChecked());
 assert.equal(await field(page,'route').inputValue(),'receiving-lead');
 assert.ok(await field(page,'reference').isChecked());
 await control(page,'prepare').click();
 await confirm(page);
 assert.equal(await status(page),'Request recorded');
 assert.match(await page.locator('.annex-decision').innerText(),/REQ-SR-FX-01/);
 assert.equal(await control(page,'confirm').count(),0);
 await page.locator('[data-annex-case=SR-FX-02]').click();
 assert.equal(await status(page),'Not submitted');
 await field(page,'observed').check();await field(page,'route').selectOption('quality-lead');await control(page,'prepare').click();await confirm(page);
 await page.locator('[data-annex-case=SR-FX-01]').click();
 await control(page,'restart').click();await control(page,'cancel').click();assert.equal(await status(page),'Request recorded');
 await control(page,'restart').click();await confirm(page);assert.equal(await status(page),'Not submitted');assert.equal(await field(page,'observed').isChecked(),false);
 await page.locator('[data-annex-case=SR-FX-02]').click();assert.equal(await status(page),'Request recorded');
 assert.match(await page.locator('.annex-decision').innerText(),/REQ-SR-FX-02/);
 assert.deepEqual(await storage(page),before);
 await audit(page);
}
async function condition(page){
 await ready(page,'condition','#admin');
 const before=await storage(page);
 assert.equal(await page.locator('#admin').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('#admin').evaluate(el=>el===document.activeElement),true);
 await audit(page);
 await control(page,'prepare').click();assert.match(await control(page,'error').innerText(),/Select an evidence outcome/);
 await record(page,'accept-review');assert.equal(await status(page),'Response required');
 await record(page,'temporary-response-recorded');assert.equal(await status(page),'Independent review required');
 await record(page,'independent-check-not-clear');assert.equal(await status(page),'Additional response required');
 assert.equal(await page.locator('[data-annex-field=evidence][value=temporary-response-recorded]').count(),0);
 await record(page,'follow-up-response-recorded');await record(page,'independent-check-clear');
 assert.equal(await status(page),'Verified closed in simulation');
 await page.getByText('Case history · 5 recorded events',{exact:true}).click();
 assert.equal(await page.locator('.annex-details ol li').count(),5);
 await page.getByText('Conceptual annex map · 12 × 8 m',{exact:true}).click();
 assert.equal(await page.locator('.annex-map [data-selected=true]').count(),1);
 assert.equal(await page.locator('.annex-map').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),3);
 await audit(page);
 await page.locator('[data-annex-case=CR-FX-02]').click();assert.equal(await status(page),'Response required');
 await page.locator('[data-annex-view=observe]').click();
 assert.ok(page.url().endsWith('#system'));assert.equal(await control(page,'prepare').count(),0);
 await page.goBack();await page.waitForURL('**/#admin');assert.equal(await page.locator('#admin').getAttribute('aria-pressed'),'true');
 await page.goForward();await page.waitForURL('**/#system');assert.equal(await control(page,'prepare').count(),0);
 await page.getByRole('button',{name:'Open case review'}).click();await page.waitForURL('**/#admin');
 await page.locator('[data-annex-case=CR-FX-01]').click();assert.equal(await status(page),'Verified closed in simulation');
 assert.deepEqual(await storage(page),before);
 await page.reload();await page.locator('[data-annex-mounted=true]').waitFor();
 assert.equal(await page.locator('#admin').getAttribute('aria-pressed'),'true');assert.equal(await status(page),'Awaiting owner');
}
(async()=>{
 const server=spawn(process.execPath,[join(__dirname,'../serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
 let browser;
 try{
  await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',code=>reject(Error('Preview exited '+code)))});
  for(const file of ['annex-guide.mjs','annex-workflows.mjs']){
    const response=await fetch(base+'/scripts/'+file);assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/javascript/);
  }
  assert.equal((await fetch(base+'/tools/guided-experience/annex-guide.test.mjs')).status,404);
  browser=await playwright[engine].launch({headless:true});
  for(const width of [320,390,768,1440]){
   const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
   await install(context);
   const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
   await intake(page);await condition(page);assert.deepEqual(errors,[]);
   console.log(engine,width,'independent intake and condition journeys, navigation, scoped restart and storage isolation passed');
   await context.close();
  }
  const context=await browser.newContext({javaScriptEnabled:false});await install(context);
  const page=await context.newPage();await page.goto(preview+'intake/');
  assert.ok(await page.getByText('Interactive guide requires JavaScript. No record has been created.').isVisible());
  await context.close();
 }finally{await browser?.close();server.kill()}
})().catch(error=>{console.error(error);process.exitCode=1});
