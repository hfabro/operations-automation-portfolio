'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const domains=['tools/bi-prototype/preview/','business-intelligence/'];
const bootstrapPath='../'+require('../factory-bootstrap-path.cjs');
const exactImport=entry=>assert.equal(entry,"// Generated compatibility entry; factory bootstrap owns the temporary session.\nimport '"+bootstrapPath+"';\n");
const exactScript=html=>assert.deepEqual([...html.matchAll(/<script\b[^>]*\ssrc\s*=\s*(["'])([^"']*factory-bootstrap\.js[^"']*)\1[^>]*>/gi)].map(m=>m[2]),[bootstrapPath]);
test('canonical bootstrap identity matches served bytes and rejects missing, duplicate or wrong references',()=>{
 const digest=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,'scripts/factory-bootstrap.js'))).digest('hex');
 assert.equal(bootstrapPath,'../scripts/factory-bootstrap.js?v='+digest.slice(0,16));
 const entry="// Generated compatibility entry; factory bootstrap owns the temporary session.\nimport '"+bootstrapPath+"';\n";
 const script='<script type="module" src="'+bootstrapPath+'"></script>';
 exactImport(entry);exactScript(script);
 for(const bad of ['',entry+entry,entry.replace(bootstrapPath,'../scripts/factory-bootstrap.js'),entry.replace(bootstrapPath,'../scripts/factory-bootstrap.js?v=wrong')])assert.throws(()=>exactImport(bad),{name:'AssertionError'});
 for(const bad of ['',script+script,script.replace(bootstrapPath,'../scripts/factory-bootstrap.js'),script.replace(bootstrapPath,'../scripts/factory-bootstrap.js?v=wrong')])assert.throws(()=>exactScript(bad),{name:'AssertionError'});
});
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
   exactImport(entry);
   const boot=read('scripts/factory-bootstrap.js'),mounts=read('scripts/factory-mounted-routes.js');
   assert.ok(boot.includes("inbox:()=>import('./factory-views/inbox.js?v="+require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,'scripts/factory-views/inbox.js'))).digest('hex').slice(0,16)+"')"));assert.match(boot,/prepareFactoryMount\(target\.route\)/);
   const inboxDigest=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,'business-intelligence/document-inbox-controller.js'))).digest('hex').slice(0,16);
   assert.ok(mounts.includes("inbox:{load:()=>import('../business-intelligence/document-inbox-controller.js?v="+inboxDigest+"'),mount:'mountInbox'}"));
   assert.match(mounts,/case 'inbox':return mount\(root,\{native,storage,batch,confirmChange,resolveLink,openReceipt/);
   exactScript(h);
  }
  for(const id of ['inbox-example','inbox-ubl-example','inbox-context-example','inbox-source-lines','inbox-fields','inbox-approve','inbox-reject','inbox-stage-button','inbox-receipts'])assert.ok(h.includes('id="'+id+'"'),id);
  for(const call of ['S.sources()','native.UBLInvoiceSamples.sources()','native.InboxContext.example(','Inbox.prepareCurrent(','Inbox.prepare(','Inbox.stage('])assert.ok(js.includes(call),call);
  assert.match(read(d+'invoice-intake.js'),/sort\(I\.sample\(\)/);
  const batch=read(d+'invoice-batch.html'),batchEntry=read(d+'invoice-batch.js'),batchJs=read(d+'invoice-batch-controller.js');
  if(d===domains[0]){
   assert.match(batchEntry,/import \{mountBatch\} from '\.\/invoice-batch-controller\.js'/);assert.match(batchEntry,/mountBatch\(document\.getElementById\('main'\),/);
  }else{
   exactImport(batchEntry);
   const boot=read('scripts/factory-bootstrap.js'),mounts=read('scripts/factory-mounted-routes.js');
   assert.ok(boot.includes("batch:()=>import('./factory-views/batch.js?v="+require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,'scripts/factory-views/batch.js'))).digest('hex').slice(0,16)+"')"));assert.match(boot,/prepareFactoryMount\(target\.route\)/);
   assert.match(mounts,/batch:\{load:\(\)=>import\('\.\.\/business-intelligence\/invoice-batch-controller\.js'\),mount:'mountBatch'\}/);
   assert.match(mounts,/case 'machine':case 'work':case 'batch':return mount\(root,\{native,storage,batch,confirmChange\}\)/);
   exactScript(batch);
  }
  assert.match(batch,/<textarea id="batch-csv" readonly/);assert.match(batch,/id="batch-reference" readonly/);
  assert.match(batchJs,/B\.prepare\(nextSource==='example'\?example\.journey:current\(snapshot\.raw\),example\.csv,example\.batchId\)/);assert.match(batchJs,/B\.prepare\(example\.journey,example\.csv,example\.batchId\)/);
  assert.match(batchJs,/B\.stage\(preview,base\)/);assert.doesNotMatch(batchJs,/batch-csv'\)\.oninput|batch-reference'\)\.oninput/);
 }
});
