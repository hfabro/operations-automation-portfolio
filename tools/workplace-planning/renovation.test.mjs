import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fixture } from '../../work/workplace-planning/fixture.js';
import { evaluate } from '../../work/workplace-planning/model.js';
import { createArchitecturalLayoutDocument } from '../../work/workplace-planning/exchange.js';
import { createGuidedProposal, defaultAssumptions, evaluateRenovation, phaseAt, scheduleTasks }
  from '../../work/workplace-planning/renovation.js';

const scenario = fixture.scenario;
const document = await createGuidedProposal(scenario);
const plan = options => evaluateRenovation(document, scenario, { ...defaultAssumptions, ...options });
const phase = (report, id) => report.phases.find(row => row.id === id);

test('Canonical v3 proposal and project ledger meet the independent geometry and budget oracle', async () => {
  const report = await plan();
  assert.equal(document.fingerprint, '9e9708ffa7b5696705647d2423628c3b8f97bfde35d751f5907850cf1a978ed5');
  assert.equal(report.source.proposalFingerprint, document.fingerprint);
  assert.deepEqual(report.geometry, { grossAreaM2: 1200, partitionAdjustedBandMm2: 180440000,
    workstations: 142, dedicated: 52, shared: 90, physicalChairs: 16, meetingRooms: 2, layoutPrice: null });
  assert.deepEqual([report.demand.dedicated, report.demand.shared, report.demand.total], [50, 89, 139]);
  assert.deepEqual([report.observation.sampledDeskHours, report.observation.availableDeskHours, report.observation.scope],
    [275, 360, 'existing']);
  assert.deepEqual([report.budget.directCents, report.budget.beforeContingencyCents,
    report.budget.reserveCents, report.budget.totalCents], [3010000, 4810000, 301000, 5111000]);
  assert.deepEqual(report.budgetSensitivity, { onTimeCents: 5111000, delayedCents: 5291000 });
  assert.ok(report.budget.rows.every(row => Number.isSafeInteger(row.amountCents)));
  assert.equal(report.budget.rows.at(-1).category, 'reserve');
  assert.deepEqual(report.handback, { plannedDay: 7, status: 'CONDITIONAL', accepted: false,
    actualDay: null, swingRelease: 'Requires accepted handback' });
  assert.ok(report.readiness.every(gate => gate.status === 'UNKNOWN'));
  assert.equal((await plan()).revision, report.revision);

  const existing = evaluate(fixture, scenario);
  assert.deepEqual(existing.options.map(option => option.total), [120, 136, 144, 160]);
  assert.equal(existing.next.id, 'relocate');
});

test('A commissioning delay protects the closure boundary and keeps simultaneous scope separate', async () => {
  for (const [delay, day, budget] of [[0, 7, 5111000], [1, 8, 5291000]]) {
    const report = await plan({ delay });
    assert.deepEqual([report.schedule.closedFrom, report.schedule.plannedReopen, report.schedule.closureDays,
      report.budget.totalCents], [2, day, day - 2, budget]);
    assert.deepEqual([1, 2, day - 1, day].map(at => phaseAt(report, at).id), ['before', 'during', 'during', 'after']);
    assert.equal(phaseAt(report, day).conditional, true);
    assert.notEqual(report.revision, report.source.proposalFingerprint);
    assert.equal(report.source.proposalFingerprint, document.fingerprint);
    assert.deepEqual(phase(report, 'during').pools.map(pool => pool.id), ['commons', 'swing']);
    assert.deepEqual(phase(report, 'after').pools.map(pool => pool.id).sort(), ['commons', 'studio']);
    const tasks = Object.fromEntries(report.schedule.tasks.map(task => [task.id, task]));
    assert.deepEqual(tasks.fitout.after, ['partition', 'rebench']);
    assert.equal(tasks.fitout.start, 5);
    assert.equal(tasks.handback.start, tasks.commission.finish);
  }
});

test('Eligibility tests every subset and keeps unknown capacity distinct from zero', async () => {
  for (const [swingDesks, gap] of [[48, 0], [46, 1], [42, 5], [0, 47]]) {
    const during = phase(await plan({ swingDesks }), 'during');
    assert.equal(during.sharedGap, gap);
    assert.equal(during.pressure.rows.length, 7);
    assert.equal(during.status, gap ? 'FAIL' : 'MODELED_PASS');
    assert.deepEqual([during.dedicated, during.dedicatedGap, during.meetings.rooms, during.meetings.seats], [52, 0, 2, 16]);
  }
  const wrong = phase(await plan({ access: 'services' }), 'during');
  assert.deepEqual([wrong.shared, wrong.sharedGap], [90, 14]);
  const group = wrong.pressure.rows.find(row => row.ids.join(',') === 'admin,engineering');
  assert.deepEqual([group.required, group.available, group.eligiblePools], [56, 42, ['commons']]);
  for (const assumption of [{ swingDesks: null }, { access: null }]) {
    const during = phase(await plan(assumption), 'during');
    assert.equal(during.status, 'UNKNOWN');
    assert.equal(during.sharedGap, null);
    assert.equal(during.pressure, null);
  }
  await assert.rejects(() => plan({ swingDesks: 49 }), /from 0 to 48/);
});

test('Stale, unsealed, tampered and nonmatching geometry cannot acquire project pricing', async () => {
  const stale = { ...scenario, growth: 8 };
  await assert.rejects(() => evaluateRenovation(document, stale), /Active demand differs/);
  const updated = await createGuidedProposal(stale);
  assert.notEqual(updated.fingerprint, document.fingerprint);
  assert.equal((await evaluateRenovation(updated, stale)).source.scenario.growth, 8);
  await assert.rejects(() => evaluateRenovation({ ...document, fingerprint: undefined }, scenario), /sealed v3/);
  const tampered = structuredClone(document);
  tampered.topology.divider.xMm += 1;
  await assert.rejects(() => evaluateRenovation(tampered, scenario), /Content differs/);
  const different = await createArchitecturalLayoutDocument(document.baseLayoutId, document.objects, scenario,
    document.proposal, tampered.topology);
  await assert.rejects(() => evaluateRenovation(different, scenario), /outside the admitted/);
});

test('Task dependencies reject cycles, missing prerequisites, duplicate tasks and invalid durations', () => {
  const row = (id, days, after = []) => ({ id, days, after });
  assert.throws(() => scheduleTasks([row('a', 1, ['b']), row('b', 1, ['a'])]), /cyclic/);
  assert.throws(() => scheduleTasks([row('a', 1, ['b'])]), /missing/);
  assert.throws(() => scheduleTasks([row('a', 1), row('a', 2)]), /duplicate/);
  assert.throws(() => scheduleTasks([row('a', -1)]), /Invalid/);
});
