const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { listen } = require('./serve.cjs');
const { test } = require('node:test');
const { chromium, firefox, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const axePath = process.env.AXE_CORE_PATH || require.resolve('axe-core/axe.min.js');
const engine = process.env.BROWSER_ENGINE || 'chromium';
test(engine + ': pilot interaction, keyboard, layout, isolation and no-script', async t => {
  const server = await listen();
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  for (const path of ['/model.test.mjs', '/.git/config', '/README.md']) {
    assert.equal((await fetch(base + path)).status, 404);
  }
  const useBinary = process.env.BROWSER_BINARY;
  const browser = await { chromium, firefox, webkit }[engine].launch(useBinary ? { executablePath: useBinary } : {});
  t.after(() => browser.close());
  const axe = await readFile(axePath, 'utf8');
  const current = async page => page.evaluate(() => document.activeElement.id);
  const audit = async page => {
    await page.evaluate(axe);
    assert.deepEqual(await page.evaluate(async () => (await window.axe.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })).violations.map(item => [item.id, item.nodes.map(node => node.target)])), []);
  };
  for (const [width, colorScheme] of [[320, 'light'], [390, 'dark'], [1440, 'light']]) {
    const context = await browser.newContext({ viewport: {width, height: 850}, colorScheme, reducedMotion: 'reduce' });
    await context.addInitScript(() => {
      window.pilotStorageCalls = [];
      for (const key of ['localStorage', 'sessionStorage', 'indexedDB', 'caches']) {
        const descriptor = Object.getOwnPropertyDescriptor(window, key);
        if (descriptor?.configurable && descriptor.get) Object.defineProperty(window, key, {
          ...descriptor,
          get() { window.pilotStorageCalls.push(key); return descriptor.get.call(window); },
        });
      }
    });
    const page = await context.newPage();
    const errors = [], requests = [];
    page.on('request', r => requests.push(r.url()));
    page.on('pageerror', e => errors.push(e.message));
    const text = id => page.locator('#' + id).innerText();
    await page.goto(base);
    await page.locator('#pilot').waitFor();
    const widthFits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert.equal(await widthFits(), true);
    await audit(page);
    await page.keyboard.press('Tab');
    assert.equal(await current(page), 'skip-link');
    await page.keyboard.press('Enter');
    assert.equal(await current(page), 'main');
    await page.keyboard.press('Tab');
    assert.equal(await current(page), 'scenario');
    await page.keyboard.press('Tab'); // Start over
    assert.equal(await page.evaluate(() => document.activeElement.type), 'submit');
    await page.keyboard.press('Tab');
    assert.equal(await current(page), 'plan-button');
    await page.keyboard.press('Enter');
    assert.equal(await current(page), 'plan-button');
    assert.match(await text('plan-summary'), /All 24 units fit/);
    assert.match(await text('inventory'), /0 issued, 24 left/);
    await page.keyboard.press('Tab');
    assert.equal(await current(page), 'release-button');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter'); // no double issue
    assert.match(await text('inventory'), /48 issued, 0 left/);
    await page.keyboard.press('Tab');
    assert.equal(await current(page), 'advance-button');
    for (let i = 0; i < 5; i++) await page.keyboard.press('Enter');
    assert.match(await text('output-summary'), /24 accepted, 0 held, 0 scrap.*24 units/);
    assert.equal(await page.locator('#result-rows tr').count(), 4);
    assert.deepEqual(await page.locator('#result-rows tr td:first-of-type').allTextContents(), ['135','195','255','315']);
    assert.equal(await widthFits(), true);
    await audit(page);
    for (const [scenario, schedule, count, result] of [
      ['quality', /All 24 units/, 4, /21 accepted, 2 held, 1 scrap.*21 units/],
      ['material', /shortfall: 6 units.*3 full batches/, 3, /18 accepted/],
      ['capacity', /shortfall: 12 units.*minute 525/, 2, /12 accepted/],
    ]) {
      await page.locator('#scenario').selectOption(scenario);
      assert.match(await text('active'), /Active scenario:/);
      assert.notEqual(await page.locator('#plan-button').getAttribute('aria-disabled'), 'false');
      await page.getByRole('button', { name: 'Start over with selected scenario' }).click();
      assert.equal(await text('plan-summary'), 'No schedule yet.');
      assert.equal(await page.locator('#result-rows tr').count(), 0);
      await page.locator('#plan-button').click();
      assert.match(await text('plan-summary'), schedule);
      await page.locator('#release-button').click();
      for (let step = 0; step < count; step++) await page.locator('#advance-button').click();
      assert.match(await text('output-summary'), result);
    }
    assert.equal(await widthFits(), true);
    assert.deepEqual(await page.evaluate(() => window.pilotStorageCalls), []);
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]), [0, 0, '']);
    assert.deepEqual(await context.cookies(), []);
    await page.reload();
    await page.locator('#pilot').waitFor();
    assert.match(await text('active'), /Baseline/);
    assert.match(await text('open-summary'), /Open: 24 units/);
    assert.equal(await page.locator('input[type=file], a[download]').count(), 0);
    assert.ok(requests.every(url => [base+'/', base+'/pilot.css', base+'/pilot.mjs', base+'/model.mjs'].includes(url)));
    assert.deepEqual(errors, []);
    await context.close();
  }
  const noScript = await browser.newPage({ javaScriptEnabled: false });
  await noScript.goto(base);
  assert.match(await noScript.locator('noscript').innerText(), /minute 135.*minute 315/);
  assert.equal(await noScript.locator('#pilot').isVisible(), false);
  await noScript.close();
});
