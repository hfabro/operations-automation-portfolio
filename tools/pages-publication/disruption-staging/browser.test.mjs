import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { extname, join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { test } from 'node:test';
import { exercise, load, pilot } from './verify-delta.mjs';

const require=createRequire(import.meta.url);
const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const axe=readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
const age=4;
const mount='/operations-automation-portfolio/';
const label='Try a disruption after batch release';
const back='Back to the Aster Works production pilot';
const pathTypes={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.svg':'image/svg+xml'};
const statuses=page=>page.getByRole('status').textContent();

function switchableServer(stage,rollback) {
 let selected='rollback';
 const hits=[];
 const packages=new Map(Object.entries({stage,rollback}).map(([kind,dir])=>
  [kind,new Map(load(dir).files.map(row=>[row.path,readFileSync(join(dir,'site',row.path))]))]));
 const server=createServer((req,res)=>{
   const pathname=new URL(req.url,'http://127.0.0.1').pathname;
   const relative=pathname.startsWith(mount)?pathname.slice(mount.length):null;
   const path=relative===null?null:relative+(!relative||relative.endsWith('/')?'index.html':'');
   const body=packages.get(selected).get(path);
   if(req.method!=='GET'||!body) {
      res.writeHead(404,{'Cache-Control':'no-store','Content-Type':'text/plain'}).end('Not in this package');
      return;
   }
   const at=Date.now();
   hits.push({path,package:selected,at});
   const cache=path===pilot+'index.html'?'private, max-age='+age+', must-revalidate'
     :/\.(?:css|m?js)$/.test(path)?'private, max-age=600':'no-store';
   res.writeHead(200,{'Cache-Control':cache,'Content-Type':(pathTypes[extname(path)]??'application/octet-stream'),
     'X-Content-Type-Options':'nosniff'}).end(body);
 });
 return {server,hits,switchTo(kind){selected=kind;}};
}

const fit=async(page,width)=>{
 const sizes=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);
 assert.deepEqual(sizes,[width,width]);
};
async function press(page, action) {
 assert.equal(await page.locator(':focus').getAttribute('data-action'),action);
 await page.keyboard.press('Enter');
}
async function openPilot(page,at) {
 const nav=await page.goto(at+pilot);
 assert.equal(nav.status(),200);
 await page.locator('#pilot').waitFor();
}

test('staged disruption entry, keyboard, narrow touch and same-context cache reversal',async t=>{
 const stage=process.env.DISRUPTION_STAGE, rollback=process.env.DISRUPTION_ROLLBACK;
 assert.ok(stage&&rollback,'Set DISRUPTION_STAGE and DISRUPTION_ROLLBACK to exact built package paths.');
 const {server,hits,switchTo}=switchableServer(stage,rollback);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 let browser;
 t.after(async()=>{try{await browser?.close();}finally{await new Promise(r=>server.close(r));}});
 browser=await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {});
 const at='http://127.0.0.1:'+server.address().port+mount;

 await t.test('same context: prime old HTTP entry, promote after expiry, and restore without cache clearing',async()=>{
  const context=await browser.newContext();
  try {
   const page=await context.newPage();
   await openPilot(page,at);
   assert.equal(await page.getByRole('link',{name:label}).count(),0);
   const key=pilot+'index.html';
   const old=hits.find(x=>x.path===key);
   switchTo('stage');
   assert.equal(await page.getByRole('link',{name:label}).count(),0,'open old HTML is not magically updated');
   // The real pilot deliberately disallows fetch. The loopback 404 response has
   // the same origin and no document CSP, so it can observe the default cache.
   await page.goto(at+'missing-cache-observer');
   const cachedLink=await page.evaluate(async url=>
     (await (await fetch(url)).text()).includes('Try a disruption after batch release'),at+pilot);
   assert.equal(cachedLink,false);
   assert.equal(hits.filter(x=>x.path===key).length,1,'fresh old HTML may legitimately have no entry until expiry');
   await setTimeout(Math.max(0,old.at+(age+1)*1000-Date.now()));
   await page.goto(at+'enterprise/');
   await openPilot(page,at);
   assert.equal(await page.getByRole('link',{name:label}).count(),1);
   const promoted=hits.find(x=>x.path===key&&x.package==='stage');
   assert.ok(promoted,'normal navigation acquired the revised HTML');
   assert.match(await page.locator('#plan-summary').textContent(),/No schedule yet/);
   await page.getByRole('link',{name:label}).click();
   await page.waitForURL(at+exercise);
   await page.locator("#session").waitFor();
   assert.match(await statuses(page),/Release the order/);
   assert.equal(await page.getByRole('link',{name:back}).count(),1);
   switchTo('rollback');
   await setTimeout(Math.max(0,promoted.at+(age+1)*1000-Date.now()));
   await page.getByRole('link',{name:back}).click();
   await page.locator('#pilot').waitFor();
   assert.equal(await page.getByRole('link',{name:label}).count(),0);
   assert.equal(hits.filter(x=>x.path===key&&x.package==='rollback').length,2);
   await page.locator('#plan-button').click();
   assert.match(await page.locator('#plan-summary').textContent(),/All 24 units fit/);
   assert.equal((await page.goto(at+exercise)).status(),404);
   console.log('Entry HTML private max-age='+age+'s; old HTML reused before expiry, correct HTML fetched by normal navigation after each swap.');
  } finally {await context.close();}
 });

 switchTo('stage');
 await t.test('fresh desktop launch, independent keyboard session and normal return',async()=>{
  const context=await browser.newContext({viewport:{width:1440,height:900}});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try {
   await openPilot(page,at);
   await page.locator('#plan-button').click();
   await page.locator('#release-button').click();
   assert.match(await page.locator('#inventory').textContent(),/48 issued/);
   const entry=page.getByRole('link',{name:label});
   assert.equal(await entry.count(),1);
   await entry.focus();
   await page.keyboard.press('Enter');
   await page.waitForURL(at+exercise);
   await page.locator("#session").waitFor();
   assert.match(await page.locator('#balance').textContent(),/Issued: 0/);
   await page.keyboard.press('Tab');
   assert.equal(await page.locator(':focus').textContent(),'Skip to the exercise');
   await page.keyboard.press('Enter');
   assert.equal(await page.locator(':focus').getAttribute('id'),'exercise');
   await page.keyboard.press('Tab');
   assert.equal(await page.locator(':focus').textContent(),back);
   await page.keyboard.press('Tab');
   await press(page,'release');
   await press(page,'interrupt');
   assert.match(await statuses(page),/Batch 3 paused.*Batch 2 is in assembly/);
   await page.keyboard.press('Tab');
   await press(page,'advance');
   assert.match(await statuses(page),/Batch 2 completed inspection.*still blocked/);
   for(const action of ['report','restore','approve','resume','finish']) await press(page,action);
   assert.match(await statuses(page),/minute 375.*24 accepted/);
   assert.deepEqual(await page.locator('#inspections li').allTextContents(),
     [135,195,315,375].map((m,i)=>'Batch '+(i+1)+' at minute '+m+': 6 accepted.'));
   assert.equal(await page.getByText(/Material issued once/).count(),1);
   await fit(page,1440);
   await page.evaluate(axe);
   assert.deepEqual(await page.evaluate(async()=> (await axe.run()).violations.map(v=>v.id)),[]);
   assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
   await page.getByRole('link',{name:back}).click();
   await page.locator('#pilot').waitFor();
   assert.match(await page.locator('#plan-summary').textContent(),/No schedule yet/);
   assert.deepEqual(errors,[]);
  } finally {await context.close();}
 });

 for(const width of [390,320]) await t.test('fresh mobile touch entry and return at '+width+' px',async()=>{
  const context=await browser.newContext({viewport:{width,height:844},hasTouch:true,isMobile:true});
  const page=await context.newPage();
  try {
   await openPilot(page,at);
   await fit(page,width);
   await page.getByRole('link',{name:label}).tap();
   await page.waitForURL(at+exercise);
   await page.locator("#session").waitFor();
   for(const action of ['release','interrupt','report','advance','restore','approve','resume','finish']){
    const button=page.locator('[data-action="'+action+'"]');
    assert.ok((await button.boundingBox()).height>=44);
    await button.tap();
    await fit(page,width);
   }
   assert.match(await statuses(page),/24 accepted units/);
   await page.getByRole('link',{name:back}).tap();
   await page.locator('#pilot').waitFor();
   await page.waitForURL(at+pilot);
  } finally {await context.close();}
 });

 await t.test('no-script links are ordinary, simulation controls are hidden',async()=>{
  const context=await browser.newContext({javaScriptEnabled:false});
  const page=await context.newPage();
  try {
   await page.goto(at+pilot);
   await page.getByRole('link',{name:label}).click();
   await page.waitForURL(at+exercise);
   assert.equal(await page.getByText(/This exercise shows how a fabrication interruption/).isVisible(),true);
   assert.equal(await page.getByRole('button').count(),0);
   await page.getByRole('link',{name:back}).click();
   await page.waitForURL(at+pilot);
  } finally {await context.close();}
 });
});
