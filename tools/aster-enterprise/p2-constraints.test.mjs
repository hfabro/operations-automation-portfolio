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
    plan.envelopeFt2,plan.otherProductionFt2], [10000,8500,1500,0,2400,1110,1290]);
  near(plan.envelopeCoverage, .4625);
  assert.deepEqual(plan.components.map(row=>row.areaFt2), [450,525,525]);
  assert.deepEqual([placement.requiredFt2,placement.largestFt2,placement.aggregateFt2,placement.status], [600,525,1500,'FIT_FAIL']);
  assert.deepEqual(fitEnvelope([rect('rotate',0,300,0,200)],200,300).fits,[{component:'rotate',rotation:90}]);
  assert.equal(fitEnvelope([rect('long',0,1000,0,60)],200,300).status,'FIT_FAIL');
});

test('A boundary touch is admitted while overlaps, gaps and escaped envelopes fail', () => {
  assert.doesNotThrow(()=>reconcilePlan(geometry));
  for (const [collection,index,field,value] of [
    ['zones',1,'bottom',239], ['zones',1,'bottom',241], ['envelopes',0,'top',241],
    ['envelopes',1,'id','M1'], ['components',1,'left',299], ['components',2,'top',999]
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
  [153,285,15,11,192,12,9,153,39,24]);
  const coincident=materialStorage({staggered:false});
  assert.deepEqual([coincident.shared.areaFt2,coincident.netPotentialFt2,planned.warehouse.shortfall], [192,-15,2]);
  assert.equal(materialStorage({warehouseIncrement:8}).warehouse.status,'MODELED_PASS');
  assert.deepEqual(storageLoad([{id:'A',peak:21,unitsPerBin:20,stack:2,footprint:12,handling:1.5}]).rows
    .map(item=>[item.bins,item.positions,item.areaFt2]),[[2,1,18]]);
  assert.throws(()=>storageLoad([{id:'A',peak:null,unitsPerBin:0,stack:0,footprint:12,handling:1.5}]),/Invalid/);
  assert.equal(areaOpportunity('S05',coincident).potentialFt2,-15);
  assert.equal(areaOpportunity('S09',planned).potentialFt2,null);
  assert.equal(areaOpportunity('S09',planned,true).potentialFt2,104);
  assert.deepEqual(['S04','S06','S08'].map(id=>areaOpportunity(id,planned).potentialFt2),[80,70,650]);
  assert.equal(areaOpportunity('S08',planned).verifiedFt2,null);
});

test('Loaded trips preserve the declared distance basis and noncash time change', () => {
  const flow=materialFlow();
  assert.deepEqual([flow.existingFt,flow.proposedFt,flow.reductionFt,flow.handlingMin],[4335,3290,1045,142]);
  near(flow.existingMin,166.08333333333334);
  near(flow.proposedMin,160.27777777777777);
  near(flow.reductionMin,1045/180);
  near(flow.reductionFraction,1045/4335);
  assert.equal(materialFlow([]).reductionFraction,null);
  assert.throws(()=>materialFlow([],0),/speed/);
  assert.throws(()=>materialFlow([{id:'unmeasured',trips:1,existing:null,proposed:60,handling:2}]),/Invalid/);
});

test('Electrical generation, local panel, unresolved branch and installation opening stay separate', () => {
  const high=infrastructure();
  assert.deepEqual(high.utilities.map(row=>row.remaining),[50,-35,20,null,2,-5]);
  assert.equal(high.utilities[0].specialist,'UNRESOLVED');
  assert.equal(high.utilities[3].numerical,'UNRESOLVED');
  assert.equal(high.reviews[0].status,'FAIL');
  assert.equal(high.failed,true);
  assert.equal(infrastructure(30).utilities[1].remaining,-15);
  assert.throws(()=>infrastructure(40),/Unknown/);
  assert.throws(()=>utilityScreen({id:'crane',unit:'crane-tons',available:5,existing:0,reserve:0,increment:2}),/Unsupported/);
  assert.throws(()=>utilityScreen({id:'air',unit:'CFM',available:undefined,existing:0,reserve:0,increment:2}),/missing/);
});
