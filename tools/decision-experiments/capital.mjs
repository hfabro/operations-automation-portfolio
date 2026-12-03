import { compare, maxHours, rates } from './capital-model.mjs';

const get = id => document.getElementById(id);
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const format = value => dollars.format(value);
const hours = get('hours');
const rate = get('rate');
const plot = get('plot');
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
      class: scenario === selectedRate ? 'plot-series plot-active' : 'plot-series'
    });
  }
  mark('circle', { cx: x(selected.breakEven), cy: y(0), r: 5, class: 'plot-mark' });
  mark('line', { x1: x(selectedHours), x2: x(selectedHours), y1: y(0), y2: y(selected.delta), class: 'plot-guide' });
  mark('circle', { cx: x(selectedHours), cy: y(selected.delta), r: 8, class: 'plot-mark' });
  get('chart-desc').textContent = 'At ' + format(selectedRate) + ' per hour the highlighted line crosses zero at ' +
    selected.breakEven + ' hours. The selected repair minus replacement cost is ' + format(selected.delta) + '.';
}

function render() {
  const selectedHours = hours.valueAsNumber;
  const selectedRate = Number(rate.value);
  const selected = compare(selectedHours, selectedRate);
  get('hours-value').value = selectedHours + ' h';
  hours.setAttribute('aria-valuetext', selectedHours + ' hours per year');
  get('repair').textContent = format(selected.repairCost);
  get('replace').textContent = format(selected.replacementCost);
  get('decision').textContent = selected.delta === 0
    ? 'The two options break even at this setting.'
    : (selected.delta > 0 ? 'Replacement' : 'Repair') + ' costs ' + format(Math.abs(selected.delta)) + ' less.';
  const table = get('scenarios');
  table.replaceChildren();
  for (const scenario of rates) {
    const row = table.insertRow();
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

hours.addEventListener('input', render);
rate.addEventListener('change', render);
render();
get('workbench').hidden = false;
