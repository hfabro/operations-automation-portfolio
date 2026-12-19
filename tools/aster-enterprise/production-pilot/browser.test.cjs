const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { listen } = require('./serve.cjs');
const { test } = require('node:test');
const { chromium, firefox, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const axePath = process.env.AXE_CORE_PATH || require.resolve('axe-core/axe.min.js');
const engine = process.env.BROWSER_ENGINE || 'chromium';
test(engine + ': pilot interaction, keyboard, layout, isolation and no-script', async t => {
  const target = process.env.PILOT_STAGE_URL;
  const url = target && new URL(target);
  if (url) assert.ok(url.protocol === 'http:' && url.hostname === '127.0.0.1' &&
    /^\/operations-automation-portfolio\/enterprise\/production-pilot\/$/.test(url.pathname) &&
    !url.search && !url.hash && !url.username && !url.password, 'stage target must be the loopback artifact route');
  const server = url ? null : await listen();
  if (server) t.after(() => server.close());
  const base = url ? url.href.slice(0,-1) : 'http://127.0.0.1:' + server.address().port;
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
    await page.goto(base + '/');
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
    const click = id => page.locator('#' + id).click();
    const blocked = id => page.locator('#' + id).getAttribute('aria-disabled');
    for (const [scenario, outlook, firstEvent, minutes] of [
      ['maintenance', /315 without maintenance, minute 375/, /120: record technician/, ['135','255','315','375']],
      ['delayed', /60–120.*90–150.*375.*405/, /135: advance to the next batch/, ['135','285','345','405']],
    ]) {
      await page.locator('#scenario').selectOption(scenario);
      await page.getByRole('button', { name: 'Start over with selected scenario' }).click();
      assert.match(await text('work-record'), /not approved, not completed, not verified/);
      await page.locator('#plan-button').focus();
      await page.keyboard.press('Enter');
      assert.equal(await blocked('release-button'), 'true');
      if (scenario === 'delayed') {
        assert.match(await text('maintenance-status'), /Release blocked.*minute 90.*60–120/);
        assert.equal(await blocked('approve-button'), 'true');
        await page.locator('#release-button').dispatchEvent('click');
        assert.match(await text('inventory'), /48 left/);
        const original = await page.locator('#plan-rows').innerText();
        await page.keyboard.press('Tab');
        assert.equal(await current(page), 'revise-button');
        await page.keyboard.press('Enter');
        assert.equal(await current(page), 'revise-button');
        assert.equal(await blocked('release-button'), 'true');
        await page.locator('#original-record summary').click();
        assert.equal(await page.locator('#original-rows').innerText(), original);
        assert.equal(await widthFits(), true);
      }
      assert.match(await text('maintenance-status'), outlook);
      assert.match(await text('plan-summary'), /All 24 units fit/);
      assert.match(await text('inventory'), /0 issued, 48 left/);
      await page.locator('#approve-button').focus();
      await page.keyboard.press('Enter');
      assert.match(await text('work-record'), /approved.*not recorded as complete.*Not verified/);
      // The next Tab follows the approval action to explicit production release.
      await page.keyboard.press('Tab');
      assert.equal(await current(page), 'release-button');
      await page.keyboard.press('Enter');
      assert.match(await text('next-event'), firstEvent);
      assert.match(await text('inventory'), /48 issued, 0 left/);
      assert.equal(await blocked('revise-button'), 'true');
      if (scenario === 'delayed') {
        assert.equal(await blocked('complete-button'), 'true');
        await click('advance-button');
        assert.match(await text('next-event'), /150: record technician/);
        assert.match(await text('work-record'), /not recorded as complete/);
      }
      assert.equal(await blocked('verify-button'), 'true');
      assert.equal(await blocked('advance-button'), 'true');
      await click('complete-button');
      assert.match(await text('work-record'), /Work completed at minute .*Not verified/);
      assert.equal(await blocked('advance-button'), 'true');
      await click('verify-button');
      assert.match(await text('work-record'), /Verified separately/);
      for (let step = 0; step < (scenario === 'delayed' ? 3 : 4); step++) await click('advance-button');
      assert.deepEqual(await page.locator('#result-rows tr td:first-of-type').allTextContents(), minutes);
      assert.match(await text('output-summary'), /24 accepted, 0 held, 0 scrap.*24 units/);
      assert.equal(await widthFits(), true);
      await audit(page);
    }
    for (const [choice, last, result, energy] of [
      ['align', '375', /24 accepted, 0 held, 0 scrap/, /86.0 kWh.*3.58 kWh/],
      ['spare', '330', /22 accepted, 1 held, 1 scrap/, /80.5 kWh.*3.66 kWh/],
    ]) {
      await page.locator('#scenario').selectOption('operator');
      await page.getByRole('button', {name:'Start over with selected scenario'}).click();
      assert.equal(await page.locator('#recovery-comparison').isVisible(), false);
      assert.equal(await page.locator('#recovery-debrief').isVisible(), false);
      await page.locator('#plan-button').focus();
      await page.keyboard.press('Enter');
      const original = await page.locator('#plan-rows').innerText();
      assert.equal(await blocked('release-button'), 'true');
      assert.equal(await blocked('approve-button'), 'true');
      await page.keyboard.press('Tab');
      assert.equal(await current(page), 'flag-button');
      await page.keyboard.press('Enter');
      assert.match(await text('operator-concern'), /Operator flagged.*drifting out of alignment/);
      assert.equal(await blocked('release-button'), 'true');
      assert.match(await text('energy-assumptions'), /Fictional estimates.*12 kW.*8 kW.*4 kW/);
      assert.match(await text('recovery-forecasts'), /24 accepted.*minute 375.*86.0 kWh.*22 accepted.*minute 330.*80.5 kWh/s);
      assert.match(await text('output-summary'), /Inspected: 0 units/);
      await page.keyboard.press('Tab');
      assert.equal(await current(page), 'align-button');
      if (choice === 'spare') await page.keyboard.press('Tab');
      assert.equal(await current(page), choice + '-button');
      await page.keyboard.press('Enter');
      assert.match(await text('planner-status'), /approval is still required/i);
      assert.equal(await blocked('release-button'), 'true');
      await page.locator('#release-button').dispatchEvent('click');
      assert.match(await text('inventory'), /0 issued, 48 left/);
      await page.locator('#original-record summary').click();
      assert.equal(await page.locator('#original-rows').innerText(), original);
      await page.locator('#approve-button').focus();
      await page.keyboard.press('Enter');
      assert.match(await text('planner-status'), /Planner approved this choice/);
      await page.locator('#' + (choice === 'align' ? 'spare' : 'align') + '-button').dispatchEvent('click');
      assert.match(await text('planner-status'), choice === 'align' ? /Realign/ : /spare/);
      assert.match(await text('inventory'), /0 issued, 48 left/);
      await page.keyboard.press('Tab');
      assert.equal(await current(page), 'release-button');
      await page.keyboard.press('Enter');
      assert.match(await text('inventory'), /48 issued, 0 left/);
      assert.equal(await page.locator('#recovery-debrief').isVisible(), false);
      for (let step=0; step<4; step++) await click('advance-button');
      assert.match(await text('debrief-actual'), result);
      assert.match(await text('debrief-actual'), new RegExp('minute ' + last));
      assert.match(await text('debrief-estimate'), energy);
      assert.match(await text('debrief-estimate'), choice === 'align'
        ? /unchosen plan forecast 22 accepted, 1 held, 1 scrap.*minute 330/
        : /unchosen plan forecast 24 accepted, 0 held, 0 scrap.*minute 375/);
      assert.equal(await widthFits(), true);
      await audit(page);
    }
    assert.deepEqual(await page.evaluate(() => window.pilotStorageCalls), []);
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]), [0, 0, '']);
    assert.deepEqual(await context.cookies(), []);
    await page.reload();
    await page.locator('#pilot').waitFor();
    assert.match(await text('active'), /Baseline/);
    assert.match(await text('open-summary'), /Open: 24 units/);
    assert.equal(await page.locator('#original-record').isVisible(), false);
    assert.equal(await page.locator('#work-record').isVisible(), false);
    assert.equal(await page.locator('#operator-recovery').isVisible(), false);
    assert.equal(await page.locator('#recovery-debrief').isVisible(), false);
    assert.equal(await page.locator('input[type=file], a[download]').count(), 0);
    assert.ok(requests.every(url => [base+'/', base+'/pilot.css', base+'/pilot.mjs', base+'/model.mjs'].includes(url)));
    assert.deepEqual(errors, []);
    await context.close();
  }
  const noScript = await browser.newPage({ javaScriptEnabled: false });
  await noScript.goto(base + '/');
  assert.match(await noScript.locator('noscript').innerText(), /minute 135.*minute 315/);
  assert.equal(await noScript.locator('#pilot').isVisible(), false);
  await noScript.close();
});
