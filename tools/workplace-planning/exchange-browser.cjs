const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');
const { activate } = require('./editor-browser.cjs');

const id = (page, key) => page.locator('#' + key);
const text = (page, key) => id(page, key).textContent();
const opt = page => id(page, 'layout');
const drafts = page => opt(page).locator('optgroup[label="Unsaved session drafts"] option');
const desk = (page, key) => page.locator('#floor-plan [data-desk="' + key + '"]');
const points = [[36.15, 7], [37.5, 7], [24, 8.5], [25.35, 8.5], [26.7, 8.5], [28.05, 8.5]];

async function download(page, control) {
  const receipt = page.waitForEvent('download');
  await control.click();
  const file = await receipt;
  return { name: file.suggestedFilename(), bytes: await readFile(await file.path()) };
}

function upload(page, bytes, name = 'larkspur-alternative.json') {
  return id(page, 'import-file').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(bytes) });
}

async function exchange(page) {
  if (!(await id(page, 'import-layout').isVisible())) await page.locator('#layout-exchange > summary').click();
}

async function open(page) {
  await exchange(page);
  await id(page, 'import-layout').press('Enter');
  assert.equal(await id(page, 'import-file').evaluate(node => node === document.activeElement), true);
}

async function review(page, bytes, name) {
  const start = Date.now();
  await upload(page, bytes, name);
  await page.waitForFunction(() => {
    const status = document.getElementById('import-status').textContent;
    return status && status !== 'Reading and validating the local file.';
  }, undefined, { timeout: 8000 });
  assert.equal(await id(page, 'import-review-title').isVisible(), true, await text(page, 'import-status'));
  return Date.now() - start;
}

async function error(page, pattern) {
  await page.waitForFunction(pattern => new RegExp(pattern, 'i').test(document.getElementById('import-status').textContent), pattern);
  assert.equal(await id(page, 'confirm-import').isDisabled(), true);
  assert.equal(await id(page, 'import-review').isVisible(), false);
}

function ordered(value) {
  if (Array.isArray(value)) return value.map(ordered);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, ordered(value[key])]));
}

function fingerprint(data) {
  const payload = { ...data };
  delete payload.fingerprint;
  payload.objects = [...payload.objects].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  return createHash('sha256').update(JSON.stringify(ordered(payload)), 'utf8').digest('hex');
}

function externallyEdit(original, mutate) {
  const { fingerprint, ...template } = JSON.parse(original);
  template.parentFingerprint = fingerprint;
  mutate(template);
  return Buffer.from(JSON.stringify(template, null, 2));
}

async function journey(page, audit, output) {
  const url = page.url();
  const requests = [];
  page.on('request', request => requests.push(request.url()));
  await opt(page).selectOption('reconfigure');
  await exchange(page);
  const exported = await download(page, id(page, 'export-layout'));
  const baseline = JSON.parse(exported.bytes);
  assert.equal(baseline.objects.length, 136);
  assert.equal(baseline.parentFingerprint, null);
  assert.equal(fingerprint(baseline), baseline.fingerprint);
  assert.match(exported.name, /^larkspur-reconfigure-[a-f0-9]+\.json$/);
  await id(page, 'duplicate-layout').click();
  assert.match(await opt(page).inputValue(), /^draft-/);
  assert.deepEqual((await download(page, id(page, 'export-layout'))).bytes, exported.bytes,
    'A transient session copy of an untouched built-in must export the same portable revision');
  page.once('dialog', dialog => dialog.accept());
  await id(page, 'discard-layout').click();
  assert.equal(await drafts(page).count(), 0);

  const schema = JSON.parse((await download(page, page.getByRole('link', { name: 'Download JSON schema' }))).bytes);
  assert.equal(schema.properties.schemaVersion.const, 'workplace-layout/1');
  assert.equal(schema.additionalProperties, false);
  const sample = await download(page, page.getByRole('link', { name: 'Download six-desk example' }));
  assert.equal(JSON.parse(sample.bytes).objects.length, 142);
  assert.equal(fingerprint(JSON.parse(sample.bytes)), JSON.parse(sample.bytes).fingerprint);

  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => {
      window.copiedWorkplaceInstructions = value;
    } } });
  });
  await page.locator('#assistant-guide > summary').click();
  await id(page, 'copy-assistant-instructions').press('Enter');
  const instruction = await page.evaluate(() => window.copiedWorkplaceInstructions);
  assert.equal(instruction, await id(page, 'assistant-instructions').inputValue());
  assert.match(instruction, /parentFingerprint/);

  const modified = externallyEdit(exported.bytes, data => {
    data.proposal = { title: 'Six externally placed desks', notes: 'A fictional planning alternative.' };
    points.forEach(([x, y], index) => data.objects.push({
      id: 'added-desk-' + (index + 1), catalogId: 'generic-desk', spaceId: 'studio', x, y, rotation: 0
    }));
  });
  await id(page, 'growth').fill('10');
  await open(page);
  assert.equal(await id(page, 'confirm-import').isDisabled(), true);

  await upload(page, Buffer.from('{"objects":[],"objects":[]}'));
  await error(page, 'Duplicate JSON member');
  await upload(page, Buffer.from([0xc0, 0xaf]));
  await error(page, 'valid UTF-8');
  await upload(page, Buffer.alloc(256 * 1024 + 1, 0x20));
  await error(page, 'exceeds 256 KiB');
  await upload(page, externallyEdit(exported.bytes, data => { data.lockedContext.width += 1; }));
  await error(page, 'lockedContext.width');
  await upload(page, externallyEdit(exported.bytes, data => {
    data.objects.push({ ...data.objects[0], id: 'malformed-placement' });
  }));
  await error(page, 'overlaps');
  await upload(page, externallyEdit(exported.bytes, data => { data.proposal.notes = '<script>bad</script>'; }));
  await error(page, 'plain single-line');

  await page.evaluate(() => {
    const read = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = function() {
      if (!this.name.startsWith('slow')) return read.call(this);
      return new Promise(resolve => {
        window.releaseWorkplaceFile = () => resolve(read.call(this));
      });
    };
  });
  await upload(page, Buffer.from('nothing'), 'slow-first.json');
  await page.waitForFunction(() => !!window.releaseWorkplaceFile);
  const beforeOffline = requests.length;
  // Playwright WebKit's offline switch also disables local File I/O in its process.
  // Block actual HTTP(S) requests while leaving File reads available on that engine.
  const webkit = page.context().browser().browserType().name() === 'webkit';
  const allNetwork = /^https?:\/\//;
  const deny = route => route.abort();
  if (webkit) await page.route(allNetwork, deny);
  else await page.context().setOffline(true);
  const validationMs = await review(page, modified);
  await page.evaluate(() => { window.releaseWorkplaceFile(); delete window.releaseWorkplaceFile; });
  assert.equal(await text(page, 'import-review-title'), 'Six externally placed desks');
  assert.match(await text(page, 'import-status'), /Validated “larkspur-alternative\.json”/);
  assert.equal(await text(page, 'import-file-label'), 'Replace the reviewed layout file');
  assert.equal(await id(page, 'import-review-title').evaluate(node => node === document.activeElement), true);
  assert.match(await text(page, 'import-lineage'), /session parent verified/);
  assert.match(await text(page, 'import-metrics'), /Shared short \(target 96\)126/);
  assert.match(await text(page, 'import-changes-summary'), /6 added/);
  assert.equal(await id(page, 'import-before').locator('[data-desk]').count(), 136);
  assert.equal(await id(page, 'import-after').locator('[data-desk]').count(), 142);
  assert.equal(await id(page, 'import-after').locator('.changed-desk').count(), 6);
  assert.equal(await id(page, 'growth').inputValue(), '10');
  assert.equal(await opt(page).inputValue(), 'reconfigure');
  assert.equal(await drafts(page).count(), 0);
  await page.keyboard.press('Escape');
  await id(page, 'import-dialog').waitFor({ state: 'hidden' });
  assert.equal(await id(page, 'import-layout').evaluate(node => node === document.activeElement), true);

  await open(page);
  await upload(page, modified, 'slow-cancel.json');
  await page.waitForFunction(() => !!window.releaseWorkplaceFile);
  await id(page, 'cancel-import').press('Enter');
  await page.evaluate(() => { window.releaseWorkplaceFile(); delete window.releaseWorkplaceFile; });
  await open(page);
  await page.waitForFunction(() => document.getElementById('import-status').textContent === '');
  assert.equal(await id(page, 'confirm-import').isDisabled(), true);
  await review(page, modified);
  await id(page, 'import-planning').check();
  assert.match(await text(page, 'import-metrics'), /Shared short \(target 89\)50/);
  assert.equal(await id(page, 'growth').inputValue(), '10', 'Planned adoption applies only on confirmation');
  await audit(page);
  if (output) {
    await id(page, 'import-review-title').focus();
    await page.screenshot({ path: join(output, 'exchange-review-desktop.jpg'), quality: 85 });
  }
  await id(page, 'confirm-import').press('Enter');
  assert.equal(await id(page, 'growth').inputValue(), '0');
  assert.equal(await opt(page).evaluate(node => node === document.activeElement), true);
  const imported = await opt(page).inputValue();
  assert.match(imported, /^draft-/);
  assert.match(await text(page, 'draft-metrics'), /136 → 142[\s\S]*84 → 90[\s\S]*5 → 0/);
  assert.match(await text(page, 'gate-table'), /Draft load unverified/);
  assert.match(await text(page, 'cash-flow'), /Draft cost is unresolved/);
  assert.match(await text(page, 'observed-summary'), /275 occupied of 360 available/);
  assert.match(await text(page, 'recommendation'), /Investigate: Consolidate/);
  assert.match(await text(page, 'recommendation'), /Recommendation for built-in options/);
  assert.match(await text(page, 'brief-preview'), /DECISION FOR BUILT-IN OPTIONS/);
  assert.equal(await id(page, 'draft-cost-scope').isVisible(), true);
  assert.match(await page.locator('[data-option="expand"]').innerText(), /61 kW estimated local load vs 54 kW/);
  assert.equal(await desk(page, 'added-desk-1').getAttribute('data-x'), '36.15');
  const reexport = await download(page, id(page, 'export-layout'));
  const confirmed = JSON.parse(reexport.bytes);
  assert.equal(confirmed.fingerprint, fingerprint(confirmed));
  assert.equal(confirmed.parentFingerprint, baseline.fingerprint);
  assert.equal(confirmed.objects.length, 142);
  assert.equal(requests.length, beforeOffline, 'Local preview, confirmation and export must work offline without making requests');
  if (webkit) await page.unroute(allNetwork, deny);
  else await page.context().setOffline(false);

  await id(page, 'desk-object').selectOption('added-desk-1');
  const webgl = await activate(page, process.env.REQUIRE_WORKPLACE_GPU === '1');
  if (webgl) {
    await page.waitForFunction(() => document.querySelector('#spatial-canvas canvas')?.dataset.deskCenter === '16.15,-8');
    assert.equal(await page.locator('#spatial-canvas canvas').getAttribute('data-desk-x-axis'), '1,0');
  }

  await id(page, 'add-desk').click();
  await exchange(page);
  await id(page, 'import-layout').click();
  assert.equal(await id(page, 'import-dialog').isVisible(), false);
  assert.match(await text(page, 'exchange-status'), /Apply or cancel/);
  await id(page, 'export-layout').click();
  assert.match(await text(page, 'exchange-status'), /Apply or cancel/);
  await id(page, 'desk-x').fill('29400');
  await id(page, 'desk-y').fill('8500');
  await id(page, 'apply-desk').press('Enter');
  assert.equal(await desk(page, 'added-desk-7').getAttribute('data-x'), '29.4');
  assert.equal(await desk(page, 'added-desk-1').getAttribute('data-x'), '36.15');
  assert.match(await text(page, 'draft-metrics'), /136 → 143/);
  const revised = await download(page, id(page, 'export-layout'));
  const child = JSON.parse(revised.bytes);
  assert.equal(child.parentFingerprint, confirmed.fingerprint);
  assert.equal(child.fingerprint, fingerprint(child));
  assert.equal(child.objects.length, 143);

  // Reopening the original revision must not erase edits to its current session copy.
  await open(page);
  await review(page, reexport.bytes);
  await id(page, 'confirm-import').click();
  assert.notEqual(await opt(page).inputValue(), imported);
  assert.match(await text(page, 'draft-metrics'), /136 → 142/);
  await opt(page).selectOption(imported);
  assert.match(await text(page, 'draft-metrics'), /136 → 143/);

  await page.goto(url);
  assert.equal(await drafts(page).count(), 0);
  await id(page, 'growth').fill('10');
  await open(page);
  await review(page, revised.bytes);
  assert.match(await text(page, 'import-lineage'), /parent unavailable in this session/);
  await id(page, 'confirm-import').click();
  assert.equal(await id(page, 'growth').inputValue(), '10', 'Confirmation must keep active inputs by default');
  assert.match(await text(page, 'draft-metrics'), /136 → 143/);
  assert.equal(await desk(page, 'added-desk-7').getAttribute('data-x'), '29.4');
  const recoveredId = await opt(page).inputValue();
  await id(page, 'growth').fill('0');
  assert.deepEqual((await download(page, id(page, 'export-layout'))).bytes, revised.bytes);

  for (let i = 1; i < 12; i++) await id(page, 'duplicate-layout').click();
  assert.equal(await drafts(page).count(), 12);
  await open(page);
  await review(page, sample.bytes);
  assert.equal(await id(page, 'confirm-import').isDisabled(), true);
  assert.match(await text(page, 'import-status'), /All 12 draft slots/);
  await review(page, revised.bytes);
  assert.equal(await id(page, 'confirm-import').isEnabled(), true);
  await id(page, 'confirm-import').click();
  assert.equal(await opt(page).inputValue(), recoveredId);
  assert.equal(await drafts(page).count(), 12);
  assert.match(await text(page, 'exchange-status'), /existing session copy/);
  const storage = await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)]);
  assert.deepEqual(storage, [[], []]);
  console.log(JSON.stringify({ portableFileBytes: revised.bytes.length, localPreviewMs: validationMs, networkGate: webkit ? 'HTTP blocked' : 'browser offline',
    portableRevision: confirmed.fingerprint, reopenedCount: 143, importedWebGL: !!webgl }));
}

async function mobile(page, audit, output) {
  await page.getByRole('navigation', { name: 'Planning studio sections' }).getByRole('link', { name: 'Layout exchange' }).tap();
  await page.waitForURL(url => url.pathname.endsWith('/studio.html') && url.hash === '#layout-exchange');
  assert.equal(new URL(page.url()).hash, '#layout-exchange');
  assert.equal(await id(page, 'import-layout').isVisible(), true);
  const example = await download(page, page.getByRole('link', { name: 'Download six-desk example' }));
  await open(page);
  await review(page, example.bytes);
  assert.match(await text(page, 'import-review-title'), /Six shared desks/);
  assert.ok(await id(page, 'import-dialog').evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth + 1));
  await audit(page);
  if (output) await page.screenshot({ path: join(output, 'exchange-review-mobile.jpg'), quality: 85 });
  await page.setViewportSize({ width: 320, height: 800 });
  assert.ok(await id(page, 'import-dialog').evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth + 1));
  await id(page, 'confirm-import').click();
  assert.match(await text(page, 'draft-metrics'), /136 → 142/);
  assert.equal(await desk(page, 'example-desk-1').getAttribute('data-x'), '36.15');
  await page.setViewportSize({ width: 390, height: 900 });
}

module.exports = { journey, mobile };
