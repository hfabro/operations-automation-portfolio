import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url)),port=process.env.TEST_PORT||'4204',base=process.env.SITE_URL||`http://127.0.0.1:${port}`;
let server;
if(!process.env.SITE_URL){server=spawn(process.execPath,[fileURLToPath(new URL('./serve.mjs',import.meta.url))],{cwd:root,env:{...process.env,PORT:port},stdio:['ignore','pipe','pipe']});await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',code=>reject(Error(`Preview exited ${code}`)));});}
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{})});
try{
 for(const width of [375,1440]){
  const page=await browser.newPage({viewport:{width,height:812}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/demos/forklift-fleet/');await page.locator('[data-fa-mounted=true]').waitFor();await page.locator('#pilot').click();
  await page.locator('#fleet-truck').selectOption('FA-V17');
  const guard=page.locator('#fleet-threshold'),notice=page.locator('[data-fa-disposition]'),error=page.locator('[data-fa-error]'),scope=page.locator('[data-fa-scope]');
  await page.locator('[data-fa-evaluate]').click();assert.match(await scope.innerText(),/threshold 35%/);
  const previous=await scope.innerText();
  for(const input of ['', '0', '99', '20.5']){
   await guard.fill(input);await guard.press('Tab');
   assert.equal(await guard.inputValue(),input);assert.equal(await error.isVisible(),true);assert.equal(await guard.getAttribute('aria-invalid'),'true');
   assert.equal(await scope.innerText(),previous);await page.locator('[data-fa-evaluate]').click();assert.match(await notice.innerText(),/Evaluate guardrails before/);assert.equal(await scope.innerText(),previous);
   await guard.focus();assert.equal(await guard.evaluate(e=>document.activeElement===e),true);
  }
  for(const input of ['20','80','75']){
   await guard.fill(input);await guard.press('Tab');assert.equal(await guard.inputValue(),input);
   assert.equal(await error.isHidden(),true);assert.match(await scope.innerText(),new RegExp('threshold '+input+'%'));
   assert.match(await notice.innerText(),/Evaluate guardrails before/);await page.locator('[data-fa-evaluate]').click();assert.match(await notice.innerText(),/human review only|Guardrail fails/);
  }
  await guard.fill('99');await guard.press('Tab');assert.match(await scope.innerText(),/threshold 75%/);assert.equal(await error.isVisible(),true);await page.locator('#readiness').click();await page.locator('[data-fa-inspect]').click();assert.equal(JSON.parse(await page.locator('[data-fa-json]').textContent()).filters.threshold,75);
  await page.locator('[data-fa-reset]').click();assert.equal(await guard.inputValue(),'35');assert.equal(await error.isHidden(),true);assert.equal(await guard.getAttribute('aria-invalid'),'false');
  await page.goto(base+'/demos/ehs-control/');await page.locator('[data-ec-case]').first().click();
  await page.locator('[value="return-marker-confirmed"]').check();await page.locator('[data-ec-case="EC-FX-02"]').click();await page.locator('[value="sample-identity-missing"]').check();
  await page.locator('[data-ec-case="EC-FX-01"]').click();assert.equal(await page.locator('[value="return-marker-confirmed"]').isChecked(),true);
  await page.locator('#report').click();const complete=page.locator('.ops-kpi').nth(1).locator('strong');assert.equal(await complete.innerText(),'1');await page.locator('[data-ec-refresh]').click();assert.equal(await complete.innerText(),'1');
  await page.locator('#execution').click();assert.equal(await page.locator('[value="return-marker-confirmed"]').isChecked(),true);
  await page.locator('[data-ec-prepare]').click();await page.locator('[data-ec-cancel]').click();assert.equal(await page.locator('[value="return-marker-confirmed"]').isChecked(),true);
  await page.locator('[data-ec-prepare]').click();await page.locator('[data-ec-confirm]').click();assert.equal(await page.locator('#ec-heading').innerText(),'Independent review required');
  await page.locator('[value="accept-evidence"]').check();await page.locator('[data-ec-prepare]').click();await page.locator('[data-ec-confirm]').click();
  await page.locator('#report').click();assert.equal(await complete.innerText(),'1');await page.locator('[data-ec-refresh]').click();assert.equal(await complete.innerText(),'2');
  await page.locator('#execution').click();await page.locator('[data-ec-case="EC-FX-02"]').click();assert.equal(await page.locator('[value="sample-identity-missing"]').isChecked(),true);
  await page.locator('[data-ec-case="EC-FX-01"]').click();assert.equal(await page.locator('#ec-heading').innerText(),'Verified complete');
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: fleet invalid and boundary values, EHS independent drafts, evidence validation, save and snapshot behavior at 375/1440');
}finally{await browser.close();if(server)server.kill();}
