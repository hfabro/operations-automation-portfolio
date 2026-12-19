import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join, extname } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const mount='/operations-automation-portfolio';
const oldPath='enterprise/production-pilot/delivery-risk/';
const newPath='enterprise/production-pilot/customer-delivery/';
const label='Decide what to ship when the order is short';
const back='Back to the delivery-risk exercise';
const stage=process.env.CUSTOMER_STAGE, rollback=process.env.CUSTOMER_ROLLBACK;
const action=(page,a)=>page.locator('[data-action="'+a+'"]');
const status=page=>page.locator('#status').innerText();
async function runPrior(page,choice) {
 await ready(page);
 for(const a of ['release','interrupt','report','learn',choice,'approve',...(choice==='move'?['ready']:[]),'to360','restore','resume','finish'])
   await action(page,a).click();
 assert.match(await status(page),choice==='move'?/all 24 units/:/18 units.*6 are still in Assembly/);
}
async function modules(page,at) {
 for(const name of ['view','model']) {
   const resp=await page.request.get(at+newPath+name+'.mjs');
   assert.equal(resp.status(),200);
   assert.match(resp.headers()['content-type'],/^(text|application)\/javascript\b/);
 }
 for(const path of [newPath+'unknown.mjs','tools/aster-enterprise/production-pilot/customer-delivery/model.mjs'])
   assert.equal((await page.request.get(at+path)).status(),404);
}
async function ready(page) {await page.locator('#session').waitFor();}
const fit=async(page,width)=>assert.deepEqual(await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]),[width,width]);
async function child(t,script,args,env) {
 const path=fileURLToPath(new URL(script,import.meta.url));
 const p=spawn(process.execPath,[path,...args],{env:{...process.env,...env},stdio:['ignore','pipe','inherit']});
 t.after(()=>p.kill());
 const [out]=await Promise.race([once(p.stdout,'data'),once(p,'exit').then(([n])=>{throw new Error('server exit '+n);})]);
 const url=out.toString().match(/http:\/\/127\.0\.0\.1:\d+[^\s]*/)?.[0];
 assert.ok(url,out.toString());
 return url.endsWith('/')?url:url+'/';
}

test('staged entry and both decisions on CI and filtered package servers',async t=>{
 assert.ok(stage && rollback,'Set CUSTOMER_STAGE and CUSTOMER_ROLLBACK');
 const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 t.after(()=>browser.close());
 const free=createServer().listen(0,'127.0.0.1');
 await once(free,'listening');
 const port=free.address().port;
 await new Promise(resolve=>free.close(resolve));
 const servers={
   ci:await child(t,'../../serve.mjs',[],{PORT:String(port),BASE_PATH:mount}),
   filtered:await child(t,'../serve.mjs',[stage],{}),
 };
 async function walk(page,at,decision,mode,width) {
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(at+oldPath);
  // Both prior outcomes must open the same fixed exercise fixture.
  await runPrior(page,decision==='partial'?'move':'wait');
  const entry=page.getByRole('link',{name:label,exact:true});
  assert.equal(await entry.count(),1);
  if(mode==='touch') await entry.tap();
  else {await entry.focus(); await page.keyboard.press('Enter');}
  await page.waitForURL(at+newPath);
  await ready(page);
  assert.match(await page.locator('#balance').innerText(),/24 ordered · 18 accepted · 6 still in assembly/);
  assert.equal(await page.locator('#customer').isVisible(),false);
  const key=async name=>{
   await page.keyboard.press('Tab');
   assert.equal(await page.locator(':focus').getAttribute('data-action'),name);
   await page.keyboard.press('Enter');
  };
  const press=mode==='keyboard'?key:async name=>{
   assert.ok((await action(page,name).boundingBox()).height>=44);
   await action(page,name).tap();
   await fit(page,width);
  };
  if(mode==='keyboard') {
   await page.keyboard.press('Tab');
   assert.equal(await page.locator(':focus').innerText(),'Skip to the exercise');
   await page.keyboard.press('Enter');
   await page.keyboard.press('Tab');
   assert.equal(await page.locator(':focus').innerText(),back);
   if(decision==='hold') await page.keyboard.press('Tab');
  }
  await press(decision);
  assert.equal(await page.locator('#customer').isVisible(),false);
  if(mode==='keyboard'&&decision==='partial') await page.keyboard.press('Tab');
  await press('confirm');
  assert.match(await page.locator('#balance').innerText(),/0 shipped · 24 open to fulfill/);
  assert.match(await page.locator('#preview').innerText(),/not promised a delivery date.*staffing is not confirmed/);
  if(decision==='partial') {
   await press('dispatch');
   assert.match(await page.locator('#balance').innerText(),/0 available to ship · 18 shipped · 6 open to fulfill/);
   assert.match(await page.locator('#balance').innerText(),/6 backordered/);
  } else {
   assert.match(await page.locator('#balance').innerText(),/18 reserved for this order · 0 on quality hold/);
  }
  assert.equal(await action(page,'dispatch').isVisible(),false);
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  if(mode==='keyboard') {
   await page.keyboard.press('Tab');
   assert.equal(await page.locator(':focus').getAttribute('id'),'reset');
   await page.keyboard.press('Enter');
  } else {
   await page.reload();
   await ready(page);
  }
  assert.match(await page.locator('#shipment').innerText(),/No shipment recorded/);
  await page.getByRole('link',{name:back}).click();
  await page.waitForURL(at+oldPath);
  await ready(page);
  assert.equal(await action(page,'release').isVisible(),true);
  assert.deepEqual(errors,[]);
 }
 for(const [server,at] of Object.entries(servers)) await t.test(server+' module routing and both keyboard decisions',async()=>{
  for(const decision of ['partial','hold']){
   const page=await browser.newPage({viewport:{width:1440,height:900}});
   try {await modules(page,at);await walk(page,at,decision,'keyboard',1440);} finally {await page.close();}
  }
 });
 const at=servers.filtered;
 for(const width of [320,390]) await t.test('filtered touch '+width+'px through both choices',async()=>{
  for(const decision of ['partial','hold']){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true});
   try {await walk(page,at,decision,'touch',width);} finally {await page.close();}
  }
 });
 await t.test('filtered no-script entry and return leave controls inactive',async()=>{
  const page=await browser.newPage({javaScriptEnabled:false});
  try {
   await page.goto(at+oldPath);
   await page.getByRole('link',{name:label}).click();
   await page.waitForURL(at+newPath);
   assert.match(await page.locator('noscript .notice').innerText(),/JavaScript is needed to record a simulated decision/);
   assert.match(await page.locator('#scenario').innerText(),/18 accepted units, six still in assembly/);
   assert.equal(await action(page,'dispatch').isVisible(),false);
   await page.getByRole('link',{name:back}).click();
   await page.waitForURL(at+oldPath);
  } finally {await page.close();}
 });
});

test('returning browser promotes and rolls back with ordinary navigation',async t=>{
 const load=dir=>{
  const manifest=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
  return new Map(manifest.files.map(({path})=>[path,readFileSync(join(dir,'site',path))]));
 };
 const packages={stage:load(stage),rollback:load(rollback)};
 const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css'};
 const hits=[];
 const maxAge=4;
 const entryPath=oldPath+'index.html';
 let selected='rollback';
 const server=createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname.slice(mount.length+1).replace(/\/$/,'/index.html');
  const body=packages[selected].get(path);
  if(!body) return res.writeHead(404,{'Cache-Control':'no-store'}).end('Not in package');
  hits.push({path,selected,at:Date.now()});
  res.writeHead(200,{'Content-Type':types[extname(path)]??'application/octet-stream',
   'X-Content-Type-Options':'nosniff',
   'Cache-Control':path===entryPath?'private, max-age='+maxAge+', must-revalidate':
    /\.(css|m?js)$/.test(path)?'private, max-age=600':'no-store'}).end(body);
 }).listen(0,'127.0.0.1');
 await once(server,'listening');
 let browser;
 t.after(async()=>{try {await browser?.close();} finally {await new Promise(resolve=>server.close(resolve));}});
 browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const page=await browser.newPage();
 const at='http://127.0.0.1:'+server.address().port+mount+'/';
 const launch=()=>page.getByRole('link',{name:label,exact:true});
 const entryHits=()=>hits.filter(h=>h.path===entryPath);
 const expire=hit=>sleep(Math.max(0,hit.at+(maxAge+1)*1000-Date.now()));
 await page.goto(at+oldPath);
 assert.equal(await launch().count(),0);
 const old=entryHits()[0];
 selected='stage';
 await page.goto(at+'missing-cache-observer');
 const html=await page.evaluate(async url=>await (await fetch(url)).text(),at+oldPath);
 assert.equal(html.includes(label),false);
 assert.equal(entryHits().length,1);
 await expire(old);
 await page.goto(at+oldPath);
 assert.equal(await launch().count(),1);
 const promoted=entryHits().find(h=>h.selected==='stage');
 assert.ok(promoted);
 await launch().click();
 await page.waitForURL(at+newPath);
 await ready(page);
 selected='rollback';
 await expire(promoted);
 await page.getByRole('link',{name:back}).click();
 await page.waitForURL(at+oldPath);
 assert.equal(await launch().count(),0);
 assert.equal(entryHits().at(-1).selected,'rollback');
 await runPrior(page,'move');
 for(const form of ['', 'index.html'])
  assert.equal((await page.goto(at+newPath+form)).status(),404);
 console.log('Local cache: 4 s entry HTML, 600 s modules/CSS. Old HTML was reused, then normal navigation picked up promotion and rollback after expiry. No forced reload.');
});
