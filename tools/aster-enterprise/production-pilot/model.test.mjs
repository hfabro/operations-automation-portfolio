import assert from 'node:assert/strict';
import { test } from 'node:test';
import { order, createPlan, startSession, transition, reconcile } from './model.mjs';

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
