// Canonical workstation records: metres from the top left, clockwise right angles.
export const catalog = Object.freeze({
  'generic-desk': Object.freeze({ label: 'Generic workstation', width: 1, depth: 0.6, clearanceWidth: 1.2, clearanceDepth: 1.4 })
});
export const rotations = Object.freeze([0, 90, 180, 270]);
export const stripDepth = 1.2;
export const isDeskZone = space => space.kind === 'shared' || space.kind === 'dedicated';
const mm = metres => Math.round(metres * 1000);
const precision = value => Number.isFinite(value) && Math.abs(value * 1000 - mm(value)) < 1e-8;

export function initialDesks(space) {
  if (!isDeskZone(space) || !space.capacity) return [];
  const cols = Math.floor((space.w - 1.2) / 1.35);
  const rows = Math.floor((space.h - 3.2) / 1.5);
  if (cols <= 0 || rows <= 0 || space.capacity > cols * rows) return [];
  return Array.from({ length: space.capacity }, (_, i) => ({
    id: space.id + '-seat-' + (i + 1), catalogId: 'generic-desk', spaceId: space.id,
    x: (mm(space.x) + 1000 + (i % cols) * 1350) / 1000,
    y: (mm(space.y) + 2500 + Math.floor(i / cols) * 1500) / 1000, rotation: 0
  }));
}

export function toScene({ x, y, rotation }, floor) {
  return { x: x - floor.width / 2, z: y - floor.depth / 2, yaw: -rotation * Math.PI / 180 };
}

export function toPlan({ x, z }, floor) {
  return { x: x + floor.width / 2, y: z + floor.depth / 2 };
}

export function stripY(zone) {
  return zone.doorEdge === 'north' ? zone.y : zone.y + zone.h - stripDepth;
}

export function envelope(object) {
  const { clearanceWidth, clearanceDepth } = catalog[object.catalogId];
  const sideways = object.rotation % 180 !== 0;
  const w = mm(sideways ? clearanceDepth : clearanceWidth) / 2;
  const h = mm(sideways ? clearanceWidth : clearanceDepth) / 2;
  const x = mm(object.x), y = mm(object.y);
  return { left: x - w, right: x + w, top: y - h, bottom: y + h };
}

const intersects = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

export function placementIssue(floor, objects, candidate) {
  const zone = floor.spaces.find(space => space.id === candidate.spaceId && isDeskZone(space));
  if (!zone) return 'Choose a dedicated or shared desk zone.';
  if (!Object.hasOwn(catalog, candidate.catalogId)) return 'Choose a workstation from the catalog.';
  if (!precision(candidate.x) || !precision(candidate.y)) return 'Enter finite coordinates to the nearest millimetre.';
  if (!rotations.includes(candidate.rotation)) return 'Choose 0°, 90°, 180° or 270°.';
  const box = envelope(candidate);
  if (box.left < mm(zone.x) || box.right > mm(zone.x + zone.w) ||
      box.top < mm(zone.y) || box.bottom > mm(zone.y + zone.h)) {
    return 'The clearance envelope extends outside ' + zone.name + '.';
  }
  const top = mm(stripY(zone));
  if (box.top < top + mm(stripDepth) && box.bottom > top) {
    return 'The clearance envelope enters the 1.20 m circulation strip in ' + zone.name + '.';
  }
  const conflict = objects.find(other => other.id !== candidate.id && intersects(box, envelope(other)));
  if (conflict) return 'The clearance envelope overlaps ' + conflict.id + '.';
  const count = 1 + objects.filter(other => other.id !== candidate.id && other.spaceId === zone.id).length;
  if (zone.w * zone.h < count * floor.workstationM2) {
    return zone.name + ' requires ' + floor.workstationM2 + ' m² of zone area per desk.';
  }
  return '';
}

export function validateObjects(floor, objects) {
  const ids = new Set();
  for (const object of objects) {
    if (typeof object.id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(object.id) || ids.has(object.id)) {
      throw new Error('Invalid or duplicate workstation ID.');
    }
    ids.add(object.id);
  }
  const checked = [];
  for (const object of objects) {
    // Check shape before using the object in another collision comparison.
    const issue = placementIssue(floor, checked, object);
    if (issue) throw new Error(object.id + ' · ' + issue);
    checked.push(object);
  }
}

export function applyCommand(floor, objects, command) {
  const { type, id, placement } = command;
  const current = objects.find(object => object.id === id);
  if (type === 'remove' && current) return objects.filter(object => object.id !== id);
  if (type !== 'place') throw new Error('Select a workstation to edit.');
  const candidate = {
    id, catalogId: current?.catalogId ?? placement.catalogId,
    spaceId: placement.spaceId, x: placement.x, y: placement.y, rotation: placement.rotation
  };
  if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(id)) throw new Error('Invalid workstation ID.');
  const issue = placementIssue(floor, objects, candidate);
  if (issue) throw new Error(issue);
  if (!current) return [...objects, candidate];
  if (sameTransform(candidate, current)) return objects;
  return objects.map(object => object.id === id ? candidate : object);
}

const samePosition = (a, b) => a.x === b.x && a.y === b.y && a.spaceId === b.spaceId;
const sameTransform = (a, b) => samePosition(a, b) && a.rotation === b.rotation;
export function changesFrom(base, objects) {
  const before = new Map(base.map(object => [object.id, object]));
  const after = new Set(objects.map(object => object.id));
  const changes = { added: [], removed: [], moved: [], rotated: [] };
  for (const object of objects) {
    const prior = before.get(object.id);
    if (!prior) changes.added.push(object);
    else {
      if (!samePosition(object, prior)) changes.moved.push(object);
      if (object.rotation !== prior.rotation) changes.rotated.push(object);
    }
  }
  changes.removed = base.filter(object => !after.has(object.id));
  return changes;
}

const historyLimit = 40;

export function advance(history, objects, selection) {
  if (history.present.objects === objects) return history;
  return { past: [...history.past, history.present].slice(-historyLimit), present: { objects, selection }, future: [] };
}

export function stepHistory(history, direction) {
  const { past, present, future } = history;
  if (direction === 'undo' && past.length) {
    return { past: past.slice(0, -1), present: past.at(-1), future: [present, ...future] };
  }
  if (direction === 'redo' && future.length) {
    return { past: [...past, present], present: future[0], future: future.slice(1) };
  }
  return history;
}

// Independent reference positions from the layout exchange contract.
export const referenceDesks = Object.freeze([[36.15, 7], [37.5, 7], [24, 8.5], [25.35, 8.5], [26.7, 8.5], [28.05, 8.5]]
  .map(([x, y]) => Object.freeze({ catalogId: 'generic-desk', spaceId: 'studio', x, y, rotation: 0 })));
