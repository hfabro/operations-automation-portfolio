import { solveAllocation } from './allocation.js';
import { source, operations, products, routing, machines, calendar, qualifications, hypotheticalQualifications, scenarios } from './fixture.js?v=20261207.p2r2';

const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
const valid = (value, lower, upper) => Number.isFinite(value) && value >= lower && value <= upper;

export function buildWorkload(inputs, demandFactor, finishingRate) {
  if (!valid(demandFactor, 0, 2) || !valid(finishingRate, .5, 2)) throw Error('Unsupported demand or finishing rate.');
  const { products, operations, routing } = inputs;
  for (const records of [products, operations, routing]) {
    if (!Array.isArray(records) || records.some(row => typeof row?.id !== 'string' || !row.id) ||
        new Set(records.map(row => row.id)).size !== records.length) throw Error('Invalid or duplicate routing source ID.');
  }
  if (!products.length || !operations.length || routing.length !== products.length * operations.length) throw Error('Missing routing steps.');
  return products.flatMap(product => {
    if (!valid(product.demand, 0, 1e6)) throw Error('Missing or invalid good-unit demand.');
    const route = routing.filter(row => row.productId === product.id).sort((a, b) => a.order - b.order);
    if (route.length !== operations.length || route.some((row, index) => row.order !== index + 1 ||
        row.operationId !== operations[index].id || !valid(row.cycleMinutes, .001, 10000) ||
        !valid(row.yield, .001, 1) || row.rateBasis !== 'same-on-qualified-alternatives')) {
      throw Error('Invalid operation order, cycle, yield or rate basis.');
    }
    const finalDemand = product.demand * demandFactor;
    let requiredUnits = finalDemand;
    return route.reverse().map(step => {
      requiredUnits /= step.yield;
      const rate = step.operationId === 'O3' ? finishingRate : 1;
      return { id: step.id, productId: product.id, operation: step.operationId, order: step.order,
        finalDemand, requiredUnits, cycleMinutes: step.cycleMinutes / rate, yield: step.yield,
        hours: requiredUnits * step.cycleMinutes / (rate * 60) };
    }).reverse();
  });
}

export function netCalendar(row, period, extra = 0, setup = row?.trialSetup) {
  if (!row || row.period !== period || row.basis !== 'scheduled-minus-maintenance' ||
      !valid(row.scheduled, 0, 168) || !valid(row.maintenance, 0, row.scheduled) ||
      !valid(extra, 0, 40) || !valid(setup, 0, row.scheduled - row.maintenance + extra) ||
      Object.hasOwn(row, 'oee') || Object.hasOwn(row, 'availability')) throw Error('Invalid or duplicate calendar loss basis.');
  return { id: row.machineId, hours: row.scheduled - row.maintenance + extra, setup };
}

export function capacityStudy(scenarioId = 'S00', overlay = {}) {
  const scenario = scenarios.find(row => row.id === scenarioId);
  if (!scenario || !overlay || Array.isArray(overlay) || typeof overlay !== 'object' ||
      Object.keys(overlay).some(key => !['demandFactor', 'rateFactor', 'setupM4'].includes(key))) throw Error('Unsupported capacity scenario.');
  const demandFactor = Object.hasOwn(overlay, 'demandFactor') ? overlay.demandFactor : 1;
  const setupM4 = Object.hasOwn(overlay, 'setupM4') ? overlay.setupM4 : 0;
  const rateFactor = Object.hasOwn(overlay, 'rateFactor') && scenario.rateFactor !== 1 ? overlay.rateFactor : scenario.rateFactor;
  if (Object.hasOwn(overlay, 'rateFactor') && !valid(overlay.rateFactor, .5, 2) || !valid(setupM4, 0, 12)) {
    throw Error('Unsupported rate or setup overlay.');
  }
  const pool = machines.filter(machine => !machine.hypothetical || scenario.trialMachine === machine.id);
  const admission = [...qualifications, ...(hypotheticalQualifications[scenario.trialMachine] ?? [])];
  const machineTime = pool.map(machine => netCalendar(calendar.find(row => row.machineId === machine.id), source.period,
    machine.id === 'M4' ? scenario.extraM4 : 0, machine.id === 'M4' ? setupM4 : 0));
  const tasks = buildWorkload({ products, operations, routing }, demandFactor, rateFactor).map(task => ({
    ...task, qualified: admission.filter(row => row.productId === task.productId && row.operationId === task.operation)
      .map(row => row.machineId)
  }));
  const limits = scenario.trialMachine === 'M6' ? [{ machine: 'M6', operation: 'O3', hours: 4 }] : [];
  const plan = solveAllocation({ tasks, machines: machineTime, limits });
  const productOutput = products.map(({ id, demand }) => ({ id, demand: demand * demandFactor,
    output: demand * demandFactor * plan.fraction }));
  const totalDemand = sum(productOutput, 'demand');
  const groupLoads = ['WC-A','WC-B'].map(group => ({ group,
    available: sum(plan.loads.filter(row => pool.find(machine => machine.id === row.id).group === group), 'available'),
    allocated: sum(plan.loads.filter(row => pool.find(machine => machine.id === row.id).group === group), 'allocated') }));
  const stages = operations.map(operation => {
    const rows = tasks.filter(task => task.operation === operation.id);
    const compatible = new Set(rows.flatMap(task => task.qualified));
    const maximum = plan.loads.filter(machine => compatible.has(machine.id)).reduce((total, machine) =>
      total + (scenario.trialMachine === 'M6' && operation.id === 'O3' && machine.id === 'M6' ? Math.min(4, machine.available) : machine.available), 0);
    return { ...operation, required: sum(rows, 'hours'), allocation: sum(plan.allocations.filter(row => row.operation === operation.id), 'hours'),
      compatibleMaximum: maximum, machines: [...compatible] };
  });
  return { scenario: scenario.id, overlay: { demandFactor, rateFactor, setupM4 }, source: source.id, period: source.period,
    totalDemand, totalOutput: sum(productOutput, 'output'), shortfall: totalDemand - sum(productOutput, 'output'), productOutput,
    demandDensity: totalDemand / source.productionFt2, totalMachineHours: sum(plan.loads, 'available'), groupLoads, tasks,
    machineTime, admission, limits, stages, ...plan };
}
