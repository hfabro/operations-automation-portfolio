const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engines = process.env.BROWSER_ENGINE ? [process.env.BROWSER_ENGINE] : ['chromium', 'firefox', 'webkit'];
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomInt } = require('node:crypto');
const { join } = require('node:path');
const mount = '/operations-automation-portfolio';
const port = process.env.TEST_FACTORY_PORT || randomInt(4200, 4900);
const entry = 'http://127.0.0.1:' + port + mount + '/smart-factory/';
const server = spawn(process.execPath, [join(__dirname, 'serve.mjs')], {
  env: { ...process.env, PORT: port, BASE_PATH: mount },
  stdio: ['ignore', 'pipe', 'inherit']
});
const ready = new Promise((resolve, reject) => {
  server.stdout.once('data', resolve);
  server.once('error', reject);
  server.once('exit', code => reject(new Error('Preview exited ' + code)));
});
const readStorage = page => page.evaluate(() => [localStorage, sessionStorage].map(store =>
  Object.keys(store).sort().map(key => [key, store.getItem(key)])));
(async () => {
  await ready;
  for (const name of engines) {
    const engine = playwright[name];
    const browser = await engine.launch(name === 'chromium' && process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {});
    try {
      for (const [width, colorScheme] of [[320,'dark'],[390,'light'],[1440,'dark']]) {
        const page = await browser.newPage({ viewport: {width,height:900}, colorScheme, reducedMotion:'reduce' });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(entry + '#factory-evidence');
        const saved = await readStorage(page);
        const replay = page.locator('.factory-replay');
        assert.equal(await replay.locator('.factory-replay-data').isVisible(), true);
        const stages = replay.getByRole('navigation', { name: 'Machine evidence stages' });
        const current = () => stages.locator('[aria-current="step"]').getAttribute('href');
        assert.equal(await current(), '#factory-review');
        await stages.getByRole('link', { name: /Verify work/ }).press('Enter');
        assert.equal(await current(), '#factory-verify');
        assert.equal(await replay.getByRole('link', { name: /Open work verification/ }).isVisible(), true);
        await page.goBack();
        await stages.locator('[aria-current="step"][href="#factory-review"]').waitFor();
        await page.goto(entry + '#factory-settle');
        await stages.locator('[aria-current="step"][href="#factory-settle"]').waitFor();
        assert.equal(await replay.getByRole('link', { name: /purchasing and invoice journey/ }).isVisible(), true);
        await replay.getByRole('link', { name: /Replay window/ }).click();
        assert.ok(page.url().endsWith('#factory-window'));
        assert.equal(await current(), '#factory-settle');
        await page.goBack();
        await stages.locator('[aria-current="step"][href="#factory-settle"]').waitFor();
        await replay.getByText('Inspect qualifying observations').click();
        const range = page.locator('#factory-cutoff');
        await range.fill('0');
        assert.equal(await page.locator('#factory-no-qualified').isVisible(), true);
        assert.equal(await page.locator('#factory-qualified li').count(), 0);
        const episodes = replay.locator('tbody tr').last().locator('td');
        for (const minute of [0,9,10,30]) {
          await range.fill(String(minute));
          const values = await replay.locator('tbody td:last-child').allTextContents();
          assert.equal(values.slice(0,3).reduce((sum,value)=>sum+Number(value),0),minute);
        }
        await range.fill('9');
        await range.press('ArrowRight');
        assert.deepEqual(await episodes.allTextContents(), ['0','1']);
        assert.equal(await page.locator('#factory-episode-value').textContent(), '0 → 1');
        await range.fill('0');
        await page.locator('#factory-detection').press('Enter');
        assert.equal(await range.inputValue(),'10');
        assert.equal(await page.locator('#factory-qualified li').count(), 3);
        assert.match(await page.locator('#factory-rule').textContent(), /SYN-CONDITION-1/);
        assert.match(await page.locator('#factory-qualified').textContent(), /mm\/s RMS.*RUN/);
        assert.deepEqual(await readStorage(page), saved);
        await replay.getByText('Inspect excluded observations').click();
        assert.ok(await replay.locator('li').count()>1);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        assert.deepEqual(errors,[]);
        if (name === 'chromium' && process.env.CAPTURE_FACTORY) {
          await replay.getByText('Inspect excluded observations').click();
          await page.goto(entry + '#factory-evidence');
          await page.screenshot({ path: 'tmp/factory-'+width+'.png' });
        }
        await page.close();
      }
      const plain = await browser.newPage({javaScriptEnabled:false});
      await plain.goto(entry+'#factory-evidence');
      assert.equal(await plain.getByText('Open the full machine workflow').isVisible(),true);
      assert.equal(await plain.locator('#factory-cutoff').isVisible(),false);
      await plain.close();
      console.log(engine.name(), '3 project-path layouts, keyboard, replay and no-script passed');
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode=1; }).finally(() => server.kill());
