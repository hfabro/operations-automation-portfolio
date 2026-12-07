import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areaOpportunity, fitEnvelope, infrastructure, materialFlow, materialStorage, reconcilePlan, storageLoad, studyConstraints, utilityScreen }
  from '../../work/industrial-planning/constraints.js';
import { geometry } from '../../work/industrial-planning/plan-source.js';
const near = (a,b,t=1e-9) => assert.ok(Math.abs(a-b)<=t, a + ' vs ' + b);
const rect = (id,left,right,bottom,top) => ({ id,left,right,bottom,top });

test('The exact plan reconciles area and treats machine envelopes as production subareas', () => {
  const { plan, placement } = studyConstraints();
  assert.deepEqual([plan.grossFt2,plan.allocatedFt2,plan.unallocatedFt2,plan.unexplainedFt2,plan.productionFt2,
    plan.envelopeFt2,plan.otherProductionFt2], [10800,10152,648,0,3024,1328,1696]);
  near(plan.envelopeCoverage, 1328/3024);
  assert.deepEqual(plan.components.map(row=>row.areaFt2), [324,324]);
  assert.deepEqual([placement.requiredFt2,placement.largestFt2,placement.aggregateFt2,placement.status], [440,324,648,'FIT_FAIL']);
  assert.deepEqual(fitEnvelope([rect('rotate',0,300,0,200)],200,300).fits,[{component:'rotate',rotation:90}]);
  assert.equal(fitEnvelope([rect('long',0,1000,0,60)],200,300).status,'FIT_FAIL');
});

test('A boundary touch is admitted while overlaps, gaps and escaped envelopes fail', () => {
  assert.doesNotThrow(()=>reconcilePlan(geometry));
  for (const [collection,index,field,value] of [
    ['zones',1,'bottom',479], ['zones',1,'bottom',481], ['envelopes',0,'top',361],
    ['envelopes',1,'id','M1'], ['components',1,'left',1019], ['components',1,'top',359]
  ]) {
    const invalid=structuredClone(geometry);
    invalid[collection][index][field]=value;
    assert.throws(()=>reconcilePlan(invalid));
  }
  assert.throws(()=>fitEnvelope(geometry.components,200,0),/fit input/);
});

test('Staggered WIP does not change the separately admitted coincident test and warehouse positions', () => {
  const planned=materialStorage();
  assert.deepEqual([planned.meanDemandProxy,planned.dedicated.peak,planned.dedicated.bins,planned.dedicated.positions,planned.dedicated.areaFt2,
    planned.shared.bins,planned.shared.positions,planned.shared.areaFt2,planned.grossPotentialFt2,planned.netPotentialFt2],
  [122,230,15,13,182.25,11,9,123,59.25,35.25]);
  const coincident=materialStorage({staggered:false});
  assert.deepEqual([coincident.shared.areaFt2,coincident.netPotentialFt2,planned.warehouse.shortfall], [182.25,-24,2]);
  assert.equal(materialStorage({warehouseIncrement:8}).warehouse.status,'MODELED_PASS');
  assert.deepEqual([planned.raw.bins,planned.raw.positions,planned.raw.areaFt2,planned.finished.bins,planned.finished.positions,planned.finished.areaFt2],[12,10,141,9,8,111.75]);
  assert.deepEqual([planned.warehouse.grossFt2,planned.warehouse.storageFt2,planned.warehouse.positions,planned.warehouse.occupied],[1260,720,30,22]);
  assert.deepEqual(storageLoad([{id:'A',peak:21,unitsPerBin:20,stack:2,footprint:12,handling:1.5}]).rows
    .map(item=>[item.bins,item.positions,item.areaFt2]),[[2,1,18]]);
  assert.throws(()=>storageLoad([{id:'A',peak:null,unitsPerBin:0,stack:0,footprint:12,handling:1.5}]),/Invalid/);
  assert.equal(areaOpportunity('S05',coincident).potentialFt2,-24);
  assert.equal(areaOpportunity('S09',planned).potentialFt2,null);
  assert.equal(areaOpportunity('S09',planned,true).potentialFt2,105.25);
  assert.deepEqual(['S04','S06','S08'].map(id=>areaOpportunity(id,planned).potentialFt2),[70,40,760]);
  assert.equal(areaOpportunity('S08',planned).verifiedFt2,null);
});

test('Loaded trips preserve the declared distance basis and noncash time change', () => {
  const flow=materialFlow();
  assert.deepEqual(flow.details.map(row=>row.trips),[92,92,91,88,87,86,86]);
  assert.deepEqual([flow.existingFt,flow.proposedFt,flow.reductionFt,flow.handlingMin],[40108,31292,8816,1422]);
  near(flow.existingMin,1756.2333333333333);
  near(flow.proposedMin,1682.7666666666667);
  near(flow.reductionMin,8816/120);
  near(flow.reductionFraction,8816/40108);
  assert.equal(materialFlow([]).reductionFraction,null);
  assert.throws(()=>materialFlow([],0),/speed/);
  assert.throws(()=>materialFlow([{id:'unmeasured',trips:1,existing:null,proposed:60,handling:2}]),/Invalid/);
});

test('Electrical generation, local panel, unresolved branch and installation opening stay separate', () => {
  const high=infrastructure();
  assert.deepEqual(high.utilities.map(row=>row.remaining),[18,-19,12,null,1.5,-300]);
  assert.equal(high.utilities[0].specialist,'UNRESOLVED');
  assert.equal(high.utilities[3].numerical,'UNRESOLVED');
  assert.equal(high.reviews[0].status,'FAIL');
  assert.equal(high.failed,true);
  assert.equal(infrastructure(20).utilities[1].remaining,-4);
  assert.throws(()=>infrastructure(40),/Unknown/);
  assert.throws(()=>utilityScreen({id:'crane',unit:'crane-tons',available:5,existing:0,reserve:0,increment:2}),/Unsupported/);
  assert.throws(()=>utilityScreen({id:'air',unit:'CFM',available:undefined,existing:0,reserve:0,increment:2}),/missing/);
});
