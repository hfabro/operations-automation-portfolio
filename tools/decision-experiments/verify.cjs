const assert = require('node:assert/strict');
const { start } = require('./preview.cjs');
const { performance } = require('node:perf_hooks');
const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function verifyModels() {
  const { compare, rates } = await import('./capital-model.mjs');
  for (const [rate, breakEven] of [[100, 96], [250, 42], [500, 24]]) {
    assert.equal(compare(breakEven, rate).breakEven, breakEven);
    assert.equal(compare(breakEven, rate).delta, 0);
    assert.ok(compare(0, rate).delta < 0);
    assert.ok(compare(120, rate).delta > 0);
    for (let hours = 1; hours <= 120; hours += 1) {
      assert.equal(compare(hours, rate).delta - compare(hours - 1, rate).delta, 5 * rate);
    }
  }
  assert.deepEqual(compare(42, 250), { repairCost: 97500, replacementCost: 97500, breakEven: 42, delta: 0 });
  assert.equal(compare(42, 500).delta, 45000);
  for (const input of [-1, 121, NaN, Infinity]) assert.throws(() => compare(input, 250), RangeError);
  assert.throws(() => compare(42, 251), RangeError);
  assert.equal(rates.length, 3);
  const { costComponents } = await import('./capital-model.mjs');
  assert.deepEqual(costComponents(42, 250), { repair: [15000, 30000, 52500], replacement: [80000, 10000, 7500] });
  const { simulate } = await import('./facility-model.mjs');
  for (const [station, expected] of [['', 0], ['machining', 50], ['packaging', 24], ['header', 74]]) {
    const lost = simulate(station).filter(n => n.demand && !n.supplied);
    assert.equal(lost.reduce((total, n) => total + n.demand, 0), expected);
  }
  assert.throws(() => simulate('cell'), RangeError);
}

async function verifyLayout(page, base, capture) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(base + '/capital.html');
  await page.locator('#workbench').waitFor();
  assert.equal(await page.locator('#repair').textContent(), '$97,500');
  assert.equal(await page.locator('#replace').textContent(), '$97,500');
  assert.deepEqual(await page.locator('#series-legend li').allTextContents(), ['$100/h', '$250/h · selected', '$500/h']);
  await page.locator('#rate').selectOption('500');
  assert.match(await page.locator('#decision').textContent(), /Replacement costs \$45,000 less/);
  await page.locator('#hours').press('ArrowLeft');
  assert.equal(await page.locator('#hours').getAttribute('aria-valuetext'), '41 hours per year');
  assert.equal(await page.locator('#scenarios tr').count(), 3);
  await viewportFits(page);
  await screen(page);
  if (capture) await page.screenshot({ path: capture + '-capital.jpg', quality: 80, fullPage: true });

  await page.goto(base + '/facility.html');
  await page.locator('#workbench').waitFor();
  await page.locator('#station').selectOption('machining');
  assert.match(await page.locator('#impact').textContent(), /2 loads lose cooling \(50 kW/);
  assert.equal(await page.locator('#loads tr').filter({ hasText: 'Line B' }).locator('td').last().textContent(), 'Supplied');
  assert.equal(await page.locator('#scenario-fit').textContent(), 'Machining is isolated and packaging stays supplied.');
  await screen(page);
  assert.match(await page.locator('#asset-detail').textContent(), /4.0 m.*2.64 m/);
  const plan = await page.locator('#scene').innerHTML();
  if (capture) await page.screenshot({ path: capture + '-facility-2d.jpg', quality: 80, fullPage: true });
  await page.locator('#spatial').press('Enter');
  assert.notEqual(await page.locator('#scene').innerHTML(), plan);
  assert.match(await page.locator('#impact').textContent(), /2 loads lose cooling \(50 kW/);
  assert.equal(await page.locator('#spatial').getAttribute('aria-pressed'), 'true');
  const initial = await page.locator('#scene').innerHTML();
  await page.locator('#rotate').press('Enter');
  assert.notEqual(await page.locator('#scene').innerHTML(), initial);
  await page.locator('#station').selectOption('header');
  assert.match(await page.locator('#impact').textContent(), /3 loads lose cooling \(74 kW/);
  await viewportFits(page);
  assert.deepEqual(errors, []);
  if (process.env.LAB_PROFILE && capture) await profile(page);
  if (capture) {
    await page.locator('#station').selectOption('machining');
    await page.screenshot({ path: capture + '-facility-3d.jpg', quality: 80, fullPage: true });
  }
}

async function inspectWebgl(page, capture) {
  await page.locator('#plan').click();
  assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').some(entry =>
    entry.name.endsWith('three.module.js'))), false);
  const start = performance.now();
  await page.locator('#webgl').press('Enter');
  const canvas = page.locator('#facility-canvas canvas');
  await canvas.locator('xpath=self::*[@data-draw-calls]').waitFor({ timeout: 15000 });
  const readyMs = Math.round(performance.now() - start);
  assert.ok(Number(await canvas.getAttribute('data-draw-calls')) > 30);
  await page.locator('#station').selectOption('machining');
  await page.locator('#inspect-asset').selectOption('cell');
  assert.match(await page.locator('#asset-detail').textContent(), /Chiller → Central station → Machining → Cell A.*Cooling unavailable.*32 kWth/);
  const prior = await canvas.screenshot();
  await page.locator('#camera-right').press('Enter');
  const rotated = await canvas.screenshot();
  assert.notDeepEqual(prior, rotated);
  await page.locator('#inspect-asset').selectOption('crossing');
  await canvas.scrollIntoViewIfNeeded();
  const bounds = await canvas.boundingBox();
  let selectedByPointer = false;
  for (const [x, y] of [[.20,.59],[.22,.58],[.24,.58],[.22,.60],[.70,.53],[.70,.58],[.80,.52],[.78,.60]]) {
    const point = [bounds.x + x * bounds.width, bounds.y + y * bounds.height];
    if (page.viewportSize().width < 500) await page.touchscreen.tap(...point);
    else await page.mouse.click(...point);
    if (await page.locator('#inspect-asset').inputValue() !== 'crossing') {
      selectedByPointer = true;
      break;
    }
  }
  assert.equal(selectedByPointer, true, 'Equipment is selectable in the scene');
  await page.locator('#inspect-asset').selectOption('crossing');
  assert.match(await page.locator('#asset-detail').textContent(), /separate service/);
  const stats = await canvas.evaluate(element => {
    const gl = element.getContext('webgl2');
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    const resources = performance.getEntriesByType('resource').filter(entry => /facility-webgl|\/vendor\//.test(entry.name));
    return {
      renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      bytes: resources.reduce((total, entry) => total + entry.transferSize, 0),
      draws: Number(element.dataset.drawCalls), triangles: Number(element.dataset.triangles)
    };
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const motion = await page.evaluate(async () => {
    const frame = () => new Promise(requestAnimationFrame);
    const times = [];
    for (let i = 0; i < 13; i += 1) {
      await frame();
      const start = performance.now();
      document.getElementById(i % 2 === 0 ? 'camera-right' : 'camera-left').click();
      const submit = performance.now() - start;
      await frame();
      await frame();
      if (i >= 3) times.push([submit, performance.now() - start]);
    }
    const median = column => Number(times.map(row => row[column]).sort((a, b) => a - b)[5].toFixed(1));
    return { submitMs: median(0), twoFramesMs: median(1) };
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  console.log('WebGL ready', readyMs, 'ms', JSON.stringify({ ...stats, ...motion }));
  if (capture) await page.screenshot({ path: capture + '-facility-webgl.jpg', quality: 83, fullPage: true });
  await screen(page);
  await canvas.evaluate(element => element.dispatchEvent(new WebGLContextEvent('webglcontextlost', { cancelable: true })));
  await page.getByText(/The 3D context was lost/).waitFor();
  assert.equal(await page.locator('#plan').getAttribute('aria-pressed'), 'true');
  assert.match(await page.locator('#impact').textContent(), /2 loads lose cooling \(50 kWth/);
}

async function screen(page) {
  if (!process.env.AXE_CORE_PATH) return;
  await page.addScriptTag({ path: process.env.AXE_CORE_PATH });
  const violations = await page.evaluate(async () => (await axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }
  })).violations.map(issue => issue.id));
  assert.deepEqual(violations, []);
}

async function profile(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const result = await page.evaluate(async () => {
    const station = document.getElementById('station');
    const frame = () => new Promise(requestAnimationFrame);
    const measurements = {};
    for (const mode of ['plan', 'spatial']) {
      document.getElementById(mode).click();
      const update = [];
      const twoFrames = [];
      for (let i = 0; i < 13; i += 1) {
        await frame();
        station.value = i % 2 ? 'machining' : 'header';
        const start = performance.now();
        station.dispatchEvent(new Event('change'));
        document.getElementById('scene').getBBox();
        const elapsed = performance.now() - start;
        await frame();
        await frame();
        if (i > 2) {
          update.push(elapsed);
          twoFrames.push(performance.now() - start);
        }
      }
      const median = values => Number(values.sort((a, b) => a - b)[5].toFixed(1));
      measurements[mode] = { update: median(update), twoFrames: median(twoFrames),
        nodes: document.querySelectorAll('#scene *').length };
    }
    return measurements;
  });
  console.log('Chromium 4× CPU; upper median ms (10 samples)', JSON.stringify(result));
}

async function viewportFits(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
}

async function main() {
  await verifyModels();
  if (process.argv.includes('--models-only')) return;
  const server = await start();
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    for (const name of (process.env.BROWSER_ENGINE ? [process.env.BROWSER_ENGINE] : ['chromium', 'firefox', 'webkit'])) {
      const channel = name === 'chromium' && process.env.BROWSER_CHANNEL;
      const browser = await playwright[name].launch(channel ? { channel } : {});
      try {
        for (const [width, colorScheme] of [[390, 'light'], [1440, 'dark']]) {
          const page = await browser.newPage({ viewport: { width, height: 950 }, colorScheme, hasTouch: width < 500, reducedMotion: 'reduce' });
          const start = performance.now();
          const capture = name === 'chromium' && process.env.CAPTURE_LAB ? 'tmp/lab-' + width : '';
          await verifyLayout(page, base, capture);
          if (name === 'chromium' && process.env.LAB_WEBGL) await inspectWebgl(page, capture);
          console.log(name, width, colorScheme, 'passed in', Math.round(performance.now() - start), 'ms');
          await page.close();
        }
        const fallback = await browser.newPage();
        await fallback.route('**/vendor/three.module.js', route => route.abort());
        await fallback.goto(base + '/facility.html');
        await fallback.locator('#webgl').click();
        await fallback.getByText(/The 3D scene is unavailable/).waitFor();
        assert.equal(await fallback.locator('#network').isVisible(), true);
        await fallback.close();
        const plain = await browser.newPage({ javaScriptEnabled: false });
        await plain.goto(base + '/facility.html');
        assert.equal(await plain.getByText(/isolating the machining branch/).isVisible(), true);
        await plain.goto(base + '/capital.html');
        assert.equal(await plain.getByText(/the two options tie at 42/).isVisible(), true);
      } finally {
        await browser.close();
      }
    }
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
