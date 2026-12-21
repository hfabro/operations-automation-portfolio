import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = fileURLToPath(new URL('../', import.meta.url));
const port = process.env.TEST_PORT || '4186';
const base = process.env.SITE_URL || `http://127.0.0.1:${port}`;
let server;
if (!process.env.SITE_URL) {
  server = spawn(process.execPath, [fileURLToPath(new URL('./serve.mjs', import.meta.url))], {cwd: root, env: {...process.env, PORT: port}, stdio: ['ignore', 'pipe', 'pipe']});
  await new Promise((resolve, reject) => {server.stdout.once('data', resolve); server.once('error', reject); server.once('exit', code => reject(Error(`Preview exited ${code}`)));});
}
const browser = await chromium.launch({headless: true, ...(process.env.BROWSER_CHANNEL ? {channel: process.env.BROWSER_CHANNEL} : {})});
const caseAndDemo = [
  ['facilities-digital-operations', 'plant-operations-hub'],
  ['facilities-decision-support', 'electrical-analytics'],
  ['compliance-automation', 'ehs-control'],
  ['toolbox-talks', 'toolbox-talks'],
  ['ladder-inspection', 'ladder-inspection'],
  ['telemetry-energy', 'forklift-fleet'],
  ['digital-kanban', 'digital-kanban']
];
const conceptPaths = ['cmms-lifecycle', 'connected-operations', 'smart-factory-roadmap', 'building-operations'];
try {
  for (const width of [375, 1440]) {
    const context = await browser.newContext({viewport: {width, height: 900}, hasTouch: true});
    const page = await context.newPage();
    async function tapSurface(selector) {
      const target = typeof selector === 'string' ? page.locator(selector).first() : selector;
      await target.scrollIntoViewIfNeeded();
      const box = await target.boundingBox();
      assert.ok(box);
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    }
    await page.goto(base + '/');
    assert.equal((await page.locator('.primary-nav a').allTextContents()).join('|'), 'Work|Demos|Smart Factory|Business Intelligence|About|Resume|Contact');
    await page.getByRole('link', {name: 'Explore interactive demos'}).first().click();
    await page.waitForURL('**/demos/');
    await page.goBack();
    await page.waitForURL(base + '/');
    await tapSurface('.home-perspective h2');
    await page.waitForURL('**/approach/');
    await page.goto(base + '/');
    await tapSurface('.home-project h3');
    await page.waitForURL('**/demos/plant-operations-hub/');
    await page.goto(base + '/');
    await page.locator('.home-project .project-case').first().click();
    await page.waitForURL('**/work/facilities-digital-operations/');
    await page.goto(base + '/demos/');
    const featured=page.locator('.showcase-demo-featured .work-summary-card');
    assert.equal(await featured.first().locator('a').getAttribute('href'),'cmms-lifecycle/');
    await tapSurface(featured.first().locator('h3'));
    await page.waitForURL('**/demos/cmms-lifecycle/');
    await page.goto(base+'/demos/');
    await tapSurface(featured.filter({has:page.locator('a[href="ladder-inspection/"]')}).locator('h3'));
    await page.waitForURL('**/demos/ladder-inspection/');
    await page.goto(base + '/demos/');
    for (const name of ['More workflow examples', 'Architecture & strategy concepts', 'Supporting technical views']) {
      const disclosure = page.locator('details').filter({has: page.getByText(name, {exact: true})});
      await disclosure.locator('summary').click();
      assert.equal(await disclosure.getAttribute('open'), '');
      assert.ok(await disclosure.locator('a:visible').count() > 0);
    }
    assert.equal(await page.locator('#demo-library a[href$="/"]').count(), 16);
    await page.locator('#architecture-demos + .hub-card-grid').getByRole('link', {name:'Open planning studio'}).click();
    await page.waitForURL('**/work/workplace-planning/studio.html#workspace');
    await page.goto(base + '/work/');
    assert.equal(await page.locator('.gallery-card').count(), caseAndDemo.length);
    for (const [casePath, demoPath] of caseAndDemo) {
      const card = page.locator('.gallery-card').filter({has:page.locator('h3 a[href="' + casePath + '/"]')});
      const title = card.locator('h3 a');
      assert.equal(await title.count(), 1);
      const art = card.locator('.gallery-preview');
      const expected = base + '/work/' + casePath + '/';
      await tapSurface(await art.isVisible() ? art : card.locator('.gallery-card-content > p').last());
      await page.waitForURL(expected);
      await page.goto(base + '/work/');
      const demo = card.locator('.card-links a');
      assert.equal(await demo.getAttribute('href'), '../demos/' + demoPath + '/');
      assert.ok((await demo.innerText()).trim());
      await tapSurface(demo);
      await page.waitForURL(base + '/demos/' + demoPath + '/');
      await page.goto(base + '/work/');
    }
    await page.goto(base + '/work/');
    for (let i = 0; i < conceptPaths.length; i++) {
      const card = page.locator('.hub-card.has-card-link').nth(i);
      assert.equal(await card.locator('a').getAttribute('href'), '../demos/' + conceptPaths[i] + '/');
      await tapSurface(card.locator('h3'));
      await page.waitForURL('**/demos/' + conceptPaths[i] + '/');
      await page.goto(base + '/work/');
    }
    assert.equal(await page.locator('.hub-card.static-concept').count(), 2);
    assert.equal(await page.locator('.hub-card.static-concept a').count(), 0);
    if (width === 1440) {
      const row = page.locator('.gallery-card-lead .card-links');
      await row.scrollIntoViewIfNeeded();
      const box = await row.boundingBox();
      await page.touchscreen.tap(box.x + box.width - 4, box.y + box.height - 4);
      await page.waitForURL('**/work/facilities-digital-operations/');
    }
    await page.goto(base+'/demos/ladder-inspection/');await page.locator('[data-lq-mounted=true]').waitFor();
    assert.equal(await page.locator('[data-lq-answer]').count(),0);await page.locator('#register').click();assert.equal(await page.locator('#lq-heading').innerText(),'Inspection register and evidence');
    await page.locator('[data-lq-view=execute]').click();assert.equal(await page.locator('[data-lq-answer]').count(),0);assert.equal(await page.locator('#lq-stage').innerText(),'Resolve expected asset');
    await page.goto(base+'/demos/compliance-workflow/');
    await page.locator('[data-case=pass]').waitFor();
    const progress=page.locator('[data-progress]');assert.equal(await progress.locator('li').count(),4);assert.equal(await progress.locator('button,a,input,[tabindex]').count(),0);
    await progress.locator('li').last().click();assert.equal(await page.locator('[data-occurrence-status]').innerText(),'Not generated');
    assert.match(await progress.locator('[aria-current=step]').innerText(),/Generate\s*Current/);
    await page.goto(base + '/work/');
    await page.locator('.gallery-card .gallery-proof summary').first().click();
    assert.equal(await page.locator('.gallery-card .gallery-proof').first().getAttribute('open'), '');
    await page.locator('.gallery-card h3 a').first().click();
    assert.ok(page.url().endsWith('/work/facilities-digital-operations/'));
    await page.goto(base + '/work/');
    await page.locator('.gallery-card .card-links a').last().click();
    assert.ok(page.url().includes('/demos/'));
    await context.close();
  }
  const nojs = await browser.newContext({javaScriptEnabled: false});
  const page = await nojs.newPage();
  await page.goto(base + '/demos/');
  await page.locator('.systems-page .work-summary-card > a').first().focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/demos/cmms-lifecycle/');
  await page.goto(base + '/demos/');
  await page.getByText('More workflow examples', {exact: true}).focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.getByRole('link', {name: 'Explore system →'}).first().isVisible(), true);
  await page.getByRole('link', {name: 'Explore system →'}).first().focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/demos/plant-operations-hub/');
  await nojs.close();
  console.log('PASS: card surfaces open their links; independent controls, keyboard and no-JavaScript navigation work');
} finally { await browser.close(); if (server) server.kill(); }
