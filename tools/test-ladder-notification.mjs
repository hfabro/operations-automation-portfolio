import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url));
const port=process.env.TEST_PORT||'4209',base=process.env.SITE_URL||`http://127.0.0.1:${port}`;
let server,browser;
try {
  if(!process.env.SITE_URL){
    server=spawn(process.execPath,[fileURLToPath(new URL('./serve.mjs',import.meta.url))],{cwd:root,env:{...process.env,PORT:port},stdio:['ignore','pipe','pipe']});
    await new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',code=>no(Error(`Preview exited ${code}`)));});
  }
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{})});
  for(const width of [375,1440]){
    const page=await browser.newPage({viewport:{width,height:900}});
    await page.goto(base+'/demos/ladder-inspection/');await page.locator('[data-lq-mounted=true]').waitFor();await page.locator('[data-lq-qr]').click();for(const [field,value] of Object.entries({frame:'defect',standing:'clear',contact:'clear',marking:'clear',connection:'clear',hold:'no'}))await page.locator('[data-lq-answer="'+field+'"][value="'+value+'"]').check();await page.locator('[data-lq-evidence]').check();await page.locator('[data-lq-ack]').check();
    await page.locator('[data-lq-prepare=inspect]').click();await page.locator('[data-lq-cancel]').click();await page.locator('#register').click();let record=JSON.parse(await page.locator('[data-lq-json]').textContent());assert.equal(record.occurrences.length,0,'Cancel must not create notice');await page.locator('[data-lq-view=execute]').click();await page.locator('[data-lq-prepare=inspect]').click();await page.locator('[data-lq-confirm]').click();await page.locator('#register').click();record=JSON.parse(await page.locator('[data-lq-json]').textContent());assert.ok(record.occurrences[0].noticeId);assert.equal(record.occurrences[0].evaluation.disposition,'Held');await page.locator('[data-lq-view=execute]').click();await page.locator('#lq-period').selectOption('2027-06');await page.locator('[data-lq-qr]').click();for(const [field,value] of Object.entries({frame:'clear',standing:'clear',contact:'clear',marking:'clear',connection:'clear',hold:'no'}))await page.locator('[data-lq-answer="'+field+'"][value="'+value+'"]').check();await page.locator('[data-lq-ack]').check();await page.locator('[data-lq-prepare=inspect]').click();await page.locator('[data-lq-confirm]').click();await page.locator('#register').click();record=JSON.parse(await page.locator('[data-lq-json]').textContent());assert.equal(record.occurrences.length,2);assert.equal(record.occurrences[1].noticeId,null);assert.ok(record.occurrences[0].noticeId);assert.match(await page.locator('.ops-table-wrap').innerText(),/Held/);
    await page.close();
  }
  console.log('PASS: simulated notice exists only on confirmed exception, survives rollover, and is skipped for clear observations at 375/1440px');
}finally{if(browser)await browser.close();if(server)server.kill();}
