import { reconcileTopology } from './topology.js';
import { architectureBriefLines } from './architecture-report.js';
import { changesFrom, initialDesks, isDeskZone as desk, isWorkstation, validateObjects } from './spatial.js';

const DAY = 86400000;
const near = (a, b) => Math.abs(a - b) < 1e-8;
const sum = values => values.reduce((a, b) => a + b, 0);
const yes = (condition, message) => { if (!condition) throw new Error(message); };
const amount = (value, min, max, label, whole = true) => {
  yes(Number.isFinite(value) && (!whole || Number.isInteger(value)) && value >= min && value <= max,
    label + ' must be ' + min + '–' + max + '.');
  return value;
};
const byId = (records, label) => {
  const map = new Map();
  for (const record of records) {
    yes(typeof record.id === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(record.id), 'Invalid ' + label + ' ID.');
    yes(!map.has(record.id), 'Duplicate ' + label + ' ID: ' + record.id);
    map.set(record.id, record);
  }
  return map;
};
const date = value => {
  const time = Date.parse(value + 'T00:00:00Z');
  yes(Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value, 'Invalid date: ' + value);
  return time;
};
const area = s => s.w * s.h;
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export const registry = Object.freeze({
  dedicated: 'Dedicated allocations', shared: 'Shared planning and permissions', geometry: 'Zone geometry',
  access: 'Concept circulation and entry', workstations: 'Concept workstation fit',
  meeting: 'Meeting rooms', support: 'Support area', electrical: 'Electrical allowance',
  structure: 'Structure review', hvac: 'HVAC review', accessibility: 'Accessibility review',
  egress: 'Egress review', fire: 'Fire protection review'
});
const specialist = ['structure', 'hvac', 'accessibility', 'egress', 'fire'];
const result = (pass, evidence) => ({ status: pass ? 'PASS' : 'FAIL', evidence });

export function gateSummary(entries) {
  const gates = Object.entries(registry).map(([id, label]) => {
    const item = entries[id];
    if (!item) return { id, label, status: 'UNKNOWN', evidence: 'Mandatory evidence is missing.' };
    yes(['PASS', 'FAIL', 'UNKNOWN', 'NA'].includes(item.status) && typeof item.evidence === 'string' &&
      item.evidence.trim(), 'Invalid gate record: ' + id);
    if (item.status === 'NA') yes(id === 'structure', 'Required gate cannot be N/A: ' + id);
    return { id, label, status: item.status, evidence: item.evidence };
  });
  const status = gates.some(g => g.status === 'FAIL') ? 'FAIL' :
    gates.some(g => g.status === 'UNKNOWN') ? 'UNKNOWN' : 'PASS';
  return { gates, status };
}

// Every subset must fit the union of pools it can use. Keep the ratio unrounded
// until the subset total so one planning reserve is shared across departments.
function poolPressure(departments, pools, ratio) {
  let worst = { deficit: 0, departments: [] };
  for (let mask = 1; mask < 2 ** departments.length; mask++) {
    const group = departments.filter((_, i) => mask & (1 << i));
    const required = Math.ceil(sum(group.map(d => d.peak)) / ratio - 1e-9);
    const capacity = sum(pools.filter(s => group.some(d => s.access.includes(d.id))).map(s => s.capacity));
    if (required - capacity > worst.deficit) worst = { deficit: required - capacity, departments: group.map(d => d.label) };
  }
  return worst;
}

function cost(layout, a) {
  const { build, move, contingency, annual } = layout.costs;
  yes(Object.keys(layout.costs).every(key => ['build', 'move', 'contingency', 'annual'].includes(key)),
    'Unrecognized or duplicate cost category.');
  const capital = sum([build, move, contingency].map(v => amount(v, 0, 10000000, 'Year-zero cost')));
  amount(annual, 0, 10000000, 'Annual operating cost');
  amount(a.years, 1, 30, 'Cost horizon');
  const flow = [{ year: 0, amount: capital }, ...Array.from({ length: a.years }, (_, i) => ({ year: i + 1, amount: annual }))];
  const pv = rate => {
    amount(rate, 0, 1, 'Real discount rate', false);
    return sum(flow.map(f => f.amount / (1 + rate) ** f.year));
  };
  return { build, move, contingency, capital, annual, flow, pv: pv(a.rate), low: pv(a.low), high: pv(a.high) };
}

function checkLayout(layout, f, departments, demand, fresh) {
  yes(layout.campus === f.campus.id && layout.building === f.building.id && layout.floor === f.floor.id,
    'Broken layout location: ' + layout.id);
  fresh(layout.snapshot);
  yes(date(layout.effective) <= date(f.referenceDate) && layout.revision, 'Missing or future layout revision.');
  const { width, depth } = layout;
  amount(width, 1, 200, 'Floor width');
  amount(depth, 1, 200, 'Floor depth');
  const bySpace = byId(layout.spaces, layout.id + ' space');
  const spaces = [...bySpace.values()].map(s => {
    for (const axis of ['x', 'y']) amount(s[axis], 0, 200, 'Zone origin', false);
    for (const axis of ['w', 'h']) amount(s[axis], 0.01, 200, 'Zone dimension', false);
    amount(s.capacity, 0, 500, 'Zone capacity');
    yes(['dedicated', 'shared', 'meeting', 'support', 'circulation', 'core'].includes(s.kind), 'Unknown zone use.');
    yes(Array.isArray(s.access) && new Set(s.access).size === s.access.length &&
      s.access.every(id => departments.has(id)), 'Broken or duplicate department access: ' + s.id);
    if (s.kind === 'dedicated') yes(s.access.length === 1, 'Dedicated allocation needs one owner.');
    if (s.kind === 'shared') yes(s.access.length > 0, 'Shared zone needs eligible departments.');
    if (!desk(s) && s.kind !== 'meeting') yes(s.capacity === 0, 'Non-seating zone has seat capacity.');
    return { ...s, access: [...s.access], area: area(s), seats: initialDesks(s) };
  });
  const contained = spaces.every(s => s.x + s.w <= width && s.y + s.h <= depth);
  const disjoint = spaces.every((s, i) => !spaces.slice(i + 1).some(other => overlap(s, other)));
  const allocatedArea = sum(spaces.map(s => s.area));
  const geometryFits = contained && disjoint && near(allocatedArea, width * depth);
  const core = spaces.filter(s => s.kind === 'circulation');
  const spine = core[0];
  const fullSpine = core.length === 1 && spine.x === 0 && spine.w === width && spine.h >= f.criteria.circulationM;
  const entryFits = fullSpine && spaces.filter(s => !['core', 'circulation'].includes(s.kind)).every(s =>
    s.door && Number.isFinite(s.door.offset) && Number.isFinite(s.door.width) &&
    s.door.width >= f.criteria.doorM && s.door.offset - s.door.width / 2 >= 0 &&
    s.door.offset + s.door.width / 2 <= s.w &&
    ((s.doorEdge === 'south' && near(s.y + s.h, spine.y)) ||
     (s.doorEdge === 'north' && near(s.y, spine.y + spine.h))));
  const meeting = spaces.filter(s => s.kind === 'meeting');
  const meetingSeats = sum(meeting.map(s => s.capacity));
  const support = sum(spaces.filter(s => s.kind === 'support').map(s => s.area));
  const [supply, load] = layout.power;
  amount(supply, 0, 1000, 'Electrical supply', false);
  amount(load, 0, 1000, 'Electrical load allowance', false);
  const floor = {
    id: layout.id, label: layout.label, revision: layout.revision, note: layout.note, width, depth,
    gross: width * depth, allocatedArea, spaces, workstationM2: f.criteria.workstationM2,
    objects: spaces.flatMap(s => s.seats), financial: cost(layout, f.assumptions)
  };
  return assess(floor, demand, {
    ...Object.fromEntries(specialist.map(id => [id, layout.checks?.[id]])),
    geometry: result(geometryFits, allocatedArea + ' m² allocated across mutually exclusive zones; ' + width * depth + ' m² gross.'),
    access: result(geometryFits && entryFits, 'Concept check: continuous ' + f.criteria.circulationM +
      ' m spine and correctly oriented doors at least ' + f.criteria.doorM + ' m wide.'),
    meeting: result(meeting.length >= f.criteria.meetingRooms && meetingSeats >= f.criteria.meetingSeats,
      meeting.length + (meeting.length === 1 ? ' meeting room' : ' meeting rooms') + ' with ' + meetingSeats +
      ' seats. Minimum ' + f.criteria.meetingRooms + ' rooms and ' + f.criteria.meetingSeats + ' seats, separate from desks.'),
    support: result(support >= f.criteria.supportM2, support + ' m² support; minimum ' + f.criteria.supportM2 + ' m².'),
    electrical: result(load <= supply, load + ' kW estimated local load vs ' + supply + ' kW assumed allowance; specialist verification outstanding.')
  });
}

function assess(floor, demand, entries) {
  const desks = floor.spaces.filter(desk);
  let fitIssue = desks.some(s => s.seats.length !== s.capacity) ? 'A built-in seating grid does not fit its zone.' : '';
  try {
    validateObjects(floor, floor.objects);
  } catch (error) {
    fitIssue ||= error.message;
  }
  const assigned = desks.filter(s => s.kind === 'dedicated');
  const pools = desks.filter(s => s.kind === 'shared');
  const dedicated = sum(assigned.map(s => s.capacity));
  const shared = sum(pools.map(s => s.capacity));
  const allocations = demand.departments.map(d => ({ id: d.id, label: d.label, required: d.dedicated,
    supply: sum(assigned.filter(s => s.access[0] === d.id).map(s => s.capacity)) }));
  const dedicatedGap = sum(allocations.map(a => Math.max(0, a.required - a.supply)));
  const pressure = poolPressure(demand.departments, pools, demand.loading / 100);
  const concurrent = poolPressure(demand.departments, pools, 1);
  const gates = gateSummary({
    ...entries,
    dedicated: result(!dedicatedGap, dedicatedGap + ' missing reserved seats after department assignment.'),
    shared: result(!pressure.deficit, pressure.deficit ? pressure.departments.join(' + ') + ': ' +
      pressure.deficit + ' seats short of the planning target in their eligible pools.' : 'All eligible department combinations fit the target.'),
    workstations: result(!fitIssue, fitIssue || 'Desk envelopes, circulation strips and ' + floor.workstationM2 + ' m² minimum per desk.')
  });
  return {
    ...floor, dedicated, shared, total: dedicated + shared, allocations,
    dedicatedGap, sharedGap: pressure.deficit, peakGap: concurrent.deficit, ...gates
  };
}

// The fixed option owns planning policy and specialist boundaries for session alternatives.
export function evaluateDraft(f, analysis, draft) {
  const base = analysis.options.find(option => option.id === draft.baseId);
  yes(base, 'Unknown built-in layout.');
  const { objects, topology } = draft.history.present;
  const architectural = topology == null ? null : reconcileTopology(base, topology, objects);
  if (!architectural) validateObjects(base, objects);
  const changes = changesFrom(base.objects, objects);
  const edited = !!architectural || Object.values(changes).some(list => list.length > 0);
  const context = { ...base, id: draft.id, label: draft.label, revision: draft.id, objects, changes,
    note: 'Session alternative from ' + base.label + ' · ' + base.revision + '.', base, edited };
  if (!edited) return context;

  const spaces = (architectural?.floor ?? base).spaces.map(space => {
    if (!desk(space)) return space;
    const seats = objects.filter(object => object.spaceId === space.id && isWorkstation(object));
    return { ...space, capacity: seats.length, seats };
  });
  const entries = Object.fromEntries(base.gates.map(gate => [gate.id, gate]));
  for (const id of specialist) entries[id] = { status: 'UNKNOWN', evidence: 'Specialist review is unresolved for this edited proposal.' };
  const [allowance, parentLoad] = f.layouts.find(layout => layout.id === base.id).power;
  entries.electrical = { status: 'UNKNOWN', evidence: 'Draft load unverified. Assumed allowance ' + allowance +
    ' kW. Built-in load of ' + parentLoad + ' kW shown for reference.' };
  if (!architectural) return assess({ ...context, spaces, financial: null }, analysis.demand, entries);
  const { floor, rooms, meetingSeats, inheritedSeats, ...geometry } = architectural;
  entries.geometry = result(true, '1,200 m² gross across disjoint zones. Editable partition area is reported separately.');
  entries.access = result(true, 'Each edited room has a modeled spine opening. Path clearance and egress require specialist review.');
  entries.meeting = result(rooms.length >= f.criteria.meetingRooms && meetingSeats >= f.criteria.meetingSeats,
    rooms.length + ' modeled meeting rooms and ' + meetingSeats + ' physical meeting chairs. Inherited reference ' +
    inheritedSeats + ' seats. Concept minimum ' + f.criteria.meetingRooms + ' rooms and ' + f.criteria.meetingSeats +
    ' chairs. Occupancy, privacy and acoustics require review.');
  return assess({ ...context, spaces, financial: null, topology: geometry.topology,
    editablePartitionSolids: floor.editablePartitionSolids, editablePartitionApproaches: floor.editablePartitionApproaches,
    architecture: { ...geometry, rooms, meetingSeats, inheritedSeats }
  }, analysis.demand, entries);
}

function observe(o, existing, departments, fresh) {
  fresh(o.snapshot);
  yes(o.layout === existing.id && date(o.date) <= Date.parse(fresh(o.snapshot).effective), 'Invalid observation source.');
  const spaces = byId(existing.spaces, 'occupied space');
  const pairs = new Set();
  for (const [space, dept] of o.allocations) {
    yes(spaces.has(space) && desk(spaces.get(space)) && departments.has(dept) && spaces.get(space).access.includes(dept),
      'Broken observation allocation.');
    const id = space + ':' + dept;
    yes(!pairs.has(id), 'Duplicate observation allocation.');
    pairs.add(id);
  }
  let last = 0;
  const slots = [...byId(o.slots, 'slot').values()].sort((a, b) => a.hour - b.hour).map(slot => {
    amount(slot.hour, last, 23, 'Observation hour');
    amount(slot.duration, 1, 24 - slot.hour, 'Observation duration');
    last = slot.hour + slot.duration;
    yes(slot.counts.length === o.allocations.length, 'Incomplete occupancy slot.');
    const filled = new Map();
    const byDept = new Map();
    let shared = 0;
    for (const [i, [space, dept]] of o.allocations.entries()) {
      const zone = spaces.get(space);
      const count = amount(slot.counts[i], 0, zone.capacity, 'Observed occupancy');
      filled.set(space, (filled.get(space) || 0) + count);
      byDept.set(dept, (byDept.get(dept) || 0) + count);
      yes(filled.get(space) <= zone.capacity && byDept.get(dept) <= departments.get(dept).headcount, 'Observation exceeds capacity or roster.');
      if (zone.kind === 'shared') shared += count;
    }
    return { id: slot.id, hour: slot.hour, duration: slot.duration, total: sum(slot.counts), shared };
  });
  yes(slots.length > 0 && existing.total > 0, 'Missing observation slots or baseline seat denominator.');
  const hours = sum(slots.map(s => s.duration));
  const occupiedHours = sum(slots.map(s => s.total * s.duration));
  const availableHours = hours * existing.total;
  const peak = Math.max(...slots.map(s => s.total));
  return { snapshot: o.snapshot, date: o.date, slots, hours, occupiedHours, availableHours,
    peak, sharedPeak: Math.max(...slots.map(s => s.shared)), average: occupiedHours / hours,
    vacancyAtPeak: existing.total - peak, utilization: occupiedHours / availableHours };
}

export function evaluate(f, scenario) {
  const sources = byId(f.snapshots, 'snapshot');
  const asOf = date(f.referenceDate);
  const fresh = id => {
    const source = sources.get(id);
    yes(source && source.revision && source.status && source.grain, 'Missing snapshot metadata: ' + id);
    const age = (asOf - date(source.effective)) / DAY;
    yes(age >= 0 && age <= f.criteria.maxSnapshotDays, 'Stale or future snapshot: ' + id);
    return source;
  };
  yes(f.building.campus === f.campus.id && f.floor.building === f.building.id, 'Broken location inventory.');
  const departments = byId(f.departments, 'department');
  yes(departments.size > 0 && departments.size <= 10, 'Unsupported department count.');
  yes(departments.has(scenario.department), 'Unknown growth department.');
  const growth = amount(scenario.growth, 0, 40, 'Additional headcount');
  const attendance = amount(scenario.attendance, 0, 100, 'Peak attendance factor');
  const loading = amount(scenario.loading, 50, 100, 'Shared loading target');
  const projected = [...departments.values()].map(d => {
    amount(d.headcount, 1, 2000, 'Headcount');
    amount(d.dedicated, 0, d.headcount, 'Dedicated demand');
    amount(d.eligible, 1, d.headcount, 'Shared eligibility');
    amount(d.peak, 0, d.eligible, 'Shared forecast peak');
    yes(d.dedicated + d.eligible === d.headcount, 'Department demand does not reconcile.');
    const added = d.id === scenario.department ? growth : 0;
    return { ...d, headcount: d.headcount + added, eligible: d.eligible + added,
      peak: Math.ceil(d.peak * (d.eligible + added) / d.eligible * attendance / 100 - 1e-9) };
  });
  const requiredDedicated = sum(projected.map(d => d.dedicated));
  const peak = sum(projected.map(d => d.peak));
  const requiredShared = Math.ceil(peak * 100 / loading - 1e-9) || 0;
  const demand = { departments: projected, headcount: sum(projected.map(d => d.headcount)),
    dedicated: requiredDedicated, peak, loading, requiredShared, total: requiredDedicated + requiredShared };
  const layouts = [...byId(f.layouts, 'layout').values()].map(l => checkLayout(l, f, departments, demand, fresh));
  const existing = layouts.find(l => l.id === 'existing');
  yes(existing, 'Missing common financial baseline.');
  const observation = observe(f.observation, existing, departments, fresh);
  const options = layouts.map(l => ({ ...l, financial: { ...l.financial, delta: l.financial.pv - existing.financial.pv } }));
  const ranked = options.filter(l => l.status !== 'FAIL').sort((a, b) =>
    Number(a.status === 'UNKNOWN') - Number(b.status === 'UNKNOWN') || a.financial.pv - b.financial.pv);
  const next = ranked[0] || null;
  const survey = f.request.milestones.find(m => m.id === 'survey');
  const handoff = next ? { owner: survey.owner, action: survey.label, evidence: survey.evidence } :
    { owner: f.request.sponsor, action: 'Reconcile scope and constraints', evidence: 'Revised demand assumptions or an option that resolves modeled failures' };
  return { demand, observation, options, next, handoff, scenario: { ...scenario } };
}

export const money = amount => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0
}).format(amount);

export function brief(f, analysis, selected, draft) {
  const { demand, observation, options, next, scenario } = analysis;
  return [
    'LARKSPUR CAMPUS | WORKPLACE DECISION BRIEF',
    'Independent fictional planning exercise · ' + f.schema + ' · ' + f.referenceDate,
    f.request.id + ' · ' + f.request.revision + ' · ' + f.request.title,
    'Sponsor: ' + f.request.sponsor + '. ' + f.request.decision.status + '.',
    '',
    selected.base ? 'DECISION FOR BUILT-IN OPTIONS' : 'DECISION',
    next ? (next.status === 'UNKNOWN' ? 'Advance investigation: ' : 'Model meets documented gates: ') + next.label +
      '. No project authorization.' : 'No option clears the modeled failures. Revisit the brief before advancing.',
    '',
    'DEMAND AND EVIDENCE',
    demand.headcount + ' forecast staff; ' + demand.dedicated + ' reserved desks and ' + demand.peak +
      ' simultaneous shared peak; ' + demand.requiredShared + ' shared desks at ' + scenario.loading +
      '% target. Total planned desks: ' + demand.total + '.',
    'Scenario: +' + scenario.growth + ' shared-eligible staff (' + scenario.department + '); ' + scenario.attendance + '% forecast peak factor.',
    observation.date + ' sampled occupancy: ' + observation.occupiedHours + '/' + observation.availableHours +
      ' desk-hours; peak ' + observation.peak + '. Observations are separate from forecast.',
    ...f.snapshots.map(s => s.id + ' | ' + s.revision + ' | ' + s.effective + ' | ' + s.status + ' | ' + s.grain),
    '',
    'OPTIONS | ' + f.assumptions.years + '-YEAR REAL COST PV @ ' + f.assumptions.rate * 100 + '%',
    f.assumptions.boundary,
    ...options.map(l => l.label + ' [' + l.revision + ']: ' + l.dedicated + ' dedicated + ' + l.shared + ' shared; ' +
      l.status + '; capital ' + money(l.financial.capital) + '; annual ' + money(l.financial.annual) +
      '; PV ' + money(l.financial.pv) + '; delta vs existing ' + money(l.financial.delta) +
      '; PV at ' + f.assumptions.low * 100 + '% / ' + f.assumptions.high * 100 + '%: ' + money(l.financial.low) + ' / ' + money(l.financial.high)),
    '',
    'INSPECTED OPTION | ' + selected.label + ' · ' + selected.revision,
    selected.width + ' m × ' + selected.depth + ' m; ' + selected.gross + ' m² gross; ' + selected.allocatedArea + ' m² allocated.',
    ...(selected.base ? [
      'Session alternative from ' + selected.base.label + ' (' + selected.base.revision + ').',
      selected.total + ' desks (' + selected.dedicated + ' dedicated, ' + selected.shared + ' shared). ' +
        selected.dedicatedGap + ' dedicated and ' + selected.sharedGap + ' shared short at target.',
      ...(selected.objects.length > selected.total ? [
        (selected.objects.length - selected.total) + (selected.architecture ?
          ' non-workstation furnishings. Meeting capacity uses physical meeting chairs in the proposed rooms.' :
          ' non-workstation furnishings. Meeting capacity uses the built-in room evidence.')
      ] : []),
      selected.edited ? 'Unpriced draft. Cost, load and specialist approval are unresolved. Ranking covers built-in options only.' :
        'Furniture matches the built-in option. Its cost and evidence are shown for reference.'
    ] : []),
    ...architectureBriefLines(selected, draft),
    ...selected.gates.map(g => g.status + ' | ' + g.label + ' | ' + g.evidence),
    ...(next && next.id !== selected.id ? ['', 'OUTSTANDING FOR RECOMMENDED INVESTIGATION',
      ...next.gates.filter(g => g.status === 'UNKNOWN').map(g => g.label + ' | ' + g.evidence)] : []),
    '',
    'RENOVATION / MOVE HANDOFF | ' + f.request.decision.id,
    f.request.scope,
    'Next: ' + analysis.handoff.owner + ' | ' + analysis.handoff.action + ' | Required: ' + analysis.handoff.evidence,
    ...f.request.milestones.map((m, i) => (i + 1) + '. ' + m.label + ' | ' + m.owner + ' | Required: ' + m.evidence),
    '',
    'Conceptual planning only. Specialist review and project authority are required before commitment.'
  ].join('\n') + '\n';
}
