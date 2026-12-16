'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const domains=['tools/bi-prototype/preview/','business-intelligence/'];
test('three invoice intake surfaces have no visitor file picker or download controls',()=>{
 for(const d of domains)for(const n of ['document-inbox','invoice-intake','invoice-batch']){
  const h=read(d+n+'.html'),js=read(d+n+'.js')+(n==='invoice-intake'?'':read(d+n+'-controller.js'));
  assert.doesNotMatch(h,/<input\b[^>]*type=["']file["']|<a\b[^>]*\bdownload(?:\s|=|>)|id="(?:inbox-(?:files|extract|download|source-download|receipts-download)|invoice-file|batch-file|download-batch-(?:template|preview))"/i,d+n);
  assert.doesNotMatch(js,/createObjectURL|\.download\s*=|\.files\b|arrayBuffer\(|navigator\.clipboard|showOpenFilePicker|showSaveFilePicker/,d+n);
 }
});
test('preloaded invoice examples, native decisions and on-screen evidence retained',()=>{
 for(const d of domains){
  const h=read(d+'document-inbox.html'),entry=read(d+'document-inbox.js'),js=read(d+'document-inbox-controller.js');
  if(d===domains[0]){
   assert.match(entry,/import \{mountInbox\} from '\.\/document-inbox-controller\.js'/);assert.match(entry,/mountInbox\(document\.getElementById\('main'\),/);
  }else{
   assert.match(entry,/import '\.\.\/scripts\/factory-bootstrap\.js';/);
   const boot=read('scripts/factory-bootstrap.js'),mounts=read('scripts/factory-mounted-routes.js');
   assert.match(boot,/inbox:\(\)=>import\('\.\/factory-views\/inbox\.js'\)/);assert.match(boot,/prepareFactoryMount\(target\.route\)/);
   assert.match(mounts,/inbox:\{load:\(\)=>import\('\.\.\/business-intelligence\/document-inbox-controller\.js'\),mount:'mountInbox'\}/);
   assert.match(mounts,/case 'inbox':return mount\(root,\{native,storage,batch,confirmChange,resolveLink,openReceipt/);
   assert.match(h,/<script[^>]+src=["'][^"']*factory-bootstrap\.js["']/);
  }
  for(const id of ['inbox-example','inbox-ubl-example','inbox-context-example','inbox-source-lines','inbox-fields','inbox-approve','inbox-reject','inbox-stage-button','inbox-receipts'])assert.ok(h.includes('id="'+id+'"'),id);
  for(const call of ['S.sources()','native.UBLInvoiceSamples.sources()','native.InboxContext.example(','Inbox.prepareCurrent(','Inbox.prepare(','Inbox.stage('])assert.ok(js.includes(call),call);
  assert.match(read(d+'invoice-intake.js'),/sort\(I\.sample\(\)/);
  const batch=read(d+'invoice-batch.html'),batchEntry=read(d+'invoice-batch.js'),batchJs=read(d+'invoice-batch-controller.js');
  if(d===domains[0]){
   assert.match(batchEntry,/import \{mountBatch\} from '\.\/invoice-batch-controller\.js'/);assert.match(batchEntry,/mountBatch\(document\.getElementById\('main'\),/);
  }else{
   assert.match(batchEntry,/import '\.\.\/scripts\/factory-bootstrap\.js';/);
   const boot=read('scripts/factory-bootstrap.js'),mounts=read('scripts/factory-mounted-routes.js');
   assert.match(boot,/batch:\(\)=>import\('\.\/factory-views\/batch\.js'\)/);assert.match(boot,/prepareFactoryMount\(target\.route\)/);
   assert.match(mounts,/batch:\{load:\(\)=>import\('\.\.\/business-intelligence\/invoice-batch-controller\.js'\),mount:'mountBatch'\}/);
   assert.match(mounts,/case 'machine':case 'work':case 'batch':return mount\(root,\{native,storage,batch,confirmChange\}\)/);
   assert.match(batch,/<script[^>]+src=["'][^"']*factory-bootstrap\.js["']/);
  }
  assert.match(batch,/<textarea id="batch-csv" readonly/);assert.match(batch,/id="batch-reference" readonly/);
  assert.match(batchJs,/B\.prepare\(nextSource==='example'\?example\.journey:current\(snapshot\.raw\),example\.csv,example\.batchId\)/);assert.match(batchJs,/B\.prepare\(example\.journey,example\.csv,example\.batchId\)/);
  assert.match(batchJs,/B\.stage\(preview,base\)/);assert.doesNotMatch(batchJs,/batch-csv'\)\.oninput|batch-reference'\)\.oninput/);
 }
});
