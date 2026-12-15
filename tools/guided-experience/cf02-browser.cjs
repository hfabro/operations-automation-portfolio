'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events'),{randomInt,createHash}=require('node:crypto');
const {exercise}=require('./cf02-memory.test.cjs');
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright'),engine=process.env.BROWSER_ENGINE||'chromium',root=path.resolve(__dirname,'../..');
const port=randomInt(8700,9000),mount='/operations-automation-portfolio',origin='http://127.0.0.1:'+port,base=origin+mount+'/',host=base+'tools/guided-experience/cf02-proof-host.html',moduleURL=base+'tools/guided-experience/cf02-proof-host.mjs',setup=base+'__cf02_setup';
const normalize=x=>JSON.parse(JSON.stringify(x));
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
function monitor(keys){
 // Setup snapshots use captured original methods; measured app calls use instrumented originals.
 const stores={local:window.localStorage,session:window.sessionStorage},proto=Storage.prototype;
 const get=proto.getItem,events=[],instrumented=[];
 const record=(kind,key)=>events.push({kind,key:key===undefined?null:String(key)});
 for(const name of ['getItem','setItem','removeItem','clear','key']){
  const original=proto[name];Object.defineProperty(proto,name,{configurable:true,writable:true,value:function(...args){record('Storage.'+name,args[0]);return Reflect.apply(original,this,args);}});instrumented.push('Storage.'+name);
 }
 const length=Object.getOwnPropertyDescriptor(proto,'length');if(length?.configurable){Object.defineProperty(proto,'length',{...length,get(){record('Storage.length');return length.get.call(this);}});instrumented.push('Storage.length');}
 for(const key of ['localStorage','sessionStorage','indexedDB','caches']){
  const descriptor=Object.getOwnPropertyDescriptor(window,key);
  if(descriptor?.configurable&&descriptor.get){Object.defineProperty(window,key,{...descriptor,get(){record('window.'+key);return descriptor.get.call(this);}});instrumented.push('window.'+key);}
 }
 const cookie=Object.getOwnPropertyDescriptor(Document.prototype,'cookie');
 if(cookie?.configurable){Object.defineProperty(Document.prototype,'cookie',{...cookie,get(){record('cookie.read');return cookie.get.call(this);},set(value){record('cookie.write');return cookie.set.call(this,value);}});instrumented.push('cookie');}
 // Original methods read sentinels only on explicit harness request, never as an application action.
 Object.defineProperty(window,'__cf02Audit',{value:Object.freeze({inspect:()=>({events:[...events],instrumented:[...instrumented],sentinels:Object.fromEntries(Object.entries(stores).map(([id,storage])=>[id,Object.fromEntries(keys.map(key=>[key,get.call(storage,key)]))]))})})});
}
module.exports={monitor};
if(require.main===module)(async()=>{
 const expected=await exercise(),{registry}=await import('./cf02-proof-host.mjs');
 assert.equal(digest(expected),'94b9c76a5cbe0737cfed813ff17fdbe982be2c4a3983d47c40cde63b11ecc4c0','D3 native trace unchanged');
 const seeds=Object.fromEntries(registry.map(({id,key})=>[key,id==='ladder'?expected.distinct.ladder:id==='stock'?expected.distinct.stock:id==='ca01'?expected.monitor.raw:expected.work.sources[id]]));
 seeds['cf02-unrelated-sentinel']='unchanged';assert.ok(Object.values(seeds).every(x=>typeof x==='string'));
 const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
 let browser;
 try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('Preview exited '+code)})]);
  browser=await playwright[engine].launch();const context=await browser.newContext({acceptDownloads:false,viewport:{width:1440,height:900}});
  const extracted=await context.request.get(base+'scripts/factory-session.js');assert.equal(extracted.status(),200,'Actual public session module must be served by unchanged preview');assert.match(extracted.headers()['content-type'],/javascript/);
  const denied=await context.request.get(host);assert.equal(denied.status(),404,'Normal server must exclude test host');
  await context.route(host,route=>route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:fs.readFileSync(path.join(__dirname,'cf02-proof-host.html'))}));
  await context.route(moduleURL,route=>route.fulfill({status:200,contentType:'text/javascript; charset=utf-8',body:fs.readFileSync(path.join(__dirname,'cf02-proof-host.mjs'))}));
  await context.route(setup,route=>route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:'<!doctype html><title>Test setup only</title>'}));
  const page=await context.newPage();await page.goto(setup);
  await page.evaluate(values=>{for(const storage of [localStorage,sessionStorage])for(const [key,value] of Object.entries(values))storage.setItem(key,value);},seeds);
  await page.addInitScript(monitor,Object.keys(seeds));
  const errors=[],requests=[],failed=[],transfers=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/Content Security Policy|Refused to/i.test(m.text()))errors.push(m.text());});
  page.on('request',r=>requests.push({url:r.url(),method:r.method()}));page.on('requestfailed',r=>failed.push(r.url()));
  page.on('download',()=>transfers.push('download'));page.on('filechooser',()=>transfers.push('filechooser'));
  await page.goto(host);await page.waitForFunction(()=>!!window.cf02Proof);
  const audit=()=>page.evaluate(()=>window.__cf02Audit.inspect());
  const snapshot=id=>page.evaluate(id=>window.cf02Proof.snapshot(id),id);
  const stats=id=>page.evaluate(id=>window.cf02Proof.stats(id),id);
  const click=async(id,action)=>{await page.locator('#'+id+'-'+action).click();await page.waitForFunction(([id,action])=>window.cf02Proof.result(id,action)!==null,[id,action]);const r=await page.evaluate(([id,action])=>window.cf02Proof.result(id,action),[id,action]);assert.equal(r.ok,true,r.error);return r.value;};
  const eq=(a,b)=>assert.deepEqual(normalize(a),normalize(b));
  eq(await snapshot('a'),expected.empty);eq(await snapshot('b'),expected.empty);
  eq(await click('b','monitor'),expected.monitor);eq(await click('a','monitor'),expected.first);
  await click('a','resetCA');eq(await snapshot('a'),expected.empty);eq(await snapshot('b'),expected.bBefore);
  eq(await click('a','release'),expected.release);eq(await click('a','lakeside'),expected.lakeside);
  assert.equal((await stats('a')).captures,0);eq(await click('a','capture'),expected.beforeWork);
  eq(await click('a','complete'),expected.work);eq(await click('a','capture'),expected.final);
  eq(await click('a','distinct'),expected.distinct);eq(await snapshot('a'),expected.work.sources);
  eq(await snapshot('b'),expected.bBefore);await click('a','restart');eq(await snapshot('a'),expected.empty);eq(await snapshot('b'),expected.bBefore);
  eq(await click('a','capture'),expected.clean);
  const beforeReload=await audit();assert.deepEqual(beforeReload.events,[]);eq(beforeReload.sentinels,{local:seeds,session:seeds});
  await page.reload();await page.waitForFunction(()=>!!window.cf02Proof);
  eq(await snapshot('a'),expected.empty);eq(await snapshot('b'),expected.empty);assert.equal((await stats('a')).captures,0);
  eq(await click('a','capture'),expected.clean);
  const afterReload=await audit();assert.deepEqual(afterReload.events,[]);eq(afterReload.sentinels,{local:seeds,session:seeds});
  assert.equal(page.frames().length,1);assert.equal(new URL(page.url()).search,'');assert.equal(new URL(page.url()).hash,'');
  assert.ok(requests.every(x=>new URL(x.url).origin===origin&&x.method==='GET'),JSON.stringify(requests));
  assert.ok(requests.some(x=>x.url===base+'scripts/factory-session.js'),'Actual extracted module loaded');
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);assert.deepEqual(transfers,[]);
  // Positive monitor test is isolated from measured host execution and its sentinel checks.
  const positive=await context.newPage();await positive.addInitScript(monitor,Object.keys(seeds));await positive.goto(setup);
  await positive.evaluate(()=>{sessionStorage.getItem('cf02-unrelated-sentinel');sessionStorage.setItem('cf02-positive','test');sessionStorage.removeItem('cf02-positive');localStorage.getItem('cf02-unrelated-sentinel');});
  const detected=await positive.evaluate(()=>window.__cf02Audit.inspect().events);
  assert.ok(detected.some(x=>x.kind==='Storage.getItem')&&detected.some(x=>x.kind==='Storage.setItem')&&detected.some(x=>x.kind==='Storage.removeItem'));
  await positive.close();
  const report={engine,version:browser.version(),scope:'test-only host routed by harness; unchanged public scripts and strict existing CSP; no production controller migration',routes:{normalHost:denied.status(),actualModule:extracted.status(),host:200,frames:1,requestCount:requests.length,origins:[...new Set(requests.map(x=>new URL(x.url).origin))],methods:[...new Set(requests.map(x=>x.method))]},registry,traceDigest:digest(expected),ca01Steps:expected.release.length,lakesideSteps:expected.lakeside.length,measured:{beforeReload:beforeReload.events,afterReload:afterReload.events},instrumented:afterReload.instrumented,positive:detected,sentinelsUnchanged:true,resetIsolation:true,reloadClean:true,errors,failed,transfers};
  const out=process.env.CF02_PROOF_OUTPUT;if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'native-trace.json'),JSON.stringify(expected,null,2));fs.writeFileSync(path.join(out,'browser-proof.json'),JSON.stringify(report,null,2));}
  console.log('CF02_BROWSER_PROOF '+JSON.stringify(report));await context.close();
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
