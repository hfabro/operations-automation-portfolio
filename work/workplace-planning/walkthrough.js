import { envelope } from './spatial.js';
import { structuralProfile } from './topology.js';
import { wallGeometry } from './wall-geometry.js';

export const avatarHalfMm = 260;
export const eyeHeightM = 1.65;
const limit = 1000000;
const contactBufferMm = 1e-7;
const moveMm = 250;
const turnDegrees = 15;
const validPoint = point => point && [point.x, point.y].every(value => Number.isFinite(value) && Math.abs(value) < limit);
const inside = (p, rect) => p.x > rect.left && p.x < rect.right && p.y > rect.top && p.y < rect.bottom;
const touches = (a, b) => a.left <= b.right && a.right >= b.left && a.top <= b.bottom && a.bottom >= b.top;
const inflate = ({ left, right, top, bottom, ...record }) => ({
  left: left - avatarHalfMm, right: right + avatarHalfMm,
  top: top - avatarHalfMm, bottom: bottom + avatarHalfMm, ...record
});

export function canWalk(layout) {
  return layout?.base?.id === 'reconfigure' && !!layout.architecture && !!layout.topology;
}

export function navigationGeometry(layout) {
  if (!canWalk(layout)) throw new Error('Choose a committed Reconfigure architectural alternative.');
  const source = layout.spaces.find(zone => zone.id === 'spine');
  const spine = { left: source.x * 1000, right: (source.x + source.w) * 1000,
    top: source.y * 1000, bottom: (source.y + source.h) * 1000 };
  const { band } = structuralProfile;
  const scope = [spine, band];
  const walls = wallGeometry(layout);
  const wallBoxes = [...walls.perimeter, ...walls.partition, ...[...walls.zones.values()]
    .flatMap(zone => zone.side ? [zone.side, ...zone.runs] : zone.runs)];
  const blockers = [];
  const add = (kind, id, box) => blockers.push(inflate({ ...box, kind, id }));
  wallBoxes.forEach((box, index) => {
    if (scope.some(region => touches(box, region))) add('wall', 'wall-' + index, box);
  });
  for (const item of layout.objects) {
    const box = envelope(item);
    if (scope.some(region => touches(box, region))) add('furniture', item.id, box);
  }
  // Complement of the spine + meeting-band union. Real wall faces can extend into the union.
  const offLimits = [
    { left: -limit, right: limit, top: -limit, bottom: spine.top },
    { left: -limit, right: spine.left, top: spine.top, bottom: spine.bottom },
    { left: spine.right, right: limit, top: spine.top, bottom: spine.bottom },
    { left: -limit, right: band.left, top: spine.bottom, bottom: band.bottom },
    { left: band.right, right: limit, top: spine.bottom, bottom: band.bottom },
    { left: -limit, right: limit, top: band.bottom, bottom: limit }
  ];
  offLimits.forEach((box, index) => add('scope', 'scope-' + index, box));
  const rooms = layout.architecture.rooms.map(room => ({
    ...room, name: layout.spaces.find(space => space.id === room.id).name
  }));
  return { scope, rooms, blockers };
}

// Intersect the segment with the open interior of an already expanded rectangle.
// A tangent or a movement away from a boundary stays valid.
function entryTime(start, delta, box) {
  let enter = 0, leave = 1;
  for (const [origin, speed, min, max] of [
    [start.x, delta.x, box.left, box.right], [start.y, delta.y, box.top, box.bottom]
  ]) {
    if (speed === 0) {
      if (origin <= min || origin >= max) return null;
    } else {
      const a = (min - origin) / speed, b = (max - origin) / speed;
      enter = Math.max(enter, Math.min(a, b));
      leave = Math.min(leave, Math.max(a, b));
    }
    if (enter >= leave) return null;
  }
  return enter;
}

export function validPosition(geometry, position) {
  return validPoint(position) && !geometry.blockers.some(box => inside(position, box));
}

export function sweepMovement(geometry, from, toward) {
  if (!validPosition(geometry, from) || !validPoint(toward)) throw new Error('Invalid walkthrough position.');
  const delta = { x: toward.x - from.x, y: toward.y - from.y };
  const distance = Math.hypot(delta.x, delta.y);
  if (!distance) return { position: { x: from.x, y: from.y }, contact: null };

  let first = 1, contact = null;
  for (const box of geometry.blockers) {
    const time = entryTime(from, delta, box);
    if (time === null || time >= first) continue;
    first = time;
    contact = { kind: box.kind, id: box.id };
  }
  const fraction = contact ? Math.max(0, first - contactBufferMm / distance) : 1;
  const position = { x: from.x + delta.x * fraction, y: from.y + delta.y * fraction };
  // If floating-point error would place the center inside any blocker, keep the valid starting pose.
  return validPosition(geometry, position) ? { position, contact } : {
    position: { x: from.x, y: from.y }, contact
  };
}

export function spawnWalkthrough(geometry) {
  const [spine] = geometry.scope;
  const y = (spine.top + spine.bottom) / 2;
  const candidates = [21000, ...geometry.rooms.flatMap(room => room.openings
    .map(door => door.startXMm + door.widthMm / 2)), (spine.left + spine.right) / 2, spine.left + 1000, spine.right - 1000];
  for (const x of candidates) {
    const pose = { x, y, heading: 180, pitch: 0 };
    if (validPosition(geometry, pose)) return pose;
  }
  return null;
}

const relative = Object.freeze({ forward: [1, 0], back: [-1, 0], left: [0, -1], right: [0, 1] });
const turn = Object.freeze({ 'turn-left': -turnDegrees, 'turn-right': turnDegrees });

export function walkCommand(geometry, pose, command) {
  if (!validPosition(geometry, pose) || !Number.isFinite(pose.heading) || !Number.isFinite(pose.pitch)) {
    throw new Error('Invalid walkthrough pose.');
  }
  if (command === 'reset') return { pose: spawnWalkthrough(geometry) ?? pose, contact: null };
  if (Object.hasOwn(turn, command)) {
    return { pose: { ...pose, heading: (pose.heading + turn[command] + 360) % 360 }, contact: null };
  }
  if (command === 'look-up' || command === 'look-down') {
    const pitch = pose.pitch + (command === 'look-up' ? turnDegrees : -turnDegrees);
    return { pose: { ...pose, pitch: Math.min(45, Math.max(-45, pitch)) }, contact: null };
  }
  if (!Object.hasOwn(relative, command)) throw new Error('Unknown walkthrough command.');
  const [forward, side] = relative[command];
  const theta = pose.heading * Math.PI / 180;
  // Cardinal angles should remain axis-aligned at exact collision boundaries.
  const sin = Math.round(Math.sin(theta) * 1e12) / 1e12;
  const cos = Math.round(Math.cos(theta) * 1e12) / 1e12;
  const { position, contact } = sweepMovement(geometry, pose, {
    x: pose.x + moveMm * (forward * sin + side * cos),
    y: pose.y + moveMm * (-forward * cos + side * sin)
  });
  return { pose: { ...pose, ...position }, contact };
}

export function walkLocation(geometry, pose) {
  return geometry.rooms.find(room => pose.x >= room.left && pose.x <= room.right &&
    pose.y > room.top && pose.y <= room.bottom)?.name ?? 'Main circulation spine';
}
