import {
  advance, allowsCatalog, applyCommand, catalog, changesFrom, envelope, groupPivot, isWorkstation,
  placementIssue, referenceDesks, stepHistory, transformGroup
} from './spatial.js';
import { architecturalVersion, objectLimit } from './exchange.js';
import { canWalk, navigationGeometry, spawnWalkthrough } from './walkthrough.js';
import { createWalkthroughView } from './walkthrough-ui.js';
import { confirmArchitecture, previewArchitecture } from './topology.js';
import { whenSpatialVisible } from '../../scripts/spatial-default.js?v=20261214.3dfirst';

const get = id => document.getElementById(id);
const svgNS = 'http://www.w3.org/2000/svg';
const maxDrafts = 12;
const metres = value => Math.round(value * 1000);
const snap = value => Math.round(value * 20) / 20;
const option = (id, label) => new Option(label, id);

export function createEditor({ onLayout, onZone, getFocus, access }) {
  const map = get('floor-plan');
  const form = get('desk-form');
  const controls = { spaceId: get('desk-zone'), x: get('desk-x'), y: get('desk-y'), rotation: get('desk-rotation') };
  const drafts = new Map();
  let sequence = 0;
  let objectNumber = 0;
  let layout, selection = '', pending, ghost, scene, sceneGesture;
  let selectedIds = [];
  let grouping = false;
  let dragging = false;
  let loading = false;
  let prefer3D = new URLSearchParams(location.search).get('view') !== 'plan';
  let cancelDefault = () => {};
  let generation = 0;
  let walk;
  const walkButton = get('view-walk');
  const walkView = createWalkthroughView({ renderPose: pose => scene?.setWalkPose(pose), onExit: () => exitWalk() });
  const draft = () => drafts.get(layout?.id);
  const object = () => layout.objects.find(item => item.id === selection);
  const feedback = message => { get('edit-status').textContent = message; };
  const catalogControl = get('furniture-catalog');
  catalogControl.replaceChildren(...Object.entries(catalog).map(([id, spec]) => option(id, spec.label)));

  function setSelection(ids) {
    selectedIds = ids;
    selection = ids.at(-1) ?? '';
  }

  function restoreSelection(present) {
    setSelection(present?.group ?? (present?.selection ? [present.selection] : []));
    grouping = selectedIds.length > 1;
  }

  function catalogDescription() {
    const spec = catalog[catalogControl.value];
    get('catalog-dimensions').textContent = [spec.width, spec.depth, spec.height].join(' × ') + ' m (W × D × H) · ' +
      (spec.kind === 'workstation' ? 'One workstation' : 'Furniture only · zero workstations');
    get('add-desk').textContent = spec.kind === 'workstation' ? 'Add workstation' : 'Add ' + spec.label.toLowerCase();
  }

  function layouts(builtIns) {
    const fixed = document.createElement('optgroup');
    fixed.label = 'Built-in layouts';
    fixed.append(...builtIns.map(item => option(item.id, item.label)));
    const select = get('layout');
    select.replaceChildren(fixed);
    if (drafts.size) {
      const group = document.createElement('optgroup');
      group.label = 'Unsaved session drafts';
      for (const item of drafts.values()) group.append(option(item.id, item.label));
      select.append(group);
    }
  }

  function fill(placement) {
    const zones = layout.spaces.filter(zone => allowsCatalog(zone, placement.catalogId));
    controls.spaceId.replaceChildren(...zones.map(zone => option(zone.id, zone.name)));
    controls.spaceId.value = placement.spaceId;
    controls.x.value = metres(placement.x);
    controls.y.value = metres(placement.y);
    controls.rotation.value = placement.rotation;
  }

  function refreshInspector() {
    const item = object();
    const draftLayout = draft();
    const group = selectedIds.length > 1;
    get('desk-object').value = selection;
    get('desk-actions').hidden = !draftLayout || group;
    get('catalog-control').hidden = !draftLayout || group;
    get('selection-actions').hidden = !draftLayout;
    get('group-mode').disabled = !!pending;
    get('group-mode').setAttribute('aria-pressed', String(grouping));
    get('group-mode').textContent = grouping ? 'Use single selection' : 'Build a group';
    get('move-mode').disabled = grouping || !!pending;
    get('desk-detail').hidden = !item || !!pending || group;
    const detail = get('desk-detail');
    if (item && !pending) {
      const zone = layout.spaces.find(space => space.id === item.spaceId);
      const spec = catalog[item.catalogId];
      const sideways = item.rotation % 180 !== 0;
      detail.replaceChildren(...[
        ['ID', item.id], ['Zone', zone.name], ['Type', spec.label],
        [zone.kind === 'shared' ? 'Shared pool' : zone.kind === 'dedicated' ? 'Dedicated to' : 'Access', access(zone)],
        ['Center X / Y', metres(item.x) + ' / ' + metres(item.y) + ' mm'],
        ['Rotation', item.rotation + '°'],
        ['Footprint', (sideways ? spec.depth + ' × ' + spec.width : spec.width + ' × ' + spec.depth) + ' m'],
        ['Workstations', isWorkstation(item) ? '1' : '0']
      ].map(([label, value]) => {
        const pair = document.createElement('div');
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = label;
        dd.textContent = value;
        pair.append(dt, dd);
        return pair;
      }));
    }
    for (const id of ['copy-desk', 'remove-desk', 'rotate-desk']) get(id).disabled = !item || !!pending;
    get('add-desk').disabled = !!pending;
    catalogControl.disabled = !!pending;
    get('desk-object').disabled = !!pending;
    form.hidden = !draftLayout || (!item && !pending) || group;
    get('placement-title').textContent = pending
      ? pending.label + ' · click or tap a location, or enter a center in millimetres.'
      : 'Position from the floor’s top-left corner.';
    get('apply-desk').textContent = pending
      ? (isWorkstation(pending.placement) ? 'Place workstation' : 'Place object') : 'Apply position';
    get('cancel-placement').hidden = !pending;
    if (pending?.placement || item) fill(pending?.placement ?? item);
    get('group-editor').hidden = !draftLayout || !grouping;
    get('group-transforms').hidden = !group;
    get('group-count').textContent = selectedIds.length + ' selected. Use the list, Plan or 3D to add or remove objects.';
    get('group-list').replaceChildren(...selectedIds.map((id, index) => {
      const row = document.createElement('li');
      row.textContent = id + (index === selectedIds.length - 1 ? ' · active' : '');
      return row;
    }));
    if (group) showGroupPivot();
    catalogDescription();
  }

  function showGroupPivot() {
    const members = selectedIds.map(id => layout.objects.find(entry => entry.id === id));
    const pivot = groupPivot(members, get('group-pivot').value);
    get('group-pivot-position').textContent = pivot.x + ' / ' + pivot.y + ' mm from the floor origin.';
  }

  function paint() {
    if (!layout) return;
    map.classList.toggle('show-clearance', get('show-clearance').checked);
    const selected = new Set(selectedIds);
    for (const element of map.querySelectorAll('.floor-object')) {
      element.classList.toggle('selected-desk', selected.has(element.dataset.object));
    }
    const overlay = get('plan-ghost');
    overlay.replaceChildren();
    if (ghost && Number.isFinite(ghost.x) && Number.isFinite(ghost.y)) {
      const box = envelope(ghost);
      const rect = document.createElementNS(svgNS, 'rect');
      for (const [name, value] of Object.entries({
        x: box.left / 1000, y: box.top / 1000, width: (box.right - box.left) / 1000,
        height: (box.bottom - box.top) / 1000, class: ghost.issue ? 'placement-ghost blocked' : 'placement-ghost'
      })) rect.setAttribute(name, value);
      overlay.append(rect);
    }
    paintScene();
  }

  function paintScene() {
    scene?.update({ layout, selection, selectedIds, ghost, focus: getFocus(),
      clearance: get('show-clearance').checked, walls: !!walk || get('raise-walls').checked });
  }

  function refreshUndo() {
    const item = draft();
    const previous = item?.history.past.at(-1);
    get('undo-layout').disabled = !previous ||
      (item.portable?.schemaVersion === architecturalVersion && !previous.topology);
  }

  function present(next) {
    if (walk && next !== layout) exitWalk({ focus: false });
    walkButton.hidden = !canWalk(next);
    if (layout?.id !== next.id) {
      sceneGesture?.cancel();
      cancelPlanGesture();
      pending = ghost = undefined;
      restoreSelection(drafts.get(next.id)?.history.present);
      feedback('');
      if (grouping || !drafts.has(next.id)) setDrag(false);
    }
    layout = next;
    const d = draft();
    const state = get('layout-state');
    state.textContent = d ? 'Unsaved session draft · Reload clears drafts.' : 'Built-in layout · Duplicate to edit.';
    get('duplicate-layout').disabled = drafts.size >= maxDrafts;
    get('example-layout').disabled = drafts.size >= maxDrafts;
    get('undo-layout').hidden = get('redo-layout').hidden = get('discard-layout').hidden = get('move-mode').hidden = !d;
    refreshUndo();
    get('redo-layout').disabled = !d?.history.future.length;
    const zones = new Map();
    for (const item of next.objects) {
      if (!zones.has(item.spaceId)) zones.set(item.spaceId, []);
      zones.get(item.spaceId).push(item);
    }
    get('desk-object').replaceChildren(option('', 'Choose an object'), ...next.spaces.filter(zone => zones.has(zone.id)).map(zone => {
      const group = document.createElement('optgroup');
      group.label = zone.name;
      group.append(...zones.get(zone.id).map(item => option(item.id, isWorkstation(item)
        ? item.id : catalog[item.catalogId].label + ' · ' + item.id)));
      return group;
    }));
    if (object()) onZone(object().spaceId);
    refreshInspector();
    paint();
  }

  function select(id, additive = false) {
    if (pending) return;
    const item = layout.objects.find(entry => entry.id === id);
    const d = draft();
    if (additive && d && item) {
      grouping = true;
      setDrag(false);
      setSelection(selectedIds.includes(id) ? selectedIds.filter(value => value !== id) : [...selectedIds, id]);
    } else {
      setSelection(item ? [item.id] : []);
      grouping = false;
    }
    if (d) d.history = { ...d.history, present: { ...d.history.present, selection, group: selectedIds } };
    ghost = undefined;
    if (object()) onZone(object().spaceId);
    feedback(grouping ? selectedIds.length + ' objects selected.' : item ? 'Selected ' + item.id + '.' : '');
    refreshInspector();
    paint();
  }

  function newDraft(baseId, name, objects, group = [], previous) {
    const id = 'draft-' + ++sequence;
    const item = { id, baseId, label: name + ' · ' + sequence,
      history: { past: [], present: { objects, selection: group.at(-1) ?? '', group }, future: [] },
      usedIds: new Set(previous?.usedIds ?? objects.map(object => object.id)),
      portable: previous?.portable };
    if (previous?.history.present.topology) item.history.present.topology = previous.history.present.topology;
    drafts.set(id, item);
    return item;
  }

  function availableId(item, catalogId = 'generic-desk') {
    let id;
    const prefix = catalogId === 'generic-desk' ? 'added-desk-' : 'added-object-';
    do { id = prefix + ++objectNumber; } while (item.usedIds.has(id));
    item.usedIds.add(id);
    return id;
  }

  function matchingImport(document) {
    for (const item of drafts.values()) {
      if (item.imported?.document.fingerprint !== document.fingerprint) continue;
      if (JSON.stringify(document.topology) !== JSON.stringify(item.history.present.topology)) continue;
      const changes = changesFrom(document.objects, item.history.present.objects);
      if (Object.values(changes).every(list => !list.length)) return item;
    }
  }

  function importDraft(staged) {
    const { document, ancestry } = staged;
    const match = matchingImport(document);
    if (!match && drafts.size >= maxDrafts) throw new Error('All 12 draft slots are occupied. Export and discard a draft before importing this revision.');
    const item = match ?? newDraft(document.baseLayoutId, 'Imported · ' + document.proposal.title, document.objects);
    if (document.topology && !match) item.history.present.topology = document.topology;
    item.imported = { document, ancestry };
    item.portable = document;
    return { id: item.id, reused: !!match };
  }

  function commit(commands, label) {
    const d = draft();
    if (!d) return;
    const before = d.history.present.objects;
    try {
      const objects = commands.reduce((current, command) => {
        const exists = current.some(object => object.id === command.id);
        if (command.type === 'add') {
          if (exists) throw new Error('An object already uses ' + command.id + '.');
          if (current.length >= objectLimit) throw new Error('This layout already has 500 objects.');
          return applyCommand(layout, current, { ...command, type: 'place' });
        }
        if (!exists) throw new Error('Select an existing object to edit.');
        return applyCommand(layout, current, command);
      }, before);
      const last = commands.at(-1);
      recordEdit(d, objects, last.type === 'remove' ? [] : [last.id], label);
    } catch (error) {
      feedback(error.message);
    }
  }

  function recordEdit(d, objects, group, label) {
    const changed = objects !== d.history.present.objects;
    setSelection(group);
    d.history = advance(d.history, objects, selection, group);
    pending = ghost = undefined;
    onLayout(d.id);
    feedback(changed ? label : 'Position unchanged.');
    if (!selection) get('desk-object').focus();
  }

  function editGroup(type) {
    const d = draft();
    if (!d || pending || selectedIds.length < 2) return;
    const command = { type, dx: get('group-x').valueAsNumber, dy: get('group-y').valueAsNumber,
      pivot: get('group-pivot').value, angle: 90 };
    try {
      if (type === 'duplicate') {
        if (layout.objects.length + selectedIds.length > objectLimit) throw new Error('A layout can hold up to 500 objects.');
        command.ids = selectedIds.map(id => availableId(d, layout.objects.find(item => item.id === id).catalogId));
      }
      const result = transformGroup(layout, layout.objects, selectedIds, command);
      const action = { move: 'Moved', rotate: 'Rotated', duplicate: 'Duplicated', remove: 'Removed' }[type];
      recordEdit(d, result.objects, result.selection, action + ' ' + selectedIds.length + ' objects as one edit.');
    } catch (error) {
      feedback(error.message);
    }
  }

  function preview(candidate, guidance = 'Ready to apply.') {
    const issue = pending && layout.objects.length >= objectLimit
      ? 'This layout already has 500 objects.' : placementIssue(layout, layout.objects, candidate);
    ghost = { ...candidate, issue };
    feedback(issue || guidance);
    paint();
    return issue;
  }

  function fromFields() {
    const item = pending?.placement ?? object();
    const mm = field => Number.isInteger(controls[field].valueAsNumber) ? controls[field].valueAsNumber / 1000 : NaN;
    return { ...item, spaceId: controls.spaceId.value, x: mm('x'), y: mm('y'), rotation: Number(controls.rotation.value) };
  }

  function beginPlacement(copy) {
    const source = copy ? object() : null;
    const catalogId = source?.catalogId ?? catalogControl.value;
    const zones = layout.spaces.filter(space => allowsCatalog(space, catalogId));
    const zone = zones.find(space => space.id === (source?.spaceId ?? get('zone').value)) ?? zones[0];
    if (!zone) return feedback('No compatible zone is available in this layout.');
    const placement = {
      id: availableId(draft(), catalogId), catalogId,
      spaceId: zone.id, x: source?.x ?? snap(zone.x + zone.w / 2),
      y: source?.y ?? snap(zone.y + zone.h / 2), rotation: source?.rotation ?? 0
    };
    pending = { placement, label: copy ? 'Duplicate ' + source.id : catalog[placement.catalogId].label };
    refreshInspector();
    preview(placement, 'Choose a location and confirm the placement.');
    controls.x.focus();
  }

  function cancelPlacement() {
    if (!pending && !ghost) return;
    const trigger = pending?.label.startsWith('Duplicate') ? 'copy-desk' : 'add-desk';
    const wasPending = !!pending;
    pending = ghost = undefined;
    feedback('Placement canceled.');
    refreshInspector();
    paint();
    if (wasPending) get(trigger).focus();
  }

  function at(point, item) {
    const x = snap(point.x), y = snap(point.y);
    const target = layout.spaces.find(zone => allowsCatalog(zone, item.catalogId) &&
      x >= zone.x && x < zone.x + zone.w && y >= zone.y && y < zone.y + zone.h);
    return { ...item, x, y, spaceId: target?.id ?? item.spaceId };
  }

  function bindViewport(node, point, pick, navigation, zoneAt = () => null) {
    const signal = new AbortController();
    let gesture;
    function cancel() {
      if (!gesture) return;
      const { pointerId, item, moved } = gesture;
      gesture = undefined;
      if (node.hasPointerCapture(pointerId)) node.releasePointerCapture(pointerId);
      if (item && moved) {
        ghost = undefined;
        feedback('Move canceled.');
        paint();
      }
    }
    const listen = (type, fn) => node.addEventListener(type, fn, { signal: signal.signal });
    listen('pointerdown', event => {
      if (walk || !event.isPrimary || event.button !== 0 || gesture) return;
      const start = point(event);
      const id = pick(event);
      const item = draft() && dragging && !pending && layout.objects.find(entry => entry.id === id);
      if (item) select(id);
      gesture = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, start, id, item, zone: zoneAt(event),
        navigate: !dragging && !pending && event.pointerType !== 'touch' ? navigation?.begin(event) : null };
      node.setPointerCapture(event.pointerId);
    });
    listen('pointermove', event => {
      if (!gesture || event.pointerId !== gesture.pointerId) return;
      const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
      gesture.moved ||= Math.hypot(dx, dy) >= 5;
      if (!gesture.moved) return;
      if (gesture.navigate) navigation.move(gesture.navigate, dx, dy);
      if (!gesture.item || !gesture.start) return;
      const target = point(event);
      if (!target) return;
      const origin = gesture.item;
      preview(at({ x: origin.x + target.x - gesture.start.x, y: origin.y + target.y - gesture.start.y }, origin),
        'Release to move ' + origin.id + '.');
    });
    listen('pointerup', event => {
      if (!gesture || event.pointerId !== gesture.pointerId) return;
      const { item, id, zone, moved, start } = gesture;
      gesture = undefined;
      if (moved) {
        if (!item || !start) return;
        const target = point(event);
        if (!target) {
          cancelPlacement();
          return;
        }
        const candidate = at({ x: item.x + target.x - start.x, y: item.y + target.y - start.y }, item);
        if (!preview(candidate)) {
          commit([{ type: 'place', id, placement: candidate }], 'Moved ' + id + '.');
        }
        return;
      }
      if (pending) {
        const target = point(event);
        if (!target) return;
        const placement = at(target, pending.placement);
        pending.placement = placement;
        fill(placement);
        preview(placement, 'Confirm with Place workstation.');
      } else if (id) select(id, grouping || event.shiftKey);
      else if (zone) onZone(zone);
    });
    listen('pointercancel', cancel);
    listen('lostpointercapture', cancel);
    return { cancel, active: () => !!gesture, dispose() { cancel(); signal.abort(); } };
  }

  const planGesture = bindViewport(map, event => {
    const matrix = map.getScreenCTM();
    return matrix && new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  }, event => event.target.closest('[data-object]')?.dataset.object, undefined,
  event => event.target.closest('[data-architecture-focus], [data-zone]')?.dataset.architectureFocus ??
    event.target.closest('[data-zone]')?.dataset.zone);
  const cancelPlanGesture = planGesture.cancel;

  function setDrag(enabled) {
    dragging = enabled;
    get('move-mode').setAttribute('aria-pressed', String(enabled));
    get('spatial-stage').classList.toggle('is-moving', enabled);
  }

  function showWalkMode(active) {
    get('spatial-stage').classList.toggle('has-walkthrough', active);
    get('orbit-controls').hidden = active;
    get('scene-caption').hidden = active;
    map.closest('figure').inert = active;
    get('show-clearance').disabled = active;
    get('move-mode').disabled = active;
    get('desk-title').closest('aside').inert = active;
    get('view-3d').setAttribute('aria-pressed', String(!!scene && !active));
    walkButton.setAttribute('aria-pressed', String(active));
  }

  function clearWalk() {
    if (!walk) return undefined;
    const previous = walk;
    walk = undefined;
    walkView.close();
    scene?.setWalkPose(null);
    showWalkMode(false);
    return previous;
  }

  function exitWalk({ focus = true, keepOrbit = false } = {}) {
    const previous = clearWalk();
    if (!previous) return;
    if (previous.fromPlan && !keepOrbit) leaveScene();
    else paintScene();
    if (focus && !walkButton.hidden) walkButton.focus();
  }

  function hasPending() {
    return !!(pending || ghost || planGesture.active() || sceneGesture?.active());
  }

  async function enterWalk() {
    if (walk) return exitWalk();
    if (!canWalk(layout) || loading) return;
    if (hasPending()) {
      feedback('Apply or cancel the current edit before walking through this proposal.');
      return;
    }
    const source = layout;
    const geometry = navigationGeometry(source);
    const pose = spawnWalkthrough(geometry);
    if (!pose) {
      feedback('The proposal has no clear starting position in the main spine.');
      return;
    }
    const fromPlan = !scene;
    cancelDefault();
    if (fromPlan) await toggleScene();
    if (!scene) return;
    if (layout !== source || hasPending()) {
      if (fromPlan) leaveScene('The proposal changed. Open the walkthrough again from the current layout.');
      return;
    }
    walk = { fromPlan };
    showWalkMode(true);
    walkView.open(source, geometry, pose);
    paintScene();
  }

  function leaveScene(message = '') {
    cancelDefault();
    const focusInside = get('scene-view').contains(document.activeElement);
    clearWalk();
    ++generation;
    loading = false;
    sceneGesture?.dispose();
    sceneGesture = undefined;
    scene?.dispose();
    scene = undefined;
    get('spatial-stage').classList.remove('has-scene');
    get('scene-view').hidden = true;
    get('view-plan').setAttribute('aria-pressed', 'true');
    get('view-3d').setAttribute('aria-pressed', 'false');
    get('view-3d').textContent = '3D';
    get('scene-status').textContent = message;
    get('scene-status').hidden = !message;
    if (focusInside) get('view-plan').focus();
  }

  async function toggleScene({ automatic = false } = {}) {
    if (scene) return leaveScene();
    if (loading) return leaveScene('3D activation canceled.');
    if (!window.WebGL2RenderingContext) return leaveScene('3D is unavailable. Plan editing and numeric controls are available.');
    loading = true;
    const attempt = ++generation;
    get('view-3d').textContent = 'Cancel 3D';
    get('scene-status').hidden = false;
    get('scene-status').textContent = 'Loading the 3D floor.';
    try {
      const { createOfficeScene } = await import('./scene.bundle.js?v=20261214.3dfirst');
      if (attempt !== generation) return;
      if (automatic && hasPending()) return leaveScene('Plan retained while the edit is active. Choose 3D when ready.');
      scene = createOfficeScene(get('spatial-canvas'),
        () => leaveScene('3D graphics context was lost. Continue in Plan or choose 3D to reconnect.'));
      sceneGesture = bindViewport(scene.canvas, scene.point, scene.pick, scene.navigation, scene.zoneAt);
      get('scene-view').hidden = false;
      get('spatial-stage').classList.add('has-scene');
      get('view-plan').setAttribute('aria-pressed', 'false');
      get('view-3d').setAttribute('aria-pressed', 'true');
      get('view-3d').textContent = '3D';
      get('scene-status').hidden = true;
      paint();
    } catch {
      if (attempt === generation) leaveScene('3D is unavailable. Plan editing and numeric controls are available.');
    } finally {
      if (attempt === generation) loading = false;
    }
  }

  function startDefaultView() {
    cancelDefault();
    if (!prefer3D || scene || loading) return;
    cancelDefault = whenSpatialVisible(get('spatial-stage'), () => {
      // Do not interrupt an edit or gesture the visitor has already started in Plan.
      if (!hasPending()) void toggleScene({ automatic: true });
    });
  }
  get('view-plan').onclick = () => {
    prefer3D = false;
    leaveScene(loading ? '3D activation canceled.' : '');
  };
  get('view-3d').onclick = () => {
    cancelDefault();
    prefer3D = !!walk || (!scene && !loading);
    return walk ? exitWalk({ keepOrbit: true }) : toggleScene();
  };
  walkButton.onclick = enterWalk;
  document.addEventListener('click', event => {
    if (walk && event.target.closest('#undo-layout, #redo-layout, #duplicate-layout, #discard-layout, #example-layout, #import-layout')) {
      exitWalk({ focus: false });
    }
  }, true);
  for (const type of ['input', 'change', 'reset']) document.addEventListener(type, event => {
    if (walk && event.target.closest('#scenario-form, #layout')) exitWalk({ focus: false });
  }, true);
  get('show-clearance').onchange = paint;
  get('raise-walls').onchange = paint;
  get('scene-view').addEventListener('click', event => {
    const action = event.target.closest('[data-camera]')?.dataset.camera;
    if (action) scene?.control(action);
  });
  get('move-mode').onclick = () => {
    setDrag(!dragging);
    feedback(dragging ? 'Drag an object to move it. Release to apply.' : 'Navigation mode.');
  };
  get('desk-object').onchange = event => select(event.target.value, grouping);
  get('group-mode').onclick = () => {
    if (ghost) {
      feedback('Apply or cancel the current position before changing selection mode.');
      return;
    }
    if (grouping) {
      select(selection);
      return;
    }
    grouping = true;
    setDrag(false);
    refreshInspector();
    feedback('Group selection is on. Choose another object in the list, Plan or 3D.');
  };
  get('group-pivot').onchange = showGroupPivot;
  for (const [id, type] of [['group-move','move'], ['group-rotate','rotate'], ['group-copy','duplicate'], ['group-remove','remove']]) {
    get(id).onclick = () => editGroup(type);
  }
  catalogControl.onchange = catalogDescription;
  get('duplicate-layout').onclick = () => {
    if (drafts.size >= maxDrafts) return;
    const previous = draft();
    const d = newDraft(previous?.baseId ?? layout.id, (layout.base?.label ?? layout.label) + ' draft', layout.objects, selectedIds, previous);
    onLayout(d.id);
    feedback('Independent draft created. Select a workstation or add one.');
  };
  get('example-layout').onclick = () => {
    if (drafts.size >= maxDrafts) return;
    const base = get('layout').querySelector('option[value="reconfigure"]').value;
    onLayout(base);
    const d = newDraft(base, 'Reconfigure · Six shared desks', layout.objects);
    onLayout(d.id);
    commit(referenceDesks.map(placement => ({ type: 'add', id: availableId(d), placement })),
      'Six shared workstations placed in Project studio. Undo reverts all six.');
    get('layout').focus();
  };
  get('discard-layout').onclick = () => {
    const d = draft();
    if (!d || !window.confirm('Discard ' + d.label + ' and its edit history?')) return;
    drafts.delete(d.id);
    onLayout(d.baseId);
    get('layout').focus();
    feedback('Draft discarded. Showing the built-in layout.');
  };
  for (const direction of ['undo', 'redo']) get(direction + '-layout').onclick = () => {
    const d = draft();
    if (!d) return;
    pending = ghost = undefined;
    const next = stepHistory(d.history, direction);
    if (d.portable?.schemaVersion === architecturalVersion && !next.present.topology) return;
    d.history = next;
    restoreSelection(d.history.present);
    if (grouping) setDrag(false);
    onLayout(d.id);
    if (get(direction + '-layout').disabled) get(direction === 'undo' ? 'redo-layout' : 'undo-layout').focus();
    feedback(direction === 'undo' ? 'Last edit undone.' : 'Edit restored.');
  };
  get('add-desk').onclick = () => beginPlacement(false);
  get('copy-desk').onclick = () => beginPlacement(true);
  get('remove-desk').onclick = () => commit([{ type: 'remove', id: selection }], 'Removed ' + selection + '.');
  get('rotate-desk').onclick = () => {
    const current = object();
    const placement = { ...current, rotation: (current.rotation + 90) % 360 };
    if (!preview(placement)) commit([{ type: 'place', id: selection, placement }], 'Rotated ' + selection + ' 90°.');
  };
  get('cancel-placement').onclick = cancelPlacement;
  form.addEventListener('input', () => preview(fromFields()));
  form.addEventListener('submit', event => {
    event.preventDefault();
    const placement = fromFields();
    const staged = !!pending;
    if (!preview(placement)) {
      commit([{ type: staged ? 'add' : 'place', id: placement.id, placement }], 'Placed ' + placement.id + '.');
      if (staged) get('desk-object').focus();
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (walk) {
      event.preventDefault();
      exitWalk();
      return;
    }
    sceneGesture?.cancel();
    cancelPlanGesture();
    cancelPlacement();
  });
  window.addEventListener('pagehide', () => leaveScene());
  window.addEventListener('pageshow', event => { if (event.persisted) startDefaultView(); });

  function architectureSource() {
    return draft()?.history ?? { past: [], present: { objects: layout.objects, selection, group: selectedIds }, future: [] };
  }

  function previewPlan(demand, proposal) {
    const base = layout.base ?? layout;
    const source = architectureSource();
    return { owner: draft(), layout, staged: previewArchitecture(base, source, demand, proposal) };
  }

  function confirmPlan(demand, preview) {
    const previous = draft();
    if (layout !== preview.layout || previous !== preview.owner) throw new Error('The active layout changed. Review it again.');
    const base = layout.base ?? layout;
    const source = previous?.history ?? preview.staged.source;
    const history = confirmArchitecture(base, source, demand, preview.staged);
    if (history === source) return { id: layout.id, changed: false };
    if (!layout.topology && drafts.size >= maxDrafts) throw new Error('All 12 draft slots are occupied. Export and explicitly discard a draft first.');
    const target = layout.topology ? previous : newDraft(base.id, 'Reconfigure architecture', source.present.objects,
      source.present.group, previous);
    target.history = history;
    restoreSelection(history.present);
    onLayout(target.id);
    return { id: target.id, changed: true };
  }
  return {
    present, layouts, importDraft, previewPlan, confirmPlan, refreshUndo, paintScene, startDefaultView, find: id => drafts.get(id),
    hasPending,
    canImport: document => drafts.size < maxDrafts || !!matchingImport(document),
    reset() {
      if (drafts.size && !window.confirm('Reset the studio and discard all session drafts?')) return false;
      drafts.clear();
      setDrag(false);
      leaveScene();
      return true;
    }
  };
}
