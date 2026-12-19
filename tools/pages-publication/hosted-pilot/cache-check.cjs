// Test-only browser cache simulation. The live Pages origin is never contacted.
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { join } = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const [stage, rollback] = process.argv.slice(2);
assert.ok(stage && rollback, 'supply verified staged and rollback package directories');
const mount = '/operations-automation-portfolio/';
const overview = mount + 'enterprise/';
const view = mount + 'scripts/factory-views/overview.js';
const pilot = mount + 'enterprise/production-pilot/';
const title = 'Try production planning at Aster Works';
const children = [];
async function start(root) {
  const child = spawn(process.execPath, [join(__dirname, '../serve.mjs'), root],
    {stdio: ['ignore', 'pipe', 'inherit']});
  children.push(child);
  const [line] = await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(([code]) => { throw Error('Artifact server exited: ' + code); }),
  ]);
  return new URL(line.toString().trim()).origin;
}

(async () => {
  let proxy, browser;
  try {
    const origins = { stage: await start(stage), rollback: await start(rollback) };
    let selected = 'stage';
    const overviewRequests = [];
    proxy = createServer(async (req, res) => {
      const path = req.url;
      try {
        assert.ok(req.method === 'GET' && path.startsWith(mount));
        const src = new URL(path, origins[selected]);
        assert.equal(src.origin, origins[selected]);
        const response = await fetch(src, {redirect: 'manual'});
        const headers = Object.fromEntries(response.headers);
        delete headers['content-encoding'];
        delete headers['content-length'];
        if (src.pathname === view) {
          headers['cache-control'] = 'private, max-age=600';
          overviewRequests.push({package: selected, status: response.status});
        }
        res.writeHead(response.status, headers).end(Buffer.from(await response.arrayBuffer()));
      } catch {
        res.writeHead(502).end();
      }
    });
    await new Promise((resolve, reject) => {
      proxy.once('error', reject);
      proxy.listen(0, '127.0.0.1', resolve);
    });
    const base = 'http://127.0.0.1:' + proxy.address().port;
    browser = await chromium.launch(process.env.CHROMIUM_PATH ?
      {executablePath: process.env.CHROMIUM_PATH} : {});
    const freshCtx = await browser.newContext({viewport: {width: 390, height: 844}});
    const page = await freshCtx.newPage();
    const link = p => p.getByRole('link', { name: title, exact: true });
    const mountOverview = async p => {
      await p.goto('about:blank');
      assert.equal((await p.goto(base + overview)).status(), 200);
      await p.waitForFunction(() => history.state?.factoryRoute === 'overview' &&
        document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
    };
    await mountOverview(page);
    assert.equal(await link(page).count(), 1);
    assert.deepEqual(overviewRequests, [{package: 'stage', status: 200}]);
    await mountOverview(page);
    assert.equal(await link(page).count(), 1);
    assert.equal(overviewRequests.length, 1, 'warm same-release overview should come from cache');
    const responses = [];
    page.on('response', response => {
      if (new URL(response.url()).pathname.startsWith(pilot)) responses.push(response);
    });
    await link(page).focus();
    await page.keyboard.press('Enter');
    await page.waitForURL(base + pilot);
    await page.locator('#pilot').waitFor();
    for (const name of ['pilot.mjs', 'model.mjs']) {
      const response = responses.find(r => new URL(r.url()).pathname === pilot + name);
      assert.equal(response?.status(), 200, name);
      assert.match((await response.allHeaders())['content-type'], /^(?:text|application)\/javascript\b/);
    }
    assert.equal(await page.evaluate(() => history.state?.factoryRoute), undefined);
    await freshCtx.close();

    // Warm the prior overview with a nominated TTL, then switch packages at the same test origin.
    // The unchanged URL can retain stale module bytes even though the new unenhanced shell arrives.
    selected = 'rollback';
    const staleCtx = await browser.newContext();
    const stale = await staleCtx.newPage();
    await mountOverview(stale);
    assert.equal(await link(stale).count(), 0);
    assert.deepEqual(overviewRequests.at(-1), {package: 'rollback', status: 200});
    const beforeSwitch = overviewRequests.length;
    selected = 'stage';
    await mountOverview(stale);
    assert.equal(await link(stale).count(), 0, 'model should reproduce promotion with older cached overview');
    assert.equal(overviewRequests.length, beforeSwitch, 'no module request while simulated TTL is fresh');
    const cdp = await staleCtx.newCDPSession(stale);
    await cdp.send('Network.clearBrowserCache');
    await mountOverview(stale);
    assert.equal(await link(stale).count(), 1);
    assert.deepEqual(overviewRequests.at(-1), {package: 'stage', status: 200});
    assert.equal(overviewRequests.length, beforeSwitch + 1);
    await staleCtx.close();

    const noScript = await browser.newContext({javaScriptEnabled: false});
    const ns = await noScript.newPage();
    await ns.goto(base + overview);
    await link(ns).click();
    await ns.waitForURL(base + pilot);
    await ns.getByRole('heading', {name:'Can this order finish in one shift?', exact:true}).waitFor();
    assert.equal(await ns.locator('#pilot').isVisible(), false);
    assert.match(await ns.locator('noscript').innerText(), /minute 135.*minute 315/);
    await ns.getByRole('link', {name:'Back to Aster Works', exact:true}).click();
    await ns.waitForURL(base + overview);
    await noScript.close();

    console.log(JSON.stringify({origin: 'loopback-only proof, not live Pages', engine: browser.version(),
      simulatedOverviewCacheSeconds: 600, overviewRequests, freshMounted: 'pass',
      warmSameRelease: 'pass', stalePriorRelease: 'entry absent until cache cleared',
      refreshedMounted: 'pass', moduleMime: 'JavaScript on test server', noScriptEntryAndReturn: 'pass'}, null, 2));
  } finally {
    await browser?.close();
    proxy?.close();
    for (const child of children) child.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
