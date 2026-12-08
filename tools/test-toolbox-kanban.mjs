import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url)),port=process.env.TEST_PORT||'4207',base=process.env.SITE_URL||`http://127.0.0.1:${port}`;
let server;if(!process.env.SITE_URL){server=spawn(process.execPath,[fileURLToPath(new URL('./serve.mjs',import.meta.url))],{cwd:root,env:{...process.env,PORT:port},stdio:['ignore','pipe','pipe']});await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',code=>reject(Error(`Preview exited ${code}`)));});}
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{})});
try{
 for(const width of [375,1440]){
  const p=await browser.newPage({viewport:{width,height:812}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  const focused=locator=>locator.evaluate(e=>document.activeElement===e);
  await p.goto(base+'/demos/toolbox-talks/');await p.locator('[data-la-mounted=true]').waitFor();
  await p.locator('[data-tab="1"]').focus();await p.keyboard.press('Enter');assert.equal(await focused(p.locator('[data-tab="1"]')),true);
  await p.locator('#la-report-topic').focus();await p.locator('#la-report-topic').selectOption('LA-FX-02');assert.equal(await focused(p.locator('#la-report-topic')),true);await p.locator('#la-report-topic').selectOption('LA-FX-01');
  await p.locator('#la-cohort').focus();await p.locator('#la-cohort').selectOption('handoff');assert.equal(await focused(p.locator('#la-cohort')),true);
  await p.locator('[data-la-refresh]').focus();await p.keyboard.press('Enter');assert.equal(await focused(p.locator('[data-la-refresh]')),true);
  await p.locator('[data-tab="0"]').focus();await p.keyboard.press('Enter');assert.equal(await focused(p.locator('[data-tab="0"]')),true);
  await p.locator('#la-topic').focus();await p.locator('#la-topic').selectOption('LA-FX-02');assert.equal(await focused(p.locator('#la-topic')),true);await p.locator('#la-topic').selectOption('LA-FX-01');
  await p.locator('#la-language').focus();await p.locator('#la-language').selectOption('es');assert.equal(await focused(p.locator('#la-language')),true);
  await p.locator('[data-la-open]').focus();await p.keyboard.press('Enter');assert.equal(await focused(p.locator('#la-stage')),true);
  await p.locator('[data-la-prepare]').click();assert.equal(await focused(p.locator('[data-la-answer="0"]').first()),true);
  for(let i=0;i<5;i++)await p.locator('[data-la-answer="'+i+'"]').first().check();
  await p.locator('[data-la-prepare]').click();assert.equal(await focused(p.locator('[data-la-ack]')),true);
  await p.locator('[data-la-ack]').check();await p.locator('[data-la-prepare]').click();assert.equal(await focused(p.locator('#la-stage')),true);
  await p.locator('[data-la-cancel]').click();assert.equal(await focused(p.locator('[data-la-prepare]')),true);assert.equal(await p.locator('[data-la-ack]').isChecked(),true);
  await p.locator('[data-la-prepare]').click();await p.locator('[data-la-confirm]').focus();await p.keyboard.press('Enter');assert.equal(await focused(p.locator('#la-stage')),true);assert.equal(await p.locator('#la-stage').innerText(),'Finalización registrada');
  await p.goto(base+'/demos/digital-kanban/');await p.locator('[data-kb-mounted=true]').waitFor();await p.locator('[data-kb-scan]').focus();await p.keyboard.press('Enter');assert.equal(await focused(p.locator('#kb-stage')),true);assert.equal(await p.locator('[data-kb-prepare=request]').isDisabled(),true);
  const blocked=p.locator('[data-kb-item=KB-S17B]');await blocked.focus();await p.keyboard.press('Enter');assert.equal(await focused(blocked),true);assert.equal(await p.locator('[data-kb-blocks]').innerText(),'1');
  const selected=p.locator('[data-kb-item=KB-S17A]');await selected.focus();await p.keyboard.press('Enter');assert.equal(await focused(selected),true);assert.equal(await selected.getAttribute('aria-pressed'),'true');
  await p.locator('[data-kb-prepare=request]').click();assert.equal(await focused(p.locator('#kb-stage')),true);assert.equal(await p.locator('[data-kb-view]:disabled').count(),3);assert.equal(await p.locator('#kb-point').count(),0);
  await p.locator('[data-kb-cancel]').click();assert.equal(await focused(p.locator('[data-kb-prepare=request]')),true);assert.equal(await selected.getAttribute('aria-pressed'),'true');
  await p.locator('[data-kb-prepare=request]').click();await p.locator('[data-kb-confirm]').focus();await p.keyboard.press('Enter');await p.locator('#restocker').click();assert.equal(await p.locator('.ops-kpi strong').first().innerText(),'3');
  const req=p.locator('[data-kb-request=KB-R-0003]');await req.focus();await p.keyboard.press('Enter');assert.equal(await focused(p.locator('#kb-transfer')),true);
  await p.locator('#kb-transfer-qty').fill('7');await p.locator('[data-kb-prepare=refill]').click();assert.match(await p.locator('#ops-live').innerText(),/positive whole quantity/);assert.equal(await p.locator('#kb-transfer-qty').inputValue(),'7');assert.equal(await p.locator('.ops-kpi strong').first().innerText(),'3');
  await p.locator('#kb-transfer-qty').fill('6');await p.locator('[data-kb-prepare=refill]').click();assert.equal(await p.locator('[data-kb-view]:disabled').count(),3);await p.locator('[data-kb-cancel]').click();assert.equal(await focused(p.locator('[data-kb-prepare=refill]')),true);assert.equal(await p.locator('#kb-transfer-qty').inputValue(),'6');assert.equal(await p.locator('.ops-kpi strong').first().innerText(),'3');
  await p.locator('[data-kb-prepare=refill]').click();await p.locator('[data-kb-confirm]').focus();await p.keyboard.press('Enter');assert.equal(await focused(p.locator('#kb-stage')),true);assert.equal(await p.locator('.ops-kpi strong').first().innerText(),'2');assert.equal(await p.locator('.ops-kpi strong').nth(2).innerText(),'1');
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('PASS: Toolbox focus; Kanban scan/request/refill guards, cancel, invalid quantity recovery and queue consistency at 375/1440px');
}finally{await browser.close();if(server)server.kill();}
