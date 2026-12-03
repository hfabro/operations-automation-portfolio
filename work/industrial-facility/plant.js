import * as model from './model.js';
import { paintPlan } from './plan.js';

const el = id => document.getElementById(id);
const nodes = selector => [...document.querySelectorAll(selector)];
const app = el('plant-app');
const viewport = el('plant-viewport');
const svg = el('plant-plan');
const sceneHost = el('plant-scene');
const assetChoice = el('asset-choice');
const outageChoice = el('outage-choice');
const message = el('plant-message');
const allowed = new Set(['floor', 'cooling']);
const initialOutage = 'machining';
let active;
let layer;
let outage;
let mode;
let scene;
let ticket = 0;
let loading = false;

function element(tag, text, className) {
  const result = document.createElement(tag);
  if (text) result.textContent = text;
  if (className) result.className = className;
  return result;
}
function readURL() {
  const query = new URLSearchParams(location.search);
  const key = query.get('asset');
  active = Object.hasOwn(model.byId, key) ? key : model.selection.crossing;
  const service = query.get('layer');
  layer = allowed.has(service) ? service : 'cooling';
  const choice = query.get('outage');
  outage = model.cooling.scenarios.some(([value]) => value === choice) ? choice : initialOutage;
  if (mode !== 'scene') mode = query.get('view') === 'angled' ? 'angled' : 'plan';
}
function record() {
  const url = new URL(location.href);
  for (const [name, value, initial] of [
    ['asset', active, model.selection.crossing], ['layer', layer, 'cooling'],
    ['outage', outage, initialOutage]
  ]) {
    if (value === initial) url.searchParams.delete(name);
    else url.searchParams.set(name, value);
  }
  if (mode !== 'scene') {
    if (mode === 'angled') url.searchParams.set('view', 'angled');
    else url.searchParams.delete('view');
  }
  if (url.href !== location.href) history.pushState(null, '', url);
}
function note(text) { message.textContent = text; }

function setMode(next, alert = true) {
  if (next !== 'scene') {
    ticket += 1;
    loading = false;
    scene?.dispose();
    scene = undefined;
  }
  mode = next;
  if (alert) note(next === 'scene'
    ? 'Select equipment on the scene. Use the camera buttons or drag with a mouse to orbit.'
    : 'Choose an asset by tag on the plan or in the inspector.');
  refresh();
}
async function activate() {
  if (loading) {
    ticket += 1;
    loading = false;
    note('3D activation canceled.');
    refresh();
    return;
  }
  if (scene) return;
  if (!window.WebGL2RenderingContext) {
    note('3D is unavailable on this device. Continue in plan or angled view.');
    return;
  }
  const attempt = ++ticket;
  loading = true;
  note('Loading the 3D facility…');
  refresh();
  try {
    const { createScene } = await import('./scene.bundle.js');
    if (ticket !== attempt) return;
    scene = createScene(sceneHost, model, choose, () => {
      setMode('plan', false);
      note('The graphics context was lost. The plan is ready and 3D can be activated again.');
    });
    loading = false;
    setMode('scene');
  } catch {
    if (ticket !== attempt) return;
    loading = false;
    setMode(mode, false);
    note('3D could not start. Continue in plan or angled view, or try activating 3D again.');
  }
}

function inspect(state) {
  const asset = model.byId[active];
  const zone = model.zones.find(zone => zone.id === asset.zone);
  const details = el('asset-reading');
  const title = element('h4', asset.label);
  const identity = element('p', asset.tag + ' / ' + zone.label, 'plant-overline');
  details.replaceChildren(identity,title);
  if (active === model.selection.crossing) {
    const { tray, cooling } = model.crossingElevation;
    const list = element('dl');
    for (const [label,height] of [['Independent tray',tray],['Cell A cooling',cooling],['Vertical separation',tray-cooling]]) {
      const row = element('div');
      row.append(element('dt',label),element('dd',height.toFixed(2) + ' m'));
      list.append(row);
    }
    details.append(list,element('p','The plan lines overlap at this location. The tray is above the cooling route and has no connection to it.'));
  } else {
    const load = state.loads.find(item => item.asset === active);
    const linked = state.edges.find(edge => edge.to === active);
    const position = asset.at;
    details.append(element('p','Grid position ' + position[0].toFixed(1) + ' m east, ' + Math.abs(position[2]).toFixed(1) +
      ' m ' + (position[2] < 0 ? 'north' : 'south') + ' of the floor origin.'));
    if (load) details.append(element('p',load.amount + ' kWth · ' + (load.supplied ? 'Supplied' : 'Unavailable') + ' in the selected cooling scenario.'));
    else if (linked) details.append(element('p',model.byId[linked.from].label + ' supplies this modeled branch.'));
    else if (state.edges.some(edge=>edge.from === active)) details.append(element('p','Source for the modeled cooling network.'));
    else details.append(element('p','This asset has no modeled cooling load.'));
  }
  el('show-crossing').hidden = active !== model.selection.crossing;
}
function renderImpact(state) {
  el('impact-result').textContent = state.affected + ' of ' + state.total + ' ' + model.cooling.unit + ' affected';
  const affectedCount = state.loads.filter(load => !load.supplied).length;
  el('impact-measure').textContent = model.cooling.measure + ' across ' + affectedCount + ' of ' + state.loads.length + ' endpoints.';
  const body = el('plant-loads');
  body.replaceChildren();
  for (const load of state.loads) {
    const tr = element('tr');
    const asset = model.byId[load.asset];
    const th = element('th',asset.tag + ' · ' + asset.label);
    th.scope = 'row';
    const path = load.path.slice(0,-1).map(id=>model.byId[id].tag).join(' → ');
    th.append(element('small',path));
    tr.append(th,element('td',load.amount + ' ' + model.cooling.unit),
      element('td',load.supplied ? 'Supplied' : 'Unavailable',load.supplied ? '' : 'is-affected'));
    body.append(tr);
  }
}
function refresh() {
  const result = model.evaluate('cooling',outage);
  const state = { layer, result, active, path: model.trace(result,active), angled: mode === 'angled' };
  for (const button of nodes('[data-mode]')) button.setAttribute('aria-pressed',String(button.dataset.mode === mode));
  const trigger = document.querySelector('[data-mode="scene"]');
  trigger.textContent = loading ? 'Cancel 3D' : scene ? '3D scene' : 'Activate 3D';
  trigger.setAttribute('aria-busy',String(loading));
  for (const button of nodes('[data-layer]')) button.setAttribute('aria-pressed',String(button.dataset.layer === layer));
  viewport.dataset.view = mode;
  svg.hidden = mode === 'scene';
  sceneHost.hidden = mode !== 'scene';
  el('camera-tools').hidden = mode !== 'scene';
  el('plant-legend').hidden = layer === 'floor';
  assetChoice.value = active;
  outageChoice.value = outage;
  if (scene && mode === 'scene') scene.update(state);
  else paintPlan(svg,state);
  inspect(result);
  renderImpact(result);
}
function choose(key) {
  if (!Object.hasOwn(model.byId,key) || active === key) return;
  active = key;
  if (layer === 'floor' && ['header','crossing'].includes(model.byId[key].shape)) layer = 'cooling';
  record();
  refresh();
}

for (const asset of model.assets) assetChoice.add(new Option(asset.tag + ' — ' + asset.label, asset.id));
for (const [value,label] of model.cooling.scenarios) outageChoice.add(new Option(label,value));
assetChoice.addEventListener('change', () => choose(assetChoice.value));
outageChoice.addEventListener('change', () => {
  outage = outageChoice.value;
  record();
  refresh();
});
for (const button of nodes('[data-layer]')) button.addEventListener('click', () => {
  layer = button.dataset.layer;
  record();
  refresh();
});
for (const button of nodes('[data-mode]')) button.addEventListener('click', () => {
  const next = button.dataset.mode;
  if (next === 'scene') void activate();
  else {
    setMode(next);
    record();
  }
});
svg.addEventListener('click', event => {
  const item = event.target.closest('[data-pick]');
  if (item) choose(item.dataset.pick);
});
el('show-crossing').addEventListener('click', () => {
  layer = 'cooling';
  if (scene) {
    refresh();
    scene.focus(true);
  } else setMode('angled');
  record();
});
const cameraActions = {
  left: () => scene.orbit(-1), right: () => scene.orbit(1),
  lower: () => scene.elev(-1), higher: () => scene.elev(1),
  in: () => scene.zoom(.82), out: () => scene.zoom(1.22),
  focus: () => scene.focus(active === model.selection.crossing), reset: () => scene.reset()
};
for (const control of nodes('[data-camera]')) control.addEventListener('click', () => {
  if (scene) cameraActions[control.dataset.camera]();
});
window.addEventListener('popstate', () => {
  if (loading) setMode(mode);
  readURL();
  refresh();
});
window.addEventListener('pagehide', () => {
  if (scene || loading) setMode('plan',false);
});
readURL();
app.hidden = false;
refresh();
