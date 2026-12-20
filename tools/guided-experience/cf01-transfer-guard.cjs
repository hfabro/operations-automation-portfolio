'use strict';
const assert=require('node:assert/strict');
// Test-only, passive instrumentation. No application hook, no storage mutation, no raw value logging.
function scanDocument(){
 const found=[],add=(kind,node,detail)=>found.push({kind,control:node.id||node.getAttribute('data-action')||node.tagName,detail});
 for(const n of document.querySelectorAll('input[type=file],a[download],[contenteditable=true],[ondrop],[onpaste]'))add('transfer-control',n,n.tagName+' '+(n.getAttribute('type')||''));
 for(const a of document.querySelectorAll('a[href],area[href]')){
  const raw=a.getAttribute('href')||'';let url;try{url=new URL(raw,location.href)}catch{continue}
  if(/^(blob:|data:)/i.test(raw)||url.origin===location.origin&&/\.(pdf|json|csv|tsv|xml|zip|xlsx?|docx?|pptx?|7z|gz|bak|sql)(?:$)/i.test(url.pathname))add('actionable-file-link',a,url.pathname.slice(0,180));
 }
 for(const n of document.querySelectorAll('button,input[type=button],input[type=submit],a,[role=button]')){
  const label=(n.getAttribute('aria-label')||n.value||n.textContent||'').trim().replace(/\s+/g,' ');
  if(/^(download|upload|export|import file|import layout|save (?:file|checkpoint|progress|report)|restore (?:file|checkpoint|progress)|copy (?:assistant|instructions|json|evidence)|paste (?:json|csv|xml|source))\b/i.test(label))add('transfer-action',n,label.slice(0,100));
 }
 for(const n of document.querySelectorAll('#batch-csv,#batch-reference'))if(!n.readOnly)add('arbitrary-source-input',n,'Source must be read-only');
 for(const n of document.querySelectorAll('#inbox-files,#invoice-file,#batch-file,#import-file,#checkpoint-file,#inbox-extract,#copy-assistant-instructions'))add('retired-control',n,'Retired visitor transfer');
 return found;
}
function install(scanSource){
 const state={events:[],storage:[],capabilities:[],registrations:[]};Object.defineProperty(window,'__cf01TransferAudit',{value:state,configurable:false});
 const add=(kind,detail)=>{const item={kind,detail};if(!state.events.some(x=>x.kind===kind&&x.detail===detail))state.events.push(item)};
 const track=(op,target,key)=>{const item={op,target,key:typeof key==='string'?key:'(non-string or all keys)'};if(!state.storage.some(x=>JSON.stringify(x)===JSON.stringify(item)))state.storage.push(item)};
 function wrap(obj,name,kind,qualify=()=>true){
  if(!obj||typeof obj[name]!=='function'){state.capabilities.push(name+': unavailable');return;}
  const original=obj[name];try{Object.defineProperty(obj,name,{configurable:true,writable:true,value:function(...args){if(qualify.call(this,args))add(kind,name);return original.apply(this,args)}});state.capabilities.push(name+': instrumented')}catch{state.capabilities.push(name+': not instrumentable')}
 }
 for(const name of ['showOpenFilePicker','showSaveFilePicker','showDirectoryPicker'])wrap(window,name,'picker-api');
 wrap(URL,'createObjectURL','blob-url');
 for(const name of ['readAsText','readAsArrayBuffer','readAsDataURL','readAsBinaryString'])wrap(window.FileReader?.prototype,name,'file-reader');
 for(const name of ['arrayBuffer','text','stream','slice'])wrap(window.Blob?.prototype,name,'file-api',function(){return typeof File!=='undefined'&&this instanceof File});
 for(const name of ['read','readText','write','writeText'])wrap(window.Clipboard?.prototype,name,'clipboard-api');
 wrap(Document.prototype,'execCommand','clipboard-api',args=>/^(copy|cut|paste)$/i.test(String(args[0])));
 wrap(window.DataTransfer?.prototype,'getData','drag-drop-api');
 for(const name of ['getAsFile','getAsString','webkitGetAsEntry','getAsFileSystemHandle'])wrap(window.DataTransferItem?.prototype,name,'drag-drop-api');
 const listen=EventTarget.prototype.addEventListener;
 EventTarget.prototype.addEventListener=function(type,...args){
  if(/^(drop|dragenter|dragover|paste)$/i.test(String(type))){
   add('transfer-listener',String(type));
   // Capture the raw registration separately, including repeated types/phases.
   const [callback,options]=args;
   state.registrations.push({type:String(type),target:this.id||this.nodeName||null,
    capture:typeof options==='boolean'?options:!!options?.capture,callbackType:typeof callback,
    stack:new Error().stack??''});
  }
  return listen.call(this,type,...args);
 };
 for(const [obj,name,kind] of [[window.HTMLInputElement?.prototype,'files','file-input-api'],[window.DataTransfer?.prototype,'files','drag-drop-api']]){
  const d=obj&&Object.getOwnPropertyDescriptor(obj,name);if(d?.get&&d.configurable){Object.defineProperty(obj,name,{...d,get(){add(kind,name);return d.get.call(this)}});state.capabilities.push(name+': getter instrumented')}
 }
 for(const op of ['getItem','setItem','removeItem','clear','key']){const original=Storage.prototype[op];if(typeof original==='function')Storage.prototype[op]=function(...args){let target='Storage';try{target=this===sessionStorage?'sessionStorage':this===localStorage?'localStorage':target}catch{}track(op,target,args[0]);return original.apply(this,args)}}
 // Observe short-lived dynamically inserted controls before removal. Full scan occurs separately at each checkpoint.
 const observer=new MutationObserver(records=>{for(const record of records)for(const n of record.addedNodes)if(n.nodeType===1){
  const selector='input[type=file],a[download],[contenteditable=true],[ondrop],[onpaste]';
  if(n.matches(selector)||n.querySelector(selector))add('dynamic-transfer-control',n.id||n.tagName);
 }});
 observer.observe(document,{childList:true,subtree:true});
}
async function attach(context){
 const events=[];const seen=new WeakSet();
 function page(p){if(seen.has(p))return;seen.add(p);p.on('download',()=>events.push({kind:'download-event',detail:'Browser download'}));p.on('filechooser',()=>events.push({kind:'filechooser-event',detail:'Browser chooser'}));}
 context.on('page',page);for(const p of context.pages())page(p);
 await context.addInitScript(install);
 return {async inspect(p){const controls=await p.evaluate(scanDocument),runtime=await p.evaluate(()=>window.__cf01TransferAudit||null);
   return {findings:[...events,...controls,...(runtime?.events||[])],registrations:runtime?.registrations||[],storage:runtime?.storage||[],capabilities:runtime?.capabilities||[],instrumented:!!runtime};},events};
}
async function sensitivity(browser,url){
 const context=await browser.newContext({acceptDownloads:false});const monitor=await attach(context);const p=await context.newPage();
 await p.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><input id="positive-file" type="file"><a id="positive-download" download="test.txt" href="data:text/plain,fixture">Download fixture</a><a href="test.csv">Data</a><textarea id="batch-csv"></textarea><button id="positive-copy">Copy fixture</button>'}));
 await p.goto(url);
 const chosen=p.waitForEvent('filechooser');await p.locator('#positive-file').click();await chosen;
 const downloaded=p.waitForEvent('download');await p.locator('#positive-download').click();await downloaded;
 await p.evaluate(()=>{document.addEventListener('drop',()=>{});document.addEventListener('paste',()=>{});const reader=new FileReader();reader.readAsText(new Blob(['test']));const file=new File(['test'],'fixture.txt');file.text();document.querySelector('#positive-file').files;const u=URL.createObjectURL(new Blob(['test']));URL.revokeObjectURL(u);document.execCommand('copy');const n=document.createElement('input');n.type='file';document.body.append(n);n.remove();sessionStorage.setItem('cf01-positive-test','fixture');sessionStorage.getItem('cf01-positive-test');sessionStorage.removeItem('cf01-positive-test');});
 await p.evaluate(()=>{const transfer=new DataTransfer();transfer.setData('text/plain','test');transfer.getData('text/plain');void transfer.files;});
 const result=await monitor.inspect(p),kinds=new Set(result.findings.map(x=>x.kind));for(const kind of ['transfer-control','actionable-file-link','arbitrary-source-input','filechooser-event','download-event','transfer-listener','file-reader','file-api','file-input-api','blob-url','clipboard-api','dynamic-transfer-control','drag-drop-api','transfer-action'])assert.ok(kinds.has(kind),kind+' not detected');
 for(const op of ['getItem','setItem','removeItem'])assert.ok(result.storage.some(x=>x.op===op&&x.key==='cf01-positive-test'),op);
 await context.close();return {kinds:[...kinds].sort(),storageOperations:result.storage.length};
}
module.exports={attach,sensitivity,scanDocument};
