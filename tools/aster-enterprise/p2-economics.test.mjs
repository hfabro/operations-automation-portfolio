import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluateStudy, decisionBrief, sensitivityRows } from '../../work/industrial-planning/study.js';
import { compareCashFlow } from '../../work/industrial-planning/economics.js';
import { capacityStudy } from '../../work/industrial-planning/capacity.js';
import { scenarios } from '../../work/industrial-planning/fixture.js';
const near=(a,b,t=.006)=>assert.ok(Math.abs(a-b)<=t,a+' vs '+b);
const money=row=>row.finances.npvCents/100;

test('Every alternative reproduces the independently calculated NPV without any implied approval',()=>{
  const study=evaluateStudy();
  const expected=[0,122559.94,123606.01,135246.12,-20000,-40000,-33790.79,-25184.78,-956861.80,62559.94];
  study.alternatives.forEach((row,index)=>near(money(row),expected[index]));
  near(study.alternatives[1].finances.annualContributionCents/100,41925.94106326611,1e-5);
  assert.deepEqual(study.investigation,['S02','S01']);
  assert.equal(study.approved,false);
  assert.equal(study.alternatives[3].decision,'HOLD_FOR_EVIDENCE');
  assert.equal(study.alternatives[7].decision,'BLOCKED');
  assert.equal(study.alternatives[7].capacity.totalOutput,1530);
  assert.equal(study.alternatives[8].finances.simplePayback,null);
  for(const index of [4,5,6,8]) assert.equal(study.alternatives[index].finances.annualContributionCents,0);
  assert.equal(study.alternatives[7].finances.paybackBeyondHorizon,false);
  assert.equal(study.alternatives[7].finances.recoveryYear,null);
});

test('Same-demand low, high and stress sensitivities recompute all pools, output and incremental contribution',()=>{
  const [low,base,high,stress]=sensitivityRows('S01');
  for(const [row,output,npv] of [[low,1377,-32735.12],[base,1530,122559.94],[high,1577.64079794184,203812.97],
    [stress,1516.69463424248,85786.58]]) {
    near(row.output,output,1e-7);
    near(row.npvCents/100,npv);
  }
  assert.equal(low.output,low.baseOutput);
  assert.equal(low.annualContributionCents,0);
  near(high.shortfall,105.35920205816,1e-7);
  assert.deepEqual(high.bindingMachines.slice().sort(),['M1','M2','M3']);
  assert.deepEqual(stress.bindingMachines,['M4']);
  assert.deepEqual(evaluateStudy({sensitivity:'high'}).investigation,[]);
});

test('One-year delay changes cash timing and higher hypothetical NPV cannot admit held scope',()=>{
  const baseline=evaluateStudy().alternatives[1].finances;
  const delayed=evaluateStudy({delay:1}).alternatives[1].finances;
  assert.equal(delayed.rows[0].netCents,baseline.rows[0].netCents);
  assert.equal(delayed.rows[1].timing,'Deferred');
  assert.equal(delayed.rows[1].netCents,0);
  near((baseline.npvCents-delayed.npvCents),baseline.annualNetCents/1.1,1e-6);
  near(delayed.simplePayback,baseline.simplePayback+1,1e-10);
  assert.equal(delayed.rows[5].timing,'Operations');
  const long=compareCashFlow({...scenarios[1],capitalCents:25000000},capacityStudy('S01'),capacityStudy('S00'));
  assert.equal(long.paybackBeyondHorizon,true);
  assert.throws(()=>compareCashFlow(scenarios[1],capacityStudy('S01'),capacityStudy('S00',{demandFactor:.9})),/mismatched/);
  assert.throws(()=>evaluateStudy({delay:2}),/Invalid/);
});

test('Scope, adverse physical sensitivities and decision evidence stay explicit and separate',()=>{
  const study=evaluateStudy({panelIncrement:30,staggered:false,warehouseIncrement:8});
  assert.equal(study.source.physicalSite,null);
  assert.equal(study.physical.infrastructureView.utilities[1].remaining,-15);
  assert.equal(study.physical.infrastructure.utilities[1].remaining,-35);
  assert.equal(study.alternatives[7].gates.find(row=>row.id==='panel').status,'FAIL');
  assert.equal(study.alternatives[9].decision,'BLOCKED');
  assert.equal(study.alternatives[7].gates.find(row=>row.id==='air-branch').status,'UNRESOLVED');
  assert.match(study.alternatives[1].gates.find(row=>row.id==='panel').evidence,/No change/);
  const brief=decisionBrief(study,'S07');
  assert.equal(brief.approval,false);
  assert.equal(brief.physical.plan.unexplainedFt2,0);
  assert.equal(brief.selected.capacity.admission.filter(row=>row.machineId==='M7').length,3);
  assert.equal(brief.alternatives.length,10);
  assert.equal(brief.selected.finances.rows.length,6);
  assert.throws(()=>decisionBrief(study,'invalid'),/Choose/);
});
