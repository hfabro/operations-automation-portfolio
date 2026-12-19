import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import test from 'node:test';
import {listen} from './serve.mjs';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const button=(p,a)=>p.locator('[data-action="'+a+'"]');
const active=p=>p.evaluate(()=>document.activeElement.dataset.action||document.activeElement.id||document.activeElement.className);
const text=(p,id)=>p.locator('#'+id).innerText();
test('keyboard, narrow touch, and no-script customer delivery',async t=>{
  const server=await listen();
  t.after(()=>new Promise(r=>server.close(r)));
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  t.after(()=>browser.close());
  const url='http://127.0.0.1:'+server.address().port+'/';
  async function flow(p,decision,press) {
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400 && !r.url().endsWith('/favicon.ico')) errors.push(r.url());});
    await p.goto(url);
    await p.locator('#session').waitFor();
    if(press===key) {
      await p.keyboard.press('Tab');
      assert.equal(await active(p),'skip-link');
      await p.keyboard.press('Enter');
      assert.equal(await active(p),'exercise');
      if(decision==='hold') await p.keyboard.press('Tab');
    }
    assert.equal(await p.locator('#customer').isVisible(),false);
    await press(p,decision);
    assert.match(await text(p,'status'),/Proposed, not confirmed/);
    assert.equal(await p.locator('#customer').isVisible(),false);
    if(press===key && decision==='partial') await p.keyboard.press('Tab');
    await press(p,'confirm');
    assert.match(await text(p,'balance'),/0 shipped · 24 open to fulfill/);
    assert.match(await text(p,'preview'),/not promised a delivery date.*staffing is not confirmed/);
    if(decision==='partial') {
      await press(p,'dispatch');
      assert.match(await text(p,'balance'),/0 available to ship · 18 shipped · 6 open to fulfill/);
      assert.match(await text(p,'shipment'),/AW-PILOT-001-SHIP-01/);
      assert.equal(await button(p,'dispatch').isVisible(),false);
    } else {
      assert.match(await text(p,'balance'),/18 reserved for this order · 0 on quality hold/);
      assert.equal(await button(p,'dispatch').isVisible(),false);
    }
    assert.equal(await p.locator('#inspections li').count(),3);
    assert.deepEqual(await p.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
    assert.deepEqual(errors,[]);
  }
  async function key(p,a){
    await p.keyboard.press('Tab');
    assert.equal(await active(p),a);
    await p.keyboard.press('Enter');
  }
  for(const decision of ['partial','hold']) await t.test('desktop keyboard: '+decision,async()=>{
    const p=await browser.newPage({viewport:{width:1440,height:900}});
    try {
      await flow(p,decision,key);
      await p.evaluate(require('axe-core').source);
      assert.deepEqual(await p.evaluate(async()=> (await axe.run()).violations.map(v=>v.id)),[]);
      await p.keyboard.press('Tab');
      assert.equal(await active(p),'reset');
      await p.keyboard.press('Enter');
      assert.match(await text(p,'balance'),/18 available to ship · 0 shipped/);
    } finally {await p.close();}
  });
  for(const width of [320,390]) await t.test('touch at '+width+'px: both decisions',async()=>{
    for(const decision of ['partial','hold']){
      const p=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true});
      try {
        await flow(p,decision,async(page,a)=>{
          assert.ok((await button(page,a).boundingBox()).height>=44);
          await button(page,a).tap();
          assert.deepEqual(await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]),[width,width]);
        });
        await p.reload();
        await p.locator('#session').waitFor();
        assert.match(await text(p,'shipment'),/No shipment recorded/);
      } finally {await p.close();}
    }
  });
  const p=await browser.newPage({javaScriptEnabled:false});
  await p.goto(url);
  assert.equal(await p.locator('noscript .notice').isVisible(),true);
  assert.equal(await button(p,'dispatch').isVisible(),false);
  assert.equal((await p.request.get(url+'AGENTS.md')).status(),404);
  await p.close();
});
