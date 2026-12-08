import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = fileURLToPath(new URL('../', import.meta.url));
const port = process.env.TEST_PORT || '4188';
const base = process.env.SITE_URL || `http://127.0.0.1:${port}`;
let server;
if (!process.env.SITE_URL) {
  server = spawn(process.execPath, [fileURLToPath(new URL('./serve.mjs', import.meta.url))], {cwd: root, env: {...process.env, PORT: port}, stdio: ['ignore', 'pipe', 'pipe']});
  await new Promise((resolve, reject) => {server.stdout.once('data', resolve); server.once('error', reject); server.once('exit', code => reject(Error(`Preview exited ${code}`)));});
}
const browser = await chromium.launch({headless: true, ...(process.env.BROWSER_CHANNEL ? {channel: process.env.BROWSER_CHANNEL} : {})});
try {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  const toast = root => root.locator('[data-canvas-toast-region] p');

  await page.goto(base + '/demos/ladder-inspection/');await page.locator('[data-lq-mounted=true]').waitFor();
  await page.locator('[data-lq-prepare=missing]').click();await page.locator('[data-lq-confirm]').click();
  await page.locator('[data-lq-qr]').click();await page.locator('[data-lq-answer="frame"][value="defect"]').check();await page.locator('[data-lq-reset]').click();await page.locator('[data-lq-cancel]').click();assert.equal(await page.locator('[data-lq-answer="frame"][value="defect"]').isChecked(),true);
  await page.locator('[data-lq-reset]').click();await page.locator('[data-lq-confirm]').click();assert.equal(await page.locator('#lq-stage').innerText(),'Resolve expected asset');assert.match(await page.locator('[aria-label="Confirmed occurrence"]').innerText(),/Not found/);assert.match(await page.locator('#ops-live').innerText(),/Confirmed history retained/);
  await page.locator('[data-lq-qr]').click();await page.locator('#register').click();await page.locator('[data-lq-view=execute]').click();assert.equal(await page.locator('#lq-stage').innerText(),'Record fictional observations');

  await page.goto(base + '/demos/compliance-workflow/');
  const qa=page.locator('#compliance-device');
  assert.equal(await qa.locator('[data-canvas-app],[data-canvas-action],[data-device-preview]').count(),0);
  await qa.locator('[data-case="pass"]').click();await page.locator('[data-confirm]').click();
  const current=await qa.locator('[data-facts]').innerText();
  assert.match(current,/QA-OCC-/);
  await page.locator('.qa-evidence summary').click();
  const archive=await page.locator('[data-history]').innerText();
  page.once('dialog',d=>d.dismiss());await page.getByRole('button',{name:'Restart demo',exact:true}).click();
  assert.equal(await qa.locator('[data-facts]').innerText(),current);
  page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Restart demo',exact:true}).click();
  assert.equal(await qa.locator('[data-occurrence-status]').innerText(),'Not generated');
  assert.equal(await page.locator('[data-history]').innerText(),archive);
  assert.equal(await page.locator('[data-events] li').count(),0);

  await page.goto(base + '/demos/digital-kanban/');await page.locator('[data-kb-mounted=true]').waitFor();await page.locator('[data-kb-scan]').click();await page.locator('[data-kb-item=KB-S17A]').click();await page.locator('[data-kb-prepare=request]').click();await page.locator('[data-kb-confirm]').click();
  await page.locator('[data-kb-item=KB-S17C]').click();await page.locator('[data-kb-reset]').click();await page.locator('[data-kb-cancel]').click();assert.equal(await page.locator('[data-kb-item=KB-S17C]').getAttribute('aria-pressed'),'true');await page.locator('[data-kb-reset]').click();await page.locator('[data-kb-confirm]').click();assert.equal(await page.locator('#kb-stage').innerText(),'Resolve stock-point identity');
  await page.locator('#restocker').click();assert.equal(await page.locator('.ops-kpi strong').first().innerText(),'3');await page.locator('[data-kb-request=KB-R-0003]').click();await page.locator('[data-kb-prepare=refill]').click();await page.locator('[data-kb-confirm]').click();assert.equal(await page.locator('.ops-kpi strong').first().innerText(),'2');await page.locator('#inventory').click();const record=JSON.parse(await page.locator('[data-kb-json]').textContent());assert.equal(record.requests.length,3);assert.equal(record.requests[2].fulfilled,6);assert.ok(record.inventory.rows.every(r=>r.reconciled));await page.locator('#restocker').click();assert.equal(await page.locator('.ops-kpi strong').first().innerText(),'2');

  await page.goto(base + '/demos/cmms-lifecycle/');
  const cmms = page.locator('#cmms-device');
  assert.equal(await cmms.locator('[data-canvas-app], [data-canvas-action], [data-device-preview]').count(),0);
  await cmms.locator('[data-case="routine"]').click();await cmms.locator('[data-confirm]').click();
  const original=await cmms.locator('[data-occurrence-id]').textContent();
  await cmms.locator('.cm-evidence summary').click();await cmms.locator('.cm-evidence summary').click();
  assert.equal(await cmms.locator('[data-occurrence-id]').textContent(),original);
  assert.equal(await cmms.locator('[data-packet-status]').textContent(),'In progress');

  console.log('PASS: resetting demos describe cleared changes; queue and default refresh preserve current session state');
} finally {
  await browser.close();
  if (server) server.kill();
}
