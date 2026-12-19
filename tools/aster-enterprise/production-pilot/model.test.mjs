import assert from 'node:assert/strict';
import { test } from 'node:test';
import { order, createPlan, startSession, transition, reconcile, nextExecution, forecast, energyPerAccepted } from './model.mjs';

const expectations = [
  // Independent oracle: inspection completions; scheduled units; accepted/held/scrap;
  // unreleased order units; remaining housings/elements after explicit release.
  ['baseline', [135, 195, 255, 315], 24, [24, 0, 0], 0, [0, 0]],
  ['quality', [135, 195, 255, 315], 24, [21, 2, 1], 0, [0, 0]],
  ['material', [135, 195, 255], 18, [18, 0, 0], 6, [6, 0]],
  ['capacity', [225, 375], 12, [12, 0, 0], 12, [12, 24]],
];

for (const [scenario, minutes, planned, disposition, open, stock] of expectations) {
  test(scenario + ': schedule, release, inspection and reconciliation', () => {
    let session = startSession(scenario);
    assert.equal(transition(session, 'release'), session);
    assert.equal(transition(session, 'advance'), session);
    assert.equal(reconcile(session).open, 24);
    session = transition(session, 'plan');
    const plan = session.plan;
    assert.deepEqual(plan.batches.map(batch => batch.end), minutes);
    assert.equal(plan.units, planned);
    assert.equal(plan.shortfall, open);
    assert.equal(reconcile(session).inventory.elements.issued, 0);
    assert.equal(transition(session, 'advance'), session);
    session = transition(session, 'release');
    assert.equal(transition(session, 'release'), session);
    assert.equal(transition(session, 'plan'), session);
    assert.equal(reconcile(session).inProcess, planned);
    assert.deepEqual([reconcile(session).inventory.housings.issued, reconcile(session).inventory.elements.issued],
      [planned, planned * 2]);
    for (const [index, minute] of minutes.entries()) {
      session = transition(session, 'advance');
      const report = reconcile(session);
      assert.equal(session.results.at(-1).minute, minute);
      assert.equal(report.inspected, (index + 1) * 6);
      assert.equal(report.accepted + report.held + report.scrap + report.open, 24);
      assert.equal(report.open, report.inProcess + report.unreleased);
      for (const part of Object.values(report.inventory)) assert.equal(part.issued + part.remaining, part.initial);
    }
    assert.equal(transition(session, 'advance'), session);
    const actual = reconcile(session);
    assert.deepEqual([actual.accepted, actual.held, actual.scrap], disposition);
    assert.equal(actual.availableToShip, disposition[0]);
    assert.equal(actual.open, open);
    assert.deepEqual([actual.inventory.housings.remaining, actual.inventory.elements.remaining], stock);

    plan.batches.forEach(({ operations }, index) => operations.forEach(({ start, end }, stage) => {
      assert.ok(start >= (operations[stage - 1]?.end ?? 0), 'not before preceding operation ends');
      assert.ok(start >= (plan.batches[index - 1]?.operations[stage].end ?? 0), 'no work-center overlap');
      assert.ok(end <= order.due, 'within staffed shift');
    }));
  });
}

test('exact baseline operation windows, bottleneck explanation and input guard', () => {
  assert.deepEqual(createPlan('baseline').batches.map(({ operations }) =>
    operations.map(({ start, end }) => [start, end])), [
    [[0, 60], [60, 105], [105, 135]],
    [[60, 120], [120, 165], [165, 195]],
    [[120, 180], [180, 225], [225, 255]],
    [[180, 240], [240, 285], [285, 315]],
  ]);
  const plan = createPlan('capacity');
  assert.equal(plan.capacityLimit, 2);
  assert.equal(plan.firstLate, 525);
  assert.equal(createPlan('material').materialLimit, 3);
  assert.throws(() => createPlan('unknown'), RangeError);
  assert.throws(() => startSession('toString'), RangeError);
});

const plannedMaintenance = [
  ['maintenance', [[0, 60], [120, 180], [180, 240], [240, 300]], [135, 255, 315, 375], [60, 120]],
  ['delayed', [[0, 60], [150, 210], [210, 270], [270, 330]], [135, 285, 345, 405], [90, 150]],
];
for (const [scenario, windows, inspections, [start, end]] of plannedMaintenance) {
  test(scenario + ': staffed outage, explicit release, chronological work and inspected output', () => {
    let state = transition(startSession(scenario), 'plan');
    assert.equal(transition(state, 'release'), state, 'no maintenance approval, no release');
    assert.equal(transition(state, 'complete'), state);
    assert.equal(transition(state, 'verify'), state);
    const original = state.plan;
    if (scenario === 'delayed') {
      assert.equal(original.feasible, false);
      assert.deepEqual(original.window, { start: 60, end: 120 });
      assert.deepEqual(original.batches.map(batch => batch.end), [135, 255, 315, 375]);
      assert.equal(transition(state, 'approve'), state);
      assert.equal(reconcile(state).inventory.housings.issued, 0);
      assert.equal(reconcile(state).inventory.elements.issued, 0);
      state = transition(state, 'revise');
      assert.equal(state.originalPlan, original);
      assert.equal(state.originalPlan.feasible, false);
      assert.equal(transition(state, 'release'), state, 'replanning does not approve or release');
    } else {
      assert.equal(transition(state, 'revise'), state, 'no revision on a feasible original');
    }
    assert.equal(state.plan.feasible, true);
    assert.deepEqual(state.plan.window, { start, end });
    assert.equal(state.plan.shortfall, 0);
    assert.deepEqual(state.plan.batches.map(batch => [batch.operations[0].start, batch.operations[0].end]), windows);
    assert.deepEqual(state.plan.batches.map(batch => batch.end), inspections);
    for (const [index, batch] of state.plan.batches.entries()) {
      assert.ok(batch.operations[0].end <= start || batch.operations[0].start >= end);
      for (const [i, op] of batch.operations.entries()) {
        assert.ok(op.start >= (batch.operations[i-1]?.end ?? 0));
        assert.ok(op.start >= (state.plan.batches[index-1]?.operations[i].end ?? 0));
        assert.ok(op.end <= order.due);
      }
    }
    state = transition(state, 'approve');
    assert.deepEqual(state.work, { approvedRevision: scenario === 'delayed' ? 2 : 1,
      completedAt: null, verifiedAt: null });
    assert.equal(reconcile(state).inventory.elements.issued, 0);
    state = transition(state, 'release');
    assert.equal(reconcile(state).inventory.elements.issued, 48);
    assert.deepEqual(Object.keys(reconcile(state).inventory), ['housings', 'elements']);
    for (const invalid of ['plan', 'revise', 'release', 'approve', 'verify']) {
      assert.equal(transition(state, invalid), state);
    }
    if (scenario === 'delayed') {
      assert.deepEqual(nextExecution(state), { action: 'advance', minute: 135 });
      assert.equal(transition(state, 'complete'), state, 'first inspection precedes window end');
      state = transition(state, 'advance');
      assert.equal(state.work.completedAt, null);
      assert.equal(reconcile(state).inspected, 6);
    }
    assert.deepEqual(nextExecution(state), { action: 'complete', minute: end });
    assert.equal(transition(state, 'advance'), state);
    state = transition(state, 'complete');
    assert.equal(state.work.completedAt, end);
    assert.equal(state.work.verifiedAt, null);
    assert.equal(transition(state, 'complete'), state);
    assert.equal(transition(state, 'advance'), state, 'verification remains a separate gate');
    assert.deepEqual(nextExecution(state), { action: 'verify', minute: end });
    state = transition(state, 'verify');
    assert.equal(state.work.verifiedAt, end);
    assert.equal(transition(state, 'verify'), state);
    while (nextExecution(state)) state = transition(state, 'advance');
    assert.deepEqual(state.results.map(({ minute }) => minute), inspections);
    assert.equal(reconcile(state).availableToShip, 24);
    assert.equal(reconcile(state).open, 0);
    if (scenario === 'delayed') assert.equal(state.originalPlan, original);
    assert.equal(startSession(scenario).work, null);
  });
}

const recoveryCases = [
  ['align', [195,255,315,375], 24, 0, 0, 86, 105],
  ['spare', [150,210,270,330], 22, 1, 1, 80.5, 150],
];
for (const [choice, minutes, accepted, held, scrap, kWh, slack] of recoveryCases) {
  test('operator recovery: ' + choice, () => {
    let state = startSession('operator');
    assert.equal(transition(state, 'flag'), state);
    assert.equal(transition(state, choice), state);
    state = transition(state, 'plan');
    const original = state.plan;
    assert.equal(transition(state, 'approve'), state);
    assert.equal(transition(state, 'release'), state, 'cannot ignore operator input');
    assert.deepEqual(forecast(original), {
      accepted: 24, held: 0, scrap: 0, finish: 315, slack: 165, short: 0,
      kWh: 80, perAccepted: 80 / 24,
    });
    state = transition(state, 'flag');
    assert.match(state.concern, /fixture.*alignment/i);
    assert.equal(state.originalPlan, original);
    assert.equal(transition(state, 'flag'), state);
    assert.equal(transition(state, 'approve'), state, 'flag is not approval');
    assert.equal(transition(state, 'release'), state);
    state = transition(state, choice === 'align' ? 'spare' : 'align');
    state = transition(state, choice);
    assert.equal(state.originalPlan, original);
    assert.equal(state.plan.revision, 2);
    assert.equal(state.work, null, 'operator input is distinct from maintenance');
    assert.equal(state.plan.batches[0].operations[0].start, choice === 'align' ? 60 : 15);
    assert.deepEqual(state.plan.batches.map(({ end }) => end), minutes);
    assert.deepEqual(forecast(state.plan), {
      accepted, held, scrap, finish: minutes.at(-1), slack, short: 24 - accepted,
      kWh, perAccepted: kWh / accepted,
    });
    assert.equal(reconcile(state).inspected, 0, 'forecast is not actual output');
    assert.equal(reconcile(state).inventory.elements.issued, 0);
    assert.equal(transition(state, 'release'), state);
    state = transition(state, 'approve');
    assert.equal(state.plannerApproved, choice);
    assert.equal(transition(state, choice === 'align' ? 'spare' : 'align'), state);
    assert.equal(reconcile(state).inventory.elements.issued, 0);
    state = transition(state, 'release');
    assert.equal(reconcile(state).inventory.elements.issued, 48);
    assert.equal(transition(state, 'release'), state);
    assert.equal(transition(state, 'revise'), state);
    assert.equal(transition(state, 'flag'), state);
    assert.equal(transition(state, 'approve'), state);
    while (nextExecution(state)) state = transition(state, 'advance');
    const actual = reconcile(state);
    assert.deepEqual(state.results.map(row => row.minute), minutes);
    assert.equal(actual.availableToShip, accepted);
    assert.deepEqual([actual.accepted, actual.held, actual.scrap, actual.open], [accepted, held, scrap, 0]);
    assert.equal(state.originalPlan, original);
    assert.equal(startSession('operator').concern, null);
  });
}

test('fictional energy intensity has no value for zero accepted output', () => {
  assert.equal(energyPerAccepted(6, 0), null);
  assert.throws(() => createPlan('operator', 1, 'unknown'), RangeError);
  assert.throws(() => createPlan('baseline', 1, 'align'), RangeError);
});
