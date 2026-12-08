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

  await page.goto(base + '/demos/digital-kanban/');
  const requester = page.locator('[data-canvas-title="Replenishment Request"]');
  const restocker = page.locator('[data-canvas-title="Restocker Queue"]');
  assert.match(await requester.locator('[data-canvas-action="refresh"]').innerText(), /Reset scenario/);
  await page.locator('[data-phone-scan]').click();
  await page.locator('[data-item][data-blocked="false"]').first().waitFor();
  await page.locator('[data-item][data-blocked="false"]').first().click();
  assert.equal(await page.locator('[data-submit]').isEnabled(), true);
  await requester.locator('[data-canvas-action="refresh"]').click();
  assert.equal(await page.locator('[data-phone-scan]').isVisible(), true);
  assert.equal(await page.locator('[data-submit]').isDisabled(), true);
  assert.equal(await toast(requester).textContent(), 'Scenario reset to sample data.');
  await page.locator('[data-phone-scan]').click();
  await page.locator('[data-item][data-blocked="false"]').first().waitFor();
  await requester.locator('[data-canvas-action="home"]').click();
  assert.equal(await page.locator('[data-phone-scan]').isVisible(), true);
  assert.match(await toast(requester).textContent(), /Scenario reset to sample data/);

  await page.locator('[data-preview-mode="tablet"]').click();
  assert.match(await restocker.locator('[data-canvas-action="refresh"]').innerText(), /Refresh/);
  const previousCount = Number(await page.locator('[data-kpi-open]').textContent());
  await restocker.locator('[data-complete]').first().click();
  await restocker.locator('[data-canvas-confirm]').click();
  await page.waitForFunction(count => Number(document.querySelector('[data-kpi-open]').textContent) === count - 1, previousCount);
  await restocker.locator('[data-canvas-action="refresh"]').click();
  assert.equal(Number(await page.locator('[data-kpi-open]').textContent()), previousCount - 1);
  assert.equal(await toast(restocker).textContent(), 'Queue refreshed from synthetic session state.');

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
