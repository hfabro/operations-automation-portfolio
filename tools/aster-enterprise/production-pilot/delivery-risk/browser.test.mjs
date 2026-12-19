import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { listen } from './serve.mjs';

const require=createRequire(import.meta.url);
const { chromium }=require('playwright');
const active = page => page.evaluate(()=>document.activeElement.dataset.action || document.activeElement.id || document.activeElement.className);
const shown = (page, action) => page.locator('button[data-action="'+action+'"]');
const initial = ['release','interrupt','report','learn'];

test('desktop keyboard: compare, approve wait, verify cutoff, and reset',async t=>{
  const server=await listen();
  t.after(()=>server.close());
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400) errors.push(r.url()+' '+r.status());});
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.locator('#session').waitFor();
  await page.keyboard.press('Tab');
  assert.equal(await active(page),'skip-link');
  await page.keyboard.press('Enter');
  assert.equal(await active(page),'exercise');
  async function key(action) {
    await page.keyboard.press('Tab');
    assert.equal(await active(page),action);
    await page.keyboard.press('Enter');
  }
  for(const action of initial) await key(action);
  assert.match(await page.locator('#plans').innerText(),/18 of 24[\s\S]+525 only if staffing continues[\s\S]+all 24 available by minute 465/);
  assert.equal(await shown(page,'approve').isVisible(),false);
  // The loopback CSP does not allow an injected script tag; run axe in the test context.
  const analysis=await page.evaluate(require('axe-core').source+'; axe.run()');
  assert.deepEqual(analysis.violations.map(v=>v.id),[]);
  await key('wait');
  await page.keyboard.press('Tab');
  assert.equal(await active(page),'move');
  await key('approve');
  for(const action of ['to360','restore','resume','finish']) await key(action);
  assert.equal(await active(page),'record-title');
  assert.match(await page.locator('#status').innerText(),/18 units.*6 are still in Assembly.*not a recorded finish/);
  assert.deepEqual(await page.locator('#inspections li').allTextContents(),[
    'Batch 1 · minute 135 · 6 accepted','Batch 2 · minute 195 · 6 accepted',
    'Batch 3 · minute 465 · 6 accepted']);
  assert.equal(await page.getByText('Minute 525:',{exact:false}).count(),0);
  assert.match(await page.locator('#operations article').last().innerText(),/Assembly: underway · 30 min worked/);
  await page.keyboard.press('Tab');
  assert.equal(await active(page),'reset');
  await page.keyboard.press('Enter');
  assert.match(await page.locator('#clock').innerText(),/^Minute 0/);
  assert.equal(await page.locator('#inspections li').count(),0);
  assert.deepEqual(errors,[]);
});

test('Chromium touch at 320 and 390 px: alternate path, fit, and reload',async t=>{
  const server=await listen();
  t.after(()=>server.close());
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const url='http://127.0.0.1:'+server.address().port;
  for(const width of [320,390]) {
    const page=await browser.newPage({viewport:{width,height:844},hasTouch:true,isMobile:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);
    for(const action of initial) await shown(page,action).tap();
    await shown(page,'move').tap();
    await shown(page,'approve').tap();
    assert.equal(await shown(page,'to360').isVisible(),false);
    await shown(page,'ready').tap();
    for(const action of ['to360','restore','resume','finish']) await shown(page,action).tap();
    assert.match(await page.locator('#status').innerText(),/all 24 units.*Batch 4 passed inspection before Batch 3/);
    assert.deepEqual(await page.locator('#inspections li').allTextContents(),[
      'Batch 1 · minute 135 · 6 accepted','Batch 2 · minute 195 · 6 accepted',
      'Batch 4 · minute 375 · 6 accepted','Batch 3 · minute 465 · 6 accepted']);
    assert.match(await page.locator('#issue').innerText(),/One material issue.*24 housings and 48 elements/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth===window.innerWidth));
    await page.reload();
    await shown(page,'release').waitFor();
    assert.match(await page.locator('#issue').innerText(),/No materials issued/);
    assert.deepEqual(errors,[]);
    await page.close();
  }
  const noJS=await browser.newPage({javaScriptEnabled:false});
  await noJS.goto(url);
  assert.equal(await noJS.locator('noscript .notice').isVisible(),true);
  assert.equal(await shown(noJS,'release').isVisible(),false);
  assert.equal((await noJS.request.get(url+'/AGENTS.md')).status(),404);
});
