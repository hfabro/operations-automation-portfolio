import { simulate } from './facility-model.mjs';

const get = id => document.getElementById(id);
const station = get('station');
const scene = get('scene');
let spatial = false;
let angle = 0;
const cameraAngles = [.45, -.40, .84];

function project([x, y, z]) {
  if (!spatial) return [x, y + 59];
  const yaw = cameraAngles[angle];
  const u = x - 305;
  const v = y - 150;
  return [305 + .93 * (u * Math.cos(yaw) - v * Math.sin(yaw)),
    237 + .68 * (u * Math.sin(yaw) + v * Math.cos(yaw)) - z];
}

function draw(tag, attrs, text) {
  const item = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) item.setAttribute(key, value);
  if (text) item.textContent = text;
  scene.append(item);
  return item;
}

function polygon(points, className) {
  return draw('polygon', { points: points.map(point => project(point).join(',')).join(' '), class: className });
}

function renderDiagram(nodes) {
  scene.replaceChildren();
  if (spatial) polygon([[32, 13, 0], [568, 13, 0], [568, 282, 0], [32, 282, 0]], 'facility-floor');
  for (const node of nodes) {
    if (!node.upstream) continue;
    const parent = node.path.at(-2);
    const [x, y, z] = node.at;
    const midpoint = (x + parent.at[0]) / 2;
    const corners = [parent.at, [midpoint, parent.at[1], parent.at[2]], [midpoint, y, parent.at[2]], [x, y, parent.at[2]]];
    if (z !== parent.at[2]) corners.push(node.at);
    const points = corners.map(point => project(point).join(',')).join(' ');
    const link = draw('polyline', { points, class: 'facility-path' });
    if (!node.supplied) link.setAttribute('data-outage', '');
  }
  for (const node of nodes) {
    const [x, y, z] = node.at;
    const [left, top] = project(node.at);
    const block = [[x-15,y-12,z], [x+15,y-12,z], [x+15,y+12,z], [x-15,y+12,z]];
    if (spatial) polygon([block[2], block[3], [x-15,y+12,z-13], [x+15,y+12,z-13]], 'facility-side');
    const marker = polygon(block, 'facility-node');
    if (!node.supplied) marker.setAttribute('data-outage', '');
    draw('text', { x: left, y: top - 20, class: 'facility-label' }, node.label);
  }
  get('network-desc').textContent = (spatial ? 'Angled view showing pipe elevations.' : 'Top-down plan.') +
    ' See the accompanying load table for the same dependencies and supply states.';
}

function render() {
  const nodes = simulate(station.value);
  const rows = get('loads');
  rows.replaceChildren();
  let unavailable = 0;
  let unavailableDemand = 0;
  for (const node of nodes.filter(node => node.demand)) {
    const row = rows.insertRow();
    const header = document.createElement('th');
    header.scope = 'row';
    header.textContent = node.label;
    const path = document.createElement('span');
    path.className = 'facility-path-label';
    path.textContent = node.path.slice(0, -1).map(part => part.label).join(' → ');
    header.append(path);
    row.append(header);
    row.insertCell().textContent = node.demand + ' kW';
    row.insertCell().textContent = node.supplied ? 'Supplied' : 'Outage';
    if (!node.supplied) {
      unavailable += 1;
      unavailableDemand += node.demand;
    }
  }
  get('impact').textContent = unavailable
    ? unavailable + (unavailable === 1 ? ' load loses cooling (' : ' loads lose cooling (') + unavailableDemand + ' kW of connected demand).'
    : 'All 3 loads are supplied (74 kW connected demand).';
  const machining = nodes.find(node => node.id === 'machining');
  const packaging = nodes.find(node => node.id === 'packaging');
  get('scenario-fit').textContent = !machining.supplied && packaging.supplied
    ? 'Machining is isolated and packaging stays supplied.'
    : 'Task: isolate machining while keeping packaging supplied.';
  renderDiagram(nodes);
}

function changeView(next) {
  spatial = next;
  get('plan').setAttribute('aria-pressed', String(!spatial));
  get('spatial').setAttribute('aria-pressed', String(spatial));
  get('rotate').hidden = !spatial;
  renderDiagram(simulate(station.value));
}

station.addEventListener('change', render);
get('plan').addEventListener('click', () => changeView(false));
get('spatial').addEventListener('click', () => changeView(true));
get('rotate').addEventListener('click', () => {
  angle = (angle + 1) % cameraAngles.length;
  renderDiagram(simulate(station.value));
});
render();
get('workbench').hidden = false;
