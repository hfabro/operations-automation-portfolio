import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fixture } from '../../work/workplace-planning/fixture.js';
import { evaluate, evaluateDraft } from '../../work/workplace-planning/model.js';
import { baselineTopology } from '../../work/workplace-planning/topology.js';
import { navigationGeometry, spawnWalkthrough, sweepMovement, validPosition, walkCommand }
  from '../../work/workplace-planning/walkthrough.js';
import { wallGeometry } from '../../work/workplace-planning/wall-geometry.js';

const analysis = evaluate(fixture, fixture.scenario);
const base = analysis.options.find(option => option.id === 'reconfigure');
const solid = { ...baselineTopology, divider: { xMm: 23500 } };
const open = { ...solid, divider: { ...solid.divider, opening: { startYMm: 22500, widthMm: 1000 } } };
const layout = (topology, objects = base.objects) => evaluateDraft(fixture, analysis, {
  id: 'walk-oracle', baseId: base.id, label: 'Walkthrough geometry test', history: { present: { topology, objects } }
});
const point = ([x, y]) => ({ x, y });
const sweep = (geometry, start, end) => sweepMovement(geometry, point(start), point(end));
const close = (value, expected) => assert.ok(Math.abs(value - expected) < 1e-5, value + ' expected ' + expected);

test('Shared wall rectangles preserve the two divider solids and the exact spine opening', () => {
  const proposal = layout(open);
  const walls = wallGeometry(proposal);
  assert.equal(walls.partition, proposal.architecture.partitionSolids);
  assert.deepEqual(walls.zones.get('meeting-a').runs, [
    { left: 17000, right: 20500, top: 15940, bottom: 16060 },
    { left: 21500, right: 23500, top: 15940, bottom: 16060 }
  ]);
  assert.equal(walls.zones.get('meeting-b').side, null);
  assert.equal(walls.perimeter[1].top, 29925);
  assert.throws(() => navigationGeometry(base), /committed Reconfigure/);
});

test('Independent passage, finished-face, tangency, merge and long-sweep vectors', () => {
  const g = navigationGeometry(layout(open));
  const walk = (a, b) => sweep(g, a, b);
  assert.deepEqual(walk([21000, 15000], [21000, 17500]), { position: { x: 21000, y: 17500 }, contact: null });
  close(walk([22000, 15000], [22000, 17500]).position.y, 15680);
  assert.equal(walk([22000, 23000], [25000, 23000]).contact, null);
  close(walk([22000, 22000], [25000, 22000]).position.x, 23180);
  close(sweep(navigationGeometry(layout(solid)), [22000, 23000], [25000, 23000]).position.x, 23180);
  assert.equal(sweep(navigationGeometry(layout({ ...solid, divider: null })), [22000, 23000], [25000, 23000]).contact, null);
  assert.ok(walk([22000, 22750], [25000, 22750]).contact);
  assert.equal(walk([22000, 22760], [25000, 22760]).contact, null);
  assert.equal(walk([23180, 22000], [22000, 22000]).contact, null);
  close(walk([23180, 22000], [24000, 22000]).position.x, 23180);
  close(walk([21000, 15000], [21000, 9000]).position.y, 14320);
  close(walk([22000, 22000], [41000, 22000]).position.x, 23180);
  assert.throws(() => walk([22000, 22000], [Infinity, 22000]), /Invalid walkthrough position/);
  assert.throws(() => walk([23450, 22000], [22000, 22000]), /Invalid walkthrough position/);
  assert.deepEqual(walk([22000, 22000], [22000, 22000]).position, { x: 22000, y: 22000 });
});

test('Both released 200 mm outer setbacks are admitted, while body width still blocks jambs', () => {
  const edge = { ...open, spineOpenings: [
    { id: 'spine-a', startXMm: 17200, widthMm: 900 },
    { id: 'spine-b', startXMm: 28900, widthMm: 900 }
  ] };
  const g = navigationGeometry(layout(edge));
  for (const x of [17650, 29350]) assert.equal(sweep(g, [x, 15000], [x, 17600]).contact, null);
  for (const x of [17300, 29700]) assert.ok(sweep(g, [x, 15000], [x, 17600]).contact);
  // The avatar can straddle a valid door but must remain inside the spine/room union.
  assert.ok(validPosition(g, { x: 17650, y: 16000 }));
  assert.equal(validPosition(g, { x: 15000, y: 16000 }), false);
});

test('S1 envelopes block swept motion, including rotation; approach reserves remain traversable', () => {
  const item = { id: 'sample-chair', catalogId: 'meeting-chair', spaceId: 'meeting-a', x: 22, y: 20.5, rotation: 0 };
  const g = navigationGeometry(layout(open, [...base.objects, item]));
  const hit = sweep(g, [22000, 18500], [22000, 23000]);
  assert.deepEqual(hit.contact, { kind: 'furniture', id: item.id });
  close(hit.position.y, 19840);
  const turned = navigationGeometry(layout(open, [...base.objects, { ...item, rotation: 90 }]));
  close(sweep(turned, [22000, 18500], [22000, 23000]).position.y, 19865);
  assert.equal(sweep(g, [22000, 23000], [25000, 23000]).contact, null);
});

test('Spawn and discrete controls stay valid without changing the floor or journals', () => {
  const proposal = layout(open);
  const initialObjects = proposal.objects;
  const g = navigationGeometry(proposal);
  const spawn = spawnWalkthrough(g);
  assert.deepEqual(spawn, { x: 21000, y: 15000, heading: 180, pitch: 0 });
  const step = walkCommand(g, spawn, 'forward').pose;
  assert.equal(step.y, 15250);
  assert.equal(walkCommand(g, spawn, 'turn-right').pose.heading, 195);
  let pose = step;
  for (let i = 0; i < 15; i++) {
    pose = walkCommand(g, pose, 'forward').pose;
    assert.ok(validPosition(g, pose));
  }
  assert.equal(walkCommand(g, { ...pose, pitch: 45 }, 'look-up').pose.pitch, 45);
  assert.deepEqual(walkCommand(g, pose, 'reset').pose, spawn);
  assert.equal(proposal.objects, initialObjects);
});
