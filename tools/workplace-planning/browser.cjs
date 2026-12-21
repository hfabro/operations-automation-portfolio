const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomInt } = require('node:crypto');
const { mkdir, readFile } = require('node:fs/promises');
const { join } = require('node:path');
const { once } = require('node:events');
const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const editor = require('./editor-browser.cjs');
const exchange = require('./exchange-browser.cjs');
const verifyS1 = require('./s1-browser.cjs');
const verifyS2Plan = require('./topology-browser.cjs');
const verifyWalkthrough = require('./walkthrough-browser.cjs');
const verifyRenovation = require('./renovation-browser.cjs');

const port = randomInt(8700, 9000);
const mount = '/operations-automation-portfolio';
const base = 'http://127.0.0.1:' + port + mount + '/';
const studio = 'work/workplace-planning/studio.html';
const planStudio = studio + '?view=plan';
const story = 'work/workplace-planning/';
const engine = process.env.BROWSER_ENGINE || 'chromium';
const output = process.env.WORKPLACE_CAPTURE_DIR;
const axe = process.env.AXE_CORE_PATH || require.resolve('axe-core/axe.min.js');
const wcag = { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } };

async function audit(page) {
  const source = await readFile(axe, 'utf8');
  await page.evaluate(source);
  const errors = await page.evaluate(async o => (await window.axe.run(document, o)).violations.map(v =>
    [v.id, v.nodes.map(n => n.target)]), wcag);
  assert.deepEqual(errors, [], page.url());
}

async function fits(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow: ' + page.url());
}

function observeStartup() {
  window.workplacePerf = { shifts: [], lcp: 0 };
  if (PerformanceObserver.supportedEntryTypes.includes('layout-shift')) {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) if (!e.hadRecentInput) window.workplacePerf.shifts.push([e.startTime, e.value]);
    }).observe({ type: 'layout-shift', buffered: true });
  }
  if (PerformanceObserver.supportedEntryTypes.includes('largest-contentful-paint')) {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) window.workplacePerf.lcp = e.startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  }
}

async function journey(page) {
  const select = page.getByLabel('Layout revision');
  const zone = page.getByLabel('Zone', { exact: true });
  await select.focus();
  await select.press('End');
  await select.press('Enter');
  assert.equal(await select.inputValue(), 'expand');
  assert.match(await page.locator('#gate-table').innerText(), /61 kW estimated local load vs 54 kW/);
  await zone.selectOption('meeting-a');
  assert.match(await page.locator('#zone-detail').innerText(), /8 meeting/);
  await page.locator('#floor-plan [data-zone="engineering"] > .zone-floor').click({ position: { x: 4, y: 4 } });
  assert.equal(await zone.inputValue(), 'engineering');
  assert.match(await page.locator('#zone-detail').innerText(), /33 desks/);
  await page.getByText('All zone dimensions and access', { exact: true }).click();
  assert.ok(await page.getByRole('table', { name: 'Zone dimensions and access' }).isVisible());
  await fits(page);
  const growth = page.getByLabel('Additional shared-eligible staff');
  await growth.fill('30');
  assert.match(await page.locator('#recommendation').innerText(), /Revise the brief/);
  await growth.fill('');
  assert.match(await page.locator('#scenario-error').innerText(), /requires a whole number/);
  assert.equal(await growth.getAttribute('aria-invalid'), 'true');
  assert.equal(await page.locator('#studio-results').isVisible(), false);
  await page.getByRole('button', { name: 'Reset studio' }).press('Enter');
  assert.equal(await growth.inputValue(), '0');
  assert.equal(await growth.getAttribute('aria-invalid'), null);
  assert.equal(await select.inputValue(), 'existing');
  const loading = page.getByLabel('Shared seat loading target (%)');
  await loading.fill('100');
  assert.match(await page.locator('#recommendation').innerText(), /Investigate: Reconfigure/);
  await page.getByRole('button', { name: 'Show in floor plan: Reconfigure', exact: true }).press('Enter');
  assert.equal(await select.inputValue(), 'reconfigure');
  assert.equal(await select.evaluate(el => el === document.activeElement), true);
  const before = await page.locator('#brief-preview').textContent();
  await page.getByText('Read decision brief',{exact:true}).click();
  assert.equal(await page.locator('#brief-preview').innerText(),before);
  assert.equal(await page.locator('input[type=file],a[download],#download-brief').count(),0);
  assert.match(before, /Total planned desks: 130/);
  assert.match(before, /LARK-26-014/);
  assert.match(before, /No project authorization/);
}

async function layouts(browser) {
  const widths = process.env.WORKPLACE_FOCUSED ? [390, 1440] : [320, 390, 768, 1440];
  for (const width of widths) for (const colorScheme of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme, reducedMotion: 'reduce',
      hasTouch: width <= 390, acceptDownloads: false });
    const errors = [];
    const requests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
    page.on('request', r => requests.push(r.url()));
    await page.addInitScript(observeStartup);
    await page.goto(base + planStudio);
    await page.locator('#studio-results').waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    if (engine === 'chromium') {
      const lab = await page.evaluate(() => {
        let best = 0, total = 0, start = 0, last = -Infinity;
        for (const [time, value] of window.workplacePerf.shifts) {
          if (time - start > 5000 || time - last > 1000) { start = time; total = 0; }
          total += value; last = time; best = Math.max(best, total);
        }
        return { cls: best, lcp: Math.round(window.workplacePerf.lcp) };
      });
      assert.ok(lab.cls <= 0.1, JSON.stringify(lab));
      console.log(JSON.stringify({ width, colorScheme, ...lab }));
    }
    assert.match(await page.locator('#demand-strip').innerText(), /139/);
    assert.match(await page.locator('#recommendation').innerText(), /Investigate: Consolidate/);
    await fits(page);
    await audit(page);
    if (output && (width === 390 || width === 1440)) {
      const name = join(output, width + '-' + colorScheme);
      await page.screenshot({ path: name + '-entry.jpg', quality: 82 });
      await page.locator('#floor-plan').scrollIntoViewIfNeeded();
      await page.screenshot({ path: name + '-plan.jpg', quality: 82 });
    }
    if (width === 390 && colorScheme === 'dark') await journey(page);
    assert.ok(!requests.some(url => new URL(url).pathname.endsWith('/scene.bundle.js')), 'Explicit Plan must stay free of the 3D bundle.');
    if (width === 390 && colorScheme === 'dark') {
      await page.goto(base + planStudio);
      await editor.mobile(page, output);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(base + planStudio);
      await exchange.mobile(page, audit, output);
    } else if (width === 1440 && colorScheme === 'light') {
      await editor.journey(page, audit, output);
      await page.goto(base + planStudio);
      await exchange.journey(page, audit, output);
    } else if (!process.env.WORKPLACE_FOCUSED) {
      const webgl = await editor.activate(page, process.env.REQUIRE_WORKPLACE_GPU === '1');
      await fits(page);
      if (webgl) await page.locator('#view-plan').click();
      console.log(JSON.stringify({ width, colorScheme, webgl: webgl?.backend ?? 'Plan fallback' }));
    }
    await page.goto(base + story);
    await fits(page);
    if (width === 390 || width === 1440) await audit(page);
    assert.ok(await page.getByRole('link', { name: 'Open the planning studio' }).isVisible());
    assert.ok(requests.every(url => url.startsWith(base)), 'An application requested an external resource.');
    assert.deepEqual(errors, []);
    const storage = await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)]);
    assert.deepEqual(storage, [[], []]);
    await page.close();
  }
}

async function defaultView(browser) {
  for(const width of [390,1440]){
    const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce',hasTouch:width===390});
    const requests=[],errors=[];
    page.on('request',r=>{if(new URL(r.url()).pathname.endsWith('/scene.bundle.js')) requests.push(r.url())});
    page.on('pageerror',e=>errors.push(e.message));
    try{
      await page.goto(base+studio+'#workspace');
      await page.locator('#studio-results').waitFor();
      await page.locator('#spatial-stage').scrollIntoViewIfNeeded();
      await page.waitForFunction(()=>document.querySelector('#spatial-canvas canvas')||document.querySelector('#scene-status').textContent.startsWith('3D is unavailable'));
      const canvas=page.locator('#spatial-canvas canvas');
      if(await canvas.count()){
        await canvas.scrollIntoViewIfNeeded();
        await page.waitForFunction(()=>Number(document.querySelector('#spatial-canvas canvas')?.dataset.frames)>0);
        assert.equal(await page.locator('#view-3d').getAttribute('aria-pressed'),'true');
        assert.equal(requests.length,1);
        if(output) await page.locator('#spatial-stage').screenshot({path:join(output,'default-3d-'+width+'.png')});
        const before=Number(await canvas.getAttribute('data-frames'));
        await page.locator('[data-camera="top"]').click();
        await canvas.scrollIntoViewIfNeeded();
        await page.waitForFunction(n=>Number(document.querySelector('#spatial-canvas canvas')?.dataset.frames)>n,before);
      }else{
        assert.notEqual(process.env.REQUIRE_WORKPLACE_GPU,'1','Default requires real WebGL in this run');
        assert.equal(await page.locator('#view-plan').getAttribute('aria-pressed'),'true');
      }
      assert.match(await page.locator('#demand-strip').innerText(),/139/);
      await page.locator('#view-plan').click();
      assert.equal(await canvas.count(),0);
      assert.equal(await page.locator('#view-plan').getAttribute('aria-pressed'),'true');
      await page.locator('#spatial-stage').scrollIntoViewIfNeeded();
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      assert.equal(await canvas.count(),0);
      assert.deepEqual(await page.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]),[[],[]]);
      assert.deepEqual(errors,[]);
      console.log('DEFAULT_3D',engine,width,'workplace preference and explicit Plan verified');
    }finally{await page.close()}
  }
}
async function discovery(browser) {
  for (const colorScheme of ['light', 'dark']) {
    const opposite = colorScheme === 'light' ? 'dark' : 'light';
    const page = await browser.newPage({ colorScheme, acceptDownloads: false });
    const transfers = [];
    page.on('filechooser', () => transfers.push('filechooser'));
    page.on('download', () => transfers.push('download'));
    try {
      await page.goto(base + 'work/');
      // Seed a contrary historical preference from the harness only.
      await page.evaluate(value => localStorage.setItem('portfolio-theme', value), opposite);
      await page.locator('#additional-systems').getByRole('link', { name: 'Read the case study' }).click();
      await page.waitForURL(base + story);
      assert.equal(await page.locator('html').getAttribute('data-theme'), colorScheme);
      await page.getByRole('link', { name: 'Open the planning studio' }).press('Enter');
      await page.waitForURL(base + studio + '#workspace');
      await page.locator('#studio-app').waitFor();
      await page.goto(base + 'demos/');
      await page.getByRole('navigation', {name:'More portfolio routes'}).getByRole('link', {name:'Specialist tools', exact:true}).click();
      await page.waitForURL(base + 'demos/#architecture-demos');
      const specialist = page.getByText('Architecture & strategy concepts', {exact:true, selector:'summary'});
      await specialist.click();
      const planning = page.locator('details[open]').filter({has:specialist}).getByRole('link', {name:'Open planning studio', exact:true});
      assert.equal(await planning.evaluate(link=>link.href), base + studio + '#workspace');
      await planning.click();
      await page.waitForURL(base + studio + '#workspace');
      assert.equal(await page.locator('html').getAttribute('data-theme'), colorScheme);
      const toggle = page.locator('[data-theme-toggle]');
      assert.equal(await toggle.getAttribute('aria-label'), 'Switch to ' + opposite + ' theme');
      await toggle.press('Enter');
      assert.equal(await page.locator('html').getAttribute('data-theme'), opposite);
      assert.equal(await toggle.getAttribute('aria-label'), 'Switch to ' + colorScheme + ' theme');
      assert.equal(await toggle.evaluate(el => el === document.activeElement), true);
      assert.equal(await page.evaluate(() => localStorage.getItem('portfolio-theme')), opposite);
      await toggle.press('Enter');
      assert.equal(await page.locator('html').getAttribute('data-theme'), colorScheme);
      assert.equal(await page.evaluate(() => localStorage.getItem('portfolio-theme')), opposite);
      await toggle.press('Enter');
      assert.equal(await page.locator('html').getAttribute('data-theme'), opposite);
      await page.goto(base + story);
      assert.equal(await page.locator('html').getAttribute('data-theme'), colorScheme);
      assert.equal(await page.evaluate(() => localStorage.getItem('portfolio-theme')), opposite);
      assert.deepEqual(await page.evaluate(() => [Object.keys(localStorage).sort(), Object.keys(sessionStorage)]), [['portfolio-theme'], []]);
      assert.equal(await page.locator('input[type=file],a[download]').count(), 0);
      assert.deepEqual(transfers, []);
    } finally {
      await page.close();
    }
  }
  const plain = await browser.newPage({ javaScriptEnabled: false });
  await plain.goto(base + studio + '#workspace');
  assert.equal(await plain.locator('#studio-app').isVisible(), false);
  await plain.locator('#studio-startup a').press('Enter');
  await plain.waitForURL(base + story + '#decision');
  assert.ok(await plain.getByRole('heading', { name: 'The planning decision' }).isVisible());
  await plain.close();
}

async function main() {
  if (output) await mkdir(output, { recursive: true });
  const server = spawn(process.execPath, [join(__dirname, '../serve.mjs')], {
    env: { ...process.env, PORT: String(port), BASE_PATH: mount },
    stdio: ['ignore', 'pipe', 'inherit']
  });
  try {
    await Promise.race([once(server.stdout, 'data'), once(server, 'exit').then(([code]) => {
      throw Error('Preview exited ' + code);
    })]);
    const config = engine !== 'chromium' ? {} : process.platform === 'win32' ? { channel: 'msedge' }
      : { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
    const browser = await playwright[engine].launch(config);
    try {
      await verifyS2Plan(browser, base + planStudio, audit, process.env.REQUIRE_WORKPLACE_GPU === '1');
      await verifyWalkthrough(browser, base + planStudio, audit, process.env.REQUIRE_WORKPLACE_GPU === '1');
      await verifyRenovation(browser, base + planStudio, audit, output);
      await layouts(browser);
      await defaultView(browser);
      await discovery(browser);
      await editor.fallback(browser, base + planStudio);
      await verifyS1(browser, base + planStudio, output, process.env.REQUIRE_WORKPLACE_GPU === '1', audit);
      console.log(engine + ' ' + browser.version() + ': responsive, accessible, interactive and read-only evidence checks passed.');
    } finally {
      await browser.close();
    }
  } finally {
    server.kill();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
