const assert = require('node:assert/strict');
const {mountScopedFixture}=require('../guided-experience/cf02-scoped-fixture.cjs');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { randomInt } = require('node:crypto');
const { mkdir, readFile } = require('node:fs/promises');
const { join } = require('node:path');
const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const axePath = process.env.AXE_CORE_PATH || require.resolve('axe-core/axe.min.js');
const output = process.env.E3_CAPTURE_DIR;
const engine = process.env.BROWSER_ENGINE || 'chromium';
const port = randomInt(9150, 9400);
const mount = '/operations-automation-portfolio';
const root = 'http://127.0.0.1:' + port + mount + '/';
const url = root + 'enterprise/ladder/';
const journalKey = 'portfolio-aster-ladder-v1';
const protectedKeys = ['portfolio-aster-hall-service-v1', 'portfolio-phase2-machines-v1',
  'portfolio-phase2-connected-v1', 'portfolio-phase2-work-v1'];

async function audit(page) {
  await page.evaluate(await readFile(axePath, 'utf8'));
  const violations = await page.evaluate(async () => (await window.axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }
  })).violations.map(item => [item.id, item.nodes.map(node => node.target)]));
  assert.deepEqual(violations, []);
}

const saved = page => page.evaluate(key => window.__cf02ScopedFixture?window.__cf02ScopedFixture.read():sessionStorage.getItem(key), journalKey);
const visibleDialog = page => page.getByRole('dialog').waitFor();
const status = page => page.locator('#case-status').innerText();
const role = (page, name) => page.getByLabel('Acting role').selectOption(name);

async function preview(page, name, owner) {
  await role(page, owner);
  await page.getByRole('button', { name, exact: true }).press('Enter');
  await visibleDialog(page);
}
async function confirm(page, revision) {
  await visibleDialog(page);
  await page.getByRole('button', { name: 'Confirm', exact: true }).press('Enter');
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  if (revision !== undefined) assert.match(await status(page), new RegExp('revision ' + revision + '\\.'));
}

async function layouts(browser) {
  for (const colorScheme of ['light', 'dark']) {
    const context = await browser.newContext({ colorScheme, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const resources = [];
    page.on('request', request => resources.push(request.url()));
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 950 });
      assert.equal((await page.goto(url)).status(), 200);
      await page.getByRole('heading', { name: 'Record the inspection' }).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.equal(await saved(page), null);
      if (width === 390 || width === 1440) {
        await audit(page);
        if (output) await page.screenshot({ path: join(output, width + '-' + colorScheme + '-entry.png') });
      }
    }
    assert.ok(resources.every(resource => resource.startsWith(root)));
    await context.close();
  }
}

async function journey(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 900 }, hasTouch: true,
    reducedMotion: 'reduce', acceptDownloads: false });
  const errors = [], transfers = [];
  page.on('pageerror', error => errors.push(error.message));for(const event of ['filechooser','download'])page.on(event,()=>transfers.push(event));
  await page.goto(root + 'enterprise/#sites');
  if(!(await page.locator('#site-evidence').evaluate(el=>el.open)))await page.locator('#site-evidence > summary').tap();
  await page.getByRole('link', { name: 'Review the ladder corrective-action case' }).tap();
  await page.waitForURL(url);
  assert.equal(await saved(page), null);
  await page.goto(root + 'demos/ladder-inspection/');
  await page.getByRole('link', { name: 'Explore the separate Aster Works ladder corrective-action case' }).tap();
  await page.waitForURL(url);
  assert.equal(await saved(page), null);
  await page.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
  await mountScopedFixture(page,root,url,'ladder',journalKey);
  await page.evaluate(keys => keys.forEach(key => sessionStorage.setItem(key, 'untouched')), protectedKeys);

  await page.getByRole('button', { name: 'Preview inspection' }).tap();
  assert.match(await status(page), /Choose the Inspector/);
  await role(page, 'Inspector');
  await page.getByRole('button', { name: 'Preview inspection' }).tap();
  assert.match(await status(page), /six supported responses/);
  await page.getByRole('button', { name: 'Load fictional finding' }).tap();
  await preview(page, 'Preview inspection', 'Inspector');
  assert.match(await page.getByRole('dialog').innerText(), /ASTER-LAD-01-202611-R1[\s\S]+Out of service/);
  assert.equal(await saved(page), null);
  await audit(page);
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  assert.equal(await saved(page), null);
  await preview(page, 'Preview inspection', 'Inspector');
  await confirm(page, 1);

  await role(page, 'Technician');
  await page.getByRole('button', { name: 'Preview disposition' }).tap();
  assert.match(await status(page), /Choose the Safety reviewer/);
  assert.match(await page.locator('#case-metrics').innerText(), /Critical responses \/ occurrences\s+2 \/ 1/);
  await page.getByLabel('Disposition decision').selectOption('replace');
  await preview(page, 'Preview disposition', 'Safety reviewer');
  await confirm(page, 2);

  const beforeStage = await saved(page);
  await preview(page, 'Preview work scope', 'Facilities planner');
  await page.evaluate(()=>window.__cf02ScopedFixture.failWrite(true));
  await page.getByRole('button', { name: 'Confirm', exact: true }).tap();
  assert.match(await page.locator('#review-error').innerText(), /failed write/);
  assert.equal(await saved(page), beforeStage);
  await page.evaluate(()=>window.__cf02ScopedFixture.failWrite(false));
  await confirm(page, 3);
  await preview(page, 'Preview work record', 'Technician');
  await confirm(page, 4);
  assert.equal(await page.getByRole('button', { name: 'Preview verification' }).count(), 0);
  await preview(page, 'Preview return', 'Independent verifier');
  await confirm(page, 5);
  assert.match(await page.locator('#work-evidence').innerText(), /Version 1 · Returned/);
  assert.match(await page.locator('#case-metrics').innerText(), /Pending verification/);
  await preview(page, 'Preview work record', 'Technician');
  await confirm(page, 6);
  await preview(page, 'Preview verification', 'Independent verifier');
  await confirm(page, 7);

  const model=await import('../../enterprise/ladder/ladder-case.js'),checkpoint=await saved(page);await page.getByText('Inspect confirmed case report',{exact:true}).press('Enter');const report=JSON.parse(await page.locator('#case-report').innerText());assert.deepEqual(report,model.report(model.journal.restore(checkpoint)));assert.equal(await saved(page),checkpoint);assert.equal(await page.locator('#download-report,#download-checkpoint,#checkpoint-file,input[type=file],a[download]').count(),0);
  assert.deepEqual([report.measures.expected, report.measures.performed, report.measures.passed, report.measures.criticalResponses,
    report.measures.openCases, report.measures.verifiedCases, report.measures.originalRetired,
    report.measures.replacementAvailable, report.measures.financialAmount], [1, 1, 0, 2, 0, 1, 1, 1, null]);
  assert.deepEqual(report.work.map(item => item.status), ['Returned', 'Verified']);
  await page.evaluate(()=>window.__cf02ScopedFixture.remount());
  assert.match(await page.locator('#work-evidence').innerText(), /Version 1 · Returned[\s\S]+Version 2 · Verified/);
  await audit(page);
  if (output) {
    await page.locator('#evidence').evaluate(section => section.scrollIntoView({ block: 'start' }));
    await page.screenshot({ path: join(output, '390-final-evidence.png') });
  }

  const damaged='{"format":"wrong","state":{}}';assert.throws(()=>model.journal.restore(damaged));
  await page.getByRole('button', { name: 'Reset this case' }).tap();
  await page.getByRole('button', { name: 'Cancel', exact: true }).tap();
  assert.equal(await saved(page),checkpoint);
  await page.getByRole('button', { name: 'Reset this case' }).tap();await confirm(page);assert.equal(await saved(page),null);
  // Harness-only source fixtures exercise unavailable and exact replay, not visitor intake.
  await page.evaluate(raw=>window.__cf02ScopedFixture.replace(raw),damaged);await page.getByRole('heading',{name:'Review saved case'}).waitFor();
  assert.match(await page.locator('#case-metrics').innerText(),/Unavailable/);assert.equal(await page.locator('[data-command]').count(),0);await page.getByText('Inspect confirmed case report',{exact:true}).press('Enter');assert.match(await page.locator('#case-report').innerText(),/unavailable/);assert.equal(await saved(page),damaged);
  await page.getByRole('button',{name:'Reset this case'}).tap();await page.getByRole('button',{name:'Cancel',exact:true}).tap();assert.equal(await saved(page),damaged);
  await page.getByRole('button',{name:'Reset this case'}).tap();await confirm(page);assert.equal(await saved(page),null);
  await page.evaluate(raw=>window.__cf02ScopedFixture.replace(raw),checkpoint);await page.getByText('Inspect confirmed case report',{exact:true}).press('Enter');assert.deepEqual(JSON.parse(await page.locator('#case-report').innerText()),report);assert.equal(await saved(page),checkpoint);
  assert.equal(await page.locator('#download-report,#download-checkpoint,#checkpoint-file,input[type=file],a[download]').count(),0);assert.deepEqual(transfers,[]);await audit(page);
  assert.deepEqual(await page.evaluate(keys => keys.map(key => sessionStorage.getItem(key)), protectedKeys),
    protectedKeys.map(() => 'untouched'));
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  if (output) await mkdir(output, { recursive: true });
  const server = spawn(process.execPath, [join(__dirname, '../serve.mjs')], {
    env: { ...process.env, PORT: String(port), BASE_PATH: mount }, stdio: ['ignore', 'pipe', 'inherit']
  });
  let browser;
  try {
    await once(server.stdout, 'data');
    browser = await playwright[engine].launch(engine === 'chromium' && process.platform === 'win32' ? { channel: 'msedge' } : {});
    await layouts(browser);
    await journey(browser);
    console.log(engine + ': E3a launch, independent return and rework, read-only report, axe, reflow and scoped reset passed.');
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
