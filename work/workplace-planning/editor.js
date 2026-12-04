import {
  advance, applyCommand, catalog, changesFrom, envelope, isDeskZone, placementIssue, referenceDesks, stepHistory
} from './spatial.js';
import { objectLimit } from './exchange.js';

const get = id => document.getElementById(id);
const svgNS = 'http://www.w3.org/2000/svg';
const maxDrafts = 12;
const metres = value => Math.round(value * 1000);
const snap = value => Math.round(value * 20) / 20;
const option = (id, label) => new Option(label, id);

export function createEditor({ onLayout, onZone, access }) {
  const map = get('floor-plan');
  const form = get('desk-form');
  const controls = { spaceId: get('desk-zone'), x: get('desk-x'), y: get('desk-y'), rotation: get('desk-rotation') };
  const drafts = new Map();
  let sequence = 0;
  let objectNumber = 0;
  let layout, selection = '', pending, ghost, scene, sceneGesture;
  let dragging = false;
  let loading = false;
  let generation = 0;
  const draft = () => drafts.get(layout?.id);
  const object = () => layout.objects.find(item => item.id === selection);
  const feedback = message => { get('edit-status').textContent = message; };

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
    controls.spaceId.value = placement.spaceId;
    controls.x.value = metres(placement.x);
    controls.y.value = metres(placement.y);
    controls.rotation.value = placement.rotation;
  }

  function refreshInspector() {
    const item = object();
    const draftLayout = draft();
    get('desk-object').value = selection;
    get('desk-actions').hidden = !draftLayout;
    get('desk-detail').hidden = !item || !!pending;
    const detail = get('desk-detail');
    if (item && !pending) {
      const zone = layout.spaces.find(space => space.id === item.spaceId);
      const spec = catalog[item.catalogId];
      const sideways = item.rotation % 180 !== 0;
      detail.replaceChildren(...[
        ['ID', item.id], ['Zone', zone.name],
        [zone.kind === 'shared' ? 'Shared pool' : 'Dedicated to', access(zone)],
        ['Center X / Y', metres(item.x) + ' / ' + metres(item.y) + ' mm'],
        ['Rotation', item.rotation + '°'],
        ['Desk footprint', (sideways ? spec.depth + ' × ' + spec.width : spec.width + ' × ' + spec.depth) + ' m']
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
    get('desk-object').disabled = !!pending;
    form.hidden = !draftLayout || (!item && !pending);
    get('placement-title').textContent = pending
      ? pending.label + ' · click or tap a location, or enter a center in millimetres.'
      : 'Position from the floor’s top-left corner.';
    get('apply-desk').textContent = pending ? 'Place workstation' : 'Apply position';
    get('cancel-placement').hidden = !pending;
    if (pending?.placement || item) fill(pending?.placement ?? item);
  }

  function paint() {
    if (!layout) return;
    map.classList.toggle('show-clearance', get('show-clearance').checked);
    for (const element of map.querySelectorAll('.workstation')) {
      element.classList.toggle('selected-desk', element.dataset.desk === selection);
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
    scene?.update({ layout, selection, ghost, clearance: get('show-clearance').checked, walls: get('raise-walls').checked });
  }

  function present(next) {
    if (layout?.id !== next.id) {
      sceneGesture?.cancel();
      cancelPlanGesture();
      pending = ghost = undefined;
      selection = drafts.get(next.id)?.history.present.selection ?? '';
      feedback('');
      if (!drafts.has(next.id)) setDrag(false);
    }
    layout = next;
    const d = draft();
    const state = get('layout-state');
    state.textContent = d ? 'Unsaved session draft · Reload clears drafts.' : 'Built-in layout · Duplicate to edit.';
    get('duplicate-layout').disabled = drafts.size >= maxDrafts;
    get('example-layout').disabled = drafts.size >= maxDrafts;
    get('undo-layout').hidden = get('redo-layout').hidden = get('discard-layout').hidden = get('move-mode').hidden = !d;
    get('undo-layout').disabled = !d?.history.past.length;
    get('redo-layout').disabled = !d?.history.future.length;
    get('desk-object').replaceChildren(option('', 'Choose a workstation'), ...next.spaces.filter(isDeskZone).map(zone => {
      const group = document.createElement('optgroup');
      group.label = zone.name;
      group.append(...zone.seats.map(item => option(item.id, item.id)));
      return group;
    }));
    controls.spaceId.replaceChildren(...next.spaces.filter(isDeskZone).map(zone => option(zone.id, zone.name)));
    if (object()) onZone(object().spaceId);
    refreshInspector();
    paint();
  }

  function select(id) {
    if (pending) return;
    const item = layout.objects.find(entry => entry.id === id);
    selection = item?.id ?? '';
    const d = draft();
    if (d) d.history = { ...d.history, present: { ...d.history.present, selection } };
    ghost = undefined;
    if (item) onZone(item.spaceId);
    feedback(item ? 'Selected ' + item.id + '.' : '');
    refreshInspector();
    paint();
  }

  function newDraft(baseId, name, objects, selected = '', previous) {
    const id = 'draft-' + ++sequence;
    const item = { id, baseId, label: name + ' · ' + sequence,
      history: { past: [], present: { objects, selection: selected }, future: [] },
      usedIds: new Set(previous?.usedIds ?? objects.map(object => object.id)),
      portable: previous?.portable };
    drafts.set(id, item);
    return item;
  }

  function availableId(item) {
    let id;
    do { id = 'added-desk-' + ++objectNumber; } while (item.usedIds.has(id));
    item.usedIds.add(id);
    return id;
  }

  function matchingImport(document) {
    for (const item of drafts.values()) {
      if (item.imported?.document.fingerprint !== document.fingerprint) continue;
      const changes = changesFrom(document.objects, item.history.present.objects);
      if (Object.values(changes).every(list => !list.length)) return item;
    }
  }

  function importDraft(staged) {
    const { document, ancestry } = staged;
    const match = matchingImport(document);
    if (!match && drafts.size >= maxDrafts) throw new Error('All 12 draft slots are occupied. Export and discard a draft before importing this revision.');
    const item = match ?? newDraft(document.baseLayoutId, 'Imported · ' + document.proposal.title, document.objects);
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
          if (exists) throw new Error('A workstation already uses ' + command.id + '.');
          if (current.length >= objectLimit) throw new Error('This layout already has 500 workstations.');
          return applyCommand(layout, current, { ...command, type: 'place' });
        }
        if (!exists) throw new Error('Select an existing workstation to edit.');
        return applyCommand(layout, current, command);
      }, before);
      const last = commands.at(-1);
      selection = last.type === 'remove' ? '' : last.id;
      d.history = advance(d.history, objects, selection);
      pending = ghost = undefined;
      onLayout(d.id);
      feedback(objects === before ? 'Position unchanged.' : label);
      if (!selection) get('desk-object').focus();
    } catch (error) {
      feedback(error.message);
    }
  }

  function preview(candidate, guidance = 'Ready to apply.') {
    const issue = pending && layout.objects.length >= objectLimit
      ? 'This layout already has 500 workstations.' : placementIssue(layout, layout.objects, candidate);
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
    const zone = layout.spaces.find(space => space.id === (source?.spaceId ?? get('zone').value) && isDeskZone(space))
      ?? layout.spaces.find(isDeskZone);
    const placement = {
      id: availableId(draft()), catalogId: source?.catalogId ?? 'generic-desk',
      spaceId: zone.id, x: source?.x ?? snap(zone.x + zone.w / 2),
      y: source?.y ?? snap(zone.y + zone.h / 2), rotation: source?.rotation ?? 0
    };
    pending = { placement, label: copy ? 'Duplicate ' + source.id : catalog[placement.catalogId].label };
    refreshInspector();
    preview(placement, 'Choose a location and confirm with Place workstation.');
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
    const target = layout.spaces.find(zone => isDeskZone(zone) && x >= zone.x && x < zone.x + zone.w && y >= zone.y && y < zone.y + zone.h);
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
      if (!event.isPrimary || event.button !== 0 || gesture) return;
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
      } else if (id) select(id);
      else if (zone) onZone(zone);
    });
    listen('pointercancel', cancel);
    listen('lostpointercapture', cancel);
    return { cancel, active: () => !!gesture, dispose() { cancel(); signal.abort(); } };
  }

  const planGesture = bindViewport(map, event => {
    const matrix = map.getScreenCTM();
    return matrix && new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  }, event => event.target.closest('[data-desk]')?.dataset.desk, undefined,
  event => event.target.closest('[data-zone]')?.dataset.zone);
  const cancelPlanGesture = planGesture.cancel;

  function setDrag(enabled) {
    dragging = enabled;
    get('move-mode').setAttribute('aria-pressed', String(enabled));
    get('spatial-stage').classList.toggle('is-moving', enabled);
  }

  function leaveScene(message = '') {
    const focusInside = get('scene-view').contains(document.activeElement);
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

  async function toggleScene() {
    if (scene) return leaveScene();
    if (loading) return leaveScene('3D activation canceled.');
    loading = true;
    const attempt = ++generation;
    get('view-3d').textContent = 'Cancel 3D';
    get('scene-status').hidden = false;
    get('scene-status').textContent = 'Loading the 3D floor.';
    try {
      const { createOfficeScene } = await import('./scene.bundle.js');
      if (attempt !== generation) return;
      scene = createOfficeScene(get('spatial-canvas'),
        () => leaveScene('3D graphics context was lost. Continue in Plan or choose 3D to reconnect.'));
      sceneGesture = bindViewport(scene.canvas, scene.point, scene.pick, scene.navigation);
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

  get('view-plan').onclick = () => leaveScene(loading ? '3D activation canceled.' : '');
  get('view-3d').onclick = toggleScene;
  get('show-clearance').onchange = paint;
  get('raise-walls').onchange = paint;
  get('scene-view').addEventListener('click', event => {
    const action = event.target.closest('[data-camera]')?.dataset.camera;
    if (action) scene?.control(action);
  });
  get('move-mode').onclick = () => {
    setDrag(!dragging);
    feedback(dragging ? 'Drag a workstation to move it. Release to apply.' : 'Navigation mode.');
  };
  get('desk-object').onchange = event => select(event.target.value);
  get('duplicate-layout').onclick = () => {
    if (drafts.size >= maxDrafts) return;
    const previous = draft();
    const d = newDraft(previous?.baseId ?? layout.id, (layout.base?.label ?? layout.label) + ' draft', layout.objects, selection, previous);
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
    d.history = stepHistory(d.history, direction);
    selection = d.history.present.selection;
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
    sceneGesture?.cancel();
    cancelPlanGesture();
    cancelPlacement();
  });
  window.addEventListener('pagehide', () => leaveScene());

  return {
    present, layouts, importDraft, find: id => drafts.get(id),
    hasPending: () => !!(pending || ghost || planGesture.active() || sceneGesture?.active()),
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
