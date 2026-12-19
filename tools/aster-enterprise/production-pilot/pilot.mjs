import { fixtures, order, recipe, stages, startSession, transition, reconcile } from './model.mjs';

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
  byId('plan-button').setAttribute('aria-disabled', Boolean(state.plan));
  byId('release-button').setAttribute('aria-disabled', !state.plan?.units || state.released);
  byId('advance-button').setAttribute('aria-disabled', !state.released || output.inProcess === 0);

  const plan = state.plan;
  if (plan) {
    const notes = [
      plan.shortfall ? `${plan.units} of ${order.units} units fit by the due minute. Schedule shortfall: ${plan.shortfall} units.`
        : `All ${plan.units} units fit by the due minute.`,
    ];
    if (plan.materialLimit < order.units / order.batch) notes.push(`Starting stock covers only ${plan.materialLimit} full batches.`);
    if (plan.firstLate !== null) notes.push(`Staffed capacity fits only ${plan.capacityLimit} full batches. The next batch would finish at minute ${plan.firstLate}, after the shift ends.`);
    if (state.released) notes.push(`${output.released} units released for execution.`);
    show('plan-summary', notes.join(' '));
  } else show('plan-summary', 'No schedule yet.');
  byId('plan-record').hidden = !plan?.batches.length;
  byId('plan-rows').replaceChildren(...(plan?.batches.map(batch =>
    row(batch.id, batch.operations.map(({ start, end }) => `${start}–${end}`))) ?? []));
  const { housings, elements } = output.inventory;
  show('inventory', `Housings: ${housings.issued} issued, ${housings.remaining} left. Filter elements: ${elements.issued} issued, ${elements.remaining} left.`);

  const { planned, inspected, accepted, held, scrap, open, inProcess, unreleased, availableToShip } = output;
  show('output-summary', `Planned: ${planned} units. Inspected: ${inspected} units (${accepted} accepted, ${held} held, ${scrap} scrap). Available to ship: ${availableToShip} units.`);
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
bind('plan-button', 'plan', () => byId('plan-summary').textContent);
bind('release-button', 'release', () => `${state.plan.units} units released. Advance to the next inspection when ready.`);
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
