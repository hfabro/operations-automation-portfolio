import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { dictionary, metricEvidence, selectedSettlement } from '../../enterprise/executive/semantics.js';
import { captureBytes, makeExecutive, sources } from '../../enterprise/executive/evidence.js';
const native=createRequire(new URL('../bi-prototype/preview/management-model.js',import.meta.url));
const make=()=>makeExecutive({management:native('./management-model.js'),examples:native('./management-scenarios.js'),
  purchasing:native('./journey-rules.js'),maintenance:native('./machine-rules.js'),work:native('./work-rules.js'),
  service:native('./aster-hall-service.js'),stockPolicy:native('./aster-stock-policy.js'),reporting:native('./report-model.js')});
test('Native guided evidence matches all baseline scope oracles',async()=>{
  const report=await make()();
  assert.deepEqual(report.lakeside.finance.totals,{ordered:595000,openCommitment:465000,receivedUninvoiced:140000,invoiced:130000,unpaid:5000,paid:125000});
  assert.deepEqual([report.lakeside.finance.heldInvoiceCount,report.lakeside.finance.invoiceCount,report.lakeside.finance.heldCodingRequests],[3,5,1]);
  assert.equal(report.lakeside.work.awaiting,1);
  assert.equal(report.ca01.financial.paid,48000);
  assert.equal(report.ca01.observation.date,'2026-10-14');
  assert.equal(report.stock.financial.paid,4800);
  assert.deepEqual([report.stock.inventory.central,report.stock.inventory.point,report.stock.inventory.total],[2,4,6]);
  assert.deepEqual(report.ladder.work.map(row=>row.status),['Returned','Verified']);
  assert.equal(report.ladder.measures.passed,0);
  assert.equal(report.evidence.find(row=>row.id==='industrial').value.physicalSite,null);
  assert.deepEqual(report.evidence.map(row=>row.mode),['observation','planning','planning','planning','external']);
});
test('Current capture never substitutes guided evidence or shares raw checkpoints',async()=>{
  const J=native('./journey-rules.js');
  const input=new Map([[sources[0].key,J.serialize(J.create())],[sources[1].key,'corrupt']]);
  const uses=[];
  const deck=await make()({read:key=>{uses.push(key);return input.get(key)??null;},capturedAt:'2026-12-05T00:00:00.000Z'});
  assert.equal(deck.mode,'current');
  assert.deepEqual(deck.sources.slice(0,3).map(row=>row.status),['available','invalid','absent']);
  assert.deepEqual(deck.sources.slice(0,3).map(row=>row.revision),[0,null,null]);
  assert.equal(deck.lakeside.finance.totals.paid,0);
  assert.equal(deck.ca01,null);
  assert.equal(deck.stock,null);
  assert.equal(deck.lakeside.work,null);
  assert.deepEqual(uses,[...sources.map(row=>row.key),...sources.map(row=>row.key)]);
  assert.ok(!JSON.stringify(deck).includes('policySnapshot'));
});
test('A bounded consistency check retries one transient change and rejects continuous drift',()=>{
  let reads=0;const first=sources[0].key;
  const result=captureBytes(key=>key===first?++reads===1?'old':'new':null);
  assert.equal(result.purchasing.text,'new');
  assert.throws(()=>captureBytes(key=>key===first?String(++reads):null),/changed/);
  assert.equal(captureBytes(()=>{throw Error();}).purchasing.status,'unavailable');
});
test('The selected hall case subtotal requires complete eligible distinct documents',async()=>{
  const report=await make()();
  assert.equal(selectedSettlement(report).paid,52800);
  const change=(id,patch)=>({...report,sources:report.sources.map(row=>row.id===id?{...row,...patch}:row)});
  assert.equal(selectedSettlement(change('stock',{status:'absent'})).paid,null);
  assert.equal(selectedSettlement(change('stock',{mode:'current'})).paid,null);
  assert.equal(selectedSettlement({...report,stock:{...report.stock,document:{...report.stock.document,currency:'EUR'}}}).paid,null);
  assert.equal(selectedSettlement({...report,stock:{...report.stock,document:{...report.stock.document,id:report.ca01.document.id}}}).paid,null);
});

function semanticChecks(api,measureDefs,pack,check){
  const {dictionary,metricEvidence,selectedSettlement}=api;
  const desc=[...pack.sources,...pack.evidence];
  const defs=dictionary(measureDefs,desc);
  const ids=defs.map(d=>d.id);
  check(new Set(ids).size===ids.length,"Unique metric identifiers");
  check(defs.every(d=>d.version===2&&d.question&&d.grain&&d.reducer&&d.filters&&d.cutoff&&d.requiredSources.length&&d.requiredCoverage&&d.owner&&d.aggregation&&d.comparability&&d.unavailable&&d.drillthrough.url),"Complete definitions and native destinations");
  const byId=p=>Object.fromEntries(metricEvidence(p,measureDefs).map(m=>[m.id,m]));
  const m=byId(pack);
  check(m.paid.value===125000&&m.servicePaid.value===48000&&m.stockPaid.value===4800,"Separate financial scopes");
  check(m.inspectionCompletion.value===1&&m.passedInspections.value===0&&m.critical.value===1&&m.criticalResponses.value===2,"Inspection and response grains");
  check(m.occupancy.value===275/360&&m.occupancy.numerator===275&&m.occupancy.denominator===360,"Occupancy denominator");
  check(m.budget.value===5111000&&m.plannedHandback.value===7&&m.industrialOutput.scope===null,"Planning scope and conditional measures");
  const missing={...pack,sources:pack.sources.map(r=>r.id==="maintenance"?{...r,status:"absent"}:r)};
  check(byId(missing).awaiting.status==="unavailable"&&byId(missing).paid.value===125000,"Current work requires both source histories");
  const zero={...pack,lakeside:{...pack.lakeside,finance:{...pack.lakeside.finance,codingCoverage:{codedLines:0,poLines:0}}}};
  check(byId(zero).codingCoverage.status==="not-applicable"&&byId(zero).codingCoverage.value===null,"Zero denominator is not zero rate");
  const absent={...pack,sources:pack.sources.map(r=>r.id==="stock"?{...r,status:"invalid"}:r)};
  check(byId(absent).stockPaid.value===null&&selectedSettlement(absent).paid===null,"Invalid source withholds retained value and basket");
  const noRequest={...pack,stock:{...pack.stock,status:"Expected",inventory:{...pack.stock.inventory,outstanding:0}}};
  check(byId(noRequest).outstandingStock.status==="not-applicable","Unopened request has no fulfillment denominator");
  check(selectedSettlement(pack).paid===52800,"Preserve original selected-case basket");
  return defs.length;
}

test('Metric definitions, evidence values, denominator and coverage semantics',async()=>{
  const pack=await make()();
  const defs=native('./report-model.js').measures;
  assert.ok(semanticChecks({dictionary,metricEvidence,selectedSettlement},defs,pack,(ok,message)=>assert.ok(ok,message))>=30);
});
