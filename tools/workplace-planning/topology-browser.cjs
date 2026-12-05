const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');

module.exports = async function verifyS2Plan(browser, url, audit, requireGpu = false) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, acceptDownloads: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const faults = [];
  page.on('pageerror', error => faults.push(error.message));
  try {
    await page.goto(url);
    await page.locator('#layout').selectOption('reconfigure');
    assert.ok(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches));
    const journalKeys = ['portfolio-phase2-machines-v1', 'portfolio-phase2-connected-v1', 'portfolio-phase2-work-v1',
      'portfolio-aster-hall-service-v1'];
    await page.evaluate(keys => keys.forEach(key => sessionStorage.setItem(key, 'preserved-by-s2')), journalKeys);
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
    assert.equal(await page.locator('#view-3d').isDisabled(), false);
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
    assert.match(await page.locator('#draft-architecture').textContent(), /180\.44 m²/);
    const chairs = page.locator('#draft-architecture tr').filter({ has: page.getByRole('rowheader', { name: 'Physical meeting chairs', exact: true, includeHidden: true }) });
    assert.deepEqual(await chairs.locator('td').allTextContents(), ['Not modeled', '0']);
    assert.match(await page.locator('#brief-preview').textContent(), /Internal opening \| reference: Not modeled \| proposal: 22500–23500/);
    await page.locator('#undo-layout').tap();
    assert.equal(await gap.count(), 0);
    assert.match(await page.locator('#brief-preview').textContent(), /Internal opening \| reference: Not modeled \| proposal: Absent/);
    await page.locator('#redo-layout').tap();
    assert.equal(await gap.count(), 1);
    assert.match(await page.locator('#brief-preview').textContent(), /180\.44 m²/);

    if (await page.locator('#layout-exchange').getAttribute('open') === null) await page.locator('#layout-exchange > summary').tap();
    const [saved] = await Promise.all([page.waitForEvent('download'), page.locator('#export-layout').tap()]);
    const bytes = await readFile(await saved.path());
    const document = JSON.parse(bytes);
    assert.equal(document.schemaVersion, 'workplace-layout/3');
    assert.deepEqual(document.topology.divider, { xMm: 23500, opening: { startYMm: 22500, widthMm: 1000 } });
    assert.equal(document.objects.length, 136);

    const successor = structuredClone(document);
    successor.parentFingerprint = document.fingerprint;
    delete successor.fingerprint;
    successor.topology.divider.opening.widthMm = 1001;
    await page.locator('#import-layout').tap();
    await page.locator('#import-file').setInputFiles({
      name: 'opening-only.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(successor))
    });
    await page.locator('#confirm-import:enabled').waitFor();
    assert.match(await page.locator('#import-lineage').innerText(), /session parent verified/i);
    assert.match(await page.locator('#import-architecture').textContent(), /180\.44012 m² \(\+0\.00012 m²\)/);
    assert.match(await page.locator('#import-architecture').textContent(), /1001 mm \(\+1 mm\)/);
    await page.locator('#cancel-import').press('Enter');
    assert.equal(await gap.getAttribute('y2'), '23.5');

    await page.reload();
    if (await page.locator('#layout-exchange').getAttribute('open') === null) await page.locator('#layout-exchange > summary').tap();
    await page.locator('#import-layout').tap();
    await page.locator('#import-file').setInputFiles({ name: 'architecture.json', mimeType: 'application/json', buffer: bytes });
    await page.locator('#confirm-import:enabled').waitFor();
    assert.match(await page.locator('#import-architecture').textContent(), /180\.44 m²/);
    assert.match(await page.locator('#import-architecture').textContent(), /22500–23500/);
    await audit(page);
    if (process.env.WORKPLACE_CAPTURE_DIR) {
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 844 });
        await page.locator('#import-architecture').scrollIntoViewIfNeeded();
        await page.screenshot({ path: process.env.WORKPLACE_CAPTURE_DIR + '/s2-import-' + width + '.png' });
      }
    }
    await page.locator('#confirm-import').press('Enter');
    assert.equal(await gap.count(), 1);
    assert.equal(await divider().count(), 2);
    assert.match(await page.locator('#gate-table').innerText(), /0 physical meeting chairs/);
    const preview = await page.locator('#brief-preview').textContent();
    assert.match(preview, /180\.44 m²/);
    assert.ok(preview.includes('Imported origin | ' + document.fingerprint));
    assert.ok(preview.includes('Retained portable reference (not asserted current) | ' + document.fingerprint));
    const [briefDownload] = await Promise.all([page.waitForEvent('download'), page.locator('#download-brief').tap()]);
    assert.equal(await readFile(await briefDownload.path(), 'utf8'), preview);
    const comparison = page.locator('#draft-object-changes');
    await comparison.locator('summary').tap();
    for (const width of [320, 390, 768, 1440, 390]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      if (process.env.WORKPLACE_CAPTURE_DIR && (width === 390 || width === 1440)) {
        await page.locator('#draft-architecture').scrollIntoViewIfNeeded();
        await page.screenshot({ path: process.env.WORKPLACE_CAPTURE_DIR + '/s2-report-' + width + '.png' });
      }
    }
    await comparison.locator('summary').tap();
    if (requireGpu) {
      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.locator('#view-3d').click();
      const canvas = page.locator('#spatial-canvas canvas[data-frames]');
      await canvas.waitFor();
      assert.equal(await canvas.getAttribute('data-partition-segments'), '2');
      const scope = page.locator('#zone');
      await scope.selectOption('meeting-a');
      assert.equal(await canvas.getAttribute('data-architecture-focus'), 'meeting-a');
      assert.equal(await page.locator('#floor-plan [data-zone="meeting-a"].selected-zone').count(), 1);
      await divider().first().click();
      assert.equal(await scope.inputValue(), 'divider');
      assert.equal(await canvas.getAttribute('data-architecture-focus'), 'divider');
      await scope.selectOption('divider-opening');
      assert.equal(await scope.inputValue(), 'divider-opening');
      assert.equal(await canvas.getAttribute('data-architecture-focus'), 'divider-opening');
      await page.locator('#raise-walls').check();
      assert.equal(await canvas.getAttribute('data-partition-segments'), '2');

      await opener.click();
      await page.locator('#architecture-internal').uncheck();
      await stage.click();
      await confirm.click();
      assert.equal(await canvas.getAttribute('data-partition-segments'), '1');
      await page.locator('#undo-layout').click();
      assert.equal(await canvas.getAttribute('data-partition-segments'), '2');
      assert.equal(await gap.count(), 1);

      const shellBuilds = await canvas.getAttribute('data-architecture-builds');
      await page.locator('#furniture-catalog').selectOption('meeting-chair');
      await page.locator('#add-desk').click();
      const zone = page.locator('#desk-zone');
      await zone.selectOption('meeting-a');
      await page.locator('#desk-x').fill('19000');
      await page.locator('#desk-y').fill('24000');
      await page.locator('#apply-desk').click();
      assert.equal(await page.locator('#floor-plan [data-catalog="meeting-chair"]').count(), 1);
      assert.equal(await canvas.getAttribute('data-architecture-builds'), shellBuilds);
      await canvas.evaluate(node => node.dispatchEvent(new Event('webglcontextlost', { cancelable: true })));
      assert.equal(await page.locator('#spatial-canvas canvas').count(), 0);
      assert.equal(await gap.count(), 1);
      await page.locator('#view-3d').click();
      await canvas.waitFor();
      assert.equal(await canvas.getAttribute('data-partition-segments'), '2');
      console.log('S2 WebGL: cutaway, full-height, Plan focus, geometry undo, furniture invalidation and context recovery passed.');
    }
    const preserved = await page.evaluate(keys => keys.map(key => sessionStorage.getItem(key)), journalKeys);
    assert.deepEqual(preserved, journalKeys.map(() => 'preserved-by-s2'));
    assert.deepEqual(faults, []);
    console.log('S2 Plan: editing, internal opening, undo, redo, v3 download and reload passed.');
  } finally {
    await context.close();
  }
};
