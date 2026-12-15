'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const domains=['tools/bi-prototype/preview/','business-intelligence/'];
test('three invoice intake surfaces have no visitor file picker or download controls',()=>{
 for(const d of domains)for(const n of ['document-inbox','invoice-intake','invoice-batch']){
  const h=read(d+n+'.html'),js=read(d+n+'.js');
  assert.doesNotMatch(h,/<input\b[^>]*type=["']file["']|<a\b[^>]*\bdownload(?:\s|=|>)|id="(?:inbox-(?:files|extract|download|source-download|receipts-download)|invoice-file|batch-file|download-batch-(?:template|preview))"/i,d+n);
  assert.doesNotMatch(js,/createObjectURL|\.download\s*=|\.files\b|arrayBuffer\(|navigator\.clipboard|showOpenFilePicker|showSaveFilePicker/,d+n);
 }
});
test('preloaded invoice examples, native decisions and on-screen evidence retained',()=>{
 for(const d of domains){
  const h=read(d+'document-inbox.html'),js=read(d+'document-inbox.js');
  for(const id of ['inbox-example','inbox-ubl-example','inbox-context-example','inbox-source-lines','inbox-fields','inbox-approve','inbox-reject','inbox-stage-button','inbox-receipts'])assert.ok(h.includes('id="'+id+'"'),id);
  for(const call of ['S.sources()','window.UBLInvoiceSamples.sources()','window.InboxContext.example(','Inbox.prepareCurrent(','Inbox.prepare(','Inbox.stage('])assert.ok(js.includes(call),call);
  assert.match(read(d+'invoice-intake.js'),/sort\(I\.sample\(\)/);
  const batch=read(d+'invoice-batch.html'),batchJs=read(d+'invoice-batch.js');
  assert.match(batch,/<textarea id="batch-csv" readonly/);assert.match(batch,/id="batch-reference" readonly/);
  assert.match(batchJs,/B\.prepare\(sourceJournal\(\),example\.csv,example\.batchId\)/);
  assert.match(batchJs,/B\.stage\(preview,base\)/);assert.doesNotMatch(batchJs,/batch-csv'\)\.oninput|batch-reference'\)\.oninput/);
 }
});
