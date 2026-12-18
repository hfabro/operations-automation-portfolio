'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const [engine, baseRoot, testRoot, output] = process.argv.slice(2);
assert.ok(['chromium', 'firefox', 'webkit'].includes(engine) && output,
  'Usage: node guided-d35.cjs ENGINE BASELINE_ROOT CANDIDATE_ROOT OUTPUT_DIR');
const playwrightPath = process.env.PLAYWRIGHT_MODULE || 'playwright';
assert.equal(require(playwrightPath + '/package.json').version, '1.62.1');
const { [engine]: browserType } = require(playwrightPath);
const mount = '/operations-automation-portfolio/';
const machine = 'business-intelligence/machine-intelligence.html';
const selectors = {
  methods: 'a.home-perspective.showcase-heading[href="approach/"]',
  condition: '.home-bi-path a[href="' + machine + '"]',
  demo: '.home-feature figcaption a[href="' + machine + '"]',
  journals: '.home-bi-context a[href*="source=current"]'
};
const cases = [[320,'methods'], [390,'methods'], [720,'condition'], [768,'condition'],
  [720,'journals'], [720,'demo']];
const mime = {'.html':'text/html','.css':'text/css','.js':'text/javascript',
  '.mjs':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png',
  '.jpg':'image/jpeg','.woff2':'font/woff2','.json':'application/json'};
fs.mkdirSync(output, { recursive:true });
const report = path.join(output, 'evidence.jsonl');
fs.writeFileSync(report, '');
function log(record) {
  fs.appendFileSync(report, JSON.stringify(record) + '\n');
}

async function serve(root) {
  const realRoot = fs.realpathSync(root);
  const server = http.createServer((req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (!['GET','HEAD'].includes(req.method) || !url.pathname.startsWith(mount)) {
        return res.writeHead(404).end();
      }
      const rel = decodeURIComponent(url.pathname.slice(mount.length));
      if (rel.split('/').some(part => part.startsWith('.')) || rel.includes('\\')) {
        return res.writeHead(404).end();
      }
      let target = path.resolve(realRoot, rel);
      if (target !== realRoot && !target.startsWith(realRoot + path.sep)) return res.writeHead(404).end();
      if (fs.statSync(target).isDirectory()) target = path.join(target, 'index.html');
      const canonical = fs.realpathSync(target);
      if (!canonical.startsWith(realRoot + path.sep)) return res.writeHead(404).end();
      const type = mime[path.extname(canonical)];
      if (!type) return res.writeHead(404).end();
      res.writeHead(200, {'Content-Type':type,'Cache-Control':'no-store'}).end(
        req.method === 'HEAD' ? null : fs.readFileSync(canonical));
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return {server, home:'http://127.0.0.1:' + server.address().port + mount};
}

async function withPage(browser, host, width, js, run) {
  const context = await browser.newContext({viewport:{width,height:844},
    javaScriptEnabled:js, reducedMotion:'reduce', serviceWorkers:'block'});
  try {
    // Only public checkout bytes served on this runner participate.
    await context.route('**/*', route => route.request().url().startsWith(host.home) ?
      route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.name));
    const response = await page.goto(host.home, {waitUntil:'load'});
    assert.equal(response.status(),200);
    const expectedStyle=host.label==='baseline'?'assets/home.css?v=20261217.d31b':
      'assets/home.css?v=20261218.ux06-focus2';
    assert.equal(await page.locator('link[rel=stylesheet][href="' + expectedStyle + '"]').count(),1);
    assert.equal(await page.evaluate(href => [...document.styleSheets].some(sheet =>
      sheet.href?.endsWith(href) && sheet.cssRules.length > 0), expectedStyle),true);
    return await run(page, errors);
  } finally {
    await context.close();
  }
}

async function keyboard(browser, host, width, js, key) {
  await withPage(browser, host, width, js, async (page, errors) => {
    const link = page.locator(selectors[key]);
    assert.equal(await link.count(),1);
    const href = await link.getAttribute('href');
    let hit = false;
    const trail = [];
    for (let i=0; i<120; i++) {
      await page.keyboard.press('Shift+Tab');
      const active = await link.evaluate(el => {
        const a = el.ownerDocument.activeElement;
        return {match: a === el, tag:a.tagName, href:a.getAttribute('href'),
          id:a.id, label:a.textContent.trim().replace(/\s+/g,' ').slice(0,72)};
      });
      if (active.match) { hit=true; break; }
      const identity=JSON.stringify(active);
      if (trail.includes(identity) && active.tag === 'BODY') break;
      trail.push(identity);
    }
    log({kind:'traversal', variant:host.label, width, js, target:key, reached:hit,
      keypresses:trail.length+1});
    assert.ok(hit, 'Native traversal did not reach ' + key);
    // Wait two frames for native scroll layout, without injecting focus or scroll.
    const geometry = await link.evaluate(async el => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const s = getComputedStyle(el);
      let visible=0,total=0;
      for (const r of el.getClientRects()) {
        for (const x of [.1,.3,.5,.7,.9]) for (const y of [.1,.3,.5,.7,.9]) {
          const top = document.elementFromPoint(r.left+r.width*x,r.top+r.height*y);
          total++; if (top && el.contains(top)) visible++;
        }
      }
      return {visible,total,focus:el.matches(':focus-visible'),outline:s.outlineStyle,
        outlineWidth:parseFloat(s.outlineWidth),margin:s.scrollMarginBlockStart,
        overflow:document.documentElement.scrollWidth>innerWidth};
    });
    log({kind:'focus', variant:host.label, width, js, target:key, ...geometry});
    assert.ok(geometry.focus && geometry.outline !== 'none' && geometry.outlineWidth > 0);
    assert.equal(geometry.overflow,false);
    assert.ok(geometry.total>0 && geometry.visible>0);
    if (host.label==='candidate') assert.equal(geometry.visible,geometry.total);
    if (width===390 && key==='methods' && js) {
      try {
        await page.screenshot({path:path.join(output, host.label+'-methods-390.png'),timeout:3500});
      } catch {
        log({kind:'capture-unavailable', variant:host.label, width, target:key});
      }
    }
    const target = new URL(href, host.home).href;
    assert.ok(target.startsWith(host.home));
    await Promise.all([page.waitForURL(target,{waitUntil:'domcontentloaded'}),page.keyboard.press('Enter')]);
    assert.equal(page.url(),target);
    assert.deepEqual(errors,[]);
    log({kind:'activation', variant:host.label, width, js, target:key, entered:true});
  });
}
async function fragment(browser, host, width, js) {
  await withPage(browser, host, width, js, async (page, errors) => {
    const index = page.locator('.home-index a[href="#operating-model"]');
    if (!await index.isVisible()) await page.locator('.home-index summary').click();
    await Promise.all([page.waitForURL(host.home+'#operating-model'),index.click()]);
    const screen = await page.locator('#operating-model').evaluate(async el => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const r=el.getBoundingClientRect();
      const atSection=document.elementFromPoint(innerWidth/2,Math.max(0,r.top)+6);
      return {unobstructed:!!atSection && el.contains(atSection),
        overflow:document.documentElement.scrollWidth>innerWidth};
    });
    await page.goBack();
    assert.equal(page.url(),host.home);
    assert.equal(screen.unobstructed,true);
    assert.equal(screen.overflow,false);
    assert.deepEqual(errors,[]);
    log({kind:'fragment-back',variant:host.label,width,js,...screen,passed:true});
  });
}
async function scope(browser, baseline, candidate, width) {
  const snapshot = host => withPage(browser,host,width,false,page =>
    page.locator('main a').evaluateAll(links => links.map(el => ({
      label:(el.firstElementChild?.textContent || el.textContent).trim(),
      href:el.getAttribute('href'),margin:getComputedStyle(el).scrollMarginBlockStart
    }))));
  const [before,after] = await Promise.all([snapshot(baseline),snapshot(candidate)]);
  assert.equal(before.length,57);
  assert.equal(after.length,before.length);
  const changed=[];
  before.forEach((a,i) => {
    const b=after[i];
    assert.equal(a.href,b.href);
    assert.equal(a.label,b.label);
    if (a.margin!==b.margin) changed.push({label:b.label, before:a.margin,after:b.margin});
  });
  log({kind:'scope',width,links:before.length,changed});
  assert.deepEqual(changed.map(r=>r.label),width<=900?['Review a condition','Methods']:[]);
  assert.ok(changed.every(r=>r.after==='128px'));
}
(async () => {
  const browser=await browserType.launch();
  const baseline={label:'baseline',...await serve(baseRoot)};
  const candidate={label:'candidate',...await serve(testRoot)};
  const failures=[];
  async function attempt(label, run) {
    try { await run(); }
    catch(error) { failures.push(label); log({kind:'failure',case:label,error:error.name});
      console.error(label, error.message.replace(/http:\/\/127\.0\.0\.1:\d+/g,'[loopback]')); }
  }
  try {
    log({kind:'engine',engine,version:browser.version(),platform:process.platform,playwright:'1.62.1'});
    for (const width of [320,390,720,768,900,901,1440])
      await attempt('scope '+width,()=>scope(browser,baseline,candidate,width));
    for (const h of [baseline,candidate]) for (const js of [true,false]) {
      for (const [width,key] of cases)
        await attempt(h.label+' '+width+' '+js+' '+key,()=>keyboard(browser,h,width,js,key));
      for (const width of [320,390,720,768])
        await attempt(h.label+' '+width+' '+js+' fragment',()=>fragment(browser,h,width,js));
    }
    log({kind:'summary',engine,passed:47-failures.length,total:47,failures});
    assert.deepEqual(failures,[]);
    console.log(engine+' 47/47 cases passed; baseline partial visibility is retained separately.');
  } finally {
    baseline.server.close();candidate.server.close();await browser.close();
  }
})().catch(error=>{console.error(error.name+': '+error.message);process.exitCode=1;});
