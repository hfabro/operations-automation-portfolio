const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');

module.exports = async function verifyS2Plan(browser, url, audit) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, acceptDownloads: true });
  const page = await context.newPage();
  const faults = [];
  page.on('pageerror', error => faults.push(error.message));
  try {
    await page.goto(url);
    await page.locator('#layout').selectOption('reconfigure');
    const layout = () => page.locator('#layout').inputValue();
    const opener = page.locator('#architecture-open');
    const stage = page.locator('#architecture-preview');
    const confirm = page.locator('#architecture-confirm');
    const cancel = page.locator('#architecture-cancel');
    const dialog = page.locator('#architecture-dialog');
    const axis = page.locator('#architecture-divider');
    const divider = () => page.locator('#floor-plan .architecture-divider');
    await opener.press('Enter');
    await axis.fill('19999');
    await stage.tap();
    assert.match(await page.locator('#architecture-status').innerText(), /20000 to 27000/);
    assert.equal(await confirm.isDisabled(), true);
    await axis.fill('23500');
    await stage.tap();
    assert.match(await page.locator('#architecture-difference').innerText(), /180\.32 m²/);
    await cancel.press('Enter');
    assert.equal(await layout(), 'reconfigure');
    assert.equal(await divider().count(), 0);

    await opener.tap();
    await axis.fill('23500');
    await stage.tap();
    await dialog.waitFor({ state: 'visible' });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await audit(page);
    for (const width of [320, 768, 1440, 390]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.equal(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth), true);
      if (process.env.WORKPLACE_CAPTURE_DIR && (width === 390 || width === 1440)) {
        await page.screenshot({ path: process.env.WORKPLACE_CAPTURE_DIR + '/s2-plan-' + width + '.png' });
      }
    }
    await confirm.press('Enter');
    const first = await layout();
    assert.match(first, /^draft-/);
    assert.equal(await divider().getAttribute('x'), '23.44');
    assert.equal(await page.locator('#view-3d').isDisabled(), true);
    const original = page.locator('#layout option[value="reconfigure"]');
    assert.equal(await original.count(), 1);

    await opener.tap();
    await page.locator('#architecture-merged').check();
    await page.locator('#architecture-spine-b').uncheck();
    await stage.tap();
    assert.match(await page.locator('#architecture-difference').innerText(), /182 m² after modeled partition/);
    await confirm.tap();
    assert.equal(await divider().count(), 0);
    assert.equal(await page.locator('#floor-plan .architecture-opening').count(), 1);
    await page.locator('#undo-layout').tap();
    assert.equal(await divider().getAttribute('x'), '23.44');
    await page.locator('#redo-layout').tap();
    assert.equal(await divider().count(), 0);

    await opener.tap();
    await page.locator('#architecture-merged').uncheck();
    await stage.tap();
    assert.match(await page.locator('#architecture-status').innerText(), /each active meeting room/i);
    await page.locator('#architecture-spine-b').check();
    await axis.fill('23500');
    await stage.tap();
    await confirm.tap();
    assert.equal(await divider().getAttribute('x'), '23.44');
    await page.locator('#undo-layout').tap();
    assert.equal(await divider().count(), 0);

    await opener.tap();
    await page.locator('#architecture-merged').uncheck();
    await page.locator('#architecture-spine-b').check();
    await axis.fill('23500');
    await page.locator('#architecture-internal').check();
    const internalStart = page.locator('#architecture-internal-start');
    await internalStart.fill('16199');
    await stage.tap();
    assert.match(await page.locator('#architecture-status').innerText(), /200 mm setback/);
    await internalStart.fill('22500');
    await stage.tap();
    assert.match(await page.locator('#architecture-difference').innerText(), /180\.44 m² after modeled partition/);
    assert.equal(await page.locator('#architecture-plan .architecture-divider').count(), 2);
    await confirm.tap();
    const gap = page.locator('#floor-plan [data-opening="divider-opening"]');
    assert.equal(await gap.getAttribute('y1'), '22.5');
    assert.equal(await gap.getAttribute('y2'), '23.5');
    assert.equal(await divider().first().getAttribute('height'), '6.5');
    await page.locator('#undo-layout').tap();
    assert.equal(await gap.count(), 0);
    await page.locator('#redo-layout').tap();
    assert.equal(await gap.count(), 1);

    if (await page.locator('#layout-exchange').getAttribute('open') === null) await page.locator('#layout-exchange > summary').tap();
    const [saved] = await Promise.all([page.waitForEvent('download'), page.locator('#export-layout').tap()]);
    const bytes = await readFile(await saved.path());
    const document = JSON.parse(bytes);
    assert.equal(document.schemaVersion, 'workplace-layout/3');
    assert.deepEqual(document.topology.divider, { xMm: 23500, opening: { startYMm: 22500, widthMm: 1000 } });
    assert.equal(document.objects.length, 136);

    await page.reload();
    if (await page.locator('#layout-exchange').getAttribute('open') === null) await page.locator('#layout-exchange > summary').tap();
    await page.locator('#import-layout').tap();
    await page.locator('#import-file').setInputFiles({ name: 'architecture.json', mimeType: 'application/json', buffer: bytes });
    await page.locator('#confirm-import:enabled').waitFor();
    await page.locator('#confirm-import').press('Enter');
    assert.equal(await gap.count(), 1);
    assert.equal(await divider().count(), 2);
    assert.match(await page.locator('#gate-table').innerText(), /0 physical meeting chairs/);
    assert.deepEqual(faults, []);
    console.log('S2 Plan: editing, internal opening, undo, redo, v3 download and reload passed.');
  } finally {
    await context.close();
  }
};
