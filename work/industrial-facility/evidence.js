const snapshot = '14 October 2026';
const workflows = {
  maintenance: ['Maintenance lifecycle','../../demos/cmms-lifecycle/','Use a separate fictional case to request work and verify corrective action.'],
  facilities: ['Building Operations Command Center','../../demos/building-operations/','Use a separate fictional facility to route and follow up an observation.'],
  condition: ['Maintenance and reliability evidence','../../business-intelligence/#showcase-work','Open a separate BI scenario for condition and work evidence.']
};
const readings = {
  'aster:cell': ['Watch', '4.9 mm/s RMS in a seeded spindle reading, above the fictional 4.5 mm/s watch threshold.', 'Production-critical', 'Only machining endpoint of its type in this model.', 'Reliability engineer', 'Confirm the reading against a second sample at comparable speed.', 'condition'],
  'aster:wash': ['Within example band', 'Return temperature 19.6 °C against an 18–22 °C example band.', 'Production support', 'Supports the machining area. No parallel wash skid is represented.', 'Maintenance planner', 'Verify the trend and review the last documented inspection.', 'maintenance'],
  'aster:line': ['Inspection due', 'The fictional guard inspection is due 21 October 2026.', 'Production-critical', 'Only modeled packaging line.', 'Packaging supervisor', 'Confirm the inspection record and name its accountable reviewer.', 'maintenance'],
  'aster:source': ['Within example band', 'Leaving-water temperature 8.4 °C against a fictional 7–10 °C band.', 'Site utility', 'Single source of all 74 kWth of connected cooling in this model.', 'Facilities lead', 'Check demand and temperature history before evaluating the service report.', 'facilities'],
  'aster:compressor': ['Watch', 'Seeded discharge temperature of 94 °C against a fictional 90 °C watch threshold.', 'Site utility', 'Only modeled compressed-air source.', 'Facilities lead', 'Review trend context and confirm the recorded operating conditions.', 'facilities'],
  'aster:switchgear': ['Review pending', 'The fictional inspection register has a pending record for the enclosure.', 'Site utility', 'Source for both modeled electrical feeders.', 'Electrical reliability lead', 'Confirm the responsible reviewer and retrieve the inspection evidence.', 'maintenance']
};

export function evidenceFor(id) {
  const record = readings[id];
  if (!record) return null;
  const [condition, observation, criticality, rationale, owner, decision, workflow] = record;
  return { snapshot, condition, observation, criticality, rationale, owner, decision, workflow:workflows[workflow] };
}
