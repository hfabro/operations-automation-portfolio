import { dedicatedCapacity, sharedPoolCapacity } from './capacity.js';
import { architecturalVersion, createArchitecturalLayoutDocument, digest, getAnchor,
  readArchitecturalLayoutDocument } from './exchange.js';
import { fixture } from './fixture.js';
import { evaluate, evaluateDraft } from './model.js';
import { referenceDesks } from './spatial.js';
import { baselineTopology } from './topology.js';

const baseId = 'reconfigure';
export const project = Object.freeze({
  id: 'larkspur-renovation-r1', revision: 'renovation-planning-r1', request: 'LARK-26-014'
});
export const defaultAssumptions = Object.freeze({ delay: 0, swingDesks: 48, access: 'admin-engineering' });
const swingAccess = Object.freeze({
  'admin-engineering': Object.freeze(['admin', 'engineering']), services: Object.freeze(['services'])
});
const swingMeetings = Object.freeze({ rooms: 2, seats: 16, basis: 'Temporary planning allowance outside Level 01' });
const proposalMetadata = Object.freeze({ title: 'S4 renovation planning preflight' });
const topology = { ...baselineTopology, divider: { xMm: 23500, opening: { startYMm: 22500, widthMm: 1000 } } };
const sum = values => values.reduce((total, value) => total + value, 0);

function scopeObjects(baseObjects) {
  const additions = referenceDesks.map((desk, index) => ({ ...desk, id: 's4-desk-' + (index + 1) }));
  for (const [room, center] of [['meeting-a', 20.25], ['meeting-b', 26.75]]) {
    const place = (id, catalogId, x, y) => ({ id, catalogId, spaceId: room, x, y, rotation: 0 });
    additions.push(place(room + '-table', 'meeting-table', center, 21.5));
    const chairs = [...[-1, 0, 1].flatMap(dx => [[center + dx, 20.2], [center + dx, 22.8]]),
      [center - 1.75, 21.5], [center + 1.75, 21.5]];
    chairs.forEach(([x, y], index) => additions.push(place(room + '-chair-' + (index + 1), 'meeting-chair', x, y)));
  }
  return [...baseObjects, ...additions];
}

export async function createGuidedProposal(scenario) {
  const anchor = await getAnchor(baseId, architecturalVersion);
  return createArchitecturalLayoutDocument(baseId, scopeObjects(anchor.objects), scenario, proposalMetadata, topology);
}

// Adapt the independent planning reference's dependency traversal to named task evidence.
export function scheduleTasks(tasks) {
  if (!Array.isArray(tasks) || !tasks.length || tasks.length > 100) throw new Error('Invalid renovation task list.');
  const index = new Map();
  for (const task of tasks) {
    if (!task || typeof task.id !== 'string' || !/^[a-z0-9-]{1,60}$/.test(task.id) || index.has(task.id) ||
        !Number.isSafeInteger(task.days) || task.days < 0 || task.days > 365 || !Array.isArray(task.after) ||
        new Set(task.after).size !== task.after.length) throw new Error('Invalid or duplicate renovation task.');
    index.set(task.id, task);
  }
  const active = new Set(), done = new Map();
  function visit(id) {
    if (done.has(id)) return done.get(id);
    if (active.has(id) || !index.has(id)) throw new Error('Renovation dependency is missing or cyclic.');
    active.add(id);
    const task = index.get(id);
    const start = Math.max(0, ...task.after.map(parent => visit(parent).finish));
    const row = { ...task, start, finish: start + task.days };
    active.delete(id);
    done.set(id, row);
    return row;
  }
  return [...index.keys()].map(visit).sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
}

function renovationTasks(delay) {
  return [
    { id: 'review', label: 'Review the proposed scope', days: 1, after: [], owner: 'Facilities engineering lead',
      evidence: 'Proposal scope, affected building services and review responsibilities' },
    { id: 'setup', label: 'Prepare swing accommodation', days: 1, after: ['review'], owner: 'Move coordinator and IT',
      evidence: 'Desk eligibility, meeting access, connectivity and temporary support readiness' },
    { id: 'partition', label: 'Modify the meeting band', days: 3, after: ['setup'], owner: 'Contractor lead',
      evidence: 'Review of partition and opening scope, isolated work area and affected services' },
    { id: 'rebench', label: 'Rebench Project studio', days: 3, after: ['setup'], owner: 'Move coordinator',
      evidence: 'Temporary relocation of shared users and isolation of the separate studio work area' },
    { id: 'fitout', label: 'Install and check furniture', days: 1, after: ['partition', 'rebench'], owner: 'Workplace planner',
      evidence: 'Inventory of desks, chairs and tables reconciled to the admitted proposal' },
    { id: 'commission', label: 'Commission and review readiness', days: 1 + delay, after: ['fitout'], owner: 'Workplace services reviewer',
      evidence: 'Independent system, access and readiness evidence before handback' },
    { id: 'handback', label: 'Conditional handback milestone', days: 0, after: ['commission'], owner: 'Workplace services reviewer',
      evidence: 'Evidence review and separate handback decision are required' }
  ];
}

function normalizeAssumptions(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).sort().join(',') !== 'access,delay,swingDesks') throw new Error('Unexpected renovation assumptions.');
  const { delay, swingDesks, access } = input;
  if (!Number.isInteger(delay) || delay < 0 || delay > 1) throw new Error('Choose no delay or a one-day commissioning delay.');
  if (swingDesks !== null && (!Number.isInteger(swingDesks) || swingDesks < 0 || swingDesks > 48)) {
    throw new Error('Swing desk supply must be unknown or a whole number from 0 to 48.');
  }
  if (access !== null && !Object.hasOwn(swingAccess, access)) throw new Error('Choose an admitted swing eligibility case.');
  return { delay, swingDesks, access };
}

const pool = zone => ({ id: zone.id, label: zone.name, capacity: zone.capacity, access: zone.access, source: 'Level 01' });
const shared = layout => layout.spaces.filter(zone => zone.kind === 'shared').map(pool);
const meeting = (layout, basis) => {
  const rooms = layout.spaces.filter(zone => zone.kind === 'meeting');
  return { rooms: rooms.length, seats: sum(rooms.map(room => room.capacity)), basis };
};

function summarizePhase(demand, record) {
  const { pools, meetings, assigned } = record;
  const { allocations, deficit: dedicatedGap } = dedicatedCapacity(demand.departments, assigned);
  const knownPools = pools.every(item => item.capacity !== null && item.access !== null);
  const knownDeskCount = pools.every(item => item.capacity !== null);
  const pressure = knownPools ? sharedPoolCapacity(demand.departments, pools, demand.loading / 100) : null;
  const meetingFit = meetings.rooms >= fixture.criteria.meetingRooms && meetings.seats >= fixture.criteria.meetingSeats;
  const sharedGap = pressure?.worst.deficit ?? null;
  const status = dedicatedGap || !meetingFit || sharedGap > 0 ? 'FAIL' :
    sharedGap === null ? 'UNKNOWN' : 'MODELED_PASS';
  return { ...record, status, dedicated: sum(assigned.map(item => item.capacity)),
    shared: knownDeskCount ? sum(pools.map(item => item.capacity)) : null,
    dedicatedGap, sharedGap, allocations, pressure, meetingFit, supportReadiness: 'UNKNOWN' };
}

function estimateBudget(proposal, before, closureDays) {
  const line = (id, name, quantity, unit, unitCents, basis, category = 'allowance') =>
    ({ id, name, quantity, unit, unitCents, amountCents: quantity * unitCents, basis, category });
  const scope = [
    line('partition', 'Partition and fitout package', 1, 'package', 2400000, 'Admitted meeting-band scope'),
    line('chairs', 'Meeting chairs', proposal.architecture.meetingSeats, 'chair', 15000, 'Physical chairs in proposal'),
    line('desks', 'New workstations', proposal.total - before.total, 'desk', 40000, 'Increase in workstation count'),
    line('tables', 'Meeting tables', proposal.objects.filter(item => item.catalogId === 'meeting-table').length, 'table', 65000,
      'Physical tables in proposal')
  ];
  const directCents = sum(scope.map(row => row.amountCents));
  const allowances = [...scope,
    line('swing-setup', 'Swing accommodation setup', 1, 'package', 500000, 'Includes temporary meeting-space setup'),
    line('move', 'Move package', 1, 'package', 400000, 'Fixed fictional move allowance'),
    line('swing-rental', 'Swing accommodation rental', closureDays, 'workday', 180000, 'Bundled desk and meeting-space allowance')
  ];
  const reserve = line('contingency', 'Contingency provision', 1, 'reserve', Math.round(directCents / 10),
    '10% of direct permanent scope, held as a reserve', 'reserve');
  const rows = [...allowances, reserve];
  return { currency: 'USD', measurement: 'integer cents', directCents,
    beforeContingencyCents: sum(allowances.map(row => row.amountCents)), reserveCents: reserve.amountCents,
    totalCents: sum(rows.map(row => row.amountCents)), rows,
    exclusions: 'Infrastructure, specialist design, permits, taxes, downtime, actual lease terms and other unpriced risks.',
    basis: 'Fictional project allowance for this exact geometry. Swing sensitivity changes usability of the temporary package. This estimate is separate from lifecycle option cost.' };
}

function sameScenario(a, b) {
  const keys = Object.keys(fixture.scenario);
  return keys.every(key => a?.[key] === b?.[key]) && Object.keys(a ?? {}).length === keys.length;
}

export async function evaluateRenovation(sealed, scenario, input = defaultAssumptions) {
  if (!sealed?.fingerprint) throw new Error('Use a sealed v3 renovation proposal.');
  const assumptions = normalizeAssumptions(input);
  const { document } = await readArchitecturalLayoutDocument(JSON.stringify(sealed));
  if (!sameScenario(document.planning, scenario)) throw new Error('Active demand differs from the sealed scenario. Review and seal a current proposal.');
  const admitted = await createGuidedProposal(scenario);
  if (document.baseFingerprint !== admitted.baseFingerprint || JSON.stringify(document.objects) !== JSON.stringify(admitted.objects) ||
      JSON.stringify(document.topology) !== JSON.stringify(admitted.topology)) {
    throw new Error('This layout is outside the admitted renovation scope. Its project budget is unavailable.');
  }

  const analysis = evaluate(fixture, document.planning);
  const before = analysis.options.find(option => option.id === document.baseLayoutId);
  const proposal = evaluateDraft(fixture, analysis, { id: 'renovation-proposal', label: document.proposal.title,
    baseId: document.baseLayoutId, history: { present: document } });
  const { demand } = analysis;
  const scheduled = scheduleTasks(renovationTasks(assumptions.delay));
  const closedFrom = scheduled.find(row => row.id === 'partition').start;
  const plannedReopen = scheduled.find(row => row.id === 'handback').start;
  const closureDays = plannedReopen - closedFrom;
  const beforePools = shared(before), afterPools = shared(proposal);
  const temporary = { id: 'swing', label: 'Temporary swing desks', source: 'Outside Level 01',
    capacity: assumptions.swingDesks, access: swingAccess[assumptions.access] ?? null };
  const phases = [
    { id: 'before', label: 'Before closure', start: 0, finish: closedFrom, pools: beforePools,
      assigned: before.spaces.filter(zone => zone.kind === 'dedicated').map(pool),
      meetings: meeting(before, 'Inherited planning reference') },
    { id: 'during', label: 'During closure', start: closedFrom, finish: plannedReopen,
      pools: [...beforePools.filter(item => item.id === 'commons'), temporary],
      assigned: before.spaces.filter(zone => zone.kind === 'dedicated').map(pool), meetings: swingMeetings },
    { id: 'after', label: 'After conditional handback', start: plannedReopen, finish: null, pools: afterPools,
      assigned: proposal.spaces.filter(zone => zone.kind === 'dedicated').map(pool),
      meetings: meeting(proposal, 'Proposed physical chairs'), conditional: true }
  ].map(record => summarizePhase(demand, record));
  const budget = estimateBudget(proposal, before, closureDays);
  const comparisonBudget = estimateBudget(proposal, before, closureDays + (assumptions.delay ? -1 : 1));
  const readiness = [
    { id: 'capacity-evidence', label: 'Swing-space availability and eligible access', status: 'UNKNOWN' },
    { id: 'services', label: 'Temporary support, move and IT readiness', status: 'UNKNOWN' },
    ...proposal.gates.filter(gate => ['electrical', 'structure', 'hvac', 'accessibility', 'egress', 'fire'].includes(gate.id)),
    { id: 'privacy', label: 'Room privacy and acoustics', status: 'UNKNOWN' },
    { id: 'handback', label: 'Independent commissioning and handback approval', status: 'UNKNOWN' }
  ];
  const revision = await digest({ project, proposalFingerprint: document.fingerprint, assumptions });
  return { format: 'larkspur-renovation-planning/1', project, revision, assumptions,
    source: { layout: document.baseLayoutId, layoutRevision: document.baseLayoutRevision, baseFingerprint: document.baseFingerprint,
      proposalFingerprint: document.fingerprint, snapshot: document.lockedContext.layoutSource.id, scenario: document.planning },
    geometry: { grossAreaM2: proposal.gross, partitionAdjustedBandMm2: proposal.architecture.areaAfterPartitionMm2,
      workstations: proposal.total, dedicated: proposal.dedicated, shared: proposal.shared, physicalChairs: proposal.architecture.meetingSeats,
      meetingRooms: proposal.architecture.rooms.length, layoutPrice: null },
    observation: { scope: fixture.observation.layout, sampledDeskHours: analysis.observation.occupiedHours,
      availableDeskHours: analysis.observation.availableHours, date: fixture.observation.date },
    schedule: { unit: 'relative working days', convention: '[start, finish)', closedFrom, plannedReopen, closureDays, tasks: scheduled },
    demand: { dedicated: demand.dedicated, shared: demand.requiredShared, total: demand.total,
      loading: demand.loading, departments: demand.departments.map(({ id, label, peak }) => ({ id, label, peak })) },
    phases, budget, budgetSensitivity: { onTimeCents: assumptions.delay ? comparisonBudget.totalCents : budget.totalCents,
      delayedCents: assumptions.delay ? budget.totalCents : comparisonBudget.totalCents },
    readiness, handback: { plannedDay: plannedReopen, status: 'CONDITIONAL', accepted: false,
      actualDay: null, swingRelease: 'Requires accepted handback' } };
}

export function phaseAt(report, day) {
  if (!Number.isSafeInteger(day) || day < 0) throw new Error('Choose a whole working day from D0 onward.');
  return report.phases.find(phase => day >= phase.start && (phase.finish === null || day < phase.finish));
}
