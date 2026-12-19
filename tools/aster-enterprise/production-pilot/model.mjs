export const order = Object.freeze({ id: 'AW-PILOT-001', units: 24, batch: 6, due: 480 });
export const recipe = Object.freeze({ housings: 1, elements: 2 });
const standard = Object.freeze([60, 45, 30]);
export const stages = Object.freeze(['Fabrication', 'Assembly', 'Final inspection']);
export const maintenanceOrder = Object.freeze({
  id: 'AW-PILOT-MWO-001', workCenter: stages[0], technician: 'Maintenance technician',
  kit: 'Fabrication service kit', minutes: 60,
});
const technicianSlots = Object.freeze([
  Object.freeze({ start: 60, end: 120 }),
  Object.freeze({ start: 90, end: 150 }),
]);
export const fixtures = Object.freeze({
  baseline: Object.freeze({ label: 'Baseline', housings: 24, elements: 48, minutes: standard }),
  quality: Object.freeze({ label: 'Quality hold and scrap', housings: 24, elements: 48, minutes: standard }),
  material: Object.freeze({ label: 'Short on filter elements', housings: 24, elements: 36, minutes: standard }),
  maintenance: Object.freeze({ label: 'Maintenance · kit on time', housings: 24, elements: 48,
    minutes: standard, kitReadyAt: 0 }),
  delayed: Object.freeze({ label: 'Maintenance · kit delayed', housings: 24, elements: 48,
    minutes: standard, kitReadyAt: 90 }),
  capacity: Object.freeze({ label: 'Slower fabrication', housings: 24, elements: 48, minutes: Object.freeze([150, 45, 30]) }),
});

export function createPlan(scenario, revision = 1) {
  if (!Object.hasOwn(fixtures, scenario)) throw new RangeError('Unknown production scenario');
  const input = fixtures[scenario];
  const originalSlot = technicianSlots[0];
  const needsMaintenance = input.kitReadyAt !== undefined;
  if (revision !== 1 && (revision !== 2 || !needsMaintenance || input.kitReadyAt <= originalSlot.start)) {
    throw new RangeError('No maintenance revision is admitted for this scenario');
  }
  // The two staffed slots are alternatives for the same technician, not two workers.
  const window = !needsMaintenance ? null : revision === 1 ? originalSlot
    : technicianSlots.find(slot => slot.start >= input.kitReadyAt &&
      slot.end - slot.start === maintenanceOrder.minutes && slot.end <= order.due) ?? null;
  const feasible = !needsMaintenance || (window !== null && input.kitReadyAt <= window.start);
  const available = [0, 0, 0];
  const batches = [];
  const materialLimit = Math.min(...Object.keys(recipe).map(part =>
    Math.floor(input[part] / (recipe[part] * order.batch))));
  const demandBatches = order.units / order.batch;
  let capacityLimit = demandBatches;
  let firstLate = null;
  for (let id = 1; id <= demandBatches; id++) {
    let previousEnd = 0;
    const operations = input.minutes.map((duration, i) => {
      let start = Math.max(previousEnd, available[i]);
      if (i === 0 && window && start < window.end && start + duration > window.start) start = window.end;
      previousEnd = start + duration;
      available[i] = previousEnd;
      return Object.freeze({ start, end: previousEnd });
    });
    if (previousEnd > order.due && firstLate === null) {
      capacityLimit = id - 1;
      firstLate = previousEnd;
    }
    if (id <= materialLimit && previousEnd <= order.due) {
      batches.push(Object.freeze({ id, operations: Object.freeze(operations), end: previousEnd }));
    }
  }
  const units = batches.length * order.batch;
  return Object.freeze({ scenario, revision, window, feasible, batches: Object.freeze(batches), units,
    shortfall: order.units - units, materialLimit, capacityLimit, firstLate });
}

export function startSession(scenario = 'baseline') {
  if (!Object.hasOwn(fixtures, scenario)) throw new RangeError('Unknown production scenario');
  return Object.freeze({ scenario, plan: null, originalPlan: null, released: false,
    work: null, results: Object.freeze([]) });
}

export function nextExecution(state) {
  if (!state.released) return null;
  const batch = state.plan.batches[state.results.length];
  const window = state.plan.window;
  if (state.work && state.work.completedAt !== null && state.work.verifiedAt === null) {
    return { action: 'verify', minute: state.work.completedAt };
  }
  if (window && state.work.completedAt === null && (!batch || window.end <= batch.end)) {
    return { action: 'complete', minute: window.end };
  }
  return batch ? { action: 'advance', minute: batch.end } : null;
}

export function availability(state) {
  const { plan, released, work } = state;
  const maintenance = fixtures[state.scenario].kitReadyAt !== undefined;
  const next = nextExecution(state);
  return {
    plan: !plan,
    revise: Boolean(plan && !plan.feasible && !released && !state.originalPlan),
    approve: Boolean(maintenance && plan?.feasible && !released && !work),
    release: Boolean(!released && plan?.feasible && plan.units > 0 && (!maintenance || work)),
    complete: next?.action === 'complete',
    verify: next?.action === 'verify',
    advance: next?.action === 'advance',
  };
}

export function transition(state, action) {
  const allowed = availability(state);
  if (!Object.hasOwn(allowed, action) || !allowed[action]) return state;
  if (action === 'plan') return Object.freeze({ ...state, plan: createPlan(state.scenario) });
  if (action === 'revise') {
    const plan = createPlan(state.scenario, 2);
    return Object.freeze({ ...state, originalPlan: state.plan, plan });
  }
  if (action === 'approve') return Object.freeze({ ...state,
    work: Object.freeze({ approvedRevision: state.plan.revision, completedAt: null, verifiedAt: null }) });
  if (action === 'release') return Object.freeze({ ...state, released: true });
  if (action === 'complete') return Object.freeze({ ...state,
    work: Object.freeze({ ...state.work, completedAt: state.plan.window.end }) });
  if (action === 'verify') return Object.freeze({ ...state,
    work: Object.freeze({ ...state.work, verifiedAt: state.work.completedAt }) });
  if (action === 'advance') {
    const batch = state.plan.batches[state.results.length];
    // The preset assigns inspection outcomes only at the final batch's inspection.
    const exception = state.scenario === 'quality' && batch.id === order.units / order.batch;
    const row = Object.freeze({ id: batch.id, minute: batch.end,
      accepted: exception ? order.batch - 3 : order.batch, held: exception ? 2 : 0, scrap: exception ? 1 : 0 });
    return Object.freeze({ ...state, results: Object.freeze([...state.results, row]) });
  }
  return state;
}

export function reconcile(state) {
  const planned = state.plan?.units ?? 0;
  const released = state.released ? planned : 0;
  const { accepted, held, scrap } = state.results.reduce((sum, row) => ({
    accepted: sum.accepted + row.accepted, held: sum.held + row.held, scrap: sum.scrap + row.scrap,
  }), { accepted: 0, held: 0, scrap: 0 });
  const inspected = accepted + held + scrap;
  const input = fixtures[state.scenario];
  const inventory = Object.fromEntries(Object.entries(recipe).map(([part, perUnit]) => [
    part, { initial: input[part], issued: released * perUnit, remaining: input[part] - released * perUnit },
  ]));
  return { planned, released, inspected, accepted, held, scrap, open: order.units - inspected,
    inProcess: released - inspected, unreleased: order.units - released, availableToShip: accepted, inventory };
}
