const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');

const journalKeys = ['portfolio-aster-hall-service-v1', 'portfolio-phase2-machines-v1',
  'portfolio-phase2-connected-v1', 'portfolio-phase2-work-v1'];
const settled = page => page.locator('#renovation-results').waitFor();
const status = page => page.locator('#renovation-status').innerText();

async function downloadEvidence(page) {
  const pending = page.waitForEvent('download');
  await page.locator('#renovation-download').click();
  const download = await pending;
  assert.match(download.suggestedFilename(), /^larkspur-renovation-[a-f0-9]{12}\.json$/);
  return JSON.parse(await readFile(await download.path(), 'utf8'));
}

async function verifyRenovation(browser, url, audit, output) {
  for (const [width, colorScheme] of [[320, 'dark'], [390, 'dark'], [768, 'light'], [1440, 'light']]) {
    const mobile = width < 600;
    const page = await browser.newPage({ viewport: { width, height: 960 }, colorScheme,
      hasTouch: mobile, reducedMotion: 'reduce', acceptDownloads: true });
    const requests = [];
    const errors = [];
    page.on('request', request => requests.push(request.url()));
    page.on('pageerror', error => errors.push(error.message));
    try {
      await page.goto(url + '#renovation');
      const review = page.locator('#renovation-review');
      assert.ok(!requests.some(request => request.endsWith('/renovation.js')));
      await page.evaluate(keys => keys.forEach(key => localStorage.setItem(key, 'untouched')), journalKeys);
      const started = Date.now();
      if (mobile) await review.tap(); else await review.press('Enter');
      await settled(page);
      console.log('Renovation review ' + width + 'px ' + colorScheme + ': ' + (Date.now() - started) + ' ms including click, import and visible evidence.');
      const summary = page.locator('#renovation-summary');
      const phases = page.locator('#renovation-phases');
      assert.match(await summary.innerText(), /142[\s\S]+16[\s\S]+D7 · Conditional[\s\S]+\$51,110/);
      assert.match(await phases.innerText(), /During closure[\s\S]+52 dedicated · 90 shared · No shared shortfall/);
      const commissioning = page.locator('[data-task="commission"]');
      assert.equal(await commissioning.count(), 1);
      if (mobile) await commissioning.tap(); else await commissioning.press('Enter');
      assert.equal(await commissioning.getAttribute('aria-pressed'), 'true');
      assert.match(await page.locator('#renovation-task').innerText(), /D6–D7[\s\S]+Prerequisites/);
      await page.getByText('Sealed proposal and demand sources', { exact: true }).click();
      assert.match(await page.locator('#renovation-source').innerText(), /180\.44 m²[\s\S]+275\/360 desk-hours/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (output && (width === 390 || width === 1440)) {
        await page.locator('#renovation-heading').evaluate(el => el.scrollIntoView({ block: 'start' }));
        await page.screenshot({ path: join(output, width + '-renovation-phases.png') });
        await page.locator('#renovation-timeline-heading').evaluate(el => el.scrollIntoView({ block: 'start' }));
        await page.screenshot({ path: join(output, width + '-renovation-evidence.png') });
      }
      if (width === 390 || width === 1440) {
        for (const label of ['Eligible shared pools and shortfalls', 'Project budget and delay sensitivity', 'Readiness and specialist reviews']) {
          await page.getByText(label, { exact: true }).click();
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await audit(page);
        const baseline = await downloadEvidence(page);
        assert.equal(baseline.format, 'larkspur-renovation-planning/1');
        assert.equal(baseline.source.proposalFingerprint, '9e9708ffa7b5696705647d2423628c3b8f97bfde35d751f5907850cf1a978ed5');
        assert.deepEqual([baseline.geometry.workstations, baseline.geometry.physicalChairs, baseline.geometry.partitionAdjustedBandMm2],
          [142, 16, 180440000]);
        assert.deepEqual([baseline.budget.totalCents, baseline.handback.accepted, baseline.handback.actualDay], [5111000, false, null]);
        await page.locator('#renovation-delay').selectOption('1');
        await settled(page);
        assert.match(await summary.innerText(), /D8 · Conditional[\s\S]+\$52,910/);
        const delayed = await downloadEvidence(page);
        assert.notEqual(delayed.revision, baseline.revision);
        assert.equal(delayed.source.proposalFingerprint, baseline.source.proposalFingerprint);
        assert.equal(delayed.schedule.closureDays, 6);
        await page.locator('#renovation-swing').selectOption('46');
        await settled(page);
        assert.match(await phases.innerText(), /88 shared · 1 shared desk short/);
        await page.locator('#renovation-swing').selectOption('48');
        await settled(page);
        await page.locator('#renovation-access').selectOption('services');
        await settled(page);
        assert.match(await phases.innerText(), /90 shared · 14 shared desks short/);
        await page.locator('#renovation-access').selectOption('');
        await settled(page);
        assert.match(await phases.innerText(), /Shared shortfall unknown/);
        await page.locator('#renovation-access').selectOption('admin-engineering');
        await settled(page);
        await page.locator('#renovation-open-layout').click();
        assert.match(await status(page), /Opened the sealed proposal/);
        assert.match(await page.locator('#layout option:checked').innerText(), /renovation/i);
        assert.match(await page.locator('#draft-metrics').innerText(), /142/);
        if (await page.locator('#layout-exchange').getAttribute('open') === null) {
          await page.locator('#layout-exchange > summary').click();
        }
        const layoutPending = page.waitForEvent('download');
        await page.locator('#export-layout').click();
        const layoutDownload = await layoutPending;
        const sealed = JSON.parse(await readFile(await layoutDownload.path(), 'utf8'));
        assert.equal(sealed.fingerprint, baseline.source.proposalFingerprint);
        assert.equal(sealed.objects.filter(object => object.catalogId === 'meeting-chair').length, 16);
        await page.locator('#growth').fill(String(baseline.source.scenario.growth + 1));
        assert.equal(await page.locator('#renovation-download').isVisible(), false);
        assert.match(await status(page), /Demand changed/);
        await review.click();
        await settled(page);
        const revised = await downloadEvidence(page);
        assert.notEqual(revised.source.proposalFingerprint, baseline.source.proposalFingerprint);
        assert.equal(revised.source.scenario.growth, baseline.source.scenario.growth + 1);
      }
      assert.ok(!requests.some(request => new URL(request).pathname.endsWith('/scene.bundle.js')), 'Renovation is usable without loading WebGL.');
      assert.ok(requests.every(request => request.startsWith(new URL(url).origin)));
      assert.deepEqual(errors, []);
      assert.deepEqual(await page.evaluate(keys => [keys.map(key => localStorage.getItem(key)), Object.keys(sessionStorage)], journalKeys),
        [journalKeys.map(() => 'untouched'), []]);
    } finally {
      await page.close();
    }
  }
}

module.exports = verifyRenovation;
