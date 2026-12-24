const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomInt } = require('node:crypto');
const { join } = require('node:path');
const { readFile } = require('node:fs/promises');
const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const mount = '/operations-automation-portfolio';
const port = randomInt(4900, 5400);
const base = 'http://127.0.0.1:' + port + mount;
const capital = '/work/repair-or-replace/';
const continuity = '/work/facility-utility-tracing/review.html';
const paths = [capital, continuity];

async function models() {
  const { compare, costComponents } = await import('../work/repair-or-replace/capital-model.js');
  for (const [rate, tie] of [[100,96],[250,42],[500,24]]) {
    assert.equal(compare(tie, rate).delta, 0);
    for (let h = 1; h <= 120; h += 1) assert.equal(compare(h, rate).delta - compare(h - 1, rate).delta, 5 * rate);
  }
  assert.deepEqual(costComponents(42,250), { repair: [15000,30000,52500], replacement: [80000,10000,7500] });
  assert.equal(compare(42,500).delta, 45000);
  assert.throws(() => compare(Infinity,250), RangeError);
  assert.throws(() => compare(42,251), RangeError);

}
async function screen(page) {
  if (!process.env.AXE_CORE_PATH) return;
  await page.evaluate(await readFile(process.env.AXE_CORE_PATH, 'utf8'));
  assert.deepEqual(await page.evaluate(async () => (await axe.run(document,{
    runOnly: {type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}
  })).violations.map(v => [v.id,v.nodes.map(n => n.target)])), []);
}
async function verify(page, width, capture) {
  const errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => requests.push(request.url()));
  for (const path of paths) {
    await page.goto(base+'/work/?maturity=architecture');
    if(path===capital){
      await page.locator('#additional-systems a[href="..'+capital+'"]').click();
      assert.equal(page.url(),base+capital);
    }else{
      // Selected Work retains its professional evidence entry; Demos opens the safe management exercise.
      assert.equal(await page.locator('#additional-systems a[href="../work/facility-utility-tracing/"]').count(),1);
    }
    await page.goto(base+'/demos/');
    const section=page.locator('#architecture-demos');
    if(!(await section.evaluate(element=>element.parentElement.open))) await section.click();
    const destination=path===capital?capital+'#workbench':continuity;
    await page.locator('a[href="..'+destination+'"]').click();
    await page.waitForURL(base+destination);
    await page.locator(path===capital?'#decision-controls':'.workspace').waitFor();
    const saved=await page.evaluate(()=>Object.entries(sessionStorage));
    if(path===capital){
      assert.equal(await page.locator('#repair').textContent(),'$97,500');
      await page.locator('#rate').selectOption('500');
      assert.match(await page.locator('#decision').textContent(),/\$45,000/);
      assert.equal(await page.locator('#cost-components tr').count(),3);
    }else{
      assert.equal(await page.locator('h1').innerText(),'Service continuity review');
      assert.match(await page.locator('#scope').innerText(),/Incomplete/);
      await page.locator('input[value=record]').check();
      await page.locator('#submit').click();
      assert.match(await page.locator('#feedback').innerText(),/Not recorded/);
      assert.match(await page.locator('#journal').innerText(),/Nothing recorded/);
      await page.locator('#scenario').selectOption('updated');
      await page.locator('#submit').click();
      assert.match(await page.locator('#journal').innerText(),/Reviewed status recorded/);
      await page.locator('#reset').click();
      assert.equal(await page.evaluate(()=>document.activeElement.id),'scenario');
      assert.match(await page.locator('#journal').innerText(),/Nothing recorded/);
      assert.match(await page.locator('.boundary').innerText(),/not operation of equipment or facility systems/);
      assert.equal(await page.locator('canvas').count(),0);
    }
    assert.deepEqual(await page.evaluate(() => Object.entries(sessionStorage)),saved);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true);
    await screen(page);
    if (capture) await page.locator(path===capital?'#workbench':'main').screenshot({path:'tmp/'+path.split('/')[2]+'-'+width+'.jpg',quality:82});
  }
  assert.ok(requests.every(url => url.startsWith(base+'/') && !/three|vendor|webgl/i.test(url)));
  assert.deepEqual(errors,[]);
}
(async()=>{
  await models();
  const server = spawn(process.execPath,[join(__dirname,'serve.mjs')],{
    env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']
  });
  try {
    await new Promise((resolve,reject)=>{
      server.stdout.once('data',resolve);
      server.once('error',reject);
      server.once('exit',code=>reject(new Error('Preview exited '+code)));
    });
    const names = process.env.BROWSER_ENGINE ? [process.env.BROWSER_ENGINE] : ['chromium','firefox','webkit'];
    for (const name of names) {
      const channel = name === 'chromium' && process.env.BROWSER_CHANNEL;
      const browser = await playwright[name].launch(channel ? {channel} : {});
      try {
        for (const [width,colorScheme] of [[320,'dark'],[390,'light'],[1440,'dark']]) {
          const page = await browser.newPage({viewport:{width,height:900},colorScheme,reducedMotion:'reduce'});
          await verify(page,width,name==='chromium' && process.env.CAPTURE_DECISIONS);
          await page.close();
        }
        const plain = await browser.newPage({javaScriptEnabled:false});
        for (const path of paths) {
          await plain.goto(base+path+(path===capital?'#workbench':''));
          assert.equal(await plain.locator('noscript p').isVisible(),true);
        }
        await plain.close();
        console.log(name,'project-path discovery, models, controls, no-script and screens passed');
      } finally { await browser.close(); }
    }
  } finally { server.kill(); }
})().catch(error=>{console.error(error);process.exitCode=1});
