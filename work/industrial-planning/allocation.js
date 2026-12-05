// Deterministic residual flow, adapted from the independent capacity-renovation planning reference.
// Capacity is in hours. Capacity is shared at the machine sink, including capped qualifications.
const epsilon = 1e-11;
const flowTolerance = 1e-9;
export const reconciliationTolerance = 1e-7;
const sum = (rows, field) => rows.reduce((total, row) => total + row[field], 0);
const validId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(value);
const hours = value => Number.isFinite(value) && value >= 0 && value <= 1e6;
const compare = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;

function ordered(rows, max) {
  if (!Array.isArray(rows) || rows.length > max || rows.some(row => !validId(row?.id)) ||
      new Set(rows.map(row => row.id)).size !== rows.length) throw Error('Invalid or duplicate capacity record.');
  return rows.slice().sort(compare);
}

function residual(tasks, machines, caps, fraction) {
  const graph = new Map([
    ['source', []], ['sink', []],
    ...tasks.map(task => ['task:' + task.id, []]),
    ...machines.map(machine => ['machine:' + machine.id, []]),
    ...[...caps.keys()].map(key => ['cap:' + key, []])
  ]);
  function link(from, to, remaining) {
    const edge = { from, to, remaining };
    edge.reverse = { from: to, to: from, remaining: 0, reverse: edge };
    graph.get(from).push(edge);
    graph.get(to).push(edge.reverse);
    return edge;
  }
  const assignments = [];
  for (const task of tasks) {
    link('source', 'task:' + task.id, task.hours * fraction);
    for (const machine of task.qualified.slice().sort()) {
      const key = machine + '|' + task.operation;
      const target = caps.has(key) ? 'cap:' + key : 'machine:' + machine;
      assignments.push({ task: task.id, machine, operation: task.operation, edge: link('task:' + task.id, target, Infinity) });
    }
  }
  for (const [key, limit] of caps) link('cap:' + key, 'machine:' + key.split('|')[0], limit);
  for (const machine of machines) link('machine:' + machine.id, 'sink', machine.hours - machine.setup);
  let flow = 0;
  for (let iteration = 0; iteration < 100000; iteration++) {
    const parents = new Map([['source', null]]);
    const queue = ['source'];
    for (let i = 0; i < queue.length && !parents.has('sink'); i++) {
      for (const edge of graph.get(queue[i])) {
        if (edge.remaining <= epsilon || parents.has(edge.to)) continue;
        parents.set(edge.to, edge);
        queue.push(edge.to);
      }
    }
    if (!parents.has('sink')) return { flow,
      cut: [...parents.keys()],
      allocations: assignments.map(({ edge, ...entry }) => ({ ...entry, hours: edge.reverse.remaining }))
        .filter(entry => entry.hours > epsilon) };
    const path = [];
    for (let edge = parents.get('sink'); edge; edge = parents.get(edge.from)) path.push(edge);
    const delta = Math.min(...path.map(edge => edge.remaining));
    for (const edge of path) {
      edge.remaining -= delta;
      edge.reverse.remaining += delta;
    }
    flow += delta;
  }
  throw Error('Residual iteration limit exceeded.');
}

export function solveAllocation({ tasks, machines, limits = [] }) {
  const jobs = ordered(tasks, 100);
  const resources = ordered(machines, 50);
  const machineById = new Map(resources.map(machine => [machine.id, machine]));
  if (resources.some(machine => !hours(machine.hours) || !hours(machine.setup) || machine.setup > machine.hours)) {
    throw Error('Missing or invalid machine hours or setup reserve.');
  }
  if (jobs.some(task => !hours(task.hours) || !validId(task.operation) || !Array.isArray(task.qualified) ||
      new Set(task.qualified).size !== task.qualified.length || task.qualified.some(id => !machineById.has(id)))) {
    throw Error('Invalid workload or machine qualification.');
  }
  if (!Array.isArray(limits) || limits.length > 100) throw Error('Invalid shared operation caps.');
  const caps = new Map();
  for (const limit of limits) {
    const key = limit?.machine + '|' + limit?.operation;
    if (!machineById.has(limit?.machine) || !validId(limit?.operation) || !hours(limit?.hours) || caps.has(key)) {
      throw Error('Invalid or duplicate shared operation cap.');
    }
    caps.set(key, limit.hours);
  }
  const required = sum(jobs, 'hours');
  const unconstrained = residual(jobs, resources, caps, 1);
  const blocked = jobs.filter(task => task.hours > 0 && !task.qualified.some(id => {
    const machine = machineById.get(id);
    return machine.hours > machine.setup && (caps.get(id + '|' + task.operation) ?? Infinity) > 0;
  }));
  let fraction = 1;
  let cut = [];
  if (blocked.length) {
    fraction = 0;
    cut = unconstrained.cut;
  } else if (required - unconstrained.flow > flowTolerance) {
    let low = 0, high = 1;
    for (let i = 0; i < 45; i++) {
      const middle = (high + low) / 2;
      const candidate = residual(jobs, resources, caps, middle);
      if (required * middle - candidate.flow <= flowTolerance) low = middle;
      else high = middle;
    }
    cut = residual(jobs, resources, caps, Math.min(1, high + 1e-7)).cut;
    // A reachable task subset cannot use more than the machine and cap arcs leaving its cut.
    const reachable = new Set(cut);
    const cutDemand = sum(jobs.filter(task => reachable.has('task:' + task.id)), 'hours');
    const cutMachineHours = resources.filter(machine => reachable.has('machine:' + machine.id))
      .reduce((total, machine) => total + machine.hours - machine.setup, 0);
    const cutCapHours = [...caps].filter(([key]) =>
      reachable.has('cap:' + key) && !reachable.has('machine:' + key.split('|')[0]))
      .reduce((total, [, hours]) => total + hours, 0);
    fraction = cutDemand ? Math.min(low, (cutMachineHours + cutCapHours) / cutDemand) : low;
  }
  const allocations = fraction === 1 ? unconstrained.allocations : residual(jobs, resources, caps, fraction).allocations;
  const loads = resources.map(machine => ({ id: machine.id, available: machine.hours - machine.setup,
    allocated: sum(allocations.filter(row => row.machine === machine.id), 'hours') }));
  for (const task of jobs) {
    const assigned = allocations.filter(row => row.task === task.id);
    if (assigned.some(row => !task.qualified.includes(row.machine)) ||
        Math.abs(sum(assigned, 'hours') - task.hours * fraction) > reconciliationTolerance) throw Error('Workload did not reconcile.');
  }
  if (loads.some(machine => machine.allocated - machine.available > reconciliationTolerance)) throw Error('Machine allocation exceeds capacity.');
  for (const [key, limit] of caps) {
    const used = sum(allocations.filter(row => row.machine + '|' + row.operation === key), 'hours');
    if (used - limit > reconciliationTolerance) throw Error('Allocation exceeds the shared operation cap.');
  }
  return { fraction, fullDemand: fraction === 1, allocations, loads, required,
    status: required === 0 ? 'NO_DEMAND' : blocked.length ? 'NO_AVAILABLE_QUALIFICATION' : fraction === 1 ? 'MODELED_FULL' : 'CONSTRAINED',
    bindingTasks: cut.filter(id => id.startsWith('task:')).map(id => id.slice(5)),
    bindingMachines: cut.filter(id => id.startsWith('machine:')).map(id => id.slice(8)),
    bindingCaps: cut.filter(id => id.startsWith('cap:')).map(id => id.slice(4)),
    blockedTasks: blocked.map(task => task.id) };
}
