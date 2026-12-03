const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engines = process.env.BROWSER_ENGINE ? [process.env.BROWSER_ENGINE] : ['chromium', 'firefox', 'webkit'];
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { join } = require('node:path');
const entry = pathToFileURL(join(__dirname, '../smart-factory/index.html')).href;
(async () => {
  for (const name of engines) {
    const engine = playwright[name];
    const browser = await engine.launch(name === 'chromium' && process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {});
    try {
      for (const [width, colorScheme] of [[390,'light'],[1440,'dark']]) {
        const page = await browser.newPage({ viewport: {width,height:900}, colorScheme, reducedMotion:'reduce' });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(entry + '#factory-evidence');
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
        const range = page.locator('#factory-cutoff');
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
        await replay.getByText('Inspect excluded observations').click();
        assert.ok(await replay.locator('li').count()>1);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        assert.deepEqual(errors,[]);
        if (name === 'chromium' && process.env.CAPTURE_FACTORY) {
          await replay.locator('summary').click();
          await page.goto(entry + '#factory-evidence');
          await page.screenshot({ path: 'tmp/factory-'+width+'.png' });
        }
        await page.close();
      }
      const plain = await browser.newPage({javaScriptEnabled:false});
      await plain.goto(entry+'#factory-evidence');
      assert.equal(await plain.getByText('Open the full machine workflow').isVisible(),true);
      assert.equal(await plain.locator('#factory-cutoff').isVisible(),false);
      console.log(engine.name(), '2 layouts, keyboard, replay and no-script passed');
    } finally { await browser.close(); }
  }
})().catch(error => { console.error(error); process.exitCode=1; });
