import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = fileURLToPath(new URL('../', import.meta.url));
const port = process.env.TEST_PORT || '4190';
const base = process.env.SITE_URL || `http://127.0.0.1:${port}`;
let server;
if (!process.env.SITE_URL) {
  server = spawn(process.execPath, [fileURLToPath(new URL('./serve.mjs', import.meta.url))], {cwd: root, env: {...process.env, PORT: port}, stdio: ['ignore', 'pipe', 'pipe']});
  await new Promise((resolve, reject) => {server.stdout.once('data', resolve); server.once('error', reject); server.once('exit', code => reject(Error(`Preview exited ${code}`)));});
}
const browser = await chromium.launch({headless: true, ...(process.env.BROWSER_CHANNEL ? {channel: process.env.BROWSER_CHANNEL} : {})});
try {
  for(const width of [320,375,1440]){
    for(const id of ['KB-FX-17','KB-FX-43']){
      const page=await browser.newPage({viewport:{width,height:812}});await page.goto(base+'/demos/digital-kanban/');await page.locator('[data-kb-mounted=true]').waitFor();assert.equal(await page.evaluate(()=>Boolean(document.querySelector('#kanban-console').compareDocumentPosition(document.querySelector('.physical-signal'))&Node.DOCUMENT_POSITION_FOLLOWING)),true);
      await page.getByRole('link',{name:'Try replenishment',exact:true}).click();assert.equal(new URL(page.url()).hash,'#kanban-console');await page.locator('#kb-point').selectOption(id);await page.locator('[data-kb-scan]').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('#kb-stage').evaluate(e=>document.activeElement===e),true);assert.equal(await page.locator('#kb-stage').innerText(),id==='KB-FX-43'?'Direct replenishment':'Choose eligible supplies');assert.equal(await page.locator('.kb-item').count(),id==='KB-FX-43'?1:3);assert.equal(await page.locator('[data-kb-prepare=request]').isEnabled(),id==='KB-FX-43');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);await page.close();
    }
  }
  console.log('PASS: native Kanban QR paths, keyboard focus, direct selection and console-first order at 320/375/1440px');
} finally {
  await browser.close();
  if (server) server.kill();
}
