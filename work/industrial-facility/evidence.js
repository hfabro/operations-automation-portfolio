const snapshot = '14 October 2026';
const workflows = {
  maintenance: ['Maintenance lifecycle','../../demos/cmms-lifecycle/','Use a separate fictional case to request work and verify corrective action.'],
  facilities: ['Building Operations Command Center','../../demos/building-operations/','Use a separate fictional facility to route and follow up an observation.'],
  condition: ['Maintenance and reliability evidence','../../business-intelligence/#showcase-work','Open a separate BI scenario for condition and work evidence.']
};
const readings = {
  'aster:laser': ['Watch', 'Seeded coolant flow 17 L/min against an illustrative 20 L/min review threshold.', 'Production-critical', 'Only enclosed blank-cutting station in this model.', 'Reliability engineer', 'Confirm the flow indication under the same fictional operating condition; do not treat the threshold as a machine specification.', 'condition'],
  'aster:seam-weld': ['Within example band', 'Seeded cooling return temperature 24 °C against a fictional 22–27 °C review band.', 'Production support', 'Only modeled seam-welding station.', 'Maintenance planner', 'Confirm the trend and review the fictional cooling inspection.', 'maintenance'],
  'aster:assembly-bench': ['Inspection due', 'The fictional bench fixture inspection is due 21 October 2026.', 'Production support', 'Only modeled housing and media-kit assembly bench.', 'Assembly lead', 'Confirm the inspection record and its accountable reviewer.', 'maintenance'],
  'aster:thermal-test': ['Review pending', 'A fictional reference-fixture verification is pending before the next thermal-cycle qualification run.', 'Quality-critical', 'Only modeled qualification bench; no product release is represented.', 'Quality lead', 'Review the reference verification record before proceeding.', 'maintenance'],
  'aster:source': ['Within example band', 'Seeded leaving-water temperature 11.2 °C against a fictional 10–13 °C review band.', 'Site utility', 'Single source for the 50 kWth connected-duty hypothesis.', 'Facilities lead', 'Review connected demand and temperature history; no available-capacity claim.', 'facilities'],
  'aster:compressor': ['Watch', 'Seeded discharge temperature of 94 °C against a fictional 90 °C watch threshold.', 'Site utility', 'Only modeled compressed-air source.', 'Facilities lead', 'Review trend context and confirm the recorded operating conditions.', 'facilities'],
  'aster:switchgear': ['Review pending', 'The fictional inspection register has a pending record for the enclosure.', 'Site utility', 'Source for both modeled electrical feeders.', 'Electrical reliability lead', 'Confirm the responsible reviewer and retrieve the inspection evidence.', 'maintenance']
};

export function evidenceFor(id) {
  const record = readings[id];
  if (!record) return null;
  const [condition, observation, criticality, rationale, owner, decision, workflow] = record;
  return { snapshot, condition, observation, criticality, rationale, owner, decision, workflow:workflows[workflow] };
}
