const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { createHash, randomInt } = require('node:crypto');
const { join } = require('node:path');
const fs = require('node:fs');
const { once } = require('node:events');
const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const port = randomInt(8700, 9000);
const mount = '/operations-automation-portfolio';
const base = `http://127.0.0.1:${port}${mount}/`;
const pages = [
  '',
  'work/',
  'smart-factory/',
  'business-intelligence/management-overview.html?review=1',
  'demos/plant-operations-hub/',
  'demos/ladder-inspection/',
  'demos/cmms-lifecycle/',
  'work/industrial-facility/',
  'enterprise/',
  'business-intelligence/',
  'demos/',
  'about/',
  'demos/digital-kanban/',
  'enterprise/executive/',
  'enterprise/ladder/',
  'enterprise/replenishment/',
  'work/workplace-planning/studio.html'
];
const brightHomeVersion = '3521ffd04ca87365';
const light = '#f7fafc';
const dark = '#101e2c';

const approvedAlloy = {cobalt:'#2256d8',graphite:'#152b42',cyan:'#00b7d4',jade:'#00a67d',lime:'#b6dd42',metal:'#a9b9c9',slate:'#486074',glacier:'#e4eef5',ceramic:'#f7fafc'};
const captureRoutes = new Set(['','work/','enterprise/','demos/plant-operations-hub/','business-intelligence/management-overview.html?review=1']);
const captures = [];
async function captureBrand(page, route, width, theme) {
  const dir = process.env.BRAND_VISUAL_OUTPUT;
  if (!dir || ![390,1440].includes(width) || !captureRoutes.has(route)) return;
  fs.mkdirSync(dir,{recursive:true});
  await page.waitForLoadState('load');
  await page.evaluate(()=>document.fonts.ready);
  const name = (route || 'home').replace(/[^a-zA-Z0-9]+/g,'-') + '-' + width + '-' + theme;
  const observed = await page.evaluate(()=>({
    bodyBackground:getComputedStyle(document.body).backgroundColor,
    bodyColor:getComputedStyle(document.body).color,
    headerBackground:getComputedStyle(document.querySelector('.site-header,.ops-header,.demo-header,.topbar')||document.body).backgroundColor
  }));
  // Wait for already-visible opening imagery to decode without modifying loading attributes,
  // scrolling the page, changing runtime markup, or forcing a different viewport.
  const visibleImages=await page.evaluate(async()=>{
    const selected=[...document.images].filter(img=>{
      const r=img.getBoundingClientRect(),s=getComputedStyle(img);
      return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth&&s.visibility!=='hidden'&&s.display!=='none';
    });
    await Promise.all(selected.map(img=>img.decode()));
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    return selected.map(img=>({src:img.getAttribute('src'),complete:img.complete,naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight}));
  });
  assert.ok(visibleImages.every(img=>img.complete&&img.naturalWidth>0&&img.naturalHeight>0),route+' decoded opening imagery');
  if(route===''||route==='enterprise/')assert.ok(visibleImages.some(img=>img.src.includes('aster-hall-r2.jpg')),route+' visible facility illustration');
  const result={route,width,theme,observed,visibleImages};
  await page.screenshot({path:join(dir,name+'.png'),animations:'disabled'});
  if(process.env.AXE_CORE_PATH){
    await page.evaluate(fs.readFileSync(process.env.AXE_CORE_PATH,'utf8'));
    result.violations=await page.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})));
  }
  captures.push(result);
  fs.writeFileSync(join(dir,'captures.json'),JSON.stringify(captures,null,2)+'\n');
  if(result.violations)assert.deepEqual(result.violations,[],route+' '+width+' '+theme+' axe');
}

// Independently check each file's cache identity, not an allowed-version list.
function assertBrandRef(href,route) {
  const url=new URL(href,base);
  const file=url.pathname.split('/').at(-1);
  const expected={'styles.css':'20261213.ac1','demo-workspace.css':'20261213.ac1','bright-home.css':brightHomeVersion}[file];
  assert.ok(expected,route+' recognized shared CSS family');
  assert.equal(url.search,'?v='+expected,route+' '+file+' exact shared CSS cache version');
}
async function verifyBrandVersions() {
  const {brandStyleRefs}=await import('./brand.mjs');
  // Compare the approved key independently with canonical LF stylesheet bytes.
  const css=fs.readFileSync(join(__dirname,'../../assets/bright-home.css'),'utf8').replace(/\r\n/g, '\n');
  assert.equal(createHash('sha256').update(css).digest('hex').slice(0,16),brightHomeVersion,'Home stylesheet content digest');
  const cases=[['styles.css','20261213.ac1','20261216.cf03'],['assets/demo-workspace.css','20261213.ac1','20261216.cf03'],['assets/bright-home.css',brightHomeVersion,'20261217.d31'],['assets/bright-home.css',brightHomeVersion,'20261219.cta1'],['assets/bright-home.css',brightHomeVersion,'20261219.placement1']];
  for(const [file,expected,wrong] of cases) for(const prefix of ['', '../','../../']) {
    const correct=prefix+file+'?v='+expected,incorrect=prefix+file+'?v='+wrong,unversioned=prefix+file;
    assertBrandRef(correct,'version oracle');
    assert.throws(()=>assertBrandRef(incorrect,'wrong version'),/exact shared CSS cache version/);
    assert.throws(()=>assertBrandRef(unversioned,'missing version'),/exact shared CSS cache version/);
    const markup='<link rel="stylesheet" href="'+correct+'">';
    for(const href of [incorrect,unversioned,correct]){
      const input='<link rel="stylesheet" href="'+href+'">';
      assert.equal(brandStyleRefs(input),markup);
      assert.equal(brandStyleRefs(brandStyleRefs(input)),markup);
    }
  }
  console.log('D5A_BRAND_VERSION_ORACLE_PASS three exact families; wrong/missing version detection; idempotent generation');
}

async function checkTheme(page, route, color) {
  // Observe completed native rendering, not DOMContentLoaded while stylesheet
  // loading or the asynchronous factory mount may still be underway.
  // Readiness is independent of expected token values; all original assertions remain.
  await page.waitForLoadState('load');
  if (await page.locator('script[src*="factory-bootstrap.js"],script[src*="factory-bootstrap"]').count() || await page.locator('.factory-session-notice').count()) {
    await page.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
  }
  // The host can mark its view ready before the next style/layout paint.
  // Observe the immediate snapshot, then cross two real rendering frames,
  // without waiting for any of the token values under test.
  const frames=await page.evaluate(async()=>{
    const sample=()=>({canvas:getComputedStyle(document.documentElement).getPropertyValue('--brand-canvas').trim(),sheets:[...document.querySelectorAll('link[rel=stylesheet]')].filter(l=>l.media!=='not all').map(l=>({href:l.href,loaded:!!l.sheet})),ready:document.readyState});
    const before=sample();
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const after=sample();return {before,after};
  });
  if(!frames.before.canvas||frames.before.canvas!==frames.after.canvas)console.log('D5A_THEME_FRAME_TRACE '+JSON.stringify({route,...frames}));
  const result = await page.evaluate(keys => ({
    alloy:Object.fromEntries(keys.map(k=>[k,getComputedStyle(document.documentElement).getPropertyValue('--alloy-'+k).trim().toLowerCase()])),
    color: getComputedStyle(document.documentElement).getPropertyValue('--brand-canvas').trim(),
    chrome: [...document.querySelectorAll('meta[name="theme-color"]')].map(node => node.content),
    styleRefs:[...document.querySelectorAll('link[rel=stylesheet]')].map(node=>node.getAttribute('href')).filter(href=>/(?:^|\/)(?:styles|demo-workspace|bright-home)\.css(?:\?|$)/.test(href)),
    fits: document.documentElement.scrollWidth <= innerWidth
  }),Object.keys(approvedAlloy));
  if (Object.keys(approvedAlloy).some(key=>result.alloy[key]!==approvedAlloy[key])) {
    console.error('CF02_THEME_RENDER_DIAGNOSTIC '+JSON.stringify(await page.evaluate(()=>({
      url:location.href,ready:document.readyState,theme:document.documentElement.dataset.theme,
      factory:document.querySelector('.factory-session-notice [role=status]')?.textContent||null,
      styles:[...document.querySelectorAll('link[rel=stylesheet]')].map(link=>({href:link.href,media:link.media,loaded:!!link.sheet}))
    }))));
  }
  assert.deepEqual(result.alloy,approvedAlloy,route+' approved tokens');
  assert.equal(result.color, color, route + ' brand canvas');
  assert.deepEqual(result.chrome, [color], route + ' initial browser chrome');
  assert.ok(result.styleRefs.length>0,route+' shared stylesheet missing');
  for(const href of result.styleRefs) assertBrandRef(href,route);
  assert.equal(result.fits, true, route + ' document overflow');
}

async function checkLayouts(browser) {
  for (const width of [320, 390, 768, 1440]) {
    for (const colorScheme of ['light', 'dark']) {
      const page = await browser.newPage({ viewport:{ width, height:900 }, colorScheme, reducedMotion:'reduce' });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      for (const route of pages) {
        await page.goto(base + route, { waitUntil:'domcontentloaded' });
        await checkTheme(page, route, colorScheme === 'dark' ? dark : light);
        if (route === 'demos/plant-operations-hub/') {
          assert.equal(await page.locator('.ops-app').evaluate(node => getComputedStyle(node).colorScheme), 'light');
        }
        await captureBrand(page,route,width,colorScheme);
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  }
}

async function checkPreference(browser, engine) {
  const page = await browser.newPage({
    viewport:{ width:390, height:844 }, colorScheme:'light', reducedMotion:'reduce'
  });
  await page.goto(base);
  await page.evaluate(()=>localStorage.setItem('portfolio-theme','dark'));
  await page.reload();
  await checkTheme(page, '', light);
  const toggle = page.locator('[data-theme-toggle]');
  await toggle.press('Enter');
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
  assert.equal(await toggle.evaluate(node => node === document.activeElement && node.matches(':focus-visible')), true);
  await checkTheme(page, '', dark);
  await toggle.press('Enter');
  await checkTheme(page, '', light);
  assert.deepEqual(await page.evaluate(() => Object.entries(localStorage)), [['portfolio-theme', 'dark']]);
  await toggle.press('Enter');
  await checkTheme(page, '', dark);
  for (const route of ['demos/plant-operations-hub/', 'demos/ladder-inspection/', 'demos/cmms-lifecycle/', 'business-intelligence/management-overview.html']) {
    await page.goto(base + route, { waitUntil:'domcontentloaded' });
    await checkTheme(page, route, light);
    assert.deepEqual(await page.evaluate(() => Object.entries(localStorage)), [['portfolio-theme', 'dark']]);
    assert.deepEqual(await page.evaluate(() => Object.entries(sessionStorage)), []);
  }

  if (engine === 'chromium') {
    await page.emulateMedia({ forcedColors:'active', reducedMotion:'reduce' });
    await page.goto(base + 'work/industrial-facility/#workbench');
    assert.equal(await page.evaluate(() => matchMedia('(forced-colors: active)').matches), true);
    assert.ok(await page.locator('.plant-intro').evaluate(node =>
      getComputedStyle(node).backgroundImage.split(',').every(layer => layer.trim() === 'none')
    ));
    const control = page.locator('[data-mode=angled]');
    await control.press('Enter');
    assert.equal(await control.getAttribute('aria-pressed'), 'true');
    assert.equal(await control.evaluate(node => node.matches(':focus-visible')), true);
  }
  await page.close();
}

async function main() {
  await verifyBrandVersions();
  const server = spawn(process.execPath, [join(__dirname, '../serve.mjs')], {
    env:{ ...process.env, PORT:String(port), BASE_PATH:mount },
    stdio:['ignore', 'pipe', 'inherit']
  });
  try {
    await Promise.race([
      once(server.stdout, 'data'),
      once(server, 'exit').then(([code]) => { throw Error('Preview exited ' + code); })
    ]);
    const engine = process.env.BROWSER_ENGINE || 'chromium';
    const options = engine === 'chromium' && process.platform === 'win32' ? { channel:'msedge' } : {};
    const browser = await playwright[engine].launch(options);
    try {
      await checkLayouts(browser);
      await checkPreference(browser, engine);
      console.log(engine + ': brand canvas, browser chrome, temporary theme override, fresh-entry system appearance and reflow passed');
    } finally {
      await browser.close();
    }
  } finally {
    server.kill();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
