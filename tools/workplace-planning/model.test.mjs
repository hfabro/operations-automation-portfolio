import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../../work/workplace-planning/fixture.js';
import { brief, evaluate, gateSummary } from '../../work/workplace-planning/model.js';

const baseline = () => evaluate(fixture, fixture.scenario);
const change = values => evaluate(fixture, { ...fixture.scenario, ...values });
const altered = edit => {
  const copy = structuredClone(fixture);
  edit(copy);
  return evaluate(copy, copy.scenario);
};
const options = evaluation => Object.fromEntries(evaluation.options.map(l => [l.id, l]));

test('Independent demand, capacity, permissions, and area oracle', () => {
  const { demand, options, next } = baseline();
  assert.deepEqual([demand.headcount, demand.dedicated, demand.peak, demand.requiredShared, demand.total],
    [162, 50, 80, 89, 139]);
  assert.deepEqual(options.map(o =>
    [o.dedicated, o.shared, o.total, o.dedicatedGap, o.sharedGap, o.peakGap, o.gross, o.allocatedArea, o.status]), [
    [48, 72, 120, 2, 17, 8, 1200, 1200, 'FAIL'],
    [52, 84, 136, 0, 5, 0, 1200, 1200, 'FAIL'],
    [52, 92, 144, 0, 0, 0, 1320, 1320, 'UNKNOWN'],
    [56, 104, 160, 0, 0, 0, 1536, 1536, 'FAIL']
  ]);
  assert.equal(next.id, 'relocate');
  assert.equal(options[3].gates.find(g => g.id === 'electrical').status, 'FAIL');
  for (const o of options) {
    const seats = o.spaces.flatMap(s => s.seats.map(p => ({ ...p, zone: s.id })));
    assert.equal(seats.length, o.total);
    assert.equal(new Set(seats.map(p => p.zone + ':' + p.id)).size, o.total);
    assert.equal(new Set(seats.map(p => p.x + ':' + p.y)).size, o.total);
    for (const p of seats) {
      const s = o.spaces.find(s => s.id === p.zone);
      assert.ok(p.x > s.x && p.x < s.x + s.w && p.y > s.y && p.y < s.y + s.h);
    }
  }
});

test('Independent sampled occupancy reconciliation', () => {
  const o = baseline().observation;
  assert.deepEqual(o.slots.map(s => [s.total, s.shared]), [[90, 60], [106, 70], [79, 51]]);
  assert.deepEqual([o.peak, o.average, o.vacancyAtPeak, o.utilization], [106, 275 / 3, 14, 275 / 360]);
  assert.equal(o.sharedPeak, 70);
});

test('Cost-only independent year-by-year oracle at all rates', () => {
  const { options } = baseline();
  // Independent undiscounted fixture inputs and end-of-year discount factors.
  const terms = [[0, 120000], [85000, 116000], [180000, 105000], [620000, 155000]];
  const annuity = [4.212363785565713, 4.579707187194534, 3.8896512633517177];
  for (const [i, option] of options.entries()) {
    const c = option.financial;
    const [initial, annual] = terms[i];
    assert.deepEqual(c.flow.map(f => f.amount), [initial, annual, annual, annual, annual, annual]);
    for (const [j, actual] of [c.pv, c.low, c.high].entries()) {
      assert.ok(Math.abs(actual - (initial + annual * annuity[j])) < 0.001);
    }
    assert.ok(Math.abs(c.delta - (initial + (annual - 120000) * annuity[0])) < 0.001);
  }
});

test('Demand overlay is immutable and distinguishes peak, target and eligibility', () => {
  const before = JSON.stringify(fixture);
  const zero = change({ attendance: 0 });
  assert.equal(zero.demand.requiredShared, 0);
  assert.equal(zero.demand.total, 50);
  const changed = change({ growth: 10, attendance: 80, loading: 85 });
  assert.deepEqual(changed.demand.departments.map(d => d.peak), [15, 26, 29]);
  assert.deepEqual([changed.demand.headcount, changed.demand.peak, changed.demand.requiredShared], [172, 70, 83]);
  assert.equal(change({ loading: 100 }).next.id, 'reconfigure');
  const fragmented = change({ growth: 30 });
  assert.equal(fragmented.next, null);
  assert.equal(options(fragmented).relocate.sharedGap, 17);
  const restricted = options(altered(f => { f.layouts[2].spaces.find(s => s.id === 'commons').access = ['admin', 'engineering']; }));
  assert.equal(restricted.relocate.sharedGap, 34);
  assert.equal(restricted.relocate.total, 144);
  const misallocated = options(altered(f => {
    f.layouts[2].spaces.find(s => s.id === 'engineering').access = ['admin'];
  }));
  assert.equal(misallocated.relocate.dedicatedGap, 30);
  assert.equal(JSON.stringify(fixture), before);
});

test('Bad geometry, orientation, fragmented circulation, and incomplete evidence fail closed', () => {
  const gate = (edit, gateId) => options(altered(edit)).relocate.gates.find(g => g.id === gateId).status;
  assert.equal(gate(f => { f.layouts[2].spaces[1].x -= 1; }, 'geometry'), 'FAIL');
  assert.equal(gate(f => { f.layouts[2].spaces[1].w -= 1; }, 'geometry'), 'FAIL');
  assert.equal(gate(f => { f.layouts[2].spaces[1].y = 1; }, 'geometry'), 'FAIL');
  assert.equal(gate(f => { f.layouts[2].spaces[1].doorEdge = 'north'; }, 'access'), 'FAIL');
  assert.equal(gate(f => { f.layouts[2].spaces[3].h = 1.5; }, 'access'), 'FAIL');
  assert.equal(gate(f => { delete f.layouts[2].checks.fire; }, 'fire'), 'UNKNOWN');
  assert.throws(() => gateSummary({ fire: { status: 'NA', evidence: '' } }), /Invalid gate/);
  assert.throws(() => gateSummary({ fire: { status: 'NA', evidence: 'Assumed' } }), /cannot be/);
  assert.equal(gateSummary({ geometry: { status: 'FAIL', evidence: 'Overlap' } }).status, 'FAIL');
});

test('Invalid, blank, stale, broken, duplicate, or overfilled source records surface exceptions', () => {
  for (const values of [{ growth: '' }, { growth: 41 }, { growth: 0.5 }, { attendance: -1 },
    { attendance: NaN }, { loading: null }, { loading: 49 }, { department: 'unknown' }]) {
    assert.throws(() => change(values), /must be|Unknown growth/);
  }
  const cases = [
    [f => f.departments.push(f.departments[0]), /Duplicate department/],
    [f => f.layouts[0].spaces.push(f.layouts[0].spaces[0]), /Duplicate existing space/],
    [f => { f.layouts[0].floor = 'missing'; }, /Broken layout location/],
    [f => { f.snapshots[0].effective = '2025-07-01'; }, /Stale/],
    [f => { f.layouts[0].snapshot = 'other'; }, /Missing snapshot/],
    [f => { f.observation.slots[0].counts.pop(); }, /Incomplete occupancy/],
    [f => { f.observation.slots[0].counts[3] = 36; }, /Observation exceeds/],
    [f => { f.observation.allocations[0][1] = 'services'; }, /Broken observation/],
    [f => { f.layouts[2].costs.move = null; }, /Year-zero cost/],
    [f => { f.layouts[2].costs.secondMove = 25000; }, /duplicate cost category/]
  ];
  for (const [edit, error] of cases) assert.throws(() => altered(edit), error);
});

test('Readable brief reconciles selected revision, recommendation, costs and outstanding conditions', () => {
  const calc = baseline();
  const text = brief(fixture, calc, calc.options[0]);
  for (const value of ['Advance investigation: Consolidate / relocate', 'Total planned desks: 139',
    '275/360 desk-hours', 'larkspur-2026-04-r1', 'Existing · existing-r1', 'capital $180,000',
    '$622,298', 'Next: Workplace planner', 'OUTSTANDING FOR RECOMMENDED INVESTIGATION', 'Facilities engineering lead', 'No project authorization']) {
    assert.ok(text.includes(value), value);
  }
});
