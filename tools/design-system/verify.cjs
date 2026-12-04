const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomInt } = require('node:crypto');
const { join } = require('node:path');
const { once } = require('node:events');
const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const port = randomInt(8700, 9000);
const mount = '/operations-automation-portfolio';
const base = `http://127.0.0.1:${port}${mount}/`;
const pages = [
  '',
  'work/',
  'smart-factory/',
  'business-intelligence/management-overview.html?review=1',
  'demos/plant-operations-hub/',
  'demos/ladder-inspection/',
  'demos/cmms-lifecycle/',
  'work/industrial-facility/'
];
const light = '#ffffff';
const dark = '#0d1422';

async function checkTheme(page, route, color) {
  const result = await page.evaluate(() => ({
    color: getComputedStyle(document.documentElement).getPropertyValue('--brand-canvas').trim(),
    chrome: [...document.querySelectorAll('meta[name="theme-color"]')].map(node => node.content),
    fits: document.documentElement.scrollWidth <= innerWidth
  }));
  assert.equal(result.color, color, route + ' brand canvas');
  assert.deepEqual(result.chrome, [color], route + ' initial browser chrome');
  assert.equal(result.fits, true, route + ' document overflow');
}

async function checkLayouts(browser) {
  for (const width of [320, 390, 768, 1440]) {
    for (const colorScheme of ['light', 'dark']) {
      const page = await browser.newPage({ viewport:{ width, height:900 }, colorScheme, reducedMotion:'reduce' });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      for (const route of pages) {
        await page.goto(base + route, { waitUntil:'domcontentloaded' });
        await checkTheme(page, route, colorScheme === 'dark' ? dark : light);
        if (route === 'demos/plant-operations-hub/') {
          assert.equal(await page.locator('.ops-app').evaluate(node => getComputedStyle(node).colorScheme), 'light');
        }
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
}

async function checkPreference(browser, engine) {
  const page = await browser.newPage({
    viewport:{ width:390, height:844 }, colorScheme:'light', reducedMotion:'reduce'
  });
  await page.goto(base);
  const toggle = page.locator('[data-theme-toggle]');
  await toggle.press('Enter');
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
  assert.equal(await toggle.evaluate(node => node === document.activeElement && node.matches(':focus-visible')), true);
  for (const route of ['demos/plant-operations-hub/', 'demos/ladder-inspection/', 'demos/cmms-lifecycle/', 'business-intelligence/management-overview.html']) {
    await page.goto(base + route, { waitUntil:'domcontentloaded' });
    await checkTheme(page, route, dark);
    assert.deepEqual(await page.evaluate(() => Object.entries(localStorage)), [['portfolio-theme', 'dark']]);
    assert.deepEqual(await page.evaluate(() => Object.entries(sessionStorage)), []);
  }

  if (engine === 'chromium') {
    await page.emulateMedia({ forcedColors:'active', reducedMotion:'reduce' });
    await page.goto(base + 'work/industrial-facility/#workbench');
    assert.equal(await page.evaluate(() => matchMedia('(forced-colors: active)').matches), true);
    assert.ok(await page.locator('.plant-intro').evaluate(node =>
      getComputedStyle(node).backgroundImage.split(',').every(layer => layer.trim() === 'none')
    ));
    const control = page.locator('[data-mode=angled]');
    await control.press('Enter');
    assert.equal(await control.getAttribute('aria-pressed'), 'true');
    assert.equal(await control.evaluate(node => node.matches(':focus-visible')), true);
  }
  await page.close();
}

async function main() {
  const server = spawn(process.execPath, [join(__dirname, '../serve.mjs')], {
    env:{ ...process.env, PORT:String(port), BASE_PATH:mount },
    stdio:['ignore', 'pipe', 'inherit']
  });
  try {
    await Promise.race([
      once(server.stdout, 'data'),
      once(server, 'exit').then(([code]) => { throw Error('Preview exited ' + code); })
    ]);
    const engine = process.env.BROWSER_ENGINE || 'chromium';
    const options = engine === 'chromium' && process.platform === 'win32' ? { channel:'msedge' } : {};
    const browser = await playwright[engine].launch(options);
    try {
      await checkLayouts(browser);
      await checkPreference(browser, engine);
      console.log(engine + ': brand canvas, browser chrome, theme continuity and reflow passed');
    } finally {
      await browser.close();
    }
  } finally {
    server.kill();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
