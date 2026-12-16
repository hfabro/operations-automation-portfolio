import * as model from './model.js?v=20261207.hallr2';
import { paintPlan } from './plan.js?v=20261207.hallr2';
import { evidenceFor } from './evidence.js?v=20261207.hallr2';
import { whenSpatialVisible } from '../../scripts/spatial-default.js?v=20261214.3dfirst';

const el = id => document.getElementById(id);
const nodes = selector => [...document.querySelectorAll(selector)];
const app = el('plant-app');
const viewport = el('plant-viewport');
const svg = el('plant-plan');
const sceneHost = el('plant-scene');
const assetChoice = el('asset-choice');
const outageChoice = el('outage-choice');
const message = el('plant-message');
const assetSearch = el('asset-search');
const allowed = new Set(['floor', ...Object.keys(model.services)]);
const serviceKey = () => layer === 'floor' ? retainedService : layer;
const defaultOutage = () => serviceKey() === 'cooling' ? 'fab-cooling' : '';
let lastEvidenceAsset;
let lastScenarioService;
let active;
let layer;
let retainedService;
let outage;
let mode;
let preferred = 'scene';
let cancelDefault = () => {};
let scene;
let ticket = 0;
let loading = false;
let sceneModule;
let failedImports = 0;

function element(tag, text, className) {
  const result = document.createElement(tag);
  if (text) result.textContent = text;
  if (className) result.className = className;
  return result;
}
function readURL() {
  const query = new URLSearchParams(location.search);
  const key = query.get('asset');
  active = model.resolveAsset(key) || model.selection.crossing;
  const service = query.get('layer');
  layer = allowed.has(service) ? service : 'cooling';
  const retained = query.get('service');
  retainedService = Object.hasOwn(model.services,retained) ? retained : 'cooling';
  const originalOutage = query.get('outage');
  const choice = model.resolveOutage(serviceKey(),originalOutage);
  outage = model.services[serviceKey()].scenarios.some(([value]) => value === choice) ? choice : defaultOutage();
  const migrated = key && Object.hasOwn(model.assetAliases,key) || originalOutage !== choice;
  migrationNotice(migrated?'An earlier hall selection opens the corresponding new teaching scenario. This is navigation only, not asset or record continuity.':'');
  const view = query.get('view');
  preferred = view === 'plan' || view === 'angled' ? view : 'scene';
}
function record() {
  const url = new URL(location.href);
  for (const [name, value, initial] of [
    ['asset', active, model.selection.crossing], ['layer', layer, 'cooling'],
    ['outage', outage, defaultOutage()], ['service', layer === 'floor' ? retainedService : 'cooling', 'cooling']
  ]) {
    if (value === initial) url.searchParams.delete(name);
    else url.searchParams.set(name, value);
  }
  if (preferred === 'scene') url.searchParams.delete('view');
  else url.searchParams.set('view', preferred);
  if (url.href !== location.href) history.pushState(null, '', url);
}
function note(text) { message.textContent = text; }
function migrationNotice(text){const node=el('hall-migration');node.textContent=text;node.hidden=!text;}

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
function restoreView() {
  cancelDefault();
  if (preferred === 'scene' && scene) {
    refresh();
    return;
  }
  setMode(preferred === 'scene' ? 'plan' : preferred);
  if (preferred === 'scene') cancelDefault = whenSpatialVisible(viewport, () => { void activate(); });
}
function loadSceneModule() {
  if (sceneModule) return sceneModule;
  const url = new URL('./scene.bundle.js?v=20261215.ed01b', import.meta.url);
  if (failedImports) url.searchParams.set('retry', String(failedImports));
  sceneModule = import(url.href).catch(error => {
    sceneModule = undefined;
    failedImports += 1;
    throw error;
  });
  return sceneModule;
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
    const { createScene, sceneRevision } = await loadSceneModule();
    if(sceneRevision!==model.revision) throw Error('Scene/source revision mismatch');
    if (ticket !== attempt) return;
    scene = createScene(sceneHost, model, choose, () => {
      const focused = document.activeElement;
      const restoreFocus = sceneHost.contains(focused) || el('camera-tools').contains(focused);
      setMode('plan', false);
      if (restoreFocus) app.querySelector('[data-mode="plan"]').focus();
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

function setLayer(next) {
  const previous = serviceKey();
  retainedService = previous;
  layer = next;
  if (serviceKey() !== previous) outage = defaultOutage();
}
function renderOptions() {
  const term = assetSearch.value.trim().toLowerCase();
  const legacyMatch = Object.hasOwn(model.tagAliases,term)?model.tagAliases[term]:null;
  const matches = model.assets.filter(asset => asset.id===legacyMatch||(asset.tag + ' ' + asset.label).toLowerCase().includes(term));
  const selectedPresent = matches.some(asset => asset.id === active);
  assetChoice.replaceChildren(...(!selectedPresent
    ? [new Option('Selected · ' + model.byId[active].tag,active)] : []),
    ...matches.map(asset => new Option(asset.tag + ' — ' + asset.label,asset.id)));
  assetChoice.value = active;
  el('search-result').textContent = term ? matches.length + ' matching assets.' : '';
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
    for (const [label,height] of [['Independent tray',tray],['Laser cooling route',cooling],['Vertical separation',tray-cooling]]) {
      const row = element('div');
      row.append(element('dt',label),element('dd',height.toFixed(2) + ' m'));
      list.append(row);
    }
    details.append(list,element('p','The plan lines overlap at this location. The tray is above the cooling route and has no connection to it.'));
  } else {
    const load = state.loads.find(item => item.asset === active);
    const linked = state.edges.find(edge => edge.to === active);
    const current = model.services[state.service];
    const position = asset.at;
    const coordinate = (value, negative, positive) => Math.abs(value).toFixed(1) + ' m ' + (value < 0 ? negative : positive);
    details.append(element('p',coordinate(position[0],'west','east') + ', ' + coordinate(position[2],'north','south') + ' of floor center.'));
    if (load) details.append(element('p',load.amount + ' ' + current.unit + ' · ' + (load.supplied ? 'Supplied' : 'Unavailable') + ' in the selected scenario.'));
    else if (linked) details.append(element('p',model.byId[linked.from].label + ' supplies this modeled branch. ' + (linked.supplied ? 'Supplied.' : 'Unavailable.')));
    else if (state.edges.some(edge=>edge.from === active)) details.append(element('p','Source for the modeled ' + current.label.toLowerCase() + ' network.'));
    else details.append(element('p','No modeled ' + current.label.toLowerCase() + ' load for this asset.'));
    const dependencies = Object.entries(model.services).filter(([key]) => model.evaluate(key,'').loads.some(load => load.asset === active));
    if (dependencies.length) details.append(element('p','Modeled inputs · ' + dependencies.map(([,service]) => service.label).join(' / ')));
  }
  el('show-crossing').hidden = active !== model.selection.crossing;
  renderEvidence();
}
function renderEvidence() {
  if (lastEvidenceAsset === active) return;
  lastEvidenceAsset = active;
  const panel = el('asset-evidence');
  const body = el('asset-record');
  const record = evidenceFor(active);
  panel.hidden = !record;
  panel.open = false;
  body.replaceChildren();
  if (!record) return;
  body.append(element('p','Fictional inspection snapshot · ' + record.snapshot));
  const list = element('dl');
  for (const [title,value] of [
    ['Condition · ' + record.condition, record.observation],
    ['Criticality · ' + record.criticality, record.rationale],
    ['Decision owner · ' + record.owner, record.decision]
  ]) {
    list.append(element('dt',title),element('dd',value));
  }
  const [label,href,scope] = record.workflow;
  const link = element('a',label);
  link.href = href;
  body.append(list,link,element('p',scope));
  if (active === 'aster:compressor') {
    const journey = element('a','Open the CA-01 service journey');
    journey.href = '../../business-intelligence/aster-hall-service.html';
    body.append(journey,element('p','Review this fictional condition in a fresh temporary factory session. The spatial selection does not carry over as a decision.'));
  }
}
function renderImpact(state) {
  const service = model.services[state.service];
  if (lastScenarioService !== state.service) {
    outageChoice.replaceChildren(...service.scenarios.map(([value,label])=>new Option(label,value)));
    lastScenarioService = state.service;
  }
  outageChoice.value = outage;
  el('table-caption').textContent = service.label + ' dependencies';
  el('impact-result').textContent = state.affected + ' of ' + state.total + ' ' + service.unit + ' affected';
  const affectedCount = state.loads.filter(load => !load.supplied).length;
  el('impact-measure').textContent = service.measure + ' across ' + affectedCount + ' of ' + state.loads.length + ' endpoints. ' + service.basis;
  const body = el('plant-loads');
  body.replaceChildren();
  for (const load of state.loads) {
    const tr = element('tr');
    const asset = model.byId[load.asset];
    const th = element('th',asset.tag + ' · ' + asset.label);
    th.scope = 'row';
    const path = load.path.slice(0,-1).map(id=>model.byId[id].tag).join(' → ');
    th.append(element('small',path));
    tr.append(th,element('td',load.amount + ' ' + service.unit),
      element('td',load.supplied ? 'Supplied' : 'Unavailable',load.supplied ? '' : 'is-affected'));
    body.append(tr);
  }
}
function refresh() {
  const result = model.evaluate(serviceKey(),outage);
  const state = { layer, result, active, path: model.trace(result,active), angled: mode === 'angled' };
  for (const button of nodes('[data-mode]')) button.setAttribute('aria-pressed',String(button.dataset.mode === mode));
  const trigger = document.querySelector('[data-mode="scene"]');
  trigger.textContent = loading ? 'Cancel 3D' : scene ? '3D scene' : 'Activate 3D';
  trigger.setAttribute('aria-busy',String(loading));
  for (const button of nodes('[data-layer]')) button.setAttribute('aria-pressed',String(button.dataset.layer === layer));
  for (const button of nodes('[data-flow-asset]')) button.setAttribute('aria-pressed',String(button.dataset.flowAsset === active));
  viewport.dataset.view = mode;
  svg.hidden = mode === 'scene';
  sceneHost.hidden = mode !== 'scene';
  el('camera-tools').hidden = mode !== 'scene';
  el('plant-legend').hidden = layer === 'floor';
  viewport.dataset.service = layer;
  el('tray-key').hidden = layer !== 'cooling';
  renderOptions();
  if (scene && mode === 'scene') scene.update(state);
  else paintPlan(svg,state);
  inspect(result);
  renderImpact(result);
}
function choose(key) {
  if (!Object.hasOwn(model.byId,key) || active === key) return;
  migrationNotice('');
  active = key;
  const asset = model.byId[key];
  if (['header','crossing'].includes(asset.shape)) setLayer(model.serviceOf(asset));
  record();
  refresh();
}

assetSearch.addEventListener('input',renderOptions);
assetSearch.addEventListener('keydown', event => {
  if (event.key !== 'Enter') return;
  const term = assetSearch.value.trim().toLowerCase();
  const match = term && model.assets.find(asset => asset.tag.toLowerCase() === term);
  if (match) choose(match.id);
  else if(Object.hasOwn(model.tagAliases,term)){choose(model.tagAliases[term]);migrationNotice('Legacy tag '+term.toUpperCase()+' opens a new teaching selection only; it is not the same asset.');}
});
assetChoice.addEventListener('change', () => choose(assetChoice.value));
for (const button of nodes('[data-flow-asset]')) button.addEventListener('click', () => choose(button.dataset.flowAsset));
el('plant-case-choice').addEventListener('click', () => {
  setLayer('air');
  if (active === 'aster:compressor') { record(); refresh(); }
  else choose('aster:compressor');
  const panel = el('asset-evidence');
  panel.open = true;
  panel.querySelector('summary').focus();
});
outageChoice.addEventListener('change', () => {
  outage = outageChoice.value;
  record();
  refresh();
});
for (const button of nodes('[data-layer]')) button.addEventListener('click', () => {
  setLayer(button.dataset.layer);
  record();
  refresh();
});
for (const button of nodes('[data-mode]')) button.addEventListener('click', () => {
  const next = button.dataset.mode;
  cancelDefault();
  if (next === 'scene') {
    preferred = loading ? mode : 'scene';
    record();
    void activate();
  } else {
    preferred = next;
    setMode(next);
    record();
  }
});
svg.addEventListener('click', event => {
  const item = event.target.closest('[data-pick]');
  if (item) choose(item.dataset.pick);
});
el('show-crossing').addEventListener('click', () => {
  setLayer('cooling');
  if (scene) {
    refresh();
    scene.focus(true);
  } else {
    cancelDefault();
    preferred = 'angled';
    setMode('angled');
  }
  record();
  viewport.scrollIntoView({block:'center'});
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
  readURL();
  restoreView();
});
window.addEventListener('pagehide', () => {
  cancelDefault();
  if (scene || loading) setMode('plan',false);
});
window.addEventListener('pageshow', event => {
  if (event.persisted) restoreView();
});
readURL();
restoreView();
const focusOnRecovery = document.activeElement.closest('.plant-startup');
app.inert = false;
if (focusOnRecovery) {
  // Complete the initial fragment navigation before restoring startup focus.
  window.addEventListener('load', () => requestAnimationFrame(() => {
    if (document.activeElement === document.body || focusOnRecovery.contains(document.activeElement)) {
      document.querySelector('[data-mode="plan"]').focus({preventScroll:true});
    }
  }), {once:true});
}
