const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const path=require('node:path');
const M=require('../demos/building-operations/model.js');const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../demos/building-operations/demo-data.js'),'utf8'),ctx);const original=JSON.parse(JSON.stringify(ctx.window.BUILDING_OPERATIONS_DATA.reports));
const initial=id=>M.choose(M.create(original),id);const act=(s,a,note=M.verificationNote)=>M.commit(s,M.preview(s,s.caseId,a,note));
for(const [id,expected] of [['OPS-1042',[[4,2,1],[4,2,2],[3,1,1]]],['MCH-221',[[3,1,1],[3,1,2],[2,0,1]]]])test(id+' independent queue oracle, exact six-record isolation and scoped restart',()=>{
 let s=initial(id);const assertMetrics=values=>assert.deepEqual(Object.values(M.metrics(s)),values);
 assertMetrics(expected[0]);s=act(s,'acknowledge');assertMetrics(expected[0]);s=act(s,'work');assertMetrics(expected[1]);s=act(s,'resolve');assertMetrics(expected[2]);assert.equal(M.selected(s),null,'resolved record cannot remain active selected');assert.equal(s.reports.find(r=>r.id===id).verificationNote,M.verificationNote);
 assert.deepEqual(s.reports.filter(r=>r.id!==id),original.filter(r=>r.id!==id));
 s=M.restart(s,original,s.revision);assert.deepEqual(s.reports,original);
});
test('F-05 empty Building/Quality, wrong view, excluded/missing/different selections never mutate',()=>{
 let s=initial('OPS-1042');for(const [view,type,status] of [['building','Quality','open'],['machine','all','open'],['building','Temperature','open']]){
  const filtered=M.filter(s,view,type,status),before=JSON.stringify(filtered);assert.equal(M.selected(filtered),null);assert.throws(()=>M.preview(filtered,'OPS-1042','work'));assert.equal(JSON.stringify(filtered),before);
 }
 const other=M.inspect(s,'OPS-1039');assert.equal(M.selected(other).id,'OPS-1039');assert.throws(()=>M.preview(other,'OPS-1039','work'));assert.throws(()=>M.preview(other,'OPS-1042','work'));
 assert.equal(M.selected(M.inspect(s,'missing')),null);assert.throws(()=>M.choose(s,'OPS-1039'));
});
test('stale view/case/selection/status, duplicate confirmation and invalid commands fail without writes',()=>{
 const s=initial('OPS-1042'),command=M.preview(s,'OPS-1042','acknowledge'),before=JSON.stringify(s);
 for(const other of [M.filter(s,'building','Quality','open'),M.choose(s,'MCH-221'),M.inspect(s,'OPS-1039')]){const raw=JSON.stringify(other);assert.throws(()=>M.commit(other,command));assert.equal(JSON.stringify(other),raw);}
 const changed=JSON.parse(before);changed.reports[0].status='Acknowledged';assert.throws(()=>M.commit(changed,command));
 const next=M.commit(s,command);assert.throws(()=>M.commit(next,command));assert.throws(()=>M.preview(s,s.caseId,'resolve',M.verificationNote));assert.throws(()=>M.preview(s,s.caseId,'invent'));assert.equal(JSON.stringify(s),before);
});
test('native direct-work semantics and trimmed verification minimum are retained',()=>{
 let s=act(initial('OPS-1042'),'work');for(const note of ['', '       ','short',null])assert.throws(()=>M.preview(s,s.caseId,'resolve',note));
 s=act(s,'resolve','  accepted  ');assert.equal(s.reports[0].verificationNote,'accepted');s=M.choose(s,'OPS-1042');assert.deepEqual(M.allowedActions(M.selected(s)),[]);assert.throws(()=>act(s,'work'));
});
test('switch and scoped restart preserve another completed case and reject stale restart',()=>{
 let s=initial('OPS-1042');s=act(act(act(s,'acknowledge'),'work'),'resolve');const retained=JSON.parse(JSON.stringify(s.reports[0]));s=M.choose(s,'MCH-221');s=act(s,'acknowledge');assert.throws(()=>M.restart(s,original,s.revision-1));s=M.restart(s,original,s.revision);assert.deepEqual(s.reports[0],retained);assert.deepEqual(s.reports.find(r=>r.id==='MCH-221'),original.find(r=>r.id==='MCH-221'));
});
