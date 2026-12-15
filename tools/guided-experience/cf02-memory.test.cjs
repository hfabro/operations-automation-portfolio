'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');
const p='../bi-prototype/preview/';
const native={management:require(p+'management-model.js'),examples:require(p+'management-scenarios.js'),purchasing:require(p+'journey-rules.js'),maintenance:require(p+'machine-rules.js'),work:require(p+'work-rules.js'),service:require(p+'aster-hall-service.js'),stockPolicy:require(p+'aster-stock-policy.js'),reporting:require(p+'report-model.js'),workScenarios:require(p+'work-scenarios.js')};
async function exercise(){
 const {createHarness,registry}=await import('./cf02-proof-host.mjs');
 const a=createHarness(native),b=createHarness(native),empty=Object.fromEntries(registry.map(x=>[x.id,null]));
 assert.equal(new Set(registry.map(x=>x.key)).size,6);assert.deepEqual(a.snapshot(),empty);assert.deepEqual(b.snapshot(),empty);
 assert.equal(a.stats().captures,0);
 const monitor=b.monitor();const bBefore=b.snapshot();assert.equal(bBefore.ca01,monitor.raw);
 const first=a.monitor();assert.equal(first.raw,monitor.raw);a.reset('ca01');assert.deepEqual(a.snapshot(),empty);
 const release=a.released();const lakeside=a.lakeside();
 assert.equal(a.stats().captures,0);const beforeWork=await a.capture();assert.equal(beforeWork.lakeside.work,null);assert.equal(beforeWork.lakeside.finance.totals.paid,125000);
 assert.deepEqual(beforeWork.sources.map(x=>x.status),['available','available','absent','available','absent','absent']);
 assert.equal(beforeWork.ca01.financial.paid,48000);assert.equal(beforeWork.ca01.verification,1);
 const work=a.complete();const final=await a.capture();
 assert.deepEqual(final.sources.map(x=>x.status),['available','available','available','available','absent','absent']);
 assert.deepEqual(final.lakeside.finance.totals,{ordered:595000,openCommitment:465000,receivedUninvoiced:140000,invoiced:130000,unpaid:5000,paid:125000});
 assert.equal(final.lakeside.work.verified.current,1);assert.equal(final.lakeside.work.records[0].id,'WORK-0001');
 assert.equal(final.stock,null);assert.equal(final.ladder,null);assert.equal(final.capturedAt,'2026-12-15T00:00:00.000Z');
 assert.deepEqual(a.snapshot(),work.sources);const distinct=a.distinctCases();assert.deepEqual(a.snapshot(),work.sources);
 assert.deepEqual(b.snapshot(),bBefore);a.restart();assert.deepEqual(a.snapshot(),empty);assert.deepEqual(b.snapshot(),bBefore);
 const clean=await a.capture();assert.ok(clean.sources.every(x=>x.status==='absent'));assert.equal(clean.ca01,null);assert.equal(clean.lakeside.finance,null);
 assert.deepEqual(createHarness(native).snapshot(),empty);
 return {monitor,first,release,lakeside,beforeWork,work,final,distinct,clean,bBefore,empty};
}
module.exports={exercise};
if(require.main===module)test('CF02 two independent volatile instances, native journey and report parity, isolation and absence',async()=>{const trace=await exercise();assert.equal(trace.release.length,11);assert.ok(trace.lakeside.length>3);console.log('CF02 native memory trace: '+JSON.stringify({ca01:trace.release.length,lakeside:trace.lakeside.length,sources:6,paid:trace.final.lakeside.finance.totals.paid,ca01Paid:trace.final.ca01.financial.paid,verified:trace.final.lakeside.work.verified.current}));});
