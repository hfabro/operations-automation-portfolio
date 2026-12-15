const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');

module.exports = async function verifyWalkthrough(browser, url, audit, requireGpu) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, hasTouch: true, acceptDownloads: false, reducedMotion: 'reduce', colorScheme: 'dark'
  });
  const page = await context.newPage();
  const incoming = [];
  const faults = [];
  page.on('request', request => incoming.push(request.url()));
  page.on('pageerror', error => faults.push(error.message));
  const get = id => page.locator('#' + id);
  const canvas = page.locator('#spatial-canvas canvas[data-frames]');
  const action = name => page.locator('[data-walk="' + name + '"]');
  const walk = get('view-walk');
  const controls = get('walk-controls');
  const position = async () => get('walk-location').evaluate(({ dataset }) => [
    Number(dataset.xMm), Number(dataset.yMm), Number(dataset.heading)
  ]);
  const keys = ['portfolio-aster-hall-service-v1', 'portfolio-phase2-machines-v1', 'portfolio-phase2-connected-v1', 'portfolio-phase2-work-v1'];

  async function currentGeometry(){
    return page.locator('#floor-plan').evaluate(el=>({objects:[...el.querySelectorAll('[data-object]')].map(n=>[n.dataset.object,n.dataset.catalog,n.dataset.x,n.dataset.y,n.dataset.rotation]),divider:[...el.querySelectorAll('.architecture-divider')].map(n=>[n.getAttribute('x'),n.getAttribute('y'),n.getAttribute('width'),n.getAttribute('height')]),opening:[...el.querySelectorAll('[data-opening]')].map(n=>[n.dataset.opening,n.getAttribute('x1'),n.getAttribute('y1'),n.getAttribute('x2'),n.getAttribute('y2')])}));
  }
  async function stageArchitecture(get) {
    await get('layout').selectOption('reconfigure');
    await get('architecture-open').tap();
    await get('architecture-divider').fill('23500');
    await get('architecture-internal').check();
    await get('architecture-internal-start').fill('22500');
    await get('architecture-internal-width').fill('1000');
    await get('architecture-preview').tap();
    await get('architecture-confirm').tap();
  }

  try {
    await page.goto(url);
    assert.equal(await walk.isVisible(), false);
    await page.evaluate(ids => ids.forEach(id => sessionStorage.setItem(id, 'retained-journal')), keys);
    await stageArchitecture(get);
    assert.equal(await walk.isVisible(), true);
    await page.locator('#layout-exchange > summary').tap();
    const original = await currentGeometry();assert.equal(original.objects.length,136);assert.equal(original.divider.length,2);
    assert.equal(incoming.some(path => new URL(path).pathname.endsWith('/scene.bundle.js')), false);
    await get('move-mode').tap();
    await walk.tap();
    await page.waitForFunction(() => document.querySelector('#view-3d').textContent !== 'Cancel 3D');
    if (!await controls.isVisible() && !requireGpu) {
      assert.match(await get('scene-status').innerText(), /3D is unavailable/);
      assert.equal(await get('floor-plan').isVisible(), true);
      return;
    }
    await controls.waitFor();
    await canvas.waitFor();
    assert.equal(await canvas.getAttribute('data-view-mode'), 'walkthrough');
    assert.equal(await canvas.evaluate(node => getComputedStyle(node).touchAction), 'pan-y');
    assert.equal(await page.locator('#orbit-controls').isVisible(), false);
    assert.deepEqual(await position(), [21000, 15000, 180]);
    assert.equal(await get('desk-title').evaluate(node => node.closest('aside').inert), true);
    await controls.press('w');
    assert.deepEqual(await position(), [21000, 15250, 180]);
    await action('back').tap();
    for (let index = 0; index < 32; index++) await controls.press('ArrowUp');
    assert.deepEqual(await position(), [21000, 23000, 180]);
    assert.match(await get('walk-location').innerText(), /Meeting A/);
    for (let index = 0; index < 6; index++) await controls.press('ArrowLeft');
    const shellBuilds = await canvas.getAttribute('data-architecture-builds');
    const meshStats = await canvas.evaluate(node => [node.dataset.geometries, node.dataset.textures]);
    for (let index = 0; index < 16; index++) await controls.press('w');
    assert.deepEqual(await position(), [25000, 23000, 90]);
    assert.match(await get('walk-location').innerText(), /Meeting B/);
    assert.equal(await canvas.getAttribute('data-architecture-builds'), shellBuilds);
    assert.deepEqual(await canvas.evaluate(node => [node.dataset.geometries, node.dataset.textures]), meshStats);
    const idleFrames = await canvas.evaluate(async node => {
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
      await frame();
      await frame();
      const current = node.dataset.frames;
      await frame();
      await frame();
      return [current, node.dataset.frames];
    });
    assert.equal(idleFrames[0], idleFrames[1]);
    if (process.env.WORKPLACE_CAPTURE_DIR) {
      for (let index = 0; index < 3; index++) await controls.press('ArrowLeft');
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await get('spatial-canvas').evaluate(node => node.scrollIntoView({ block: 'start', behavior: 'instant' }));
        await page.screenshot({ path: process.env.WORKPLACE_CAPTURE_DIR + '/s3-walk-' + width + '.png' });
      }
    }
    if (process.env.WORKPLACE_CAPTURE_DIR) {
      for (let index = 0; index < 3; index++) await controls.press('ArrowRight');
    }
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await audit(page);
    for (let index = 0; index < 6; index++) await controls.press('ArrowRight');
    await action('forward').tap();
    await action('forward').tap();
    for (let index = 0; index < 6; index++) await controls.press('ArrowRight');
    for (let index = 0; index < 9; index++) await controls.press('w');
    assert.deepEqual(await position(), [23820, 23500, 270]);
    assert.match(await get('walk-location').innerText(), /stopped at a modeled wall/i);
    await action('reset').tap();
    assert.deepEqual(await position(), [21000, 15000, 180]);
    await controls.press('Escape');
    assert.equal(await controls.isHidden(), true);
    assert.ok(await walk.evaluate(node => node === document.activeElement));
    assert.equal(await get('move-mode').getAttribute('aria-pressed'), 'true');
    assert.equal(await canvas.count(), 0);
    assert.deepEqual(await currentGeometry(), original);

    await get('view-3d').tap();
    await canvas.waitFor();
    await walk.tap();
    assert.equal(await canvas.getAttribute('data-view-mode'), 'walkthrough');
    assert.equal(await canvas.evaluate(node => getComputedStyle(node).touchAction), 'pan-y');
    await get('walk-exit').tap();
    assert.equal(await canvas.getAttribute('data-view-mode'), 'orbit');
    assert.equal(await get('raise-walls').isChecked(), false);
    await walk.tap();
    await canvas.evaluate(node => node.dispatchEvent(new Event('webglcontextlost', { cancelable: true })));
    assert.equal(await controls.isHidden(), true);
    assert.equal(await canvas.count(), 0);
    assert.match(await get('scene-status').innerText(), /context was lost/);
    assert.deepEqual(await currentGeometry(), original);
    await walk.tap();
    await canvas.waitFor();
    assert.deepEqual(await position(), [21000, 15000, 180]);
    await get('layout').selectOption('existing');
    assert.equal(await controls.isHidden(), true);
    assert.equal(await walk.isHidden(), true);
    assert.deepEqual(await page.evaluate(ids => ids.map(id => sessionStorage.getItem(id)), keys), keys.map(() => 'retained-journal'));
    assert.deepEqual(faults, []);
    console.log('S3: perspective passage, wall stop, touch, keyboard, state preservation and graphics recovery passed.');
    const fallback = await context.newPage();
    try {
      await fallback.addInitScript(() => {
        const getContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
          return kind === 'webgl2' ? null : getContext.call(this, kind, ...args);
        };
      });
      await fallback.goto(url);
      const control = id => fallback.locator('#' + id);
      await stageArchitecture(control);
      await control('view-walk').tap();
      await control('scene-status').getByText(/3D is unavailable/).waitFor();
      assert.ok(await control('floor-plan').isVisible());
      assert.equal(await control('walk-controls').isHidden(), true);
      assert.equal(await control('architecture-open').isEnabled(), true);
    } finally {
      await fallback.close();
    }
  } finally {
    await context.close();
  }
};
