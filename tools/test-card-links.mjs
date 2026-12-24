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
    const menu=page.locator('[data-nav-toggle]');
    if(await menu.isVisible()) await menu.click();
    await page.getByRole('navigation', {name:'Primary navigation'}).getByRole('link', {name:'Demos',exact:true}).click();
    await page.waitForURL('**/demos/');
    await page.goBack();
    await page.waitForURL(base + '/');
    await page.getByText('Explore business intelligence and operating methods',{exact:true}).click();
    await tapSurface('#method-title');
    await page.waitForURL('**/approach/');
    await page.goto(base + '/');
    const demoPanel=page.locator('details.tour-evidence').filter({has:page.getByText('Try the working demos',{exact:true})});if(!(await demoPanel.evaluate(el=>el.open)))await demoPanel.locator(':scope > summary').click();
    const picks=page.locator('.fold.picks');if(!(await picks.evaluate(el=>el.open)))await picks.locator(':scope > summary').click();
    await tapSurface(page.locator('#manufacturing-platform').getByRole('link',{name:'Plant Operations Hub',exact:true}));
    await page.waitForURL('**/demos/plant-operations-hub/');
    await page.goto(base + '/');
    await page.getByText('Explore selected professional work',{exact:true}).click();
    await tapSurface(page.locator('#selected-work h3 > a[href="work/facilities-digital-operations/"]'));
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
    const library=page.locator('#featured-work article[data-work-kind],#more-case-studies article[data-work-kind]');
    assert.equal(await library.count(), caseAndDemo.length);
    for (const [casePath, demoPath] of caseAndDemo) {
      const caseHref='../work/' + casePath + '/', demoHref='../demos/' + demoPath + '/';
      const card=library.filter({has:page.locator('h3 a[href="' + caseHref + '"]')});
      const title=card.locator('h3 a');
      assert.equal(await title.count(),1,casePath);
      await tapSurface(title);
      await page.waitForURL(base + '/work/' + casePath + '/');
      await page.goto(base + '/work/');
      const demo=card.locator('a[href="' + demoHref + '"]');
      assert.equal(await demo.count(),1,demoPath);
      assert.ok((await demo.innerText()).trim());
      await tapSurface(demo);
      await page.waitForURL(base + '/demos/' + demoPath + '/');
      await page.goto(base + '/work/');
    }
    const systems=page.locator('#additional-systems article');
    for(const concept of conceptPaths){
      const demo=systems.locator('a[href="../demos/'+concept+'/"]');
      assert.equal(await demo.count(),1,concept);
      await tapSurface(demo);
      await page.waitForURL(base + '/demos/' + concept + '/');
      await page.goto(base + '/work/');
    }
    for(const name of ['Contractor Service Intake','Condition-to-Action Workflow']){
      const card=systems.filter({has:page.getByRole('heading',{name,exact:true})});
      assert.equal(await card.count(),1,name);
      const target=name==="Contractor Service Intake"?"contractor-intake":"condition-to-action"; const demo=card.locator(`a[href="../demos/${target}/"]`); assert.equal(await demo.count(),1,name); await tapSurface(demo); await page.waitForURL(base+"/demos/"+target+"/"); await page.goto(base+"/work/");
    }
    const lead=page.locator('#featured-work article').first();
    assert.equal(await page.locator('#featured-work article').count(),3);
    await tapSurface(lead.locator('h3 > a'));
    await page.waitForURL(base + '/work/facilities-digital-operations/');
    await page.goto(base + '/work/');
    await tapSurface(lead.locator('a[href="../demos/plant-operations-hub/"]'));
    await page.waitForURL(base + '/demos/plant-operations-hub/');
    await page.goto(base+'/demos/ladder-inspection/');await page.locator('[data-lq-mounted=true]').waitFor();
    assert.equal(await page.locator('[data-lq-answer]').count(),0);await page.locator('#register').click();assert.equal(await page.locator('#lq-heading').innerText(),'Inspection register and evidence');
    await page.locator('[data-lq-view=execute]').click();assert.equal(await page.locator('[data-lq-answer]').count(),0);assert.equal(await page.locator('#lq-stage').innerText(),'Resolve expected asset');
    await page.goto(base+'/demos/compliance-workflow/');
    await page.locator('[data-case=pass]').waitFor();
    const progress=page.locator('[data-progress]');assert.equal(await progress.locator('li').count(),4);assert.equal(await progress.locator('button,a,input,[tabindex]').count(),0);
    await progress.locator('li').last().click();assert.equal(await page.locator('[data-occurrence-status]').innerText(),'Not generated');
    assert.match(await progress.locator('[aria-current=step]').innerText(),/Generate\s*Current/);
    await page.goto(base + '/work/');
    const evidence=page.locator('#more-case-studies .gallery-proof').first();
    await tapSurface(evidence.locator('summary'));
    assert.equal(await evidence.getAttribute('open'),'');
    assert.equal(page.url(),base + '/work/');
    const evidenceCase=evidence.locator('xpath=ancestor::article').locator('h3 a');
    const caseHref=await evidenceCase.getAttribute('href');
    await tapSurface(evidenceCase);
    await page.waitForURL(new URL(caseHref,base + '/work/').href);
    await context.close();
  }
  const nojs = await browser.newContext({javaScriptEnabled: false});
  const page = await nojs.newPage();
  await page.goto(base + '/demos/');
  await page.locator('.systems-page .work-summary-card > a').first().focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/demos/cmms-lifecycle/');
  await page.goto(base + '/demos/');
  await page.getByText('Supporting technical views', {exact: true}).focus();
  await page.keyboard.press('Enter');
  const directory=page.getByRole('link', {name: 'Operations task directory',exact:true});
  assert.equal(await directory.isVisible(), true);
  await directory.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/demos/plant-operations-hub/');
  await nojs.close();
  console.log('PASS: card surfaces open their links; independent controls, keyboard and no-JavaScript navigation work');
} finally { await browser.close(); if (server) server.kill(); }
