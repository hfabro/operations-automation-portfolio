import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildWorkload, capacityStudy, netCalendar } from '../../work/industrial-planning/capacity.js';
import { solveAllocation, reconciliationTolerance } from '../../work/industrial-planning/allocation.js';
import { calendar, source, operations, products, routing, scenarios } from '../../work/industrial-planning/fixture.js';

const near = (value, expected, tolerance = 1e-7) => assert.ok(Math.abs(value - expected) <= tolerance, value + ' vs ' + expected);
const job = (id, operation, hours, qualified) => ({ id, operation, hours, qualified });
const machine = (id, hours, setup = 0) => ({ id, hours, setup });

test('Yield-aware workloads and the independent finishing cut reconcile', () => {
  const base = capacityStudy();
  const expected = [49.8854848699271, 52.72290871182113, 38.18490837341436, 27.123327073075817];
  base.stages.forEach((entry, index) => near(entry.required, expected[index], 1e-10));
  near(base.required, 167.9166290282384, 1e-10);
  assert.equal(base.totalMachineHours, 216);
  assert.equal(base.totalDemand, 1220);
  near(base.demandDensity, 1220/3024, 1e-12);
  near(base.fraction, 36 / expected[2], 1e-11);
  near(base.totalOutput, 1150.1926250680388);
  assert.ok(base.fraction <= 36 / expected[2] + 1e-14);
  assert.deepEqual(base.bindingMachines, ['M4']);
  assert.deepEqual(base.bindingTasks.slice().sort(), ['A-O3','B-O3','C-O3']);
  assert.deepEqual(base.productOutput.map(row => row.id), ['A','B','C']);
  near(base.tasks.find(row => row.id === 'A-O1').requiredUnits, 520 / (.995 * .985 * .99 * .995), 1e-10);
  near(base.loads.find(row => row.id === 'M4').allocated, 36);
});

test('Every scenario conserves available and allocated hours with valid qualified assignments', () => {
  for (const { id } of scenarios) {
    const result = capacityStudy(id);
    for (const task of result.tasks) {
      const rows = result.allocations.filter(row => row.task === task.id);
      near(rows.reduce((total, row) => total + row.hours, 0), task.hours * result.fraction);
      assert.ok(rows.every(row => task.qualified.includes(row.machine)));
    }
    for (const row of result.loads) assert.ok(row.allocated <= row.available + reconciliationTolerance);
    const expected = ['S01','S02','S03','S07','S09'].includes(id) ? 1220 : 1150.1926250680388;
    near(result.totalOutput, expected);
  }
  const trial = capacityStudy('S03');
  const limited = trial.allocations.filter(row => row.machine === 'M6' && row.operation === 'O3');
  assert.ok(limited.reduce((total, row) => total + row.hours, 0) <= 4);
  assert.equal(trial.admission.filter(row => row.operationId === 'O3' && row.machineId === 'M6').length, 3);
});

test('Finishing rate, cycle reduction, setup and high-demand migration have distinct effects', () => {
  near(capacityStudy('S01').stages[2].required, 34.713553066740324, 1e-10);
  near(capacityStudy('S01', { rateFactor: 1 / .9 }).stages[2].required, 34.36641753607292, 1e-10);
  assert.equal(capacityStudy('S02').loads.find(row => row.id === 'M4').available, 40);
  const high = capacityStudy('S01', { demandFactor: 1.1 });
  near(high.totalOutput, 1265.2118875748426);
  near(high.shortfall, 76.78811242515725);
  assert.deepEqual(high.bindingMachines, ['M4']);
  assert.ok(high.bindingTasks.every(id => /-O3$/.test(id)));
  near(high.groupLoads.find(row => row.group === 'WC-A').allocated, 106.41095026605416);
  const added=capacityStudy('S07',{demandFactor:1.1});
  near(added.totalOutput,1284.1054752019545);
  assert.deepEqual(added.bindingMachines.slice().sort(),['M1','M2','M3']);
  near(added.groupLoads.find(row=>row.group==='WC-A').allocated,108);
  assert.ok(capacityStudy('S01', { setupM4: 3 }).shortfall > 0);
  assert.equal(capacityStudy('S00', { demandFactor: 0 }).status, 'NO_DEMAND');
});

test('Residual paths use compatible alternatives and count shared caps once', () => {
  const available = [machine('M1', 10), machine('M2', 10)];
  const plan = solveAllocation({ tasks: [job('A', 'O1', 10, ['M1','M2']), job('B', 'O2', 10, ['M1'])], machines: available });
  assert.equal(plan.fullDemand, true);
  near(plan.allocations.find(row => row.task === 'B' && row.machine === 'M1').hours, 10);
  const capped = solveAllocation({ tasks: [job('A','O3',5,['M6']), job('B','O3',5,['M6'])],
    machines: [machine('M6',36)], limits: [{ machine:'M6', operation:'O3', hours:4 }] });
  near(capped.fraction, .4, 1e-10);
  assert.deepEqual(capped.bindingCaps, ['M6|O3']);
  const net = solveAllocation({ tasks: [job('A','O1',34,['M'])], machines: [machine('M',36,3)] });
  near(net.fraction, 33 / 34, 1e-10);
  const missing = solveAllocation({ tasks: [job('A','O1',1,[])], machines: available });
  assert.deepEqual([missing.fraction, missing.status], [0, 'NO_AVAILABLE_QUALIFICATION']);
  assert.equal(solveAllocation({ tasks: [job('A','O1',.00001,['M1'])], machines: [machine('M1',2,2)] }).fraction, 0);
});

test('Reject malformed routes, yield, alternate cycle basis, loss overrides and qualifications', () => {
  const input = { operations, products, routing };
  assert.throws(() => buildWorkload({ ...input, routing: routing.slice(1) }, 1, 1), /Missing routing/);
  assert.throws(() => buildWorkload({ ...input, routing: [{ ...routing[0], yield: 0 }, ...routing.slice(1)] }, 1, 1), /yield/);
  assert.throws(() => buildWorkload({ ...input, routing: [{ ...routing[0], rateBasis: 'machine-dependent' }, ...routing.slice(1)] }, 1, 1), /rate basis/);
  assert.throws(() => netCalendar({ ...calendar[0], oee: .9 }, source.period), /loss basis/);
  assert.throws(() => netCalendar({ ...calendar[0], maintenance: null }, source.period), /loss basis/);
  assert.throws(() => capacityStudy('S00', { demandFactor: null }), /Unsupported/);
  assert.throws(() => solveAllocation({ tasks: [job('A','O1',1,['unknown'])], machines: [machine('M',36)] }), /qualification/);
  assert.throws(() => solveAllocation({ tasks: [job('A','O1',1,['M']),job('A','O1',2,['M'])], machines: [machine('M',36)] }), /duplicate/);
});
