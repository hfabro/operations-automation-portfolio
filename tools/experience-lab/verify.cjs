// Run with Playwright and its browsers available through the existing QA environment.
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const playwright = require('playwright');
const entry = pathToFileURL(join(__dirname, 'index.html')).href;

async function checkLayout(browser, width, colorScheme) {
  const page = await browser.newPage({
    viewport: { width, height: 900 }, colorScheme, reducedMotion: 'reduce'
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(entry + '#work');
  const title = page.locator('#node h2');
  await title.getByText('Verify the completed work').waitFor();
  assert.equal(await page.locator('.wiring .active').count(), 3);
  await page.locator('#layers [href="#energy"]').focus();
  await page.keyboard.press('Enter');
  await title.getByText('Investigate peak demand').waitFor();
  assert.equal(await page.locator('.wiring .active').count(), 1);
  await page.goBack();
  await title.getByText('Verify the completed work').waitFor();
  const minute = page.locator('#minute');
  await minute.fill('9');
  await minute.press('ArrowRight');
  assert.deepEqual(await page.locator('#metrics tr').last().locator('td').allTextContents(), ['0', '1']);
  await page.getByText('Inspect excluded source records').click();
  const reasons = await page.locator('#excluded li').allTextContents();
  assert.ok(reasons.length > 1);
  for (const cutoff of [0, 30]) {
    await minute.fill(String(cutoff));
    const values = await page.locator('#metrics td:last-child').allTextContents();
    assert.equal(values.slice(0, 3).reduce((sum, value) => sum + Number(value), 0), cutoff);
    assert.deepEqual(await page.locator('#excluded li').allTextContents(), reasons);
  }
  await page.locator('#hours').fill('42');
  assert.equal(await page.locator('#annual-hours').textContent(), '42');
  assert.deepEqual(await page.locator('#costs td:last-child').allTextContents(), ['$97,500', '$97,500']);
  await page.locator('#rate').selectOption('500');
  assert.match(await page.locator('#result').textContent(), /replacement costs \$45,000 less/);
  const theme = () => page.locator('html').getAttribute('data-theme');
  assert.equal(await theme(), colorScheme);
  await page.locator('#theme').click();
  assert.notEqual(await theme(), colorScheme);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
  assert.deepEqual(errors, []);
  await page.close();
}

async function main() {
  for (const name of ['chromium', 'firefox', 'webkit']) {
    const channel = name === 'chromium' && process.env.BROWSER_CHANNEL;
    const browser = await playwright[name].launch(channel ? { channel } : {});
    try {
      for (const width of [390, 1440]) {
        for (const theme of ['light', 'dark']) await checkLayout(browser, width, theme);
      }
      const plain = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });
      await plain.goto(entry);
      assert.equal(await plain.getByRole('link', { name: 'machine workflow', exact: true }).isVisible(), true);
      assert.equal(await plain.getByText(/break even at 42/).isVisible(), true);
      console.log(name, browser.version(), 'passed four interactive configurations and the no-script fallback');
    } finally {
      await browser.close();
    }
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
