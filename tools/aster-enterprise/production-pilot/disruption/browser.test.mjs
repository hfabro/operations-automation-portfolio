import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { listen } from './serve.mjs';

const require=createRequire(import.meta.url);
const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const axe=readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
const enter=async(page,action)=>{
  assert.equal(await page.locator(':focus').getAttribute('data-action'),action);
  await page.keyboard.press('Enter');
};
const status=page=>page.getByRole('status').textContent();
const isDisabled=(page,action)=>page.locator('[data-action="'+action+'"]').isDisabled();
const fit=async(page,width)=>{
  const metrics=await page.evaluate(() => {
    const rects=Array.from(document.querySelectorAll('h1, button:not([hidden]), .panel, .batch'),
      e=>e.getBoundingClientRect().toJSON());
    return {width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:
      rects.filter(r=>r.left<0 || r.right>innerWidth+1).length};
  });
  assert.deepEqual(metrics,{width,scroll:width,overflow:0});
};

test('Chromium keyboard at 1440, touch layout at 390/320, reload, no-script and author-only routing', async t=>{
  const server=await listen();
  const origin='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {});
  t.after(async()=>{await browser.close(); server.close(); await once(server,'close');});
  await t.test('desktop uses ordered keyboard focus and announces actual state',async()=>{
    const page=await browser.newPage({viewport:{width:1440,height:1000}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    try {
      await page.goto(origin);
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').textContent(),'Skip to the exercise');
      await page.keyboard.press('Enter');
      assert.equal(await page.locator(':focus').getAttribute('id'),'exercise');
      await page.keyboard.press('Tab');
      await enter(page,'release');
      await enter(page,'interrupt');
      assert.match(await status(page),/Batch 3 paused.*Batch 2 is in assembly/);
      assert.match(await page.locator('#operations').textContent(),/Fabrication: Paused · 30 of 60 min · recorded 120–150/);
      assert.match(await page.locator('#inspections').textContent(),/Batch 1 at minute 135/);
      assert.match(await page.locator('#revised-note').textContent(),/Conditional.*375 of 480/);
      assert.equal(await isDisabled(page,'resume'),true);
      await page.keyboard.press('Tab');
      await enter(page,'advance');
      assert.match(await status(page),/Batch 2 completed inspection.*still blocked/);
      assert.match(await page.locator('#inspections').textContent(),/Batch 2 at minute 195/);
      await enter(page,'report');
      await enter(page,'restore');
      assert.equal(await isDisabled(page,'resume'),true);
      await enter(page,'approve');
      assert.match(await status(page),/still paused/);
      await enter(page,'resume');
      await enter(page,'finish');
      assert.equal(await page.locator(':focus').getAttribute('id'),'operations-title');
      assert.match(await status(page),/minute 375.*24 accepted/);
      assert.match(await page.locator('#original-note').textContent(),/315 of 480/);
      assert.match(await page.locator('#operations').textContent(),/recorded 120–150 \+ 210–240/);
      const list=await page.locator('#inspections li').allTextContents();
      assert.deepEqual(list,[135,195,315,375].map((m,i)=>'Batch '+(i+1)+' at minute '+m+': 6 accepted.'));
      assert.equal(await page.getByText(/Material issued once/).count(),1);
      assert.match(await page.locator('#balance').textContent(),/Issued: 24. Accepted: 24. Awaiting inspection: 0/);
      await fit(page,1440);
      // DevTools evaluation scopes the auditor to the test, without weakening the app CSP.
      await page.evaluate(axe);
      if(process.env.EVIDENCE_DIR) await page.screenshot({path:join(process.env.EVIDENCE_DIR,'desktop-final.png')});
      assert.deepEqual(await page.evaluate(async()=> (await axe.run()).violations.map(v=>v.id)),[]);
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('id'),'reset');
      await page.keyboard.press('Enter');
      assert.equal(await page.locator(':focus').getAttribute('data-action'),'release');
      assert.match(await page.locator('#balance').textContent(),/Issued: 0. Accepted: 0/);
      const storage=await page.evaluate(()=>[localStorage.length,sessionStorage.length]);
      assert.deepEqual(storage,[0,0]);
      assert.deepEqual(errors,[]);
    } finally { await page.close(); }
  });

  for(const width of [390,320]) await t.test('touch path fits '+width+' px and reload starts fresh',async()=>{
    const page=await browser.newPage({viewport:{width,height:844},hasTouch:true,isMobile:true});
    try {
      await page.goto(origin);
      await fit(page,width);
      for(const action of ['release','interrupt','report','advance','restore','approve','resume','finish']){
        const button=page.locator('[data-action="'+action+'"]');
        assert.ok((await button.boundingBox()).height>=44);
        await button.tap();
        await fit(page,width);
        if (width===390 && action==='interrupt' && process.env.EVIDENCE_DIR) {
          await page.evaluate(()=>window.scrollTo(0,0));
          await page.screenshot({path:join(process.env.EVIDENCE_DIR,'mobile-paused.png')});
        }
      }
      assert.match(await status(page),/24 accepted units/);
      assert.match(await page.locator('#revised-note').textContent(),/375 of 480/);
      assert.match(await page.locator('#revised').textContent(),/Fabrication: 240–300/);
      await page.reload();
      assert.match(await status(page),/one material issue/);
      assert.match(await page.locator('#inspections').textContent(),/No recorded inspections/);
    } finally { await page.close(); }
  });

  await t.test('fallback is inert and local server only serves declared resources',async()=>{
    const page=await browser.newPage({javaScriptEnabled:false});
    try {
      await page.goto(origin);
      assert.equal(await page.getByText(/Enable JavaScript to run/).isVisible(),true);
      assert.equal(await page.getByRole('button').count(),0);
      for(const url of ['/preview.html.in','/README.md','/enterprise/production-pilot/'])
        assert.equal((await page.request.get(origin+url)).status(),404);
    } finally {await page.close();}
  });
});
