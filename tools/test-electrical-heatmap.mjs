import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root=fileURLToPath(new URL('../',import.meta.url));
const port=process.env.TEST_PORT || '4192';
const base=process.env.SITE_URL || `http://127.0.0.1:${port}`;
let server;
if(!process.env.SITE_URL){
  server=spawn(process.execPath,[fileURLToPath(new URL('./serve.mjs',import.meta.url))],{cwd:root,env:{...process.env,PORT:port},stdio:['ignore','pipe','pipe']});
  await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',code=>reject(Error(`Preview exited ${code}`)));});
}
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{})});
try{
 const {fixture}=await import('../scripts/electrical-assurance.mjs');
 const independent=(slot,dow,meter)=>{const groups=new Map();for(const r of fixture){if(r.slot!==slot||new Date(r.date+'T00:00:00Z').getUTCDay()!==dow||(meter!=='combined'&&r.meter!==meter))continue;groups.set(r.date,[...(groups.get(r.date)||[]),r.watts])}const watts=[...groups.values()].filter(x=>x.length===(meter==='combined'?2:1)).map(x=>x.reduce((a,b)=>a+b,0));return Number((watts.reduce((a,b)=>a+b,0)/watts.length/1000).toFixed(1))};
 for(const width of [375,1440]){
  const page=await browser.newPage({viewport:{width,height:812}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/demos/electrical-analytics/');await page.locator('[data-ea-mounted=true]').waitFor();
  const view=page.locator('[data-tab="1"]');await view.focus();await page.keyboard.press('Enter');assert.equal(await view.getAttribute('aria-pressed'),'true');assert.equal(await view.evaluate(e=>document.activeElement===e),true);
  const matrix=page.locator('.ops-heat-matrix'),wrap=page.locator('.ops-heat-wrap'),legend=page.locator('#ops-matrix-explainer');assert.match(await matrix.locator('caption').innerText(),/average kW/i);assert.match(await legend.innerText(),/darker is higher within selected filters/i);assert.equal(await wrap.getAttribute('aria-describedby'),'ops-matrix-explainer');assert.equal(await matrix.locator('tbody tr').count(),48);assert.equal(await matrix.locator('tbody td').count(),336);
  const cell=(slot,dow)=>matrix.locator('tbody tr').nth(slot).locator('td').nth(dow),mean=async(slot,dow)=>Number(await cell(slot,dow).locator('[data-ea-mean]').innerText());
  for(const [slot,dow] of [[19,1],[12,0],[27,5]])assert.equal(await mean(slot,dow),independent(slot,dow,'combined'));
  assert.equal(await cell(22,4).locator('small').innerText(),'3/4');assert.notEqual(await cell(19,1).evaluate(e=>getComputedStyle(e).backgroundColor),await cell(12,0).evaluate(e=>getComputedStyle(e).backgroundColor));const original=await legend.innerText();
  if(width===375){assert.ok(await wrap.evaluate(e=>e.scrollWidth>e.clientWidth));await wrap.focus();assert.equal(await wrap.evaluate(e=>document.activeElement===e),true);assert.ok(await wrap.evaluate(e=>e.scrollHeight>e.clientHeight));await page.keyboard.down('ArrowDown');await page.waitForFunction(()=>document.querySelector('.ops-heat-wrap').scrollTop>0);await page.keyboard.up('ArrowDown');const header=matrix.locator('thead th').first();assert.ok(await header.evaluate(e=>{const h=e.getBoundingClientRect(),w=e.closest('.ops-heat-wrap').getBoundingClientRect();return h.top>=w.top-1&&h.bottom<=w.bottom+1}));await page.keyboard.down('ArrowRight');await page.waitForFunction(()=>document.querySelector('.ops-heat-wrap').scrollLeft>0);await page.keyboard.up('ArrowRight');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))}
  await page.locator('#energy-meter').focus();await page.locator('#energy-meter').selectOption('EA-FX-29');assert.equal(await mean(19,1),independent(19,1,'EA-FX-29'));assert.equal(await mean(12,0),independent(12,0,'EA-FX-29'));assert.notEqual(await legend.innerText(),original);assert.equal(await page.locator('#energy-meter').evaluate(e=>document.activeElement===e),true);
  await page.locator('#energy-dow').selectOption('1');assert.equal(await matrix.locator('tbody td:not(.ops-heat-missing)').count(),48);assert.equal(await matrix.locator('.ops-heat-missing').count(),288);assert.equal(await cell(19,0).locator('[data-ea-mean]').innerText(),'—');assert.equal(await mean(19,1),independent(19,1,'EA-FX-29'));
  await page.locator('#energy-type').selectOption('Weekend');assert.equal(await matrix.locator('.ops-heat-missing').count(),336);assert.match(await page.locator('.ops-notice').first().innerText(),/No intervals match/i);assert.deepEqual(errors,[]);await page.close();
 }
 const context=await browser.newContext({viewport:{width:375,height:812}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/scripts/electrical-entry.js*',route=>route.fulfill({status:200,contentType:'application/javascript',body:`import {mountGuide} from "./electrical-guide.mjs?v=20261208.ea1";mountGuide(document.querySelector("[data-ea-root]"),{source:Array.from({length:48},(_,slot)=>({meter:"EA-FX-11",date:"2027-02-01",slot,watts:250000}))});`}));
 await page.goto(base+'/demos/electrical-analytics/');await page.locator('[data-ea-mounted=true]').waitFor();await page.locator('#energy-meter').selectOption('EA-FX-11');await page.locator('#energy-end').fill('2027-02-01');await page.locator('[data-tab="1"]').click();assert.equal(await page.locator('.ops-heat-matrix .ops-heat-2').count(),48);assert.equal(await page.locator('.ops-heat-matrix .ops-heat-missing').count(),288);assert.match(await page.locator('#ops-matrix-explainer').innerText(),/250–250 kW/);assert.equal(await page.locator('.ops-heat-matrix [class*="NaN"]').count(),0);assert.deepEqual(errors,[]);await context.close();
 console.log('PASS: independent coincident half-hour means, coverage, relative shading, filters, flat/missing cells, keyboard focus and matrix scrolling at 375/1440px');
}finally{await browser.close();if(server)server.kill()}
