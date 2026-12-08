'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{randomInt}=require('node:crypto'),{join}=require('node:path');
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright'),engine=process.env.BROWSER_ENGINE||'chromium',port=randomInt(9200,9400),mount='/operations-automation-portfolio',base=process.env.SITE_URL||'http://127.0.0.1:'+port+mount,route=base+'/demos/ehs-control/';
const storage=p=>p.evaluate(()=>JSON.stringify([Object.entries(localStorage),Object.entries(sessionStorage)]));
const click=(p,x)=>p.locator('[data-ec-'+x+']').click();
const status=p=>p.locator('#ec-heading').innerText();
const choose=async(p,v)=>{await p.locator('[value="'+v+'"]').check();await click(p,'prepare');await click(p,'confirm')};
const audit=async p=>{assert.ok(await p.locator('.annex-guide').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Guide must not horizontally overflow');assert.ok(process.env.AXE_CORE_PATH,'AXE_CORE_PATH required');await p.evaluate(await require('node:fs/promises').readFile(process.env.AXE_CORE_PATH,'utf8'));const result=await p.evaluate(async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}}));assert.deepEqual(result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[])};
(async()=>{
 const server=process.env.SITE_URL?null:spawn(process.execPath,[join(__dirname,'../serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
 let browser;try{
 if(server)await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',c=>no(Error('server '+c)))});
 for(const f of ['environmental-guide.mjs','environmental-controls.mjs']){const response=await fetch(base+'/scripts/'+f);assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/javascript/)}
 browser=await playwright[engine].launch({headless:true});
 for(const width of [320,390,768,1440]){
  const context=await browser.newContext({viewport:{width,height:900},hasTouch:width<768,reducedMotion:'reduce'}),p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(route+'#report');await p.locator('[data-ec-mounted=true]').waitFor();const before=await storage(p),fragment=await p.locator('#report').elementHandle();
  assert.equal(await p.locator(':target').getAttribute('id'),'report');assert.equal(await p.locator('#report').evaluate(e=>document.activeElement===e),true);
  await audit(p);await p.locator('#execution').click();await audit(p);await click(p,'prepare');assert.match(await p.locator('#ops-live').innerText(),/Select an eligible/);
  await p.locator('[value="return-marker-missing"]').check();await p.locator('[data-ec-case="EC-FX-02"]').click();await p.locator('[value="sample-identity-confirmed"]').check();await p.locator('[data-ec-case="EC-FX-01"]').click();assert.equal(await p.locator('[value="return-marker-missing"]').isChecked(),true);
  await click(p,'prepare');await audit(p);await click(p,'cancel');assert.equal(await p.locator('[value="return-marker-missing"]').isChecked(),true);
  await choose(p,'return-marker-missing');assert.equal(await status(p),'Correction required');await choose(p,'return-marker-restored');assert.match(await p.locator('.annex-record').innerText(),/Open · acceptance required/);
  await choose(p,'return-for-correction');assert.equal(await status(p),'Correction required');await choose(p,'return-marker-restored');await choose(p,'accept-evidence');assert.equal(await status(p),'Verified complete');
  await p.locator('#report').click();assert.match(await p.locator('[data-ec-freshness]').innerText(),/Stale/);assert.equal(await p.locator('.ops-kpi').nth(1).locator('strong').innerText(),'1');await click(p,'refresh');assert.equal(await p.locator('.ops-kpi').nth(1).locator('strong').innerText(),'2');assert.match(await p.locator('[data-ec-freshness]').innerText(),/Current/);
  await p.goBack();await p.locator('#execution[aria-pressed=true]').waitFor();await p.locator('[data-ec-case="EC-FX-02"]').click();assert.equal(await p.locator('[value="sample-identity-confirmed"]').isChecked(),true);
  await p.locator('[data-ec-case="EC-FX-01"]').click();await click(p,'restart');await click(p,'cancel');assert.equal(await status(p),'Verified complete');await click(p,'restart');await click(p,'confirm');assert.equal(await status(p),'Evidence required');
  await p.locator('#report').click();assert.equal(await p.evaluate(el=>el===document.getElementById('report'),fragment),true);assert.match(await p.locator('[data-ec-freshness]').innerText(),/Stale/);assert.equal(await p.locator('.ops-kpi').nth(1).locator('strong').innerText(),'2');await click(p,'refresh');assert.equal(await p.locator('.ops-kpi').nth(1).locator('strong').innerText(),'1');
  assert.deepEqual(await storage(p),before);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);await p.reload();await p.locator('#report[aria-pressed=true]').waitFor();assert.match(await p.locator('[data-ec-freshness]').innerText(),/Snapshot revision 0/);assert.deepEqual(errors,[]);await context.close();console.log(engine,width,'environmental evidence, refresh, draft, restart, history and isolation passed');
 }
 const plain=await browser.newContext({javaScriptEnabled:false}),p=await plain.newPage();await p.goto(route+'#report');assert.match(await p.locator(':target').innerText(),/No record has been created/);await plain.close();
 const blocked=await browser.newPage();await blocked.route('**/scripts/environmental-guide.mjs*',r=>r.abort());await blocked.goto(route+'#report');assert.match(await blocked.locator(':target').innerText(),/No record has been created/);assert.equal(await blocked.locator('[data-ec-mounted=true]').count(),0);await blocked.unroute('**/scripts/environmental-guide.mjs*');await blocked.reload();await blocked.locator('#report[aria-pressed=true]').waitFor();await blocked.close();
 }finally{await browser?.close();server?.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
