// Test-only observation of native results; never expose arbitrary intake or a raw transfer in production.
import assert from 'node:assert/strict';
export async function observeInbox(page){
 await page.addInitScript(()=>{
  let api;
  window.__cf01NativePreview=null;window.__cf01NativeStage=null;
  Object.defineProperty(window,'DocumentInbox',{configurable:true,get:()=>api,set(value){
   api={...value};
   for(const name of ['prepare','prepareCurrent','stage']){
    api[name]=async(...args)=>{const result=await value[name](...args);if(name==='stage')window.__cf01NativeStage=structuredClone(result);else window.__cf01NativePreview=structuredClone(result);return result;};
   }
  }});
 });
}
export async function readEvidence(page){
 const model=await page.evaluate(()=>window.__cf01NativePreview);
 assert.ok(model,'Native model must have been observed before DOM comparison');
 const keys={sources:'sourceItems',extraction:'extractionReviews',copies:'exactCopies',documents:'documents',ready:'readyDocuments',corrections:'pendingCorrections'};
 for(const [id,field] of Object.entries(keys))assert.equal(Number(await page.locator('[data-inbox-measure='+id+'] strong').innerText()),model.counts[field],id);
 assert.equal(await page.locator('input[type=file],a[download],#inbox-download,#inbox-extract,#inbox-source-download,#inbox-receipts-download').count(),0);
 return model;
}
export async function inspectSource(page,row,{keepSelection=false}={}){
 if(!keepSelection)await page.getByRole('button',{name:row.name,exact:true}).click();
 assert.match(await page.locator('#inbox-detail-heading').innerText(),new RegExp(row.id));
 const meta=await page.locator('#inbox-source-meta').textContent();
 assert.ok(meta.includes(row.sha256));assert.ok(meta.includes(String(row.byteLength)+' / '+row.mediaType));assert.ok(meta.includes(row.key));
 const shown=await page.locator('#inbox-source-lines .inbox-source-line').allTextContents();
 assert.deepEqual(shown.map((line,index)=>line.slice(String(index+1).padStart(2,' ').length+2)),row.content.split(/\r\n|\n/));
 assert.equal(await page.locator('#inbox-fields tr').count(),row.extraction.fields.length);
 return row;
}
// Explicit test fixtures replace only the built-in provider in the isolated test page.
// The actual visitor control, validation, render, role checks and journal writes remain native.
export async function fixtureSample(page,rows,kind='guided'){
 await page.evaluate(({rows,kind})=>{
  const name=kind==='current'?'InboxContext':kind==='xml'?'UBLInvoiceSamples':'InboxSamples',old=window[name];
  const method=kind==='current'?'example':'sources';
  if(kind==='guided'){const original=old[method];old[method]=()=>rows;window.__cf01RestoreProvider=()=>{old[method]=original;delete window.__cf01RestoreProvider;};}
  else {window[name]={...old,[method]:()=>rows};window.__cf01RestoreProvider=()=>{window[name]=old;delete window.__cf01RestoreProvider;};}
 },{rows,kind});
 await page.locator(kind==='current'?'#inbox-context-example':kind==='xml'?'#inbox-ubl-example':'#inbox-example').click();
 await page.waitForFunction(()=>!document.getElementById('inbox-results').hidden&&document.getElementById('inbox-results').getAttribute('aria-busy')==='false');
 await page.evaluate(()=>window.__cf01RestoreProvider());
}
export const envelope=(id,name,content,mediaType='text/plain',order=0)=>({id,name,mediaType,content,receivedAt:null,receivedAtUnknownReason:'Test-only fictional source; capture timestamp unknown.',order});
export async function noTransfers(page){const events=[];for(const name of ['download','filechooser'])page.on(name,()=>events.push(name));return()=>assert.deepEqual(events,[]);}
