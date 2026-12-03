import { crossing, routeFor, simulate } from './facility-model.mjs';

const get = id => document.getElementById(id);
const station = get('station');
const scene = get('scene');
const inspector = get('inspect-asset');
let webglScene;
let mode = 'plan';
let loading = false;
let viewRevision = 0;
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
    const points = routeFor(node).map(point => project(point).join(',')).join(' ');
    const link = draw('polyline', { points, class: 'facility-path' });
    if (!node.supplied) link.setAttribute('data-outage', '');
  }
  const tray = crossing.tray.map(point => project(point).join(',')).join(' ');
  draw('polyline', { points: tray, class: 'facility-tray' });
  const [labelX, labelY] = project(crossing.tray[0]);
  draw('text', { x: labelX - 6, y: labelY - 16, class: 'facility-label facility-crossing' }, 'Crossing A');
  for (const node of nodes) {
    const [x, y, z] = node.at;
    const [left, top] = project(node.at);
    const block = [[x-15,y-12,z], [x+15,y-12,z], [x+15,y+12,z], [x-15,y+12,z]];
    if (spatial) polygon([block[2], block[3], [x-15,y+12,z-13], [x+15,y+12,z-13]], 'facility-side');
    const marker = polygon(block, 'facility-node');
    if (!node.supplied) marker.setAttribute('data-outage', '');
    if (inspector.value === node.id) marker.setAttribute('data-selected', '');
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
    row.insertCell().textContent = node.demand + ' kWth';
    row.insertCell().textContent = node.supplied ? 'Supplied' : 'Outage';
    if (!node.supplied) {
      unavailable += 1;
      unavailableDemand += node.demand;
    }
  }
  get('impact').textContent = unavailable
    ? unavailable + (unavailable === 1 ? ' load loses cooling (' : ' loads lose cooling (') + unavailableDemand + ' kWth connected).'
    : 'All 3 loads are supplied (74 kWth connected).';
  const machining = nodes.find(node => node.id === 'machining');
  const packaging = nodes.find(node => node.id === 'packaging');
  get('scenario-fit').textContent = !machining.supplied && packaging.supplied
    ? 'Machining is isolated and packaging stays supplied.'
    : 'Task: isolate machining while keeping packaging supplied.';
  renderView(nodes);
}

function renderView(nodes = simulate(station.value)) {
  const asset = nodes.find(node => node.id === inspector.value);
  if (asset) {
    const path = asset.path.map(node => node.label).join(' → ');
    get('asset-detail').textContent = path + ' · ' + (asset.supplied ? 'Supplied' : 'Cooling unavailable') +
      (asset.demand ? ' · ' + asset.demand + ' kWth connected' : '');
  } else {
    const cell = nodes.find(node => node.id === crossing.asset);
    const cooling = cell.path.at(-2).at[2] / 25;
    const tray = crossing.tray[0][2] / 25;
    get('asset-detail').textContent = 'Two utilities overlap in plan. The amber tray (' + tray.toFixed(1) +
      ' m) passes above the Cell A cooling branch (' + cooling.toFixed(2) +
      ' m). The tray carries a separate service and has no cooling dependency.';
  }
  if (mode === 'webgl') webglScene.update(nodes, inspector.value);
  else renderDiagram(nodes);
}

function changeView(next) {
  viewRevision += 1;
  mode = next;
  get('spatial-status').hidden = next !== 'webgl';
  get('facility-key').textContent = next === 'webgl'
    ? 'Blue and cyan show supplied cooling paths. Gray shows unavailable cooling paths. Amber marks the separate overhead tray.'
    : 'Blue shows supplied paths. Dashed cooling paths are downstream of the selected isolation. Amber marks the separate overhead tray.';
  spatial = next === 'spatial';
  get('plan').setAttribute('aria-pressed', String(next === 'plan'));
  get('spatial').setAttribute('aria-pressed', String(spatial));
  get('webgl').setAttribute('aria-pressed', String(next === 'webgl'));
  get('rotate').hidden = !spatial;
  get('spatial-scene').hidden = next !== 'webgl';
  get('network').setAttribute('class', next === 'webgl' ? 'facility-network-hidden' : '');
  renderView();
}

function pick(asset) {
  inspector.value = asset;
  renderView();
}

function fallback(message) {
  changeView('plan');
  webglScene?.dispose();
  webglScene = undefined;
  const status = get('spatial-status');
  status.hidden = false;
  status.textContent = message;
  if (get('spatial-scene').contains(document.activeElement) || document.activeElement === document.body) {
    get('plan').focus();
  }
}

async function openThree() {
  if (loading) return;
  const status = get('spatial-status');
  status.hidden = false;
  status.textContent = 'Loading the optional 3D scene…';
  loading = true;
  const requested = viewRevision;
  try {
    if (!webglScene) {
      const { createFacilityScene } = await import('./facility-webgl.mjs');
      webglScene = createFacilityScene(get('facility-canvas'), pick, event => {
        event.preventDefault();
        fallback('The 3D context was lost. Continue with the plan and dependency table.');
      }, simulate(station.value));
    }
    if (viewRevision !== requested) return;
    changeView('webgl');
    status.textContent = '3D scene ready. Drag horizontally to orbit or use the camera buttons. Select assets in the scene or with the selector.';
  } catch {
    if (viewRevision !== requested) return;
    fallback('The 3D scene is unavailable. Continue with the plan and dependency table.');
  } finally {
    loading = false;
  }
}

for (const asset of simulate('')) {
  const item = new Option(asset.label, asset.id);
  inspector.append(item);
}
station.addEventListener('change', render);
inspector.addEventListener('change', () => renderView());
get('plan').addEventListener('click', () => changeView('plan'));
get('spatial').addEventListener('click', () => changeView('spatial'));
get('webgl').addEventListener('click', openThree);
get('rotate').addEventListener('click', () => {
  angle = (angle + 1) % cameraAngles.length;
  renderView();
});
get('camera-left').addEventListener('click', () => webglScene.orbit(-1));
get('camera-right').addEventListener('click', () => webglScene.orbit(1));
get('camera-near').addEventListener('click', () => webglScene.zoom(-1));
get('camera-far').addEventListener('click', () => webglScene.zoom(1));
get('camera-reset').addEventListener('click', () => webglScene.reset());
render();
get('workbench').hidden = false;
