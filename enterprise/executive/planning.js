import { fixture } from '../../work/workplace-planning/fixture.js';
import { evaluate } from '../../work/workplace-planning/model.js';
import { createGuidedProposal, defaultAssumptions, evaluateRenovation } from '../../work/workplace-planning/renovation.js';
import { evaluateStudy, sensitivityRows } from '../../work/industrial-planning/study.js?v=20261207.p2r2';

export const renovationCases = Object.freeze([
  Object.freeze({id:'on-time',label:'Scheduled closure',assumptions:Object.freeze({})}),
  Object.freeze({id:'late',label:'One-day commissioning delay',assumptions:Object.freeze({delay:1})}),
  Object.freeze({id:'access',label:'Wrong swing-space eligibility',assumptions:Object.freeze({access:'services'})})
]);

function renovationView(report, {id,label}) {
  return {
    id,label,revision:report.revision,source:report.source,assumptions:report.assumptions,
    demand:report.demand,geometry:report.geometry,handback:report.handback,budget:report.budget,
    schedule:{closedFrom:report.schedule.closedFrom,closureDays:report.schedule.closureDays,
      tasks:report.schedule.tasks.map(({id,label,start,finish,after,evidence})=>({id,label,start,finish,after,evidence}))},
    phases:report.phases.map(({id,label,start,finish,status,dedicated,shared,dedicatedGap,sharedGap,pools,pressure,meetings})=>({
      id,label,start,finish,status,dedicated,shared,dedicatedGap,sharedGap,pools,pressure,meetings
    })),
    readiness:report.readiness
  };
}

function industrialView(study) {
  const {source,baseline,investigation,physical}=study;
  const alternatives=study.alternatives.map(({id,label,capacity,gates,decision,finances})=>({
    id,label,decision,gates,qualification:capacity.status,
    demand:capacity.totalDemand,output:capacity.totalOutput,shortfall:capacity.shortfall,
    bindingMachines:capacity.bindingMachines,admission:capacity.admission,
    finances:{basis:finances.basis,capitalCents:finances.capitalCents,annualNetCents:finances.annualNetCents,
      annualContributionCents:finances.annualContributionCents,npvCents:finances.npvCents,paybackYears:finances.simplePayback,
      recoveryYear:finances.recoveryYear,rows:finances.rows}
  }));
  return {physicalSite:source.physicalSite,period:source.period,settings:study.settings,capacity:baseline.totalOutput,
    decision:investigation,alternative:alternatives.find(row=>row.id===investigation[0])?.finances.npvCents??null,
    alternatives,physical:{placement:physical.placement,materials:physical.materials,
      infrastructure:physical.infrastructure},sensitivity:sensitivityRows(investigation[0]??'S00'),approved:study.approved};
}

export async function planningEvidence() {
  const plan=evaluate(fixture,fixture.scenario);
  const proposal=await createGuidedProposal(fixture.scenario);
  const variants=await Promise.all(renovationCases.map(async item=>
    renovationView(await evaluateRenovation(proposal,fixture.scenario,{...defaultAssumptions,...item.assumptions}),item)));
  const industrial=evaluateStudy();
  return {
    occupancy:{revision:fixture.observation.snapshot,effective:fixture.observation.date,value:plan.observation},
    workplace:{revision:fixture.snapshots[0].id,effective:fixture.referenceDate,value:{
      scenario:plan.scenario,demand:plan.demand.total,
      options:plan.options.map(({id,label,total,dedicated,shared,gates,status})=>({id,label,total,dedicated,shared,gates,status}))
    }},
    renovation:{revision:variants[0].revision,effective:fixture.referenceDate,value:{...variants[0],variants}},
    industrial:{revision:industrial.source.id,effective:industrial.source.effective,value:industrialView(industrial)},
    research:{revision:'BPI Challenge 2019',effective:null,value:null}
  };
}
