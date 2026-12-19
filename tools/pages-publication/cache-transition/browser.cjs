// Test-only browser cache simulation. The live Pages origin is never contacted.
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { join } = require('node:path');
const { readFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const [successor, control, rollback] = process.argv.slice(2);
assert.ok(successor && control && rollback, 'supply verified successor, original staged control and rollback packages');
const mount = '/operations-automation-portfolio/';
const overview = mount + 'enterprise/';
const view = mount + 'scripts/factory-views/overview.js';
const boot = mount + 'scripts/factory-bootstrap.js';
const pilot = mount + 'enterprise/production-pilot/';
const title = 'Try production planning at Aster Works';
const children = [];
const version = data => createHash('sha256').update(data).digest('hex').slice(0,16);
function urls(dir) {
  const html = readFileSync(join(dir, 'site/enterprise/index.html'), 'utf8');
  const bootstrap = readFileSync(join(dir, 'site/scripts/factory-bootstrap.js'), 'utf8');
  const bootRef = html.match(/factory-bootstrap\.js(\?v=[0-9a-f]{16})/)?.[1];
  assert.equal(bootRef, '?v=' + version(bootstrap), 'HTML must load exact bootstrap bytes');
  const overviewRef = bootstrap.match(/import\('\.\/factory-views\/overview\.js([^']*)'\)/)?.[1];
  assert.notEqual(overviewRef, undefined);
  const overview = readFileSync(join(dir, 'site/scripts/factory-views/overview.js'));
  if (overviewRef) assert.equal(overviewRef, '?v=' + version(overview), 'module query must name exact view bytes');
  return [boot + bootRef, view + overviewRef];
}
const oldURLs = urls(rollback), badURLs = urls(control), fixedURLs = urls(successor);
assert.deepEqual(badURLs, oldURLs, 'original stage is the unchanged-URL failure control');
assert.notEqual(fixedURLs[0], oldURLs[0]);
assert.notEqual(fixedURLs[1], oldURLs[1]);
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
    const origins = { successor: await start(successor), control: await start(control), rollback: await start(rollback) };
    let selected = 'successor';
    const moduleRequests = [];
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
        if (src.pathname === view || src.pathname === boot) {
          headers['cache-control'] = 'private, max-age=600';
          moduleRequests.push({package: selected, path: src.pathname + src.search, status: response.status});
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
    const link = p => p.getByRole('link', { name: title, exact: true });
    const mounted = async (p, route) => p.waitForFunction(route => history.state?.factoryRoute === route &&
      document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'), route);
    const navigate = async (p, path = overview, route = 'overview') => {
      // A new document, not reload, retains a normally fresh browser HTTP cache.
      await p.goto('about:blank');
      assert.equal((await p.goto(base + path)).status(), 200);
      await mounted(p, route);
    };
    const networkSince = (offset, pkg, paths) => assert.deepEqual(moduleRequests.slice(offset),
      paths.map(path => ({package: pkg, path, status: 200})));
    const openPilot = async p => {
      const matches = link(p);
      assert.equal(await matches.count(), 1);
      await matches.focus();
      await p.keyboard.press('Enter');
      await p.waitForURL(base + pilot);
      await p.locator('#pilot').waitFor();
      assert.equal(await p.evaluate(() => history.state?.factoryRoute), undefined);
    };

    const freshCtx = await browser.newContext({viewport: {width: 390, height: 844}});
    const fresh = await freshCtx.newPage();
    await navigate(fresh);
    networkSince(0, 'successor', fixedURLs);
    assert.equal(await link(fresh).count(), 1);
    await navigate(fresh);
    assert.equal(await link(fresh).count(), 1);
    networkSince(2, 'successor', []);
    await openPilot(fresh);
    await freshCtx.close();

    selected = 'rollback';
    const controlCtx = await browser.newContext();
    const bad = await controlCtx.newPage();
    let at = moduleRequests.length;
    await navigate(bad);
    networkSince(at, 'rollback', oldURLs);
    selected = 'control';
    at = moduleRequests.length;
    await navigate(bad);
    assert.equal(await link(bad).count(), 0, 'original stage loses entry to the warm release modules');
    networkSince(at, 'control', []);
    await controlCtx.close();

    selected = 'rollback';
    const ctx = await browser.newContext({viewport: {width: 390, height: 844}});
    const page = await ctx.newPage();
    at = moduleRequests.length;
    await navigate(page);
    assert.equal(await link(page).count(), 0);
    networkSince(at, 'rollback', oldURLs);
    selected = 'successor';
    at = moduleRequests.length;
    await navigate(page);
    networkSince(at, 'successor', fixedURLs);
    await openPilot(page);

    // Start from another factory document. Its mounted overview shares the new module identities.
    at = moduleRequests.length;
    await navigate(page, overview + 'executive/', 'executive');
    await page.getByRole('link', {name:'Aster Works', exact:true}).click();
    await mounted(page, 'overview');
    await page.waitForURL(base + overview);
    assert.equal(await link(page).count(), 1);
    networkSince(at, 'successor', []);
    await openPilot(page);

    selected = 'rollback';
    at = moduleRequests.length;
    await navigate(page);
    assert.equal(await link(page).count(), 0);
    networkSince(at, 'rollback', []);
    assert.equal((await fetch(base + pilot)).status, 404);
    await ctx.close();
    selected = 'successor';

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

    console.log(JSON.stringify({origin: 'loopback only; not live Pages', engine: browser.version(),
      assumptions: 'HTML no-store; both bootstrap and overview private max-age=600, full query in cache key',
      oldURLs, fixedURLs, moduleRequests, freshMounted: 'pass', warmSameRelease: 'pass',
      originalStageFailureControl: 'link absent after mounting with both old modules cached',
      warmPromotion: 'pass; new URLs fetched, one functional entry', adjacentMountedEntry: 'pass',
      warmRollback: 'pass; old modules reused, entry absent and pilot 404', noScriptEntryAndReturn: 'pass'}, null, 2));
  } finally {
    await browser?.close();
    proxy?.close();
    for (const child of children) child.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
