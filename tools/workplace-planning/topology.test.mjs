import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fixture } from '../../work/workplace-planning/fixture.js';
import { evaluate } from '../../work/workplace-planning/model.js';
import { baselineTopology, deriveTopology, normalizeTopology, reconcileTopology, stageTopology }
  from '../../work/workplace-planning/topology.js';

const analysis = evaluate(fixture, fixture.scenario);
const floor = analysis.options.find(option => option.id === 'reconfigure');
const moved = { ...baselineTopology, divider: { xMm: 23500 } };
const merged = { ...baselineTopology, divider: null };
const shape = (proposal, openings) => ({ ...proposal, spineOpenings: openings });
const door = (id, startXMm, widthMm = 1000) => ({ id, startXMm, widthMm });
const chair = (id, x, y, spaceId = 'meeting-a') =>
  ({ id, catalogId: 'meeting-chair', spaceId, x, y, rotation: 0 });

test('Independent square millimetre oracles reconcile baseline, solid move, merge and split', () => {
  for (const [input, gross, clear, partition, band] of [
    [baselineTopology, [98000000, 84000000], [97160000, 83160000], 1680000, 180320000],
    [moved, [91000000, 91000000], [90160000, 90160000], 1680000, 180320000],
    [merged, [182000000], [182000000], 0, 182000000],
  ]) {
    const result = deriveTopology(input);
    assert.deepEqual(result.rooms.map(room => room.grossMm2), gross);
    assert.deepEqual(result.rooms.map(room => room.areaAfterPartitionMm2), clear);
    assert.deepEqual([result.partitionMm2, result.areaAfterPartitionMm2, result.bandMm2, result.shellMm2],
      [partition, band, 182000000, 1200000000]);
    assert.deepEqual(result.edges.map(edge => [edge.openingId, edge.from, edge.to]), [
      ['spine-a', 'spine', input.divider ? 'meeting-a' : 's2-meeting-ab'],
      ['spine-b', 'spine', input.divider ? 'meeting-b' : 's2-meeting-ab'],
    ]);
  }
  assert.deepEqual(deriveTopology(moved).partitionSolids,
    [{ left: 23440, right: 23560, top: 16000, bottom: 30000, heightMm: 2700 }]);
  const original = { objects: floor.objects, selection: '', group: [] };
  const gone = stageTopology(floor, original, merged);
  const restored = stageTopology(floor, gone.present, moved);
  assert.deepEqual(restored.after.rooms.map(room => room.grossMm2), [91000000, 91000000]);
  assert.equal(restored.present.objects, original.objects);
  assert.equal(stageTopology(floor, restored.present, moved).present, restored.present);
});

test('Door slots, width, endpoint setback, finished divider faces and one per room are enforced', () => {
  const a = door('spine-a', 17200, 900);
  const b = door('spine-b', 28200, 1200);
  assert.deepEqual(normalizeTopology(shape(moved, [b, a])).spineOpenings, [a, b]);
  assert.throws(() => normalizeTopology(shape(moved, [{ ...a, startXMm: 17199 }, b])), /setback/);
  assert.throws(() => normalizeTopology(shape(moved, [door('spine-a', 22241), b])), /setback/);
  assert.doesNotThrow(() => normalizeTopology(shape(moved, [door('spine-a', 22240), b])));
  assert.throws(() => normalizeTopology(shape(moved, [door('spine-a', 23000), b])), /fit one room/);
  assert.throws(() => normalizeTopology(shape(moved, [a])), /active meeting room/);
  assert.throws(() => normalizeTopology(shape(moved, [a, door('spine-b', 19400)])), /active meeting room/);
  assert.throws(() => normalizeTopology(shape(merged, [a, door('spine-b', 17900)])), /not overlap/);
  assert.throws(() => normalizeTopology(shape(merged, [a, { ...b, id: a.id }])), /slot/);
  for (const width of [899, 1201, 900.5]) {
    assert.throws(() => normalizeTopology(shape(merged, [{ ...a, widthMm: width }])), /whole millimetres/);
  }
  assert.equal(deriveTopology(shape(merged, [a])).edges.length, 1);
  for (const xMm of [19999, 27001, 23500.1]) {
    assert.throws(() => normalizeTopology({ ...merged, divider: { xMm } }), /whole millimetre/);
  }
  assert.throws(() => normalizeTopology({ ...moved, rooms: [] }), /Unexpected/);
  assert.throws(() => normalizeTopology({ ...moved, divider: { xMm: 23500, heightMm: 3000 } }), /divider/);
});

test('Final-state preview reports reassignments and preserves working references on rejection', () => {
  const meetingChair = chair('chair-a', 22, 23);
  const table = { ...chair('table-a', 26, 25, 'meeting-b'), catalogId: 'meeting-table' };
  const objects = [...floor.objects, meetingChair, table];
  const present = { objects, selection: 'chair-a', group: ['chair-a'] };
  const preview = stageTopology(floor, present, merged);
  assert.deepEqual(preview.reassignments, [
    { id: 'chair-a', from: 'meeting-a', to: 's2-meeting-ab' },
    { id: 'table-a', from: 'meeting-b', to: 's2-meeting-ab' },
  ]);
  assert.deepEqual(preview.present.objects.at(-2), { ...meetingChair, spaceId: 's2-meeting-ab' });
  assert.equal(preview.present.selection, 'chair-a');
  assert.equal(present.objects.at(-2), meetingChair);
  assert.deepEqual(stageTopology(floor, preview.present, moved).present.objects, objects);
  const crossing = { ...present, objects: [...objects, chair('chair-cross', 23.5, 22)] };
  assert.throws(() => stageTopology(floor, crossing, moved), /chair-cross.*crosses both/);
  const touchesSolid = { ...present, objects: [...objects, chair('chair-near', 23.1, 22)] };
  assert.throws(() => stageTopology(floor, touchesSolid, moved), /chair-near.*intersects the editable partition/);
  assert.throws(() => reconcileTopology(floor, moved, [...objects, chair('chair-blocked', 21, 17.5)]),
    /chair-blocked.*circulation strip/);
  assert.throws(() => reconcileTopology(floor, merged, objects), /chair-a.*meeting zone/);
  assert.equal(present.objects, objects);
});

test('Room edits invalidate inherited evidence and preserve desk pools, support and source references', () => {
  const result = reconcileTopology(floor, moved, [...floor.objects, chair('chair-a', 21, 23)]);
  assert.equal(result.meetingSeats, 1);
  assert.equal(result.inheritedSeats, 16);
  assert.deepEqual(result.floor.spaces.filter(space => space.kind === 'meeting').map(space => space.capacity), [1, 0]);
  assert.equal(reconcileTopology(floor, baselineTopology, floor.objects).meetingSeats, 0);
  assert.equal(result.floor.spaces.filter(space => space.kind !== 'meeting').reduce((area, space) => area + space.area, 0), 1018);
  assert.equal(result.floor.spaces.find(space => space.id === 'support'), floor.spaces.find(space => space.id === 'support'));
  assert.deepEqual([floor.dedicated, floor.shared, floor.total, floor.sharedGap], [52, 84, 136, 5]);
  assert.deepEqual([analysis.observation.occupiedHours, analysis.observation.availableHours], [275, 360]);
  assert.deepEqual(floor.spaces.filter(space => space.kind === 'meeting').map(space => space.capacity), [8, 8]);
  const ineligible = analysis.options.find(option => option.id === 'relocate');
  assert.throws(() => reconcileTopology(ineligible, moved, ineligible.objects), /released Reconfigure/);
});
