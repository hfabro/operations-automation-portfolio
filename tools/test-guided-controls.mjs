import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = fileURLToPath(new URL('../', import.meta.url));
const port = process.env.TEST_PORT || '4198';
const base = process.env.SITE_URL || `http://127.0.0.1:${port}`;
let server;
if (!process.env.SITE_URL) {
  server = spawn(process.execPath, [fileURLToPath(new URL('./serve.mjs', import.meta.url))], {cwd: root, env: {...process.env, PORT: port}, stdio: ['ignore', 'pipe', 'pipe']});
  await new Promise((resolve, reject) => {server.stdout.once('data', resolve); server.once('error', reject); server.once('exit', code => reject(Error(`Preview exited ${code}`)));});
}
const browser = await chromium.launch({headless: true, ...(process.env.BROWSER_CHANNEL ? {channel: process.env.BROWSER_CHANNEL} : {})});
try {
  for (const width of [375, 1440]) {
    const page = await browser.newPage({viewport: {width, height: 812}});
    await page.goto(base+'/demos/ladder-inspection/');await page.locator('[data-lq-mounted=true]').waitFor();await page.locator('[data-lq-qr]').click();await page.locator('[data-lq-prepare=inspect]').click();const first=page.locator('[data-lq-answer="frame"]').first();assert.equal(await first.evaluate(e=>document.activeElement===e),true);
    for(const [field,value] of Object.entries({frame:'defect',standing:'clear',contact:'clear',marking:'clear',connection:'clear',hold:'no'}))await page.locator('[data-lq-answer="'+field+'"][value="'+value+'"]').check();await page.locator('[data-lq-evidence]').check();await page.locator('[data-lq-ack]').check();await page.locator('[data-lq-prepare=inspect]').click();assert.equal(await page.locator('#lq-stage').evaluate(e=>document.activeElement===e),true);await page.locator('[data-lq-confirm]').focus();
    await page.waitForFunction(()=>{const b=document.activeElement.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight&&b.left>=0&&b.right<=innerWidth});await page.keyboard.press('Enter');assert.equal(await page.locator('#lq-stage').innerText(),'Independent disposition');
    await page.close();
  }
  console.log('PASS: native ladder validation and confirmation controls are focused, visible and complete the workflow at 375px and 1440px; native assurance is exercised by its own browser suite');
} finally {
  await browser.close();
  if (server) server.kill();
}
