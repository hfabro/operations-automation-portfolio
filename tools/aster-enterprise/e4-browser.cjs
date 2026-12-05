const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { randomInt } = require('node:crypto');
const { mkdir, readFile } = require('node:fs/promises');
const { join } = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engine = process.env.BROWSER_ENGINE || 'chromium';
const output = process.env.E4_CAPTURE_DIR;
const port = randomInt(9150, 9300);
const mount = '/operations-automation-portfolio';
const root = 'http://127.0.0.1:' + port + mount + '/';

async function review(browser) {
  for (const width of [1440, 768, 390, 320]) {
    const page = await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce',acceptDownloads:true});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(root+'enterprise/');
    if (width === 768) await page.locator('[data-theme-toggle]').click();
    const started = Date.now();
    await page.getByRole('link',{name:'Open executive evidence review'}).click();
    await page.locator('#exec-app').waitFor({timeout:8000}).catch(error => {
      throw new Error(errors.join('; ') || error.message);
    });
    assert.match(await page.locator('#mode-label').innerText(), /Guided/);
    assert.match(await page.locator('#coverage').innerText(), /6 \/ 6/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    console.log(engine+' '+width+'px navigation to rendered evidence '+(Date.now()-started)+' ms');
    if (output) await page.screenshot({path:join(output,engine+'-'+width+'.png')});
    await page.locator('#role').selectOption('finance');
    assert.ok(await page.locator('#queue a').count() > 0);
    await page.getByText('Financial control · Lakeside',{exact:true}).click();
    assert.match(await page.locator('#financial').innerText(), /\$1,250\.00/);
    await page.getByText('Maintenance, safety and inventory',{exact:true}).click();
    assert.match(await page.locator('#operations').innerText(), /\$480\.00/);
    assert.match(await page.locator('#operations').innerText(), /\$48\.00/);
    await page.locator('#select-cases').check();
    assert.match(await page.locator('#basket').innerText(), /\$528\.00/);
    await page.evaluate(await readFile(process.env.AXE_CORE_PATH || require.resolve('axe-core/axe.min.js'),'utf8'));
    assert.deepEqual(await page.evaluate(async () => (await axe.run(document,{runOnly:{type:'tag',values:
      ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(row=>[row.id,row.nodes.map(node=>node.target)])),[]);
    const before = await page.evaluate(() => {
      sessionStorage.setItem('portfolio-aster-ladder-v1','invalid-native-checkpoint');
      sessionStorage.setItem('e4-isolation','sentinel');
      return JSON.stringify(sessionStorage);
    });
    await page.locator('#capture').click();
    await page.getByRole('heading',{name:'Captured session evidence'}).waitFor();
    assert.match(await page.locator('#coverage').innerText(), /0 \/ 6/);
    assert.match(await page.locator('#basket').innerText(), /Unavailable/);
    const pending = page.waitForEvent('download');
    await page.locator('#download').click();
    const download = await pending;
    const pack = JSON.parse(await readFile(await download.path(),'utf8'));
    assert.deepEqual([pack.mode,pack.settlement.paid],['current',null]);
    assert.doesNotMatch(JSON.stringify(pack), /invalid-native-checkpoint|sentinel/);
    assert.equal(await page.evaluate(() => JSON.stringify(sessionStorage)),before);
    await page.locator('#guided').click();
    await page.getByRole('heading',{name:'Guided evidence'}).waitFor();
    assert.deepEqual(errors,[]);
    await page.close();
  }
}

(async () => {
  if (output) await mkdir(output,{recursive:true});
  const server = spawn(process.execPath,[join(__dirname,'../serve.mjs')],{
    env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']
  });
  let browser;
  try {
    await once(server.stdout,'data');
    browser = await pw[engine].launch(engine==='chromium'&&process.platform==='win32'?{channel:'msedge'}:{});
    await review(browser);
    console.log(engine+': E4 discovery, guided basis, responsive review, axe, download and capture isolation passed.');
  } finally { await browser?.close(); server.kill(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
