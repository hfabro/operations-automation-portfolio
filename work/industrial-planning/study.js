import { capacityStudy } from './capacity.js?v=20261207.p2r2';
import { areaOpportunity, infrastructure, studyConstraints } from './constraints.js?v=20261207.p2r2';
import { compareCashFlow, economicsBasis } from './economics.js?v=20261207.p2r2';
import { source, scenarios, sensitivities } from './fixture.js?v=20261207.p2r2';

const statusOrder = { FAIL:0, UNRESOLVED:1, MODELED_PASS:2, NA:3 };

function screening(scenario, capacity, constraints, area) {
  const full = capacity.status === 'MODELED_FULL';
  const gates = [
    { id:'demand', label:'Qualified capacity', status: full ? 'MODELED_PASS' : capacity.status === 'NO_DEMAND' ? 'NA' : 'FAIL',
      evidence: full ? 'Numerically supports the full modeled fixed mix.' : capacity.status === 'NO_DEMAND' ?
        'Planning demand is zero.' : 'The fixed mix cannot meet full demand on the admitted machine-time basis.' },
    { id:'scope', label:'Physical site scope', status:'UNRESOLVED', evidence:'Conceptual study only. Physical site assignment and field evidence remain open.' },
    { id:'economics', label:'Commercial evidence', status:'UNRESOLVED', evidence:'Validate sales, quoted costs and the contribution assumptions.' },
    { id:'continuity', label:'Operational continuity', status:'UNRESOLVED', evidence:'Confirm staffing, maintenance and implementation continuity.' }
  ];
  if (scenario.trialMachine) gates.push({ id:'qualification', label:scenario.trialMachine + ' qualification', status:'UNRESOLVED',
    evidence:'Product-operation qualification is a scenario hypothesis that requires process evidence.' });
  else gates.push({ id:'qualification', label:'Routing and qualification basis', status:'MODELED_PASS',
    evidence:'Uses the admitted benchmark product-operation-machine records.' });
  if (area) gates.push({ id:'area', label:'Revised geometry and area scope',
    status:area.potentialFt2 !== null && area.potentialFt2 < 0 ? 'FAIL' : 'UNRESOLVED', evidence:area.evidence });
  if (['S05','S09'].includes(scenario.id)) gates.push({ id:'wip', label:'Shared WIP staging',
    status:constraints.materials.netPotentialFt2 < 0 ? 'FAIL' : 'UNRESOLVED',
    evidence:'Staggering, storage limits and safe handling require verified evidence.' });
  if (scenario.trialMachine === 'M7') {
    gates.push({ id:'placement', label:'Single-component M7 envelope', status:constraints.placement.status === 'FIT_FAIL' ? 'FAIL' : 'MODELED_PASS',
      evidence:'Both orthogonal orientations screened against each declared free component.' });
    gates.push(...constraints.infrastructure.utilities.map(row => ({ id:row.id,label:row.label,
      status:row.numerical === 'FAIL' ? 'FAIL' : 'UNRESOLVED',
      evidence:row.remaining === null ? 'Missing local evidence.' : 'Numerical headroom ' + row.remaining + ' ' + row.unit + '; specialist review open.' })));
    gates.push(...constraints.infrastructure.reviews);
  } else {
    const physicalChange = ['S04','S05','S06','S08','S09'].includes(scenario.id);
    const serviceChange = ['S06','S08'].includes(scenario.id);
    for (const row of [...constraints.infrastructure.utilities, ...constraints.infrastructure.reviews]) {
      const processChange = ['S01','S03','S09'].includes(scenario.id);
      const applicable = serviceChange || physicalChange && ['access','fire'].includes(row.id) || processChange && ['dust','fire','air','air-branch'].includes(row.id);
      gates.push({ id:row.id,label:row.label,status:applicable ? 'UNRESOLVED' : 'NA',
        evidence:applicable ? 'Separate change-scope evidence and specialist review are required.' : 'No change in this scope is admitted for this resource.' });
    }
  }
  const modifiedWork = ['S01','S02','S03','S07','S09'].includes(scenario.id);
  gates.push({ id:'workrate', label:'Rate, hours and staffing', status:modifiedWork ? 'UNRESOLVED' : 'NA',
    evidence:modifiedWork ? 'Validate sustainable rate, staffing and maintenance in the affected operations.' : 'Baseline work rate and hours remain in force.' });
  return gates.sort((a,b) => statusOrder[a.status] - statusOrder[b.status]);
}

export function evaluateStudy(settings = {}) {
  if (!settings || typeof settings !== 'object' || Array.isArray(settings) ||
    Object.keys(settings).some(key => !['sensitivity','delay','setupM4','staggered','warehouseIncrement','panelIncrement'].includes(key))) {
    throw Error('Unsupported study assumptions.');
  }
  const { sensitivity = 'base', delay = 0, setupM4 = 0, staggered = true, warehouseIncrement = 10, panelIncrement = 35 } = settings;
  const profile = sensitivities.find(row => row.id === sensitivity);
  if (!profile) throw Error('Unknown sensitivity case.');
  const overlay = { demandFactor:profile.demandFactor, rateFactor:profile.rateFactor, setupM4 };
  const baseline = capacityStudy('S00',overlay);
  const physical = studyConstraints({ demand:baseline.totalDemand, staggered, warehouseIncrement, panelIncrement:35 });
  const alternatives = scenarios.map(scenario => {
    const capacity = scenario.id === 'S00' ? baseline : capacityStudy(scenario.id,overlay);
    const area = areaOpportunity(scenario.id,physical.materials);
    const finances = compareCashFlow(scenario,capacity,baseline,{ capitalFactor:profile.capitalFactor,opexFactor:profile.opexFactor,delay });
    const gates = screening(scenario,capacity,physical,area);
    const decision = gates.some(row=>row.id !== 'demand' && row.status === 'FAIL') ? 'BLOCKED' :
      capacity.status === 'CONSTRAINED' || capacity.status === 'NO_AVAILABLE_QUALIFICATION' ? 'DEMAND_SHORT' :
      scenario.id === 'S00' ? 'BASELINE' : scenario.trialMachine || area ? 'HOLD_FOR_EVIDENCE' :
      capacity.status === 'MODELED_FULL' && finances.npvCents > 0 ? 'INVESTIGATE' : 'WEAK_CASE';
    return { id:scenario.id,label:scenario.label,capacity,area,finances,gates,decision };
  });
  const investigation = alternatives.filter(row=>row.decision === 'INVESTIGATE').sort((a,b)=>b.finances.npvCents-a.finances.npvCents).map(row=>row.id);
  const infrastructureView = panelIncrement === 35 ? physical.infrastructure : infrastructure(panelIncrement);
  return { source, settings:{ sensitivity, delay, setupM4, staggered, warehouseIncrement, panelIncrement }, profile, baseline,
    alternatives, physical:{ ...physical,infrastructureView }, investigation, approved:false };
}

export function sensitivityRows(scenarioId) {
  const scenario = scenarios.find(row=>row.id === scenarioId);
  if (!scenario) throw Error('Unknown sensitivity scenario.');
  return sensitivities.map(profile => {
    const overlay = { demandFactor:profile.demandFactor,rateFactor:profile.rateFactor };
    const base = capacityStudy('S00',overlay), variant = capacityStudy(scenarioId,overlay);
    const financial = compareCashFlow(scenario,variant,base,{ capitalFactor:profile.capitalFactor,opexFactor:profile.opexFactor });
    return { id:profile.id,label:profile.label,demand:variant.totalDemand,baseOutput:base.totalOutput,output:variant.totalOutput,
      shortfall:variant.shortfall,annualContributionCents:financial.annualContributionCents,npvCents:financial.npvCents,
      bindingMachines:variant.bindingMachines };
  });
}

export function decisionBrief(study, selectedId) {
  const selected = study.alternatives.find(row=>row.id === selectedId);
  if (!selected) throw Error('Choose an admitted scenario.');
  return {
    format:'aster-industrial-planning-brief',version:1,source:study.source,settings:study.settings,
    units:{capacity:'machine hours and continuous expected good units per week',geometry:'feet and square feet',money:'USD modeled cents'},
    baseline:{id:'S00',output:study.baseline.totalOutput,shortfall:study.baseline.shortfall}, selected,
    alternatives:study.alternatives.map(row=>({id:row.id,output:row.capacity.totalOutput,shortfall:row.capacity.shortfall,
      npvCents:row.finances.npvCents,decision:row.decision})),
    physical:study.physical,investigation:study.investigation,approval:false,economicsBasis,
    boundaries:'Independently fictional unmapped study. Capacity scenarios do not provide an executable schedule. Specialist and investment approval require separate evidence.'
  };
}
