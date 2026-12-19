export const order = Object.freeze({ id: 'AW-PILOT-001', units: 24, batch: 6, due: 480 });
export const recipe = Object.freeze({ housings: 1, elements: 2 });
const standard = Object.freeze([60, 45, 30]);
export const stages = Object.freeze(['Fabrication', 'Assembly', 'Final inspection']);
export const fixtures = Object.freeze({
  baseline: Object.freeze({ label: 'Baseline', housings: 24, elements: 48, minutes: standard }),
  quality: Object.freeze({ label: 'Quality hold and scrap', housings: 24, elements: 48, minutes: standard }),
  material: Object.freeze({ label: 'Short on filter elements', housings: 24, elements: 36, minutes: standard }),
  capacity: Object.freeze({ label: 'Slower fabrication', housings: 24, elements: 48, minutes: Object.freeze([150, 45, 30]) }),
});

export function createPlan(scenario) {
  if (!Object.hasOwn(fixtures, scenario)) throw new RangeError('Unknown production scenario');
  const input = fixtures[scenario];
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
      const start = Math.max(previousEnd, available[i]);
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
  return Object.freeze({ scenario, batches: Object.freeze(batches), units,
    shortfall: order.units - units, materialLimit, capacityLimit, firstLate });
}

export function startSession(scenario = 'baseline') {
  if (!Object.hasOwn(fixtures, scenario)) throw new RangeError('Unknown production scenario');
  return Object.freeze({ scenario, plan: null, released: false, results: Object.freeze([]) });
}

export function transition(state, action) {
  if (action === 'plan' && !state.plan) {
    return Object.freeze({ ...state, plan: createPlan(state.scenario) });
  }
  if (action === 'release' && state.plan?.units > 0 && !state.released) {
    return Object.freeze({ ...state, released: true });
  }
  if (action === 'advance' && state.released && state.results.length < state.plan.batches.length) {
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
