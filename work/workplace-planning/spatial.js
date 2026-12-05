// Canonical object records: metres from the top left, clockwise right angles.
export const legacyCatalog = Object.freeze({
  'generic-desk': Object.freeze({ label: 'Generic workstation', width: 1, depth: 0.6, clearanceWidth: 1.2, clearanceDepth: 1.4 })
});
export const catalogRevision = 'larkspur-furniture-r1';
export const catalog = Object.freeze({
  'generic-desk': Object.freeze({ ...legacyCatalog['generic-desk'], kind: 'workstation', height: .75 }),
  'meeting-table': Object.freeze({ label: 'Meeting table', kind: 'meeting',
    width: 2, depth: 1, height: .74, clearanceWidth: 2.6, clearanceDepth: 1.6 }),
  'meeting-chair': Object.freeze({ label: 'Meeting chair', kind: 'meeting',
    width: .55, depth: .55, height: .86, clearanceWidth: .75, clearanceDepth: .8 }),
  'storage-cabinet': Object.freeze({ label: 'Storage cabinet', kind: 'support',
    width: 1.2, depth: .5, height: 1.1, clearanceWidth: 1.4, clearanceDepth: .95 }),
});
export const rotations = Object.freeze([0, 90, 180, 270]);
export const stripDepth = 1.2;
export const isDeskZone = space => space.kind === 'shared' || space.kind === 'dedicated';
export const isWorkstation = object => object.catalogId === 'generic-desk';
export const allowsCatalog = (space, catalogId) => Object.hasOwn(catalog, catalogId) &&
  (catalogId === 'generic-desk' ? isDeskZone(space) : space.kind === catalog[catalogId].kind);
const mm = metres => Math.round(metres * 1000);
const precision = value => Number.isFinite(value) && Math.abs(value * 1000 - mm(value)) < 1e-8;
const validId = id => typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(id);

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
  if (!Object.hasOwn(catalog, candidate.catalogId)) return 'Choose an object from the furniture catalog.';
  const zone = floor.spaces.find(space => space.id === candidate.spaceId && allowsCatalog(space, candidate.catalogId));
  if (!zone) return isWorkstation(candidate) ? 'Choose a dedicated or shared desk zone.' :
    'Choose a ' + catalog[candidate.catalogId].kind + ' zone for this object.';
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
  if (floor.editablePartitionSolids?.some(solid => intersects(box, solid))) {
    return 'The clearance envelope intersects the editable partition.';
  }
  if (floor.editablePartitionApproaches?.some(approach => intersects(box, approach))) {
    return 'The clearance envelope enters the 1.20 m approach to the internal opening.';
  }
  const conflict = objects.find(other => other.id !== candidate.id && intersects(box, envelope(other)));
  if (conflict) return 'The clearance envelope overlaps ' + conflict.id + '.';
  if (isWorkstation(candidate)) {
    const count = 1 + objects.filter(other => other.id !== candidate.id && other.spaceId === zone.id && isWorkstation(other)).length;
    if (zone.w * zone.h < count * floor.workstationM2) {
      return zone.name + ' requires ' + floor.workstationM2 + ' m² of zone area per desk.';
    }
  }
  return '';
}

export function validateObjects(floor, objects) {
  const ids = new Set();
  for (const object of objects) {
    if (!validId(object.id) || ids.has(object.id)) {
      throw new Error('Invalid or duplicate ' + (isWorkstation(object) ? 'workstation' : 'object') + ' ID.');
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
  if (!validId(id)) throw new Error('Invalid object ID.');
  const issue = placementIssue(floor, objects, candidate);
  if (issue) throw new Error(issue);
  if (!current) return [...objects, candidate];
  if (sameTransform(candidate, current)) return objects;
  return objects.map(object => object.id === id ? candidate : object);
}

const samePosition = (a, b) => a.x === b.x && a.y === b.y && a.spaceId === b.spaceId;
const sameTransform = (a, b) => samePosition(a, b) && a.rotation === b.rotation;

export function groupPivot(members, mode) {
  if (!members.length) throw new Error('Select objects to edit.');
  const anchor = members.at(-1);
  if (mode === 'active') return { x: mm(anchor.x), y: mm(anchor.y) };
  if (mode !== 'bounds') throw new Error('Choose a group pivot.');
  const bounds = members.map(envelope);
  return {
    x: Math.round((Math.min(...bounds.map(box => box.left)) + Math.max(...bounds.map(box => box.right))) / 2),
    y: Math.round((Math.min(...bounds.map(box => box.top)) + Math.max(...bounds.map(box => box.bottom))) / 2)
  };
}

export function transformGroup(floor, objects, selection, command) {
  const indexed = new Map(objects.map(object => [object.id, object]));
  const members = selection.map(id => indexed.get(id));
  if (!members.length || members.some(item => !item) || new Set(selection).size !== members.length) {
    throw new Error('Select existing objects to edit as a group.');
  }
  const { type, dx, dy, angle, pivot, ids } = command;
  if (type === 'remove') return { objects: objects.filter(object => !selection.includes(object.id)), selection: [] };
  if (type === 'rotate' ? !rotations.includes(angle) :
      !['move', 'duplicate'].includes(type) || !Number.isSafeInteger(dx) || !Number.isSafeInteger(dy)) {
    throw new Error('Choose a right-angle turn or enter whole-millimetre group offsets.');
  }
  if (type === 'duplicate' && (!Array.isArray(ids) || ids.length !== members.length ||
    ids.some(id => !validId(id) || indexed.has(id)) || new Set(ids).size !== ids.length)) {
    throw new Error('Duplicate objects need new, distinct IDs.');
  }
  const origin = type === 'rotate' ? groupPivot(members, pivot) : null;
  const proposed = members.map((member, index) => {
    const x = mm(member.x), y = mm(member.y);
    if (!origin) return { ...member, id: type === 'duplicate' ? ids[index] : member.id, x: (x + dx) / 1000, y: (y + dy) / 1000 };
    const a = x - origin.x, b = y - origin.y;
    const [rotatedX, rotatedY] = [[a, b], [-b, a], [-a, -b], [b, -a]][angle / 90];
    return { ...member, x: (origin.x + rotatedX) / 1000, y: (origin.y + rotatedY) / 1000, rotation: (member.rotation + angle) % 360 };
  });
  if (type !== 'duplicate' && proposed.every((item, index) => sameTransform(item, members[index]))) return { objects, selection };
  const replacements = new Map(proposed.map(item => [item.id, item]));
  const next = type === 'duplicate' ? [...objects, ...proposed] : objects.map(item => replacements.get(item.id) ?? item);
  validateObjects(floor, next);
  return { objects: next, selection: proposed.map(item => item.id) };
}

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

export function advance(history, objects, selection, group, topology = history.present.topology) {
  if (history.present.objects === objects && history.present.topology === topology) return history;
  const present = group ? { objects, selection, group } : { objects, selection };
  if (topology !== undefined) present.topology = topology;
  return { past: [...history.past, history.present].slice(-historyLimit), present, future: [] };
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
