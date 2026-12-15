'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),{createHash}=require('node:crypto');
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
if(require.main===module)test('CF02 two independent volatile instances, native journey and report parity, isolation and absence',async()=>{const trace=await exercise();assert.equal(createHash('sha256').update(JSON.stringify(trace)).digest('hex'),'94b9c76a5cbe0737cfed813ff17fdbe982be2c4a3983d47c40cde63b11ecc4c0','D3 exact trace digest');assert.equal(trace.release.length,11);assert.ok(trace.lakeside.length>3);console.log('CF02 native memory trace: '+JSON.stringify({ca01:trace.release.length,lakeside:trace.lakeside.length,sources:6,paid:trace.final.lakeside.finance.totals.paid,ca01Paid:trace.final.ca01.financial.paid,verified:trace.final.lakeside.work.verified.current}));});

if(require.main===module)test('CF02 extracted core: atomic preconditions, revoke on reset/restart, independent instances',async()=>{
 const {createFactorySession}=await import('../../scripts/factory-session.js');
 const {registry}=await import('./cf02-proof-host.mjs');
 const Ladder=await import('../../enterprise/ladder/ladder-case.js'),Stock=await import('../../enterprise/replenishment/stock-case.js');
 const apis={purchasing:native.purchasing,maintenance:native.maintenance,work:native.work,ca01:native.service,ladder:Ladder.journal,stock:Stock.createStockCase(native.stockPolicy,native.purchasing,native.reporting).journal};
 const definitions=registry.map(({id,key})=>({key,validate:apis[id].restore}));
 const keys=Object.fromEntries(registry.map(({id,key})=>[id,key])),p=keys.purchasing,m=keys.maintenance,c=keys.ca01;
 const empty=Object.fromEntries(registry.map(({key})=>[key,null])),snap=h=>Object.fromEntries(registry.map(({key})=>[key,h.read(key)]));
 const bytes=native.purchasing.serialize(native.purchasing.create()),example=native.examples.example(),next=native.purchasing.serialize(example.purchasing),maint=native.maintenance.serialize(example.maintenance);
 assert.throws(()=>createFactorySession([...definitions.slice(0,5),definitions[0]]),/Duplicate/);
 const a=createFactorySession(definitions),b=createFactorySession(definitions);let h=a.open();const other=b.open();
 assert.deepEqual(snap(h),empty);assert.deepEqual(snap(other),empty);
 assert.throws(()=>h.batch({[p]:null,[m]:null},{[p]:bytes,[m]:'bad json'}));assert.deepEqual(snap(h),empty);assert.equal(a.stats().writes,0);
 assert.throws(()=>h.batch({[p]:null},{[p]:bytes,[m]:maint}),/Missing expected/);assert.deepEqual(snap(h),empty);
 assert.throws(()=>h.batch({[p]:null,unknown:null},{[p]:bytes}),/Unknown source/);
 assert.throws(()=>h.batch({[p]:null,[m]:null},{[p]:bytes,unknown:maint}),/Unknown source/);
 assert.throws(()=>h.storage.setItem(p,bytes),/Missing expected/);
 assert.throws(()=>h.read('unknown'),/Unknown source/);assert.throws(()=>h.batch({[p]:undefined},{[p]:bytes}),/string or null/);assert.throws(()=>h.batch({[p]:null},{[p]:undefined}),/string or null/);
 h.batch({[p]:null,[m]:null},{[p]:bytes,[m]:maint});assert.equal(a.stats().writes,2);assert.deepEqual(snap(other),empty);
 const before=snap(h);assert.throws(()=>h.batch({[p]:bytes,[m]:null},{[p]:next,[m]:null}),/Stale memory source/);assert.deepEqual(snap(h),before);
 h.batch({[p]:bytes},{[p]:bytes});assert.equal(a.stats().writes,2);
 const pending=a.open();pending.storage.getItem(p);h.batch({[p]:bytes},{[p]:next});
 assert.throws(()=>pending.storage.setItem(p,bytes),/Stale memory source/);assert.equal(h.read(p),next);
 // Reset revokes every outstanding lease, even if an identical byte is recreated.
 const resetPending=a.open();resetPending.storage.getItem(p);const delayed=()=>resetPending.batch({[p]:next},{[p]:bytes});
 assert.throws(()=>a.reset({[p]:next},false),/confirmation/);assert.throws(()=>a.reset({},true),/preconditions/);assert.throws(()=>a.reset({[p]:next,unknown:null},true),/Unknown source/);assert.equal(h.read(p),next);
 a.reset({[p]:next},true);assert.throws(()=>h.read(m),/revoked/);
 h=a.open();assert.equal(h.read(m),maint);assert.equal(h.read(p),null);h.batch({[p]:null},{[p]:next});
 assert.throws(delayed,/revoked/);assert.throws(()=>resetPending.storage.setItem(p,bytes),/revoked/);assert.equal(h.read(p),next);
 // Confirmed restart creates a new instance, never a reset of the old handles.
 other.batch({[p]:null},{[p]:bytes});const old=a.open();old.storage.getItem(p);
 assert.throws(()=>a.restart(false),/confirmation/);
 const queued=Promise.resolve().then(()=>old.batch({[p]:next},{[p]:bytes}));
 const fresh=a.restart(true),freshLease=fresh.open();
 assert.deepEqual(snap(freshLease),empty);freshLease.batch({[p]:null},{[p]:next});
 assert.throws(()=>a.open(),/disposed/);assert.throws(()=>old.batch({[p]:next},{[p]:bytes}),/disposed/);
 await assert.rejects(queued,/disposed/);assert.throws(()=>old.storage.setItem(p,bytes),/disposed/);assert.equal(freshLease.read(p),next);assert.equal(other.read(p),bytes);
 // An absent-source reset also invalidates leases, and closing one does not close others.
 const absent=fresh.open();fresh.reset({[c]:null},true);assert.throws(()=>absent.read(c),/revoked/);
 const closed=fresh.open(),still=fresh.open();closed.close();assert.throws(()=>closed.read(p),/revoked/);assert.equal(still.read(p),next);
 fresh.dispose();fresh.dispose();assert.throws(()=>still.read(p),/disposed/);assert.equal(other.read(p),bytes);b.dispose();
 console.log('CF02_CORE_LIFECYCLE_PASS invalid-second-write, stale/unknown/missing preconditions, idempotency, reset/restart ABA revocation, disposal, independent instance');
});
