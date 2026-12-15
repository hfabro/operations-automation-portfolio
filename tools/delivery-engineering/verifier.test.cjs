'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{validate,compareTrees,checkJobs,verifyRefs,safePath}=require('./verifier.cjs'),fixture=require('./pr111.json');
const clone=()=>structuredClone(fixture),entry='100644 blob '+'a'.repeat(40),other='100644 blob '+'b'.repeat(40);
test('accept exact manifest',()=>assert.equal(validate(clone()).pr,111));
for(const [name,mutate] of [
 ['wrong repository',m=>m.repository='x/y'],['wrong repository ID',m=>m.repositoryId=1],['abbreviated ref',m=>m.release='abc'],['non-document path',m=>m.scope[0].path='index.html'],['traversal',m=>m.scope[0].path='../file.md'],['duplicate path',m=>m.scope[1].path=m.scope[0].path],['delete status',m=>m.scope[0].status='D'],['duplicate jobs',m=>m.standardJobs[0]=m.standardJobs[1]],['unapproved classification',m=>m.classification='application'],['wrong counts',m=>m.releaseEntries++],['overlapping live scope',m=>m.liveUnchanged[0]=m.scope[0].path]
])test('reject '+name,()=>{const m=clone();mutate(m);assert.throws(()=>validate(m));});
test('reject unsafe paths',()=>{for(const p of ['/a.md','a/../b.md','a//b.md','a\\b.md','./a.md','a b.md'])assert.equal(safePath(p),false);});
const trees=()=>{const m=clone();m.scope=[{path:'a.md',status:'M'},{path:'b.md',status:'A'}];m.baselineEntries=2;m.releaseEntries=3;return {m,a:new Map([['a.md',entry],['index.html',entry]]),b:new Map([['a.md',other],['b.md',entry],['index.html',entry]])};};
test('exact recursive scope',()=>{const {m,a,b}=trees();assert.equal(compareTrees(a,b,m).unchanged,1);});
test('reject unlisted application change',()=>{const {m,a,b}=trees();b.set('index.html',other);assert.throws(()=>compareTrees(a,b,m));});
test('reject changed file mode',()=>{const {m,a,b}=trees();b.set('a.md','100755 blob '+'b'.repeat(40));assert.throws(()=>compareTrees(a,b,m));});
test('reject missing file',()=>{const {m,a,b}=trees();b.delete('b.md');assert.throws(()=>compareTrees(a,b,m));});
const goodJobs=()=>fixture.standardJobs.map((name,id)=>({name,id,status:'completed',conclusion:'success'}));
test('all six exact jobs',()=>assert.equal(checkJobs(goodJobs(),fixture).length,6));
for(const value of ['failure','skipped','cancelled',null])test('reject '+value,()=>{const j=goodJobs();j[0].conclusion=value;assert.throws(()=>checkJobs(j,fixture));});
test('reject pending and missing',()=>{const j=goodJobs();j[0].status='in_progress';assert.throws(()=>checkJobs(j,fixture));assert.throws(()=>checkJobs(j.slice(1),fixture));});
const refs=()=>[{id:fixture.repositoryId,full_name:fixture.repository},{protected:true,commit:{sha:fixture.release}},{commit:fixture.release,status:'built'},{number:fixture.pr,merged:true,merge_commit_sha:fixture.release,head:{sha:fixture.candidate},base:{ref:'main'}}];
test('exact production state',()=>assert.equal(verifyRefs(fixture,...refs()).main,fixture.release));
for(const [name,mutate] of [['unprotected',r=>r[1].protected=false],['main drift',r=>r[1].commit.sha=fixture.base],['stale Pages',r=>r[2].commit=fixture.base],['pending Pages',r=>r[2].status='building'],['wrong candidate',r=>r[3].head.sha=fixture.base]])test('reject '+name,()=>{const r=refs();mutate(r);assert.throws(()=>verifyRefs(fixture,...r));});
