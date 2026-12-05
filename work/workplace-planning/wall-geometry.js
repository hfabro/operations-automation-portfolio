// The scene and walkthrough consume the same ground-plane wall footprints, in millimetres.
const mm = value => Math.round(value * 1000);
const interiorHalfMm = 60;
const shellHalfMm = 75;
const horizontal = (start, end, y, half = interiorHalfMm) =>
  ({ left: start, right: end, top: y - half, bottom: y + half });
const vertical = (start, end, x, half = interiorHalfMm) =>
  ({ left: x - half, right: x + half, top: start, bottom: end });

function runs(zone, room, edge) {
  const left = room?.left ?? mm(zone.x);
  const right = room?.right ?? mm(zone.x + zone.w);
  const slots = room ? room.openings.map(({ startXMm, widthMm }) => [startXMm, startXMm + widthMm]) :
    zone.door ? [[mm(zone.x + zone.door.offset - zone.door.width / 2),
      mm(zone.x + zone.door.offset + zone.door.width / 2)]] : [];
  let cursor = left;
  const walls = [];
  for (const [start, end] of slots.sort((a, b) => a[0] - b[0])) {
    if (start > cursor) walls.push(horizontal(cursor, start, edge));
    cursor = end;
  }
  if (cursor < right) walls.push(horizontal(cursor, right, edge));
  return walls;
}

export function wallGeometry(layout) {
  const width = mm(layout.width), depth = mm(layout.depth);
  const rooms = new Map(layout.architecture?.rooms.map(room => [room.id, room]));
  const perimeter = [
    horizontal(0, width, 0, shellHalfMm), horizontal(0, width, depth, shellHalfMm),
    vertical(0, depth, 0, shellHalfMm), vertical(0, depth, width, shellHalfMm)
  ];
  const zones = new Map();
  for (const zone of layout.spaces) {
    if (zone.kind === 'circulation') continue;
    const room = rooms.get(zone.id);
    const side = zone.x > 0 && (!room || room.left !== layout.topology.divider?.xMm)
      ? vertical(mm(zone.y), mm(zone.y + zone.h), mm(zone.x)) : null;
    const edge = room?.top ?? mm(zone.doorEdge === 'north' ? zone.y : zone.y + zone.h);
    zones.set(zone.id, { side, edge, runs: runs(zone, room, edge) });
  }
  return { perimeter, partition: layout.architecture?.partitionSolids ?? [], zones };
}
