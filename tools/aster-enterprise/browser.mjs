import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { selectBrowser } from '../browser-engine.mjs';
import { catalog } from './catalog.mjs';

const require = createRequire(import.meta.url);
const selected = selectBrowser(require(process.env.PLAYWRIGHT_MODULE || 'playwright'));
const axe = await readFile(process.env.AXE_CORE_PATH || require.resolve('axe-core/axe.min.js'), 'utf8');
const mount = '/operations-automation-portfolio';
const port = randomInt(9100, 9400);
const base = `http://127.0.0.1:${port}${mount}/`;
const enterprise = base + 'enterprise/';
const keys = ['maintenance','purchasing','work'].map(id => catalog.journals.find(entry => entry.id === id).key);
const capture = process.env.ASTER_E1_CAPTURE_DIR;

async function audit(page) {
  await page.evaluate(axe);
  const violations = await page.evaluate(async () => (await window.axe.run(document, {
    runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},
  })).violations.map(item => [item.id, item.nodes.map(node => node.target)]));
  assert.deepEqual(violations, [], 'Enterprise automated accessibility');
}

async function ledger(page) {
  return page.evaluate(ids => ids.map(key => sessionStorage.getItem(key)), keys);
}

async function outputFile(page, trigger) {
  const [download] = await Promise.all([page.waitForEvent('download'), trigger.click()]);
  return [download.suggestedFilename(), JSON.parse(await readFile(await download.path(), 'utf8'))];
}

async function verifyReadOnlyEntry(browser) {
  const context = await browser.newContext({ viewport:{width:390,height:850}, hasTouch:true, acceptDownloads:true });
  const page = await context.newPage();
  for (const path of ['', 'work/', 'demos/']) {
    await page.goto(base + path);
    await page.getByRole('link', { name:/Aster Works enterprise/i }).tap();
    await page.waitForURL(enterprise);
    assert.deepEqual(await ledger(page), [null, null, null]);
  }
  const expected = ['sample-maintenance', 'sample-purchasing', 'sample-work'];
  await page.evaluate(({ids,values}) => ids.forEach((key, index) => sessionStorage.setItem(key, values[index])),
    {ids:keys,values:expected});
  await page.reload();
  // The maintained reference projection remains available to the test harness,
  // but is no longer offered as a visitor file-transfer action.
  assert.equal(await page.getByRole('link', {name:'Download the reference catalog (JSON)'}).count(),0);
  assert.equal(await page.locator('a[download],a[href$="catalog-v1.json"],input[type="file"]').count(),0);
  assert.ok(await page.getByRole('link',{name:'Inspect source records and methods'}).isVisible());
  const response = await page.request.get(enterprise+'catalog-v1.json');
  assert.equal(response.status(),200);
  assert.deepEqual(await response.json(),catalog);
  assert.deepEqual(await ledger(page),expected);
  assert.equal(await page.evaluate(() => localStorage.length),0);
  const review=page.getByRole('link', { name:'Review a completed example', exact:true });
  assert.equal(await review.evaluate(e=>e.href),base+catalog.workflow.review.url);
  await review.tap();
  await page.waitForFunction(()=>history.state?.factoryRoute==='management'&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
  assert.equal(page.url(),base+'business-intelligence/management-overview.html#management-review-guide');
  assert.equal(await page.locator('#management-review-guide').getAttribute('open'),'');assert.equal(await page.locator('#management-review-guide').isVisible(),true);
  assert.match(await page.locator('#management-review-scope').innerText(), /guided snapshot SYN-MANAGEMENT-1/i);
  assert.deepEqual(await ledger(page), expected);
  await context.close();

  const plain = await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:850},reducedMotion:'reduce'});
  const native = await plain.newPage();
  await native.goto(enterprise);
  await native.getByRole('link',{name:'Explore the sites',exact:true}).press('Enter');
  await native.waitForURL(enterprise+'#sites');
  await native.getByRole('link',{name:/Larkspur Campus.*Open the planning studio/i}).press('Enter');
  await native.waitForURL(base + catalog.sites[1].link.url);
  await plain.close();
}

async function verifyRendering(browser) {
  const all = [];
  for (const colorScheme of ['light','dark']) {
    const context = await browser.newContext({colorScheme,reducedMotion:'reduce'});
    await context.addInitScript(() => {
      window.e1Policy = [];
      addEventListener('securitypolicyviolation', event => window.e1Policy.push(event.violatedDirective));
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    for (const width of [320,390,768,1440]) {
      const requests = [];
      const track = request => requests.push(request.url());
      page.on('request',track);
      await page.setViewportSize({width,height:940});
      const response = await page.goto(enterprise);
      page.off('request',track);
      assert.equal(response.status(),200);
      assert.equal(await page.getByRole('heading',{name:'Aster Works',level:1}).count(), 1);
      assert.equal(await page.locator('.enterprise-sites a').count(),3);
      assert.equal(await page.locator('.enterprise-roles a').count(),6);
      assert.ok(await page.locator('.enterprise-visual img').evaluate(image => image.naturalWidth > 0));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),width);
      assert.ok(await page.getByRole('link',{name:'Run the Lakeside workflow',exact:true}).isVisible());
      assert.equal(await page.locator('html').getAttribute('data-theme'),colorScheme);
      assert.deepEqual(await page.evaluate(() => window.e1Policy), []);
      assert.ok(requests.every(url=>url.startsWith(base) && !/scene\.bundle|catalog-v1|business-intelligence\//.test(url)),requests.join('\n'));
      if (width === 320 || width === 1440) await audit(page);
      if (capture && (width === 390 || width === 1440)) {
        await page.screenshot({path:resolve(capture,`e1-${colorScheme}-${width}.jpg`),quality:84});
        await page.locator('#workflow-title').scrollIntoViewIfNeeded();
        await page.screenshot({path:resolve(capture,`e1-workflow-${colorScheme}-${width}.jpg`),quality:84});
      }
      all.push(`${width} ${colorScheme}`);
    }
    assert.deepEqual(errors,[]);
    await context.close();
  }
  return all;
}

async function verifyLakeside(browser) {
  const context = await browser.newContext({viewport:{width:1440,height:940},acceptDownloads:true});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(enterprise+'#workflow');
  await page.getByRole('link',{name:'Start at the pump condition',exact:true}).press('Enter');
  await page.waitForURL(base + catalog.workflow.start.url);
  assert.deepEqual(await ledger(page),[null,null,null]);
  assert.match(await page.locator('#condition-summary').innerText(),/2 episodes/);
  await page.locator('#release-maintenance').click();
  await page.selectOption('#machine-role','Maintenance planner');
  await page.locator('#stage-maintenance').click();
  assert.match(await page.locator('#maintenance-bridge').innerText(),/CODE-002/);
  await page.getByRole('link',{name:'Open purchasing workflow'}).click();
  await page.waitForURL('**/connected-journey.html');
  await page.selectOption('#journey-role','Purchasing approver');
  await page.locator('#journey-approve').click();
  await page.selectOption('#journey-role','AP');
  await page.locator('#journey-invoice-quantity').fill('1');
  await page.locator('#journey-import').click();
  assert.match(await page.locator('#journey-document-detail').innerText(),/Held/);
  assert.equal(await page.locator('#journey-post').isDisabled(),true);

  await page.selectOption('#journey-role','Receiving');
  await page.locator('#acceptance-quantity').fill('1');
  await page.locator('#journey-receive').click();
  assert.match(await page.locator('#journey-document-detail').innerText(),/Ready/);
  for (const [role,action] of [['AP','post'],['Payment approver','authorize'],['Treasury','pay']]) {
    await page.selectOption('#journey-role',role);
    await page.locator('#journey-'+action).click();
  }
  assert.match(await page.locator('#journey-document-detail').innerText(),/Paid/);
  await page.locator('.bi-story-start').click();
  await page.waitForURL('**/business-report.html?source=current&measure=paid');
  await page.locator('#report-evidence button').click();
  assert.match(await page.locator('#report-lineage').innerText(), /REQ-COND-PUMP-04/);
  const model=await page.evaluate(()=>BusinessReport.compile(Journey.restore(sessionStorage.getItem('portfolio-phase2-connected-v1'))));
  assert.equal(await page.locator('#report-evidence tr').count(),model.costRows.length);
  assert.equal(await page.locator('#download-bi-model,#download-bi-evidence,#report-checkpoint,input[type=file],a[download]').count(),0);
  assert.equal(model.costRows.reduce((sum,row)=>sum+row.paid,0),125000);
  const beforeWork = await ledger(page);
  await page.locator('.bi-story-continue').click();
  await page.waitForURL('**/work-execution.html');
  assert.deepEqual(await ledger(page),beforeWork);
  await page.locator('#record-work').click();
  await page.selectOption('#work-role','Maintenance verifier');
  await page.locator('#accept-work').click();
  assert.match(await page.locator('#work-gates').innerText(),/Verified complete/);
  const completed = await ledger(page);
  await page.locator('.bi-story-continue').click();
  await page.waitForURL(base+catalog.workflow.steps[4].url);
  assert.match(await page.locator('#management-status').innerText(),/My saved journals/);
  const summary = page.locator('#management-work-summary > div').filter({
    has:page.getByText('Verified work · current context',{exact:true}),
  });
  assert.equal(await summary.locator('strong').innerText(),'1');
  await page.goto(enterprise);
  await page.reload();
  assert.deepEqual(await ledger(page),completed);
  await page.getByRole('link',{name:'Review a completed example',exact:true}).click();
  await page.waitForURL(base+catalog.workflow.review.url);
  assert.match(await page.locator('#management-review-scope').innerText(),/guided snapshot SYN-MANAGEMENT-1/i);
  assert.deepEqual(await ledger(page),completed);
  await page.goto(enterprise);
  const facilityLaunch = page.getByRole('link',{name:/Manufacturing hall.*Trace facility utilities/i});
  await facilityLaunch.click();
  await page.waitForURL(base+catalog.sites[0].link.url);
  assert.deepEqual(await ledger(page),completed);
  assert.deepEqual(errors,[]);
  await context.close();
  return {paidCents:125000, verifiedCurrent:1, journalPreserved:true};
}

if (capture) await mkdir(capture,{recursive:true});
const server = spawn(process.execPath,[fileURLToPath(new URL('../serve.mjs',import.meta.url))],{
  env:{...process.env,PORT:String(port),BASE_PATH:mount},
});
let browser;
try {
  const start = await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Preview exited');})]);
  assert.match(start[0].toString(), /Local preview/);
  browser = await selected.type.launch(selected.options);
  const layouts = await verifyRendering(browser);
  await verifyReadOnlyEntry(browser);
  const lakeside = selected.name === 'chromium' ? await verifyLakeside(browser) : 'Native journey replay in the compatibility job';
  console.log(JSON.stringify({engine:selected.name,layouts,lakeside}));
} finally {
  await browser?.close();
  server.kill();
}
