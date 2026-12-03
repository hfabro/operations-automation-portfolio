// Live read-only acceptance using the existing Playwright installation and headed Edge.
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const url = 'https://hfabro.github.io/operations-automation-portfolio/work/industrial-facility/';
const cycleCount = 18;
const cycleMs = 51_000;

async function verify(browser) {
  const browserSession = await browser.newBrowserCDPSession();
  const { gpu } = await browserSession.send('SystemInfo.getInfo');
  console.log('GPU', JSON.stringify({
    devices: gpu.devices.map(({ vendorId, deviceId, deviceString }) => ({
      vendorId, deviceId, deviceString
    })),
    renderer: gpu.auxAttributes.glRenderer,
    webgl: gpu.featureStatus.webgl
  }));

  const context = await browser.newContext({ viewport: null });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url);
  const secondTab = await context.newPage();
  await secondTab.goto('about:blank');
  const session = await context.newCDPSession(page);
  const mode = name => page.locator(`[data-mode=${name}]`);
  const camera = name => page.locator(`[data-camera=${name}]`);
  const canvas = page.locator('canvas[data-frames]');

  async function activate() {
    await mode('scene').click();
    await canvas.waitFor({ timeout: 12_000 });
    assert.equal(await page.locator('canvas').count(), 1);
  }

  const start = Date.now();
  for (let cycle = 0; cycle < cycleCount; cycle++) {
    await page.bringToFront();
    await mode('angled').click();
    await activate();
    for (const movement of ['left', 'higher', 'in']) await camera(movement).click();
    await page.locator('#asset-choice').selectOption(cycle % 2 ? 'aster:line' : 'aster:cell');
    const layer = ['cooling', 'air', 'power'][cycle % 3];
    await page.locator(`[data-layer=${layer}]`).click();
    await page.locator('#outage-choice').selectOption({ index: 2 });
    assert.match(await page.locator('#impact-result').textContent(), /affected/);
    const frames = Number(await canvas.getAttribute('data-frames'));
    assert.ok(frames > 0);

    if (cycle % 3 === 0) {
      await secondTab.bringToFront();
      await delay(1_000);
      await page.bringToFront();
      const { windowId } = await session.send('Browser.getWindowForTarget');
      await session.send('Browser.setWindowBounds', {
        windowId, bounds: { width: cycle % 2 ? 900 : 1240, height: 820 }
      });
    }
    if (cycle % 4 === 0) {
      await camera('left').focus();
      await canvas.dispatchEvent('webglcontextlost');
      await page.waitForFunction(() => document.activeElement?.dataset.mode === 'plan');
      await activate();
    }

    await mode('plan').click();
    assert.equal(await page.locator('canvas').count(), 0);
    await session.send('HeapProfiler.collectGarbage');
    const { usedSize } = await session.send('Runtime.getHeapUsage');
    console.log('cycle', cycle + 1, 'post-GC KiB', Math.round(usedSize / 1024), 'frames', frames);
    await delay(Math.max(0, start + (cycle + 1) * cycleMs - Date.now()));
  }
  assert.deepEqual(errors, []);
  console.log('PASS total seconds', Math.round((Date.now() - start) / 1000));
}

async function main() {
  const browser = await chromium.launch({
    channel: 'msedge', headless: false, args: ['--window-position=40,40']
  });
  try {
    await verify(browser);
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
