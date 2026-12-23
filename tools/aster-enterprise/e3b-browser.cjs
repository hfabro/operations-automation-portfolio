const assert = require('node:assert/strict');
const {mountScopedFixture}=require('../guided-experience/cf02-scoped-fixture.cjs');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { randomInt } = require('node:crypto');
const { mkdir, readFile } = require('node:fs/promises');
const { join } = require('node:path');
const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const axePath = process.env.AXE_CORE_PATH || require.resolve('axe-core/axe.min.js');
const output = process.env.E3_CAPTURE_DIR;
const engine = process.env.BROWSER_ENGINE || 'chromium';
const port = randomInt(9150, 9400);
const mount = '/operations-automation-portfolio';
const root = 'http://127.0.0.1:' + port + mount + '/';
const url = root + 'enterprise/replenishment/';
const key = 'portfolio-aster-stock-v1';
const protectedKeys = ['portfolio-aster-ladder-v1', 'portfolio-aster-hall-service-v1',
  'portfolio-phase2-machines-v1', 'portfolio-phase2-connected-v1', 'portfolio-phase2-work-v1'];
const current = page => page.evaluate(name => window.__cf02ScopedFixture?window.__cf02ScopedFixture.read():sessionStorage.getItem(name), key);
const action = (page, name) => page.getByRole('button', { name, exact: true });
const dialog = page => page.getByRole('dialog');
const stock = page => page.locator('#stock-metrics').innerText();
const finance = page => page.locator('#stock-finance').innerText();

async function audit(page) {
  await page.evaluate(await readFile(axePath, 'utf8'));
  const violations = await page.evaluate(async () => (await window.axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }
  })).violations.map(item => [item.id, item.nodes.map(node => node.target)]));
  assert.deepEqual(violations, []);
}

async function prepare(page, name, role) {
  await page.getByLabel('Acting role').selectOption(role);
  await action(page, name).press('Enter');
  await dialog(page).waitFor();
  assert.match(await dialog(page).innerText(), /ASTER-STOCK-REQ-01/);
}
async function save(page) {
  await action(page, 'Confirm').press('Enter');
  await dialog(page).waitFor({ state: 'hidden' });
}
async function step(page, name, role) {
  await prepare(page, name, role);
  await save(page);
}
async function layouts(browser) {
  for (const colorScheme of ['light', 'dark']) {
    const page = await browser.newPage({ colorScheme, reducedMotion: 'reduce' });
    const resources = [];
    page.on('request', request => resources.push(request.url()));
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 920 });
      assert.equal((await page.goto(url)).status(), 200);
      await page.getByText('Central stock', { exact: true }).first().waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.equal(await current(page), null);
      if (width === 390 || width === 1440) {
        await audit(page);
        if (output) await page.screenshot({ path: join(output, width + '-' + colorScheme + '-stock.png') });
      }
    }
    assert.ok(resources.every(link => link.startsWith(root)));
    await page.close();
  }
}

async function journey(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 920 }, colorScheme: 'dark',
    reducedMotion: 'reduce', hasTouch: true, acceptDownloads: false });
  const errors = [],transfers=[];
  page.on('pageerror', error => errors.push(error.message));for(const event of ['download','filechooser'])page.on(event,()=>transfers.push(event));
  await page.goto(root + 'enterprise/#sites');
  if(!(await page.locator('#site-evidence').evaluate(el=>el.open)))await page.locator('#site-evidence > summary').tap();
  await page.getByRole('link', { name: 'Review the stock replenishment case' }).tap();
  await page.waitForURL(url);
  assert.equal(await current(page), null);
  await page.goto(root + 'demos/digital-kanban/');
  await page.getByRole('link', { name: 'Explore the separate Aster Works replenishment case' }).tap();
  await page.waitForURL(url);
  await page.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
  await mountScopedFixture(page,root,url,'stock',key);
  await page.evaluate(names => names.forEach(name => sessionStorage.setItem(name, 'untouched')), protectedKeys);
  await action(page, 'Record the stock request').tap();
  assert.match(await page.locator('#stock-status').innerText(), /Choose the Requester/);
  await prepare(page, 'Record the stock request', 'Requester');
  await audit(page);
  await action(page, 'Cancel').tap();
  assert.equal(await current(page), null);
  await step(page, 'Record the stock request', 'Requester');
  await step(page, 'Stage coded purchase', 'Requester');
  await step(page, 'Approve purchase order', 'Purchasing approver');
  assert.match(await finance(page), /Approved PO\s+\$48\.00/);
  await step(page, 'Stage supplier invoice', 'AP');
  assert.match(await finance(page), /Invoice\s+Held/);
  assert.equal(await action(page, 'Post invoice').count(), 0);
  await step(page, 'Accept 2 bundles', 'Receiving');
  assert.match(await stock(page), /Central stock\s+4[\s\S]+Point of use\s+0/);
  assert.match(await finance(page), /Invoice\s+Held/);
  await step(page, 'Accept 2 bundles', 'Receiving');
  assert.match(await stock(page), /Central stock\s+6[\s\S]+Point of use\s+0/);
  assert.match(await finance(page), /Invoice\s+Ready/);
  await step(page, 'Post invoice', 'AP');
  assert.match(await finance(page), /Posted\s+\$48\.00[\s\S]+Unpaid\s+\$48\.00/);
  await step(page, 'Authorize payment', 'Payment approver');
  await step(page, 'Record simulated payment', 'Treasury');
  assert.match(await finance(page), /Unpaid\s+\$0\.00[\s\S]+Simulated paid\s+\$48\.00/);
  assert.match(await stock(page), /Request\s+Open/);
  await page.getByLabel('Bundles to transfer').fill('1');
  await step(page, 'Confirm stock transfer', 'Restocker');
  assert.match(await stock(page), /Central stock\s+5[\s\S]+Point of use\s+1[\s\S]+Outstanding bundles\s+3/);
  await page.getByLabel('Bundles to transfer').fill('3');
  await step(page, 'Confirm stock transfer', 'Restocker');
  assert.match(await stock(page), /Central stock\s+2[\s\S]+Point of use\s+4[\s\S]+Total bundles\s+6[\s\S]+Request\s+Filled/);

  const model=await import('../../enterprise/replenishment/stock-case.js'),native=name=>require('../bi-prototype/preview/'+name+'.js'),oracle=model.createStockCase(native('aster-stock-policy'),native('journey-rules'),native('report-model')),checkpoint=await current(page);
  await page.getByText('Inspect confirmed stock report',{exact:true}).press('Enter');const report=JSON.parse(await page.locator('#stock-report-evidence').innerText());assert.deepEqual(report,oracle.report(oracle.journal.restore(checkpoint)));assert.equal(await current(page),checkpoint);assert.equal(await page.locator('#stock-report,#stock-checkpoint,#stock-file,input[type=file],a[download]').count(),0);
  assert.deepEqual(report.inventory, { central: 2, point: 4, total: 6, received: 4, transferred: 4, outstanding: 0 });
  assert.deepEqual([report.finances.invoiced, report.finances.paid, report.finances.unpaid], [4800, 4800, 0]);
  assert.deepEqual(report.receipts.map(item => [item.id, item.poLineId, item.quantity]), [
    ['ASTER-STOCK-RCPT-0001', 'ASTER-STOCK-PO-0001/001', 2], ['ASTER-STOCK-RCPT-0002', 'ASTER-STOCK-PO-0001/001', 2]
  ]);
  await page.evaluate(()=>window.__cf02ScopedFixture.remount());
  assert.match(await stock(page), /Request\s+Filled/);
  await audit(page);
  if (output) {
    await page.locator('#stock-evidence').evaluate(section => section.scrollIntoView({ block: 'start' }));
    await page.screenshot({ path: join(output, '390-stock-evidence.png') });
  }

  const damaged='{"format":"aster-ladder-checkpoint"}';assert.throws(()=>oracle.journal.restore(damaged));
  await action(page,'Reset this stock case').tap();await action(page,'Cancel').tap();assert.equal(await current(page),checkpoint);
  await action(page,'Reset this stock case').tap();await save(page);assert.equal(await current(page),null);
  // Harness-only source fixtures test unavailable and exact replay without visitor intake.
  await page.evaluate(raw=>window.__cf02ScopedFixture.replace(raw),damaged);
  assert.match(await stock(page),/Unavailable/);assert.match(await finance(page),/Unavailable/);assert.equal(await page.locator('[data-stock-command]').count(),0);
  await page.getByText('Inspect confirmed stock report',{exact:true}).press('Enter');assert.match(await page.locator('#stock-report-evidence').innerText(),/unavailable/);assert.equal(await current(page),damaged);
  await action(page,'Reset this stock case').tap();await action(page,'Cancel').tap();assert.equal(await current(page),damaged);
  await action(page,'Reset this stock case').tap();await save(page);assert.equal(await current(page),null);
  await page.evaluate(raw=>window.__cf02ScopedFixture.replace(raw),checkpoint);await page.getByText('Inspect confirmed stock report',{exact:true}).press('Enter');assert.deepEqual(JSON.parse(await page.locator('#stock-report-evidence').innerText()),report);assert.equal(await current(page),checkpoint);
  assert.match(await stock(page),/Request\s+Filled/);assert.equal(await page.locator('#stock-report,#stock-checkpoint,#stock-file,input[type=file],a[download]').count(),0);await audit(page);
  await page.getByText('Review a count difference', { exact: true }).tap();
  await step(page, 'Record count discrepancy', 'Inventory reviewer');
  assert.match(await page.locator('#stock-count-note').innerText(), /Book 2 and observed 1/);
  assert.match(await stock(page), /Central stock\s+2[\s\S]+Point of use\s+4/);
  assert.deepEqual(await page.evaluate(names => names.map(name => sessionStorage.getItem(name)), protectedKeys),
    protectedKeys.map(() => 'untouched'));
  assert.deepEqual(errors, []);assert.deepEqual(transfers,[]);
  await page.close();
}

(async () => {
  if (output) await mkdir(output, { recursive: true });
  const server = spawn(process.execPath, [join(__dirname, '../serve.mjs')], {
    env: { ...process.env, PORT: String(port), BASE_PATH: mount }, stdio: ['ignore', 'pipe', 'inherit']
  });
  let browser;
  try {
    await once(server.stdout, 'data');
    browser = await playwright[engine].launch(engine === 'chromium' && process.platform === 'win32' ? { channel: 'msedge' } : {});
    await layouts(browser);
    await journey(browser);
    console.log(engine + ': E3b native invoice holds, stock transfers, read-only report, scoped reset, reflow and axe passed.');
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
