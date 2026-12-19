import { fixtures, order, recipe, stages, maintenanceOrder, startSession, transition, reconcile, availability, nextExecution, createPlan, forecast, recoveryOptions, runningPowerKw } from './model.mjs';

const byId = id => document.getElementById(id);
const announce = message => { byId('status').textContent = message; };
const show = (id, message) => { byId(id).textContent = message; };
let state = startSession();
const select = byId('scenario');
for (const [key, { label }] of Object.entries(fixtures)) select.add(new Option(label, key));

function listItems(items) {
  return items.map(text => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  });
}

function row(heading, values) {
  const tr = document.createElement('tr');
  const th = document.createElement('th');
  th.scope = 'row';
  th.textContent = heading;
  tr.append(th);
  for (const value of values) tr.insertCell().textContent = value;
  return tr;
}

const buttons = ['plan', 'flag', 'align', 'spare', 'revise', 'approve', 'release', 'complete', 'verify', 'advance'];
const interval = window => `${window.start}–${window.end}`;
const inspectionEnd = plan => plan.batches.at(-1)?.end;
const baselineInspection = inspectionEnd(createPlan('baseline'));
const scheduleRows = plan => plan?.batches.map(({ id, operations }) =>
  row(id, operations.map(interval))) ?? [];

function renderMaintenance(input, plan) {
  const active = input.kitReadyAt !== undefined;
  for (const id of ['maintenance-input', 'maintenance-status', 'next-event', 'work-record']) byId(id).hidden = !active;
  for (const name of ['revise', 'approve', 'complete', 'verify']) byId(name + '-button').hidden = !active;
  if (!active) return;
  const { id, workCenter, technician, kit, minutes } = maintenanceOrder;
  show('maintenance-input', `Internal work order ${id}: block ${workCenter} for ${minutes} minutes, with one ${technician.toLowerCase()} and one ${kit.toLowerCase()}. The kit is separate from production materials and is available at minute ${input.kitReadyAt}. No supplier order is simulated.`);
  const original = state.originalPlan;
  const work = state.work;
  if (!plan) {
    show('maintenance-status', 'Build the schedule to check the proposed maintenance window against staffing and kit availability.');
  } else if (!plan.feasible) {
    show('maintenance-status', plan.window
      ? `Release blocked: the kit arrives at minute ${input.kitReadyAt}, after the proposed ${interval(plan.window)} window starts. Revise before releasing batches.`
      : 'Release blocked: no staffed window fits after the kit arrives.');
  } else {
    const comparison = original
      ? `The kit arrives at minute ${input.kitReadyAt}, too late for the original ${interval(original.window)} slot. The same technician covers the revised ${interval(plan.window)} slot. Forecast last inspection: minute ${inspectionEnd(original)} (original, infeasible) → ${inspectionEnd(plan)} (revised).`
      : `Staffed Fabrication outage: minutes ${interval(plan.window)}. The kit is ready for the outage. Forecast last inspection: minute ${baselineInspection} without maintenance, minute ${inspectionEnd(plan)} with maintenance.`;
    show('maintenance-status', comparison + (work ? ' Maintenance window approved.' : ' Approve the window before releasing batches.'));
  }
  const next = nextExecution(state);
  const steps = {
    complete: 'record technician work completion',
    verify: 'record separate maintenance verification before advancing inspections',
    advance: 'advance to the next batch inspection',
  };
  show('next-event', next ? `Next at minute ${next.minute}: ${steps[next.action]}.`
    : state.released ? 'All released batches inspected.' : 'Execution has not been released.');
  show('work-record', work
    ? `Maintenance record: revision ${work.approvedRevision} approved. ${work.completedAt === null ? 'Work not recorded as complete.' : `Work completed at minute ${work.completedAt}.`} ${work.verifiedAt === null ? 'Not verified.' : `Verified separately at minute ${work.verifiedAt}.`}`
    : 'Maintenance record: not approved, not completed, not verified.');
}

const operatorForecasts = [
  ['Original plan (assumes primary fixture is ready)', createPlan('operator')],
  ...Object.entries(recoveryOptions).map(([choice, option]) => [option.label, createPlan('operator', 1, choice)]),
];
function estimatedEnergy(result) {
  return `${result.kWh.toFixed(1)} kWh estimated` + (result.perAccepted === null ? '' :
    ` (${result.perAccepted.toFixed(2)} kWh per forecast accepted unit)`);
}
function operatorForecast(plan) {
  const result = forecast(plan);
  return `Forecast: ${result.accepted} accepted, ${result.held} held, ${result.scrap} scrap; ${result.short} accepted units short of order demand. Last inspection at minute ${result.finish} (${result.slack} min before due). ${estimatedEnergy(result)}.`;
}
function renderOperator(output) {
  const active = state.scenario === 'operator';
  byId('operator-recovery').hidden = !active;
  byId('approve-button').textContent = active ? 'Approve chosen recovery as planner' : 'Approve maintenance window';
  if (active) byId('approve-button').hidden = false;
  byId('recovery-debrief').hidden = true;
  if (!active) return;
  byId('recovery-comparison').hidden = !state.concern;
  show('operator-concern', state.concern ? 'Operator flagged: ' + state.concern :
    'Build the original plan first. The operator must flag the concern before the planner can choose a recovery.');
  if (state.concern) {
    show('energy-assumptions', `Fictional estimates, not meter readings. Active power: Fabrication ${runningPowerKw[0]} kW, Assembly ${runningPowerKw[1]} kW, Inspection ${runningPowerKw[2]} kW; each multiplied by active hours. Add fixture setup energy. Excludes idle and building loads. Forecast output uses preset inspection outcomes, not recorded results.`);
    const nodes = operatorForecasts.flatMap(([label, plan]) => {
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      const option = recoveryOptions[plan.choice];
      dd.textContent = (option ? `Setup: ${option.setupMinutes} min at ${option.setupPowerKw} kW. ` :
        'Reference only; cannot be released in this scenario. ') + operatorForecast(plan);
      return [dt, dd];
    });
    byId('recovery-forecasts').replaceChildren(...nodes);
  }
  const choice = state.plan?.choice;
  show('planner-status', !choice ? 'Release blocked until a recovery is chosen and approved.' :
    `Chosen recovery: ${recoveryOptions[choice].label}. ${state.plannerApproved ? 'Planner approved this choice.' :
      'Planner approval is still required before batch release.'}`);
  if (choice && state.released && output.inProcess === 0) {
    byId('recovery-debrief').hidden = false;
    const last = state.results.at(-1).minute;
    show('debrief-actual', `Recorded inspection: ${output.accepted} accepted, ${output.held} held, ${output.scrap} scrap. Last inspection at minute ${last}; ${order.units - output.accepted} accepted units short of demand. Held units are not scrap or shippable output.`);
    const alternate = choice === 'align' ? 'spare' : 'align';
    const alternateForecast = forecast(createPlan('operator', 1, alternate));
    show('debrief-estimate', `Selected recovery: ${recoveryOptions[choice].label}. ${recoveryOptions[choice].rationale} Selected plan: ${estimatedEnergy(forecast(state.plan))}. The unchosen plan forecast ${alternateForecast.accepted} accepted, ${alternateForecast.held} held, ${alternateForecast.scrap} scrap, and final inspection at minute ${alternateForecast.finish}; ${estimatedEnergy(alternateForecast)}. Neither energy value was measured.`);
  }
}

function render() {
  const input = fixtures[state.scenario];
  const output = reconcile(state);
  show('active', 'Active scenario: ' + input.label);
  byId('inputs').replaceChildren(...listItems([
    'Order ' + order.id + ': ' + order.units + ' units, due at shift end (minute ' + order.due + ').',
    'Batches of ' + order.batch + '. Each unit uses ' + recipe.housings + ' housing and ' + recipe.elements + ' filter elements.',
    'Starting stock: ' + input.housings + ' housings and ' + input.elements + ' filter elements.',
    ...stages.map((name, i) => name + ': one staffed work center, ' + input.minutes[i] + ' minutes per batch.'),
  ]));
  const allowed = availability(state);
  for (const action of buttons) byId(action + '-button').setAttribute('aria-disabled', !allowed[action]);
  const plan = state.plan;
  renderMaintenance(input, plan);
  renderOperator(output);
  const unreleasableProposal = plan && (!plan.feasible || state.scenario === 'operator' && !plan.choice);
  if (plan) {
    const notes = [
      unreleasableProposal ? 'Original proposal only. No batches can be released on this schedule.'
        : plan.shortfall ? `${plan.units} of ${order.units} units fit by the due minute. Schedule shortfall: ${plan.shortfall} units.`
        : `All ${plan.units} units fit by the due minute.`,
    ];
    if (plan.materialLimit < order.units / order.batch) notes.push(`Starting stock covers only ${plan.materialLimit} full batches.`);
    if (plan.firstLate !== null) notes.push(`Staffed capacity fits only ${plan.capacityLimit} full batches. The next batch would finish at minute ${plan.firstLate}, after the shift ends.`);
    if (state.released) notes.push(`${output.released} units released for execution.`);
    show('plan-summary', notes.join(' '));
  } else show('plan-summary', 'No schedule yet.');
  byId('plan-record').hidden = !plan?.batches.length;
  if (plan) show('plan-caption', (plan.revision === 2 ? 'Revised planning record' :
    unreleasableProposal ? 'Original proposal (blocked)' : 'Planning record') + ' · minutes after shift start');
  byId('plan-rows').replaceChildren(...scheduleRows(plan));
  byId('original-record').hidden = !state.originalPlan || state.originalPlan === plan;
  if (!state.originalPlan) byId('original-record').open = false;
  byId('original-rows').replaceChildren(...scheduleRows(state.originalPlan));
  const { housings, elements } = output.inventory;
  show('inventory', `Housings: ${housings.issued} issued, ${housings.remaining} left. Filter elements: ${elements.issued} issued, ${elements.remaining} left.`);

  const { planned, inspected, accepted, held, scrap, open, inProcess, unreleased, availableToShip } = output;
  show('output-summary', `${unreleasableProposal ? 'Tentative plan (blocked)' : 'Planned'}: ${planned} units. Inspected: ${inspected} units (${accepted} accepted, ${held} held, ${scrap} scrap). Available to ship: ${availableToShip} units.`);
  show('open-summary', `Open: ${open} units (${inProcess} released but not inspected, ${unreleased} unreleased). Inspected and open account for all ${order.units} ordered units.`);
  byId('execution-record').hidden = !state.results.length;
  byId('result-rows').replaceChildren(...state.results.map(({ id, minute, accepted, held, scrap }) =>
    row(id, [minute, accepted, held, scrap])));
}

function bind(id, action, summary) {
  byId(id).addEventListener('click', () => {
    const next = transition(state, action);
    if (next === state) return;
    state = next;
    render();
    announce(summary());
  });
}
bind('plan-button', 'plan', () => [byId('plan-summary'), byId('maintenance-status')].filter(el => !el.hidden).map(el => el.textContent).join(' '));
bind('revise-button', 'revise', () => byId('maintenance-status').textContent);
bind('flag-button', 'flag', () => 'Operator concern recorded. Compare two recovery forecasts before release.');
for (const choice of Object.keys(recoveryOptions)) {
  bind(choice + '-button', choice, () => byId('planner-status').textContent);
}
bind('approve-button', 'approve', () => state.scenario === 'operator'
  ? 'Planner approved the chosen recovery. Batch release is a separate action.'
  : 'Maintenance window approved. You may now release the scheduled batches. No maintenance work has been recorded.');
bind('complete-button', 'complete', () => `Maintenance work recorded at minute ${state.work.completedAt}. A separate verification is now available.`);
bind('verify-button', 'verify', () => 'Maintenance verified separately. Continue with the next batch inspection.');
bind('release-button', 'release', () => `${state.plan.units} units released. ${byId('next-event').hidden ? 'Advance to the next inspection when ready.' : byId('next-event').textContent}`);
bind('advance-button', 'advance', () => {
  const result = state.results.at(-1);
  const { inProcess, availableToShip } = reconcile(state);
  return `Batch ${result.id} inspected at minute ${result.minute}. ${result.accepted} accepted, ${result.held} held, ${result.scrap} scrap. ${availableToShip} units available to ship.${inProcess ? '' : ' All released batches inspected.'}`;
});
byId('scenario-form').addEventListener('submit', event => {
  event.preventDefault();
  state = startSession(select.value);
  render();
  announce(fixtures[state.scenario].label + ' started with no plan, release or results.');
});
select.value = state.scenario;
render();
byId('pilot').hidden = false;
