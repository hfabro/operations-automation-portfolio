// Focused test of actual generated annex routes, without document interception.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {randomInt}=require('node:crypto');
const {readFile}=require('node:fs/promises');
const {join}=require('node:path');
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const engine=process.env.BROWSER_ENGINE||'chromium';
const mount='/operations-automation-portfolio';
const port=randomInt(9400,9700),base=process.env.SITE_URL||'http://127.0.0.1:'+port+mount;
const routes={intake:'/demos/service-intake/',condition:'/demos/facility-leaks/'};
const storage=page=>page.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]);
async function ready(page,kind,hash=''){
 await page.goto(base+routes[kind]+hash);
 await page.locator('[data-annex-mounted=true]').waitFor();
}
async function audit(page){
 assert.ok(await page.locator('.annex-guide').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Guide must not horizontally overflow');
 assert.ok(process.env.AXE_CORE_PATH,'AXE_CORE_PATH required for annex accessibility acceptance');
 await page.evaluate(await readFile(process.env.AXE_CORE_PATH,'utf8'));
 const violations=await page.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
 assert.deepEqual(violations,[]);
}
const field=(page,key)=>page.locator('[data-annex-field="'+key+'"]');
const control=(page,key)=>page.locator('[data-annex-'+key+']');
const status=page=>page.locator('#annex-case-title').innerText();
async function confirm(page,final=false){await control(page,'confirm').focus();await page.keyboard.press('Enter');assert.equal(await page.locator(final?'.mission-outcome h3':'#annex-stage').evaluate(el=>el===document.activeElement),true);}
async function record(page,value,final=false){await page.locator('[data-annex-field=evidence][value="'+value+'"]').check();await control(page,'prepare').click();await confirm(page,final)}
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
 const second=page.locator('[data-annex-case=SR-FX-02]');await second.focus();await page.keyboard.press('Enter');assert.equal(await page.locator('#annex-case-title').evaluate(el=>el===document.activeElement),true);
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
 await page.waitForFunction(()=>document.getElementById('admin')?.matches(':target'));
 const fragmentControl=await page.locator('#admin').elementHandle();
 await audit(page);
 await control(page,'prepare').click();assert.match(await control(page,'error').innerText(),/Select an evidence outcome/);
 await record(page,'accept-review');assert.equal(await status(page),'Response required');
 assert.equal(await page.evaluate(el=>el===document.getElementById('admin')&&el.matches(':target'),fragmentControl),true,'Fragment control identity persists across confirmed transitions');
 await record(page,'temporary-response-recorded');assert.equal(await status(page),'Independent review required');
 await record(page,'independent-check-not-clear');assert.equal(await status(page),'Additional response required');
 assert.equal(await page.locator('[data-annex-field=evidence][value=temporary-response-recorded]').count(),0);
 await record(page,'follow-up-response-recorded');await record(page,'independent-check-clear',true);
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
 await page.goBack();await page.waitForURL('**/#admin');await page.locator('#admin[aria-pressed=true]').waitFor();
 await page.goForward();await page.waitForURL('**/#system');await page.locator('[data-annex-view=observe][aria-pressed=true]').waitFor();assert.equal(await control(page,'prepare').count(),0);
 await page.getByRole('button',{name:'Open case review'}).click();await page.waitForURL('**/#admin');
 assert.equal(await page.evaluate(el=>el===document.getElementById('admin'),fragmentControl),true,'Fragment control identity persists through history navigation');
 await page.locator('[data-annex-case=CR-FX-01]').click();assert.equal(await status(page),'Verified closed in simulation');
 assert.deepEqual(await storage(page),before);
 await page.reload();await page.locator('[data-annex-mounted=true]').waitFor();
 assert.equal(await page.locator('#admin').getAttribute('aria-pressed'),'true');assert.equal(await status(page),'Awaiting owner');
}
(async()=>{
 const server=process.env.SITE_URL?null:spawn(process.execPath,[join(__dirname,'../serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
 let browser;
 try{
  if(server)await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',code=>reject(Error('Preview exited '+code)))});
  for(const file of ['annex-guide.mjs','annex-workflows.mjs']){
    const response=await fetch(base+'/scripts/'+file);assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/javascript/);
  }
  assert.equal((await fetch(base+'/tools/guided-experience/annex-guide.test.mjs')).status,404);
  browser=await playwright[engine].launch({headless:true,...(engine==="chromium"&&process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{})});
  for(const width of [320,390,768,1440]){
   const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',hasTouch:width<768});
   const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
   await intake(page);await condition(page);assert.deepEqual(errors,[]);
   console.log(engine,width,'independent intake and condition journeys, navigation, scoped restart and storage isolation passed');
   await context.close();
  }
  const context=await browser.newContext({javaScriptEnabled:false});
  const page=await context.newPage();await page.goto(base+routes.intake);
  assert.ok(await page.getByText(/JavaScript is needed to operate this simulation. No record has been created/).isVisible());
  await page.goto(base+routes.condition+'#admin');assert.match(await page.locator(':target').innerText(),/JavaScript is needed/);
  await context.close();
  const blocked=await browser.newPage();await blocked.route('**/scripts/annex-guide.mjs*',route=>route.abort());
  await blocked.goto(base+routes.condition+'#admin');assert.match(await blocked.locator(':target').innerText(),/No record has been created/);
  assert.equal(await blocked.locator('[data-annex-mounted=true]').count(),0);
  await blocked.unroute('**/scripts/annex-guide.mjs*');await blocked.reload();await blocked.locator('#admin[aria-pressed=true]').waitFor();await blocked.close();
 }finally{await browser?.close();server?.kill()}
})().catch(error=>{console.error(error);process.exitCode=1});
