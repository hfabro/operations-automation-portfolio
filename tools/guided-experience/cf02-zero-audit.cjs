'use strict';
// Test-only instrumentation. Never loaded by public application pages.
// A storage facade supplies named-property coverage; denied mode throws at the
// normal Window access boundary. Native storage is held privately for setup/inspection.
function installZeroAudit({keys=[],denied=false}={}) {
 const events=[],hooks=[],missing=[];
 const emit=(kind,operation)=>events.push({kind,operation});
 const own=Object.getOwnPropertyDescriptor;
 function property(object,key,kind,descriptor){
  const d=object&&own(object,key);
  if(!d?.configurable){missing.push(kind);return false;}
  Object.defineProperty(object,key,descriptor(d));hooks.push(kind);return true;
 }
 function method(object,key,kind){
  const d=object&&own(object,key);
  if(!d||typeof d.value!=='function'||!d.configurable){missing.push(kind);return false;}
  Object.defineProperty(object,key,{...d,value:function(...args){emit(kind,'call');return Reflect.apply(d.value,this,args);}});
  hooks.push(kind);return true;
 }
 const nativeGet=Storage.prototype.getItem,stores={};
 for(const key of ['localStorage','sessionStorage']){
  const d=own(window,key);
  if(!d?.get||!d.configurable){missing.push('window.'+key);continue;}
  let target;
  try{target=Reflect.apply(d.get,window,[]);}catch{missing.push('native.'+key);continue;}
  stores[key]=target;
  const methods=new Set(['getItem','setItem','removeItem','clear','key']);
  const facade=new Proxy(target,{
   get(t,p){if(methods.has(p)){const fn=Reflect.get(t,p,t);return (...args)=>{emit(key+'.method',p);return Reflect.apply(fn,t,args);};}
    if(typeof p==='string')emit(key+'.property','get');
    return Reflect.get(t,p,t);},
   set(t,p,v){emit(key+'.property','set');return Reflect.set(t,p,v,t);},
   deleteProperty(t,p){emit(key+'.property','delete');return Reflect.deleteProperty(t,p);},
   defineProperty(t,p,d){emit(key+'.property','define');return Reflect.defineProperty(t,p,d);},
   has(t,p){emit(key+'.property','has');return Reflect.has(t,p);},
   ownKeys(t){emit(key+'.property','enumerate');return Reflect.ownKeys(t);},
   getOwnPropertyDescriptor(t,p){emit(key+'.property','descriptor');return Reflect.getOwnPropertyDescriptor(t,p);}
  });
  property(window,key,'window.'+key,d=>({...d,get(){
   emit('window.'+key,'get');
   if(denied)throw new DOMException('Storage denied by test','SecurityError');
   return facade;
  }}));
 }
 for(const key of ['getItem','setItem','removeItem','clear','key'])method(Storage.prototype,key,'Storage.prototype.'+key);
 property(Storage.prototype,'length','Storage.length',d=>({...d,get(){emit('Storage.length','get');return Reflect.apply(d.get,this,[]);}}));
 for(const key of ['indexedDB','caches']){
  property(window,key,'window.'+key,d=>({...d,get(){emit('window.'+key,'get');if(denied)throw new DOMException('Persistence denied by test','SecurityError');return Reflect.apply(d.get,this,[]);}}));
 }
 property(Document.prototype,'cookie','document.cookie',d=>({...d,
  get(){emit('document.cookie','get');if(denied)throw new DOMException('Cookie access denied by test','SecurityError');return Reflect.apply(d.get,this,[]);},
  set(value){emit('document.cookie','set');if(denied)throw new DOMException('Cookie access denied by test','SecurityError');return Reflect.apply(d.set,this,[value]);}
 }));
 for(const [ctor,names] of [
  ['IDBFactory',['open','deleteDatabase','databases']],
  ['IDBDatabase',['transaction','createObjectStore','deleteObjectStore']],
  ['IDBObjectStore',['add','put','delete','clear','get','getAll','openCursor']],
  ['CacheStorage',['open','match','delete','has','keys']],
  ['Cache',['put','add','addAll','delete','match','matchAll','keys']],
  ['Clipboard',['read','readText','write','writeText']],
  ['FileReader',['readAsArrayBuffer','readAsBinaryString','readAsDataURL','readAsText']],
  ['ServiceWorkerContainer',['register']],
  ['WebSocket',['send']],
  ['Navigator',['sendBeacon']]
 ])for(const name of names)method(window[ctor]?.prototype,name,ctor+'.'+name);
 for(const name of ['showOpenFilePicker','showSaveFilePicker','showDirectoryPicker'])method(window,name,name);
 for(const [ctor,key] of [['HTMLInputElement','files'],['DataTransfer','files'],['Navigator','clipboard']]){
  property(window[ctor]?.prototype,key,ctor+'.'+key,d=>({...d,get(){emit(ctor+'.'+key,'get');return Reflect.apply(d.get,this,[]);}}));
 }
 method(URL,'createObjectURL','URL.createObjectURL');
 for(const type of ['copy','cut','paste','drop'])document.addEventListener(type,()=>emit('document.event',type),true);
 // Do not retain values, filenames, cookie contents, payloads or clipboard contents in event logs.
 Object.defineProperty(window,'__cf02ZeroAudit',{value:Object.freeze({
  inspect:()=>({events:events.slice(),hooks:hooks.slice(),missing:missing.slice(),
   sentinels:Object.fromEntries(Object.entries(stores).map(([name,store])=>[name,Object.fromEntries(keys.map(key=>[key,Reflect.apply(nativeGet,store,[key])]))]))})
 })});
}
module.exports={installZeroAudit};
if(require.main===module)(async()=>{
 const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{once}=require('node:events'),path=require('node:path'),{randomInt}=require('node:crypto');
 const engine=process.env.BROWSER_ENGINE||'chromium',pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
 assert.ok(['chromium','firefox','webkit'].includes(engine));
 const root=path.resolve(__dirname,'../..'),port=randomInt(8700,9000),mount='/operations-automation-portfolio',origin='http://127.0.0.1:'+port,base=origin+mount+'/',setup=base+'__cf02_zero_setup',sink=base+'__cf02_zero_sink';
 const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
 let browser;
 try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('Preview exited '+code)})]);
  browser=await pw[engine].launch(engine==='chromium'?{args:['--no-sandbox']}:{});
  const seeds={'portfolio-theme':'dark','portfolio-phase2-connected-v1':'legacy-purchasing','cf02-zero-unrelated':'untouched'};
  const keys=Object.keys(seeds),context=await browser.newContext({acceptDownloads:false,colorScheme:'light'});
  await context.route(setup,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Isolated detector controls</title><input id="pick" type="file"><a id="download" download="control.txt">Control</a>'}));
  await context.route(sink,r=>r.fulfill({status:200,contentType:'text/plain',body:'isolated test'}));
  async function prepare(denied){
   const page=await context.newPage();
   await page.goto(setup);
   await page.evaluate(values=>{for(const store of [localStorage,sessionStorage])for(const [key,value] of Object.entries(values))store.setItem(key,value);},seeds);
   await page.addInitScript(installZeroAudit,{keys,denied});await page.reload();
   const inspect=()=>page.evaluate(()=>window.__cf02ZeroAudit.inspect());
   const initial=await inspect();assert.deepEqual(initial.events,[]);assert.deepEqual(initial.sentinels,{localStorage:seeds,sessionStorage:seeds});
   for(const hook of ['window.localStorage','window.sessionStorage','Storage.prototype.getItem','Storage.length','window.indexedDB','window.caches','document.cookie','HTMLInputElement.files','FileReader.readAsText','URL.createObjectURL','Navigator.sendBeacon']){
    assert.ok(initial.hooks.includes(hook),'Required detector unavailable: '+hook+' '+JSON.stringify(initial.missing));
   }
   return {page,inspect};
  }
  const {page,inspect}=await prepare(false),network=[],transfers=[];
  page.on('request',r=>{if(r.method()!=='GET'&&r.method()!=='HEAD')network.push(r.method());});
  page.on('filechooser',()=>transfers.push('filechooser'));page.on('download',()=>transfers.push('download'));
  const features=await page.evaluate(async sink=>{
   for(const store of [localStorage,sessionStorage]){
    store.getItem('cf02-zero-unrelated');store.setItem('cf02-positive','test');store.removeItem('cf02-positive');
    store['cf02-positive']='test';void store['cf02-positive'];void ('cf02-positive' in store);Object.keys(store);delete store['cf02-positive'];void store.length;
   }
   document.cookie='cf02_positive=1; SameSite=Lax';void document.cookie;document.cookie='cf02_positive=; Max-Age=0; SameSite=Lax';
   const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('cf02-positive',1);r.onupgradeneeded=()=>r.result.createObjectStore('control');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
   db.close();await new Promise((resolve,reject)=>{const r=indexedDB.deleteDatabase('cf02-positive');r.onsuccess=resolve;r.onerror=()=>reject(r.error);});
   const cache=await caches.open('cf02-positive');await cache.put(sink,new Response('isolated control'));await cache.match(sink);await caches.delete('cf02-positive');
   const clipboard=!!navigator.clipboard;if(clipboard){try{await navigator.clipboard.writeText('isolated control');}catch{}}
   void document.querySelector('#pick').files;
   await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=resolve;r.onerror=reject;r.readAsText(new Blob(['test']));});
   const url=URL.createObjectURL(new Blob(['control'],{type:'text/plain'}));document.querySelector('#download').href=url;
   await fetch(sink,{method:'POST',body:'isolated control'});
   return {clipboard};
  },sink);
  const chooser=page.waitForEvent('filechooser');await page.locator('#pick').click();await chooser;
  const download=page.waitForEvent('download');await page.locator('#download').click();await download;
  const positive=await inspect();const has=(kind,operation)=>positive.events.some(e=>e.kind===kind&&(!operation||e.operation===operation));
  for(const name of ['localStorage','sessionStorage']){
   for(const op of ['getItem','setItem','removeItem'])assert.ok(has(name+'.method',op),name+' '+op);
   for(const op of ['get','set','delete','has','enumerate'])assert.ok(has(name+'.property',op),name+' '+op);
  }
  for(const [kind,operation] of [['document.cookie','get'],['document.cookie','set'],['IDBFactory.open'],['IDBFactory.deleteDatabase'],['CacheStorage.open'],['Cache.put'],['Cache.match'],['CacheStorage.delete'],['HTMLInputElement.files'],['FileReader.readAsText'],['URL.createObjectURL']])assert.ok(has(kind,operation),kind);
  if(features.clipboard)assert.ok(has('Clipboard.writeText')||has('Navigator.clipboard'),'Clipboard detector');
  assert.deepEqual(positive.sentinels,{localStorage:seeds,sessionStorage:seeds});assert.ok(network.includes('POST'));assert.deepEqual(transfers,['filechooser','download']);
  await page.close();
  const blocked=await prepare(true);
  const deniedResult=await blocked.page.evaluate(()=>Object.fromEntries(Object.entries({
   localStorage:()=>localStorage.getItem('cf02-zero-unrelated'),sessionStorage:()=>sessionStorage.test,indexedDB:()=>indexedDB.open('cf02-positive'),caches:()=>caches.open('cf02-positive'),cookie:()=>document.cookie
  }).map(([key,fn])=>{try{fn();return [key,false];}catch(e){return [key,e.name==='SecurityError'];}})));
  assert.ok(Object.values(deniedResult).every(Boolean));const deniedAudit=await blocked.inspect();assert.deepEqual(deniedAudit.sentinels,{localStorage:seeds,sessionStorage:seeds});
  console.log('CF02_ZERO_DETECTOR_PASS '+JSON.stringify({engine,version:browser.version(),hooks:positive.hooks,optionalUnavailable:positive.missing,positiveEventKinds:[...new Set(positive.events.map(e=>e.kind+':'+e.operation))],network,transfers,denied:deniedResult,unchangedSentinels:true,scope:'isolated controls only; not public-route acceptance'}));
  await context.close();
 }finally{await browser?.close();server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
