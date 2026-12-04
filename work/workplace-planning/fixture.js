// Original fictional exhibit. Geometry measures wall-to-wall planning zones, in metres.
const all = ['admin', 'engineering', 'services'];
const snapshot = 'larkspur-2026-04-r1';
const floor = 'north-01';

function layout(id, label, width, depth, dedicated, shared, rooms, costs, power, note) {
  const split = Math.floor(depth / 2) - 1;
  const bottom = split + 2;
  const north = [
    ['admin', 'Admin desks', 10, 'dedicated', dedicated[0], ['admin']],
    ['engineering', 'Engineering desks', 13, 'dedicated', dedicated[1], ['engineering']],
    ['studio', 'Project studio', width - 23, 'shared', shared[0], ['admin', 'engineering']]
  ];
  const commons = width - 23;
  const south = [
    ['commons', 'Shared commons', commons, 'shared', shared[1], all],
    ['meeting-a', 'Meeting A', 7, 'meeting', 8, all],
    ['meeting-b', rooms === 2 ? 'Meeting B' : 'File room', 6, rooms === 2 ? 'meeting' : 'support', rooms === 2 ? 8 : 0, all],
    ['support', 'Print & storage', 6, 'support', 0, all],
    ['core', 'Building core', 4, 'core', 0, []]
  ];
  const rows = (spec, y, height, doorEdge) => {
    let x = 0;
    return spec.map(([key, name, w, kind, capacity, access]) => {
      const space = { id: key, name, x, y, w, h: height, kind, capacity, access, doorEdge,
        door: kind === 'core' ? null : { offset: Math.round(w / 2), width: 1 } };
      x += w;
      return space;
    });
  };
  return {
    id, label, campus: 'larkspur', building: 'north', floor, revision: id + '-r1',
    snapshot, effective: '2026-04-30', width, depth, costs, power, note,
    checks: {
      structure: { status: id === 'existing' ? 'NA' : 'UNKNOWN',
        evidence: id === 'existing' ? 'This option changes no structural scope.' : 'Partition and floor loading review outstanding.' },
      hvac: { status: 'UNKNOWN', evidence: 'Ventilation at the proposed simultaneous load has not been checked.' },
      accessibility: { status: 'UNKNOWN', evidence: 'Clearances, turns and accessible routes need a specialist survey.' },
      egress: { status: 'UNKNOWN', evidence: 'Exit travel, occupant load and discharge need review.' },
      fire: { status: 'UNKNOWN', evidence: 'Alarm and suppression coverage need review.' }
    },
    spaces: [
      ...rows(north, 0, split, 'south'),
      { id: 'spine', name: 'Main circulation', x: 0, y: split, w: width, h: 2,
        kind: 'circulation', capacity: 0, access: all, door: null },
      ...rows(south, bottom, depth - bottom, 'north')
    ]
  };
}

export const fixture = {
  schema: 'workplace-p0.1',
  campus: { id: 'larkspur', label: 'Larkspur Campus' },
  building: { id: 'north', label: 'North Building', campus: 'larkspur' },
  floor: { id: floor, label: 'Level 01', building: 'north' },
  referenceDate: '2026-04-30',
  snapshots: [
    { id: snapshot, revision: 'r1', effective: '2026-04-30', status: 'synthetic reconciled',
      grain: 'One dimensioned zone rectangle and one proposed seat position per layout revision' },
    { id: 'larkspur-slots-r1', revision: 'r1', effective: '2026-04-21', status: 'synthetic sample',
      grain: 'Three one-hour snapshots on one day, counted by zone and department; values held for the sampled interval' }
  ],
  departments: [
    { id: 'admin', label: 'Administration', headcount: 42, dedicated: 20, eligible: 22, peak: 18 },
    { id: 'engineering', label: 'Engineering', headcount: 70, dedicated: 30, eligible: 40, peak: 32 },
    { id: 'services', label: 'Business Services', headcount: 50, dedicated: 0, eligible: 50, peak: 30 }
  ],
  scenario: { growth: 0, department: 'services', attendance: 100, loading: 90 },
  criteria: { revision: 'planning-r1', circulationM: 2, doorM: 0.9, workstationM2: 2.5,
    meetingRooms: 2, meetingSeats: 16, supportM2: 80, maxSnapshotDays: 180 },
  assumptions: { years: 5, rate: 0.06, low: 0.03, high: 0.09, currency: 'USD',
    boundary: 'Year-zero capital; constant real operating costs at each year-end. No speculative revenue, space recovery credit, terminal value or inflation.' },
  layouts: [
    layout('existing', 'Existing', 40, 30, [19, 29], [36, 36], 1,
      { build: 0, move: 0, contingency: 0, annual: 120000 }, [42, 39], 'Keep the current partitions and desk allocation.'),
    layout('reconfigure', 'Reconfigure', 40, 30, [21, 31], [42, 42], 2,
      { build: 62000, move: 8000, contingency: 15000, annual: 116000 }, [42, 41], 'Convert files to a meeting room and rebench the occupied footprint.'),
    layout('relocate', 'Consolidate / relocate', 44, 30, [21, 31], [46, 46], 2,
      { build: 120000, move: 25000, contingency: 35000, annual: 105000 }, [54, 46], 'Plan a move into the wider adjoining suite on this level.'),
    layout('expand', 'Expand', 48, 32, [23, 33], [52, 52], 2,
      { build: 485000, move: 35000, contingency: 100000, annual: 155000 }, [54, 61], 'Consider a wider footprint and additional shared seating.')
  ],
  observation: {
    snapshot: 'larkspur-slots-r1', layout: 'existing', date: '2026-04-21',
    allocations: [['admin', 'admin'], ['engineering', 'engineering'], ['studio', 'admin'],
      ['studio', 'engineering'], ['commons', 'admin'], ['commons', 'engineering'], ['commons', 'services']],
    slots: [
      { id: '09', hour: 9, duration: 1, counts: [13, 17, 13, 19, 2, 1, 25] },
      { id: '11', hour: 11, duration: 1, counts: [15, 21, 13, 22, 4, 2, 29] },
      { id: '14', hour: 14, duration: 1, counts: [12, 16, 11, 15, 1, 2, 22] }
    ]
  },
  request: {
    id: 'LARK-26-014', revision: 'r1', opened: '2026-04-30',
    title: 'Accommodate growth on Level 01',
    sponsor: 'Workplace services lead',
    scope: 'Resolve the seat shortfall, provide two meeting rooms and keep shared access during any move.',
    milestones: [
      { id: 'survey', label: 'Confirm demand and walk the site', owner: 'Workplace planner',
        evidence: 'Validated counts, dimension survey and observation coverage' },
      { id: 'design', label: 'Resolve specialist gates', owner: 'Facilities engineering lead',
        evidence: 'Documented electrical, structure, HVAC, accessibility, egress and fire reviews' },
      { id: 'stage', label: 'Agree renovation and move sequence', owner: 'Move coordinator',
        evidence: 'Approved cutover window, temporary seating and tested network readiness' },
      { id: 'handoff', label: 'Verify readiness and hand back space', owner: 'Workplace services lead',
        evidence: 'Seat/room inventory, exception closure and signed fictional handoff record' }
    ],
    decision: { id: 'LARK-D00', status: 'No project decision recorded', effective: '2026-04-30' }
  }
};
