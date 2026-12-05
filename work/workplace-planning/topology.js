import { fixture } from './fixture.js';
import { advance, envelope, stripDepth, validateObjects } from './spatial.js';

// Canonical editable geometry uses integer millimetres. Existing furniture and zone APIs use metres.
export const topologyRevision = 'larkspur-reconfigure-topology-r1';
const base = fixture.layouts.find(layout => layout.id === 'reconfigure');
const roomIds = Object.freeze(['meeting-a', 'meeting-b']);
const mergedId = 's2-meeting-ab';
export const openingIds = Object.freeze(['spine-a', 'spine-b']);
const band = Object.freeze({ left: 17000, right: 30000, top: 16000, bottom: 30000 });
const halfWallMm = 60;
const wallHeightMm = 2700;
const jambMm = 200;
const areaMm2 = box => (box.right - box.left) * (box.bottom - box.top);
const toMm = metres => Math.round(metres * 1000);
const roomSource = roomIds.map(id => base.spaces.find(space => space.id === id));
const inheritedSeats = 16;
const sharedAccess = Object.freeze([...roomSource[0].access]);

function requireGeometry(condition, message) {
  if (!condition) throw new Error(message);
}

function exactFields(record, fields) {
  return record && typeof record === 'object' && !Array.isArray(record) &&
    Object.keys(record).length === fields.length && fields.every(field => Object.hasOwn(record, field));
}

function wholeBetween(value, min, max) {
  return Number.isSafeInteger(value) && value >= min && value <= max;
}

function sameRecord(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function sourceOpening(space, index) {
  return { id: openingIds[index], startXMm: toMm(space.x + space.door.offset - space.door.width / 2),
    widthMm: toMm(space.door.width) };
}

requireGeometry(base.revision === 'reconfigure-r1' && base.snapshot === 'larkspur-2026-04-r1' &&
  base.campus === 'larkspur' && base.building === 'north' && base.floor === 'north-01' &&
  base.width === 40 && base.depth === 30 &&
  sameRecord(roomSource.map(({ x, y, w, h, doorEdge, kind, capacity, access }) =>
    [x, y, w, h, doorEdge, kind, capacity, access]), [
    [17, 16, 7, 14, 'north', 'meeting', 8, ['admin', 'engineering', 'services']],
    [24, 16, 6, 14, 'north', 'meeting', 8, ['admin', 'engineering', 'services']]
  ]) && sameRecord(roomSource.map(sourceOpening).map(door => [door.startXMm, door.widthMm]),
    [[20500, 1000], [26500, 1000]]), 'The released Reconfigure topology source changed.');

export const baselineTopology = Object.freeze({
  divider: Object.freeze({ xMm: toMm(roomSource[1].x) }),
  spineOpenings: Object.freeze(roomSource.map((space, index) => Object.freeze(sourceOpening(space, index))))
});

export const structuralProfile = Object.freeze({
  revision: topologyRevision, units: 'mm', band, wallThicknessMm: 120, wallHeightMm,
  dividerRangeXMm: Object.freeze([20000, 27000]), spineOpeningSlots: openingIds,
  openingWidthRangeMm: Object.freeze([900, 1200]), openingSetbackMm: jambMm,
  baseline: baselineTopology
});
function roomBounds(divider) {
  if (!divider) return [{ ...band, id: mergedId }];
  return [{ ...band, right: divider.xMm, id: roomIds[0] }, { ...band, left: divider.xMm, id: roomIds[1] }];
}

export function normalizeTopology(input) {
  requireGeometry(exactFields(input, ['divider', 'spineOpenings']), 'Unexpected topology fields.');
  const { divider, spineOpenings } = input;
  const hasOpening = divider != null && Object.hasOwn(divider, 'opening');
  requireGeometry(divider === null || (exactFields(divider, hasOpening ? ['xMm', 'opening'] : ['xMm']) &&
    wholeBetween(divider.xMm, 20000, 27000)), 'Set the divider to a whole millimetre from 20000 to 27000.');
  const opening = hasOpening ? divider.opening : undefined;
  if (hasOpening) {
    requireGeometry(exactFields(opening, ['startYMm', 'widthMm']) &&
      wholeBetween(opening.widthMm, 900, 1200), 'Set the internal opening width to a whole millimetre from 900 to 1200.');
    requireGeometry(wholeBetween(opening.startYMm, band.top + jambMm, band.bottom - jambMm - opening.widthMm),
      'The internal opening needs a whole-millimetre position and a 200 mm setback at each divider end.');
  }
  requireGeometry(Array.isArray(spineOpenings) && spineOpenings.length >= 1 && spineOpenings.length <= 2,
    'Supply one or two spine openings.');
  const seen = new Set();
  const bounds = roomBounds(divider);
  const covered = new Set();
  const doors = Array.from(spineOpenings, door => {
    requireGeometry(exactFields(door, ['id', 'startXMm', 'widthMm']) && openingIds.includes(door.id) && !seen.has(door.id),
      'Use each admitted opening slot at most once.');
    seen.add(door.id);
    const { id, startXMm, widthMm } = door;
    requireGeometry(wholeBetween(startXMm, band.left, band.right) && wholeBetween(widthMm, 900, 1200),
      'Set absolute door start and width in whole millimetres. Width must be 900 to 1200 mm.');
    const end = startXMm + widthMm;
    const room = bounds.find(({ left, right }) =>
      startXMm >= left + jambMm + (divider && left === divider.xMm ? halfWallMm : 0) &&
      end <= right - jambMm - (divider && right === divider.xMm ? halfWallMm : 0));
    requireGeometry(room, id + ' must fit one room with a 200 mm setback from the endpoint or finished divider face.');
    covered.add(room.id);
    return Object.freeze({ id, startXMm, widthMm });
  });
  doors.sort((a, b) => a.startXMm - b.startXMm);
  requireGeometry(doors.length === 1 || doors[0].startXMm + doors[0].widthMm <= doors[1].startXMm,
    'Spine openings must not overlap.');
  requireGeometry(covered.size === bounds.length, 'Each active meeting room needs a spine opening.');
  doors.sort((a, b) => openingIds.indexOf(a.id) - openingIds.indexOf(b.id));
  const normalizedDivider = divider && Object.freeze({ xMm: divider.xMm, ...(opening &&
    { opening: Object.freeze({ startYMm: opening.startYMm, widthMm: opening.widthMm }) }) });
  return Object.freeze({ divider: normalizedDivider, spineOpenings: Object.freeze(doors) });
}

export function deriveTopology(input) {
  const topology = normalizeTopology(input);
  const x = topology.divider?.xMm;
  const opening = topology.divider?.opening;
  const left = x - halfWallMm;
  const right = x + halfWallMm;
  const internalOpening = opening && {
    id: 'divider-opening', left, right, top: opening.startYMm, bottom: opening.startYMm + opening.widthMm
  };
  const wall = (top, bottom) => ({ left, right, top, bottom, heightMm: wallHeightMm });
  const partitionSolids = x === undefined ? [] : internalOpening
    ? [wall(band.top, internalOpening.top), wall(internalOpening.bottom, band.bottom)]
    : [wall(band.top, band.bottom)];
  const approachMm = toMm(stripDepth);
  const partitionApproaches = internalOpening ? [
    { left: left - approachMm, right: left, top: internalOpening.top, bottom: internalOpening.bottom },
    { left: right, right: right + approachMm, top: internalOpening.top, bottom: internalOpening.bottom }
  ] : [];
  const partitionMm2 = partitionSolids.reduce((area, solid) => area + areaMm2(solid), 0);
  const rooms = roomBounds(topology.divider).map(bounds => {
    const openings = topology.spineOpenings.filter(door => door.startXMm >= bounds.left &&
      door.startXMm + door.widthMm <= bounds.right);
    return { ...bounds, openings, access: sharedAccess, origins: bounds.id === mergedId ? roomIds : [bounds.id],
      grossMm2: areaMm2(bounds), partitionMm2: partitionMm2 / 2,
      areaAfterPartitionMm2: areaMm2(bounds) - partitionMm2 / 2 };
  });
  const edges = rooms.flatMap(room => room.openings.map(opening => ({
    openingId: opening.id, from: 'spine', to: room.id
  })));
  if (internalOpening) edges.push({ openingId: internalOpening.id, from: roomIds[0], to: roomIds[1] });
  return { topology, rooms, partitionSolids, internalOpening, partitionApproaches, edges, partitionMm2,
    shellMm2: toMm(base.width) * toMm(base.depth), bandMm2: areaMm2(band),
    areaAfterPartitionMm2: areaMm2(band) - partitionMm2 };
}

function requireFloor(floor) {
  const named = id => floor.spaces.find(space => space.id === id);
  requireGeometry(floor.id === base.id && floor.revision === base.revision &&
    floor.width === base.width && floor.depth === base.depth &&
    roomSource.every(room => {
      const found = named(room.id);
      return found && ['x', 'y', 'w', 'h', 'kind', 'capacity', 'doorEdge'].every(field => found[field] === room[field]) &&
        sameRecord(found.access, room.access) && sameRecord(found.door, room.door);
    }), 'Architectural editing requires the released Reconfigure layout.');
}

function projectedFloor(floor, geometry) {
  const meetingSpaces = geometry.rooms.map(room => {
    const original = floor.spaces.find(space => space.id === room.origins[0]);
    const primary = room.openings[0];
    return { ...original, id: room.id, name: room.id === mergedId ? 'Combined meeting room' : original.name,
      x: room.left / 1000, y: room.top / 1000, w: (room.right - room.left) / 1000,
      h: (room.bottom - room.top) / 1000, area: room.grossMm2 / 1e6, capacity: 0,
      door: { offset: (primary.startXMm + primary.widthMm / 2 - room.left) / 1000, width: primary.widthMm / 1000 } };
  });
  const spaces = floor.spaces.flatMap(space => space.id === roomIds[0] ? meetingSpaces :
    space.id === roomIds[1] ? [] : [space]);
  return { ...floor, spaces, editablePartitionSolids: geometry.partitionSolids,
    editablePartitionApproaches: geometry.partitionApproaches };
}

export function reconcileTopology(floor, input, objects) {
  requireFloor(floor);
  const geometry = deriveTopology(input);
  const projected = projectedFloor(floor, geometry);
  validateObjects(projected, objects);
  const counts = new Map(geometry.rooms.map(room => [room.id, 0]));
  for (const object of objects) {
    if (object.catalogId === 'meeting-chair' && counts.has(object.spaceId)) {
      counts.set(object.spaceId, counts.get(object.spaceId) + 1);
    }
  }
  const meetingSeats = [...counts.values()].reduce((total, chairs) => total + chairs, 0);
  return { ...geometry, floor: { ...projected, objects, spaces: projected.spaces.map(space =>
    counts.has(space.id) ? { ...space, capacity: counts.get(space.id) } : space) }, meetingSeats, inheritedSeats };
}

// Produce one final-state preview. Callers confirm its explicit room mappings before changing draft history.
export function stageTopology(floor, present, input) {
  requireFloor(floor);
  const before = present.topology == null ? null : reconcileTopology(floor, present.topology, present.objects);
  if (!before) validateObjects(floor, present.objects);
  const next = deriveTopology(input);
  const priorRooms = new Set(before ? before.rooms.map(room => room.id) : roomIds);
  const reassignments = [];
  const objects = present.objects.map(object => {
    if (!priorRooms.has(object.spaceId)) return object;
    const box = envelope(object);
    const target = next.rooms.find(room => box.left >= room.left && box.right <= room.right);
    requireGeometry(target, object.id + ' · Its clearance crosses both proposed rooms. Move it or adjust the divider first.');
    if (target.id === object.spaceId) return object;
    reassignments.push({ id: object.id, from: object.spaceId, to: target.id });
    return { ...object, spaceId: target.id };
  });
  const changed = !before || !sameRecord(before.topology, next.topology);
  const result = reconcileTopology(floor, next.topology, reassignments.length ? objects : present.objects);
  return { changed, before, after: result, reassignments,
    present: changed ? { ...present, topology: result.topology, objects: result.floor.objects } : present };
}

export function previewArchitecture(floor, history, demand, proposal) {
  return { ...stageTopology(floor, history.present, proposal), source: history, demand };
}

export function confirmArchitecture(floor, history, demand, preview) {
  requireGeometry(history === preview.source && demand === preview.demand,
    'This architecture preview is stale. Review the current design and demand again.');
  const { changed, present } = stageTopology(floor, history.present, preview.after.topology);
  return changed ? advance(history, present.objects, present.selection, present.group, present.topology) : history;
}
