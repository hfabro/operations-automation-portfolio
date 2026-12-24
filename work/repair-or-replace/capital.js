import { compare, costComponents, maxHours, rates } from './capital-model.js';

const get = id => document.getElementById(id);
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const format = value => dollars.format(value);
const hours = get('hours');
const rate = get('rate');
const plot = get('plot');
let recorded = null;
let current = null;
const x = value => 66 + value / maxHours * 475;
const y = value => 215 - (value + 75000) / 350000 * 195;

function mark(tag, attrs, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (text) node.textContent = text;
  plot.append(node);
}

function draw(selectedHours, selectedRate, selected) {
  plot.replaceChildren();
  for (const delta of [-50000, 0, 100000, 200000]) {
    const position = y(delta);
    mark('line', { x1: x(0), x2: x(maxHours), y1: position, y2: position, class: delta === 0 ? 'plot-axis' : 'plot-guide' });
    mark('text', { x: 0, y: position + 6 }, '$' + delta / 1000 + 'k');
  }
  for (const time of [0, 40, 80, 120]) {
    mark('text', { x: x(time), y: 244, 'text-anchor': time === maxHours ? 'end' : 'middle' }, time + ' h');
  }
  for (const scenario of rates) {
    mark('path', {
      d: 'M ' + x(0) + ' ' + y(compare(0, scenario).delta) + ' L ' + x(maxHours) + ' ' + y(compare(maxHours, scenario).delta),
      class: 'plot-series series-' + scenario + (scenario === selectedRate ? ' plot-active' : '')
    });
  }
  mark('circle', { cx: x(selected.breakEven), cy: y(0), r: 5, class: 'plot-mark' });
  mark('line', { x1: x(selectedHours), x2: x(selectedHours), y1: y(0), y2: y(selected.delta), class: 'plot-guide' });
  mark('circle', { cx: x(selectedHours), cy: y(selected.delta), r: 8, class: 'plot-mark' });
  get('chart-desc').textContent = 'At ' + format(selectedRate) + ' per hour the highlighted line crosses zero at ' +
    selected.breakEven + ' hours. The selected repair minus replacement cost is ' + format(selected.delta) + '.';
}

function renderComponents(selectedHours, selectedRate, selected) {
  const components = costComponents(selectedHours, selectedRate);
  const labels = ['Upfront', 'Upkeep', 'Lost contribution'];
  const table = get('cost-components');
  const bars = get('component-bars');
  table.replaceChildren();
  bars.replaceChildren();
  labels.forEach((label, index) => {
    const row = table.insertRow();
    const heading = document.createElement('th');
    heading.scope = 'row';
    heading.className = 'component-' + index;
    heading.textContent = label;
    row.append(heading);
    row.insertCell().textContent = format(components.repair[index]);
    row.insertCell().textContent = format(components.replacement[index]);
  });
  const maximum = Math.max(selected.repairCost, selected.replacementCost);
  for (const [name, values] of Object.entries(components)) {
    const label = document.createElement('span');
    label.textContent = name === 'repair' ? 'Repair' : 'Replace';
    const bar = document.createElement('div');
    bar.className = 'component-bar';
    values.forEach((value, index) => {
      const segment = document.createElement('i');
      segment.className = 'component-' + index;
      segment.style.width = value / maximum * 100 + '%';
      bar.append(segment);
    });
    bars.append(label, bar);
  }
}

function render() {
  const selectedHours = hours.valueAsNumber;
  const selectedRate = Number(rate.value);
  const selected = compare(selectedHours, selectedRate);
  get('hours-value').value = selectedHours + ' h';
  for (const button of document.querySelectorAll('[data-review-hours]')) button.setAttribute('aria-pressed', String(Number(button.dataset.reviewHours) === selectedHours));
  hours.setAttribute('aria-valuetext', selectedHours + ' hours per year');
  get('repair').textContent = format(selected.repairCost);
  get('replace').textContent = format(selected.replacementCost);
  get('capital-break-even').textContent = selected.breakEven + ' h/yr';
  get('decision').textContent = selected.delta === 0
    ? 'The two options break even at this setting.'
    : (selected.delta > 0 ? 'Replacement' : 'Repair') + ' costs ' + format(Math.abs(selected.delta)) + ' less.';

  current = { selectedHours, selectedRate, ...selected };
  document.querySelector('.capital-review').dataset.outcome = selected.delta === 0 ? 'tie' : selected.delta > 0 ? 'replace' : 'repair';
  if (recorded) {
    const stale = recorded.selectedHours !== selectedHours || recorded.selectedRate !== selectedRate;
    get('capital-record-status').textContent = stale ? 'Assumptions changed. Review and record again.' : 'Recommendation recorded for these assumptions.';
  }
  renderComponents(selectedHours, selectedRate, selected);
  const legend = get('series-legend');
  legend.replaceChildren();
  const table = get('scenarios');
  table.replaceChildren();
  for (const scenario of rates) {
    const row = table.insertRow();
    const key = document.createElement('li');
    key.className = 'series-' + scenario;
    key.textContent = format(scenario) + '/h' + (scenario === selectedRate ? ' · selected' : '');
    legend.append(key);
    if (scenario === selectedRate) row.setAttribute('aria-current', 'true');
    const heading = document.createElement('th');
    heading.scope = 'row';
    heading.textContent = format(scenario);
    row.append(heading);
    const result = compare(selectedHours, scenario);
    row.insertCell().textContent = result.breakEven + ' h/yr';
    row.insertCell().textContent = format(result.delta);
  }
  draw(selectedHours, selectedRate, selected);
}


for (const button of document.querySelectorAll('[data-review-hours]')) {
  button.addEventListener('click', () => { hours.value = button.dataset.reviewHours; render(); });
}
get('capital-record').addEventListener('click', () => {
  recorded = { ...current };
  const option = recorded.delta === 0 ? 'Equal modeled cost — investigate non-cost factors' : recorded.delta > 0 ? 'Replacement has lower modeled cost' : 'Repair has lower modeled cost';
  get('capital-record-detail').textContent = option + ' | ' + recorded.selectedHours + ' h/yr at ' + format(recorded.selectedRate) + '/h | Repair ' + format(recorded.repairCost) + ' / Replace ' + format(recorded.replacementCost) + '.';
  get('capital-record-detail').hidden = false;
  get('capital-record-status').textContent = 'Recommendation recorded for these assumptions.';
});
hours.addEventListener('input', render);
rate.addEventListener('change', render);
render();
get('decision-controls').hidden = false;
