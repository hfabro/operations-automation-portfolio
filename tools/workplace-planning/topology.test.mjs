import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fixture } from '../../work/workplace-planning/fixture.js';
import { evaluate, evaluateDraft } from '../../work/workplace-planning/model.js';
import { advance, placementIssue, stepHistory, transformGroup } from '../../work/workplace-planning/spatial.js';
import { baselineTopology, confirmArchitecture, previewArchitecture, deriveTopology, normalizeTopology, reconcileTopology, stageTopology }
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

test('Internal opening removes solid footprint and reserves both approaches', () => {
  const open = { ...moved, divider: { xMm: 23500, opening: { startYMm: 22500, widthMm: 1000 } } };
  const geometry = deriveTopology(open);
  assert.deepEqual(geometry.partitionSolids, [
    { left: 23440, right: 23560, top: 16000, bottom: 22500, heightMm: 2700 },
    { left: 23440, right: 23560, top: 23500, bottom: 30000, heightMm: 2700 },
  ]);
  assert.deepEqual(geometry.rooms.map(room => room.areaAfterPartitionMm2), [90220000, 90220000]);
  assert.deepEqual([geometry.partitionMm2, geometry.areaAfterPartitionMm2, geometry.shellMm2],
    [1560000, 180440000, 1200000000]);
  assert.deepEqual(geometry.partitionApproaches, [
    { left: 22240, right: 23440, top: 22500, bottom: 23500 },
    { left: 23560, right: 24760, top: 22500, bottom: 23500 },
  ]);
  assert.deepEqual(geometry.edges.at(-1), { openingId: 'divider-opening', from: 'meeting-a', to: 'meeting-b' });
  assert.equal(geometry.edges.length, 3);
  assert.throws(() => normalizeTopology(shape(open, [open.spineOpenings[0]])), /each active meeting room/i);
  for (const [startYMm, widthMm] of [[16199, 900], [28901, 900], [16200.5, 900], [22500, 899], [22500, 1201]]) {
    assert.throws(() => normalizeTopology({ ...open, divider: { xMm: 23500, opening: { startYMm, widthMm } } }),
      /whole millimetre|whole-millimetre|setback/);
  }
  for (const [startYMm, widthMm] of [[16200, 900], [28600, 1200]]) {
    assert.doesNotThrow(() => normalizeTopology({ ...open, divider: { xMm: 23500, opening: { startYMm, widthMm } } }));
  }
  assert.throws(() => normalizeTopology({ ...merged, opening: open.divider.opening }), /Unexpected/);
  assert.throws(() => normalizeTopology({ ...open, divider: { xMm: 23500, opening: null } }), /opening width/);
  for (const item of [chair('left', 22.5, 23), chair('right', 24.5, 23, 'meeting-b')]) {
    assert.throws(() => stageTopology(floor, { topology: moved, objects: [...floor.objects, item] }, open),
      /approach to the internal opening/);
  }
  for (const item of [chair('left-edge', 21.865, 23), chair('right-edge', 25.135, 23, 'meeting-b')]) {
    assert.doesNotThrow(() => reconcileTopology(floor, open, [...floor.objects, item]));
  }
  const activeDraft = evaluateDraft(fixture, analysis, { id: 'opening-test', baseId: floor.id, label: 'Opening',
    history: { present: { topology: open, objects: floor.objects } } });
  assert.match(placementIssue(activeDraft, floor.objects, chair('new-chair', 22.5, 23)), /approach to the internal opening/);
  const removed = stageTopology(floor, { topology: open, objects: floor.objects }, merged);
  assert.equal(removed.after.internalOpening, undefined);
  assert.deepEqual(removed.after.partitionApproaches, []);
});

test('Internal opening survives canonical v3 exchange and changes the geometry fingerprint', async () => {
  const { createArchitecturalLayoutDocument: create, readArchitecturalLayoutDocument: read, serializeLayout } =
    await import('../../work/workplace-planning/exchange.js');
  const inputs = [floor.id, floor.objects, fixture.scenario, { title: 'Internal opening concept' }];
  const old = await create(...inputs, moved);
  const open = { ...moved, divider: { xMm: 23500, opening: { widthMm: 1000, startYMm: 22500 } } };
  const next = await create(...inputs, open, old);
  const parsed = await read(serializeLayout(next), hash => hash === old.fingerprint ? old : undefined);
  assert.equal(parsed.ancestry, 'verified');
  assert.equal(next.baseFingerprint, old.baseFingerprint);
  assert.notEqual(next.fingerprint, old.fingerprint);
  assert.deepEqual(parsed.document.topology, open);
  assert.equal(serializeLayout(parsed.document), serializeLayout(next));
  const changed = structuredClone(next);
  changed.topology.divider.opening.startYMm++;
  await assert.rejects(() => read(JSON.stringify(changed)), /Content differs/);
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

test('Confirmed architecture is one bounded history entry and stale previews cannot commit', () => {
  const objects = [...floor.objects, chair('chair-a', 22, 23)];
  const initial = { past: [], present: { objects, selection: 'chair-a', group: ['chair-a'] }, future: [] };
  const preview = previewArchitecture(floor, initial, analysis.demand, baselineTopology);
  assert.equal(initial.past.length, 0);
  assert.equal(initial.present.topology, undefined);
  assert.throws(() => confirmArchitecture(floor, initial, { ...analysis.demand }, preview), /stale/);
  const furniture = advance(initial, objects.slice(0, -1), '', []);
  assert.throws(() => confirmArchitecture(floor, furniture, analysis.demand, preview), /stale/);
  assert.throws(() => confirmArchitecture(floor, stepHistory(furniture, 'undo'), analysis.demand, preview), /stale/);
  const active = confirmArchitecture(floor, initial, analysis.demand, preview);
  assert.equal(active.present.objects, objects);
  assert.equal(active.past.length, 1);
  assert.equal(stepHistory(active, 'undo').present, initial.present);
  assert.equal(stepHistory(stepHistory(active, 'undo'), 'redo').present, active.present);
  const request = proposal => previewArchitecture(floor, active, analysis.demand, proposal);
  assert.equal(confirmArchitecture(floor, active, analysis.demand, request(baselineTopology)), active);
  const merge = confirmArchitecture(floor, active, analysis.demand, request(merged));
  assert.equal(merge.present.objects.at(-1).spaceId, 's2-meeting-ab');
  assert.deepEqual(merge.present.group, ['chair-a']);
  assert.equal(stepHistory(merge, 'undo').present, active.present);
  assert.throws(() => confirmArchitecture(floor, merge, analysis.demand, request(moved)), /stale/);
  const removed = advance(merge, floor.objects, '', []);
  assert.equal(removed.present.topology, merge.present.topology);

  let bounded = active;
  for (let step = 0; step < 45; step++) {
    const proposal = step % 2 ? baselineTopology : moved;
    bounded = confirmArchitecture(floor, bounded, analysis.demand,
      previewArchitecture(floor, bounded, analysis.demand, proposal));
  }
  assert.equal(bounded.past.length, 40);
});

test('The real draft evaluator applies conceptual count gates, no price and fixed desk demand', () => {
  const draft = (topology, objects) => evaluateDraft(fixture, analysis, {
    id: 'draft-1', baseId: floor.id, label: 'Topology test', history: { present: { topology, objects } }
  });
  const initial = draft(baselineTopology, floor.objects);
  const gate = (layout, id) => layout.gates.find(entry => entry.id === id).status;
  assert.deepEqual([initial.total, initial.dedicated, initial.shared, initial.sharedGap, initial.financial],
    [136, 52, 84, 5, null]);
  assert.deepEqual([gate(initial, 'meeting'), initial.architecture.inheritedSeats, initial.architecture.meetingSeats],
    ['FAIL', 16, 0]);
  assert.deepEqual(['electrical', 'structure', 'hvac', 'accessibility', 'egress', 'fire'].map(id => gate(initial, id)),
    Array(6).fill('UNKNOWN'));

  const meetingChairs = Array.from({ length: 16 }, (_, i) => chair('chair-' + i,
    (i < 8 ? 19 : 25) + i % 2, 20 + Math.floor(i % 8 / 2), i < 8 ? 'meeting-a' : 'meeting-b'));
  const filled = draft(moved, [...floor.objects, ...meetingChairs]);
  assert.deepEqual([filled.architecture.meetingSeats, gate(filled, 'meeting')], [16, 'PASS']);
  const grouped = transformGroup(filled, filled.objects, ['chair-6', 'chair-7'],
    { type: 'move', dx: 0, dy: 1000 });
  assert.deepEqual(grouped.objects.filter(item => grouped.selection.includes(item.id)).map(item => item.y), [24, 24]);

  const mergedDraft = draft(merged, [...floor.objects, ...meetingChairs.map(item => ({ ...item, spaceId: 's2-meeting-ab' }))]);
  assert.deepEqual([mergedDraft.architecture.rooms.length, mergedDraft.architecture.meetingSeats, gate(mergedDraft, 'meeting')],
    [1, 16, 'FAIL']);
  assert.equal(gate(floor, 'meeting'), 'PASS');
  assert.ok(floor.financial);
  assert.equal(analysis.next.id, 'relocate');
});

test('V3 canonical bytes, geometry-only edits and verified legacy and architectural parents', async () => {
  const { architecturalVersion, createArchitecturalLayoutDocument: create, createLayoutDocument: legacy,
    getAnchor, readArchitecturalLayoutDocument: read, readLayoutDocument, serializeLayout } =
    await import('../../work/workplace-planning/exchange.js');
  const anchor = await getAnchor(floor.id, architecturalVersion);
  const inputs = [floor.id, floor.objects, fixture.scenario, { title: 'Architectural concept' }];
  const parent = await legacy(...inputs);
  const original = await create(...inputs, baselineTopology, parent);
  assert.equal(original.parentFingerprint, parent.fingerprint);
  assert.notEqual(original.baseFingerprint, parent.baseFingerprint);
  assert.equal(original.baseFingerprint, anchor.baseFingerprint);
  assert.deepEqual(original.lockedContext.spaces, parent.lockedContext.spaces);
  const lookup = fingerprint => [parent, original].find(item => item.fingerprint === fingerprint);
  const parsed = await read(serializeLayout(original), lookup);
  assert.equal(parsed.ancestry, 'verified');
  assert.equal(serializeLayout(parsed.document), serializeLayout(original));
  assert.equal((await read(serializeLayout(original))).ancestry, 'unverified');

  const external = JSON.parse(serializeLayout(original));
  delete external.fingerprint;
  external.parentFingerprint = original.fingerprint;
  external.topology.divider.xMm = 23500;
  external.topology.spineOpenings.reverse();
  const edited = await read(JSON.stringify(external), lookup);
  assert.equal(edited.ancestry, 'verified');
  assert.notEqual(edited.document.fingerprint, original.fingerprint);
  assert.deepEqual(edited.document.objects, original.objects);
  assert.deepEqual(edited.document.topology, moved);
  assert.equal((await create(...inputs, moved, edited.document)).fingerprint, edited.document.fingerprint);
  const restored = await create(...inputs, baselineTopology, edited.document);
  assert.equal(restored.schemaVersion, architecturalVersion);
  assert.equal(restored.parentFingerprint, edited.document.fingerprint);
  await assert.rejects(() => legacy(...inputs, edited.document), /retain its topology/);
  await assert.rejects(() => readLayoutDocument(serializeLayout(original)), /version 1 or 2/);

  const altered = structuredClone(original);
  altered.topology.divider.xMm = 23500;
  await assert.rejects(() => read(JSON.stringify(altered)), /Content differs/);
  delete altered.fingerprint;
  altered.topology.divider.thicknessMm = 200;
  await assert.rejects(() => read(JSON.stringify(altered)), /divider/);
  delete altered.topology.divider.thicknessMm;
  altered.lockedContext.structuralProfile.wallHeightMm = 3000;
  await assert.rejects(() => read(JSON.stringify(altered)), /lockedContext/);
  await assert.rejects(() => read(serializeLayout(original), () => ({ ...parent, proposal: { title: 'Tampered' } })),
    /Content differs/);
  await assert.rejects(() => read(serializeLayout(original).replace('"topology": {', '"topology": null, "topology": {')),
    /duplicate/i);
  assert.throws(() => getAnchor('relocate', architecturalVersion), /only on Reconfigure/);
});
