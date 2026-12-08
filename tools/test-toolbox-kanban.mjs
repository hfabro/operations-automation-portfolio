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
  await p.goto(base+'/demos/digital-kanban/');
  await p.evaluate(()=>{window.__testBusy=window.CanvasSim.busy;window.CanvasSim.busy=()=>Promise.reject(new Error('synthetic scan failure'));});await p.locator('[data-phone-scan]').click();await p.waitForFunction(()=>document.querySelector('.request-panel .canvas-toast p').textContent.includes('could not be loaded'));assert.equal(await p.locator('[data-route]').isDisabled(),false);assert.equal(await p.locator('[data-submit]').isDisabled(),true);assert.equal(await p.locator('[data-phone-scan]').isVisible(),true);await p.evaluate(()=>{window.CanvasSim.busy=window.__testBusy;});
  await p.locator('[data-phone-scan]').focus();await p.keyboard.press('Enter');
  await p.locator('.request-panel [data-canvas-busy]').waitFor({state:'visible'});assert.equal(await p.locator('[data-route]').isDisabled(),true);assert.equal(await p.locator('[data-reset]').isDisabled(),true);
  await p.waitForFunction(()=>document.querySelector('[data-phone-scan]').hidden&&!document.querySelector('[data-route]').disabled);assert.equal(await focused(p.locator('#request-title')),true);assert.equal(await p.locator('[data-submit]').isDisabled(),true);
  const blocked=p.locator('[data-item="SPI-101-B"]');await blocked.focus();await p.keyboard.press('Enter');assert.equal(await focused(p.locator('[data-item="SPI-101-B"]')),true);assert.equal(await p.locator('[data-kpi-blocked]').innerText(),'1');
  const item=p.locator('[data-item="SPI-101-A"]');await item.focus();await p.keyboard.press('Enter');assert.equal(await focused(p.locator('[data-item="SPI-101-A"]')),true);assert.equal(await p.locator('[data-item="SPI-101-A"]').getAttribute('aria-pressed'),'true');
  const before=await p.locator('[data-kpi-open]').innerText();await p.locator('[data-scan]').evaluate(e=>e.disabled=true);await p.locator('[data-submit]').click();await p.locator('[data-canvas-confirm]:visible').waitFor();
  assert.equal(await p.locator('[data-route]').isDisabled(),true);assert.equal(await p.locator('[data-reset]').isDisabled(),true);assert.equal(await p.locator('[data-scan]').isDisabled(),true);assert.equal(await p.locator('[data-preview-mode="tablet"]').isDisabled(),true);
  await p.locator('[data-canvas-cancel]:visible').click();await p.waitForFunction(()=>!document.querySelector('[data-route]').disabled);assert.equal(await p.locator('[data-scan]').isDisabled(),true,'pre-existing disabled control must remain disabled');await p.locator('[data-scan]').evaluate(e=>e.disabled=false);assert.equal(await p.locator('[data-kpi-open]').innerText(),before);assert.equal(await p.locator('[data-item="SPI-101-A"]').getAttribute('aria-pressed'),'true');
  await p.evaluate(()=>{window.__testBusy=window.CanvasSim.busy;window.CanvasSim.busy=()=>Promise.reject(new Error('synthetic request failure'));});await p.locator('[data-submit]').click();await p.locator('[data-canvas-confirm]:visible').click();await p.waitForFunction(()=>document.querySelector('.request-panel .canvas-toast p').textContent.includes('could not be completed'));assert.equal(await p.locator('[data-route]').isDisabled(),false);assert.equal(await p.locator('[data-kpi-open]').innerText(),before);assert.equal(await p.locator('[data-item="SPI-101-A"]').getAttribute('aria-pressed'),'true');await p.evaluate(()=>{window.CanvasSim.busy=window.__testBusy;});
  await p.locator('[data-submit]').click();await p.locator('[data-canvas-confirm]:visible').click();await p.waitForFunction(()=>document.querySelector('[data-kpi-open]').textContent==='3');await p.waitForFunction(()=>!document.querySelector('[data-route]').disabled);assert.equal(await p.locator('#kanban-device').getAttribute('data-device-mode'),'tablet');assert.equal(await focused(p.locator('[data-preview-mode="tablet"]')),true);
  await p.locator('[data-preview-mode="system"]').click();const req=p.locator('[data-complete="REQ-7001"]');await req.focus();await p.keyboard.press('Enter');
  await p.locator('.restocker-panel [data-canvas-confirm]:visible').waitFor();assert.equal(await p.locator('[data-reset]').isDisabled(),true);assert.equal(await p.locator('.request-panel [data-canvas-action="home"]').isDisabled(),true);assert.equal(await p.locator('.request-panel [data-canvas-action="refresh"]').isDisabled(),true);
  await p.locator('[data-reset]').evaluate(e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true})));assert.equal(await p.locator('[data-kpi-open]').innerText(),'3');
  await p.locator('.restocker-panel [data-canvas-cancel]:visible').click();await p.waitForFunction(()=>!document.querySelector('[data-reset]').disabled);assert.equal(await focused(p.locator('[data-complete="REQ-7001"]')),true);assert.equal(await p.locator('[data-kpi-open]').innerText(),'3');
  await p.evaluate(()=>{window.__testBusy=window.CanvasSim.busy;window.CanvasSim.busy=()=>Promise.reject(new Error('synthetic test failure'));});await req.click();await p.locator('.restocker-panel [data-canvas-confirm]:visible').click();await p.waitForFunction(()=>!document.querySelector('[data-reset]').disabled);assert.match(await p.locator('.restocker-panel .canvas-toast p').innerText(),/could not be completed/);assert.equal(await p.locator('[data-kpi-open]').innerText(),'3');assert.equal(await p.locator('[data-kpi-complete]').innerText(),'0');await p.evaluate(()=>{window.CanvasSim.busy=window.__testBusy;});
  await req.focus();await p.keyboard.press('Enter');await p.locator('.restocker-panel [data-canvas-confirm]:visible').click();await p.waitForFunction(()=>document.querySelector('[data-kpi-open]').textContent==='2');assert.equal(await p.locator('[data-kpi-complete]').innerText(),'1');assert.equal(await focused(p.locator('#restocker-title')),true);
  assert.deepEqual(errors,[]);await p.close();
 }
 console.log('PASS: Toolbox focus; Kanban scan/request/refill guards, cancel, forced-error recovery and queue consistency at 375/1440px');
}finally{await browser.close();if(server)server.kill();}
