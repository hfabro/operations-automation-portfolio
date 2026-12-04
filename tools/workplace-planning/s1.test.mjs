import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fixture } from '../../work/workplace-planning/fixture.js';
import { evaluate, evaluateDraft } from '../../work/workplace-planning/model.js';
import { advance, applyCommand, groupPivot, stepHistory, transformGroup, validateObjects } from '../../work/workplace-planning/spatial.js';
import { createLayoutDocument, expandedVersion, getAnchor, readLayoutDocument, serializeLayout, version } from '../../work/workplace-planning/exchange.js';

const analysis = evaluate(fixture, fixture.scenario);
const floor = analysis.options.find(option => option.id === 'reconfigure');
const position = (id, catalogId, spaceId, x, y) => ({ id, catalogId, spaceId, x, y, rotation: 0 });
const furnishings = [
  position('table-a', 'meeting-table', 'meeting-a', 20, 23),
  position('chair-a', 'meeting-chair', 'meeting-a', 22, 23),
  position('cabinet-a', 'storage-cabinet', 'support', 33, 22),
];
const furnitureLayout = [...floor.objects, ...furnishings];
const proposal = { title: 'S1 furniture check' };
const exportLayout = (objects, parent) => createLayoutDocument(floor.id, objects, fixture.scenario, proposal, parent);

test('Group translation reconciles vacated positions, alone and against a blocked final state', () => {
  const objects = [
    position('desk-a', 'generic-desk', 'studio', 24, 8.5),
    position('desk-b', 'generic-desk', 'studio', 25.35, 8.5),
  ];
  const selected = ['desk-a', 'desk-b'];
  const move = { type: 'move', dx: 1350, dy: 0 };
  assert.throws(() => applyCommand(floor, objects, { type: 'place', id: 'desk-a',
    placement: { ...objects[0], x: 25.35 } }), /overlaps desk-b/);
  assert.deepEqual(transformGroup(floor, objects, selected, move).objects.map(item => item.x), [25.35, 26.7]);
  const blocked = [...objects, position('desk-c', 'generic-desk', 'studio', 26.7, 8.5)];
  assert.throws(() => transformGroup(floor, blocked, selected, move), /overlaps/);
  assert.deepEqual(blocked.map(item => item.x), [24, 25.35, 26.7]);
  assert.throws(() => transformGroup(floor, objects, selected, { ...move, dx: .5 }), /whole-millimetre/);
});

test('Explicit pivots, atomic duplication/removal and selection survive history', () => {
  const selected = ['table-a', 'chair-a'];
  const group = furnishings.slice(0, 2);
  assert.deepEqual(groupPivot(group, 'active'), { x: 22000, y: 23000 });
  assert.deepEqual(groupPivot(group, 'bounds'), { x: 20538, y: 23000 });
  const rotation = transformGroup(floor, furnitureLayout, selected, { type: 'rotate', pivot: 'active', angle: 90 });
  assert.deepEqual(rotation.objects.slice(-3, -1).map(({ x, y, rotation }) => [x,y,rotation]), [[22,21,90],[22,23,90]]);
  const copied = transformGroup(floor, rotation.objects, selected, { type: 'duplicate', ids: ['table-b', 'chair-b'], dx: 0, dy: 5000 });
  assert.equal(copied.objects.length, 141);
  assert.throws(() => transformGroup(floor, rotation.objects, selected,
    { type: 'duplicate', ids: ['table-a', 'chair-b'], dx: 0, dy: 5000 }), /distinct IDs/);
  const empty = transformGroup(floor, copied.objects, copied.selection, { type: 'remove' });
  assert.deepEqual(empty.objects, rotation.objects);
  const initial = { past: [], present: { objects: rotation.objects, selection: selected.at(-1), group: selected }, future: [] };
  const history = advance(initial, copied.objects, copied.selection.at(-1), copied.selection);
  const undone = stepHistory(history, 'undo');
  assert.deepEqual(undone.present, initial.present);
  assert.deepEqual(stepHistory(undone, 'redo').present, history.present);
});

test('Meeting and storage objects obey geometry without gaining capacity, cost or approvals', () => {
  validateObjects(floor, furnitureLayout);
  assert.throws(() => validateObjects(floor, [...floor.objects, { ...furnishings[0], spaceId: 'studio' }]), /meeting zone/);
  assert.throws(() => validateObjects(floor, [...floor.objects, { ...furnishings[2], y: 17.4 }]), /circulation strip/);
  const draft = evaluateDraft(fixture, analysis, { id:'draft-1', label:'Furniture test', baseId:floor.id,
    history: { present:{ objects:furnitureLayout } } });
  assert.deepEqual([draft.total, draft.dedicated, draft.shared, draft.financial, analysis.observation.occupiedHours,
    analysis.observation.availableHours], [136,52,84,null,275,360]);
  assert.equal(draft.changes.added.length, 3);
  assert.equal(draft.gates.find(gate => gate.id === 'electrical').status, 'UNKNOWN');
  assert.equal(analysis.next.id, 'relocate');
});

test('V1 bytes and exact anchors coexist with verified v2 upgrade ancestry and recovery', async () => {
  const files = [
    ['layout-schema.json','b9c23e44a852bec865cf2e7de58603f2fd3d9ce5af4dc0d5aea5ebe849a14271'],
    ['layout-example.json','ef86053b71dfd61e5b6b1305e07f58a1db2dd94747380768e646a0ea0cc5fe56'],
  ];
  for (const [path, sha] of files) {
    const bytes = await readFile(new URL('../../work/workplace-planning/' + path, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), sha);
  }
  const anchors = await Promise.all(fixture.layouts.map(layout => getAnchor(layout.id)));
  assert.deepEqual(anchors.map(anchor => anchor.baseFingerprint), [
    '1f704e61f1fb05ffdc413cf37cb1990cd15450ef432b8df03653bc1fbada3077',
    'e507edda593b850b9a4981bce3c65e5eba16b065c545077e242e5215df1472e9',
    '5bb40c2fba1c03295fc647412f306b1f80cc747ea3b4694534f25de893ceba5a',
    '7885d705a6405340bf33136b6ecebe121a0f0a5782bd70b5bdb6d333b9db34a5',
  ]);
  const parent = await exportLayout(floor.objects);
  assert.equal(parent.schemaVersion, version);
  const expanded = await exportLayout(furnitureLayout, parent);
  const source = serializeLayout(expanded);
  assert.equal(expanded.schemaVersion, expandedVersion);
  assert.equal(expanded.parentFingerprint, parent.fingerprint);
  assert.notEqual(expanded.baseFingerprint, parent.baseFingerprint);
  assert.equal((await readLayoutDocument(source, () => parent)).ancestry, 'verified');
  const recovered = await readLayoutDocument(source);
  assert.equal(recovered.ancestry, 'unverified');
  assert.equal(serializeLayout(await exportLayout(recovered.document.objects, recovered.document)), source);
  const simplified = await exportLayout(floor.objects, expanded);
  assert.equal(simplified.schemaVersion, expandedVersion);

  const invalid = (document, change) => {
    const { fingerprint, ...raw } = structuredClone(document);
    change(raw);
    return JSON.stringify(raw);
  };
  await assert.rejects(readLayoutDocument(invalid(parent, raw => raw.objects.push(furnishings[0]))), /catalogId/);
  await assert.rejects(readLayoutDocument(invalid(expanded, raw => { raw.lockedContext.catalogRevision = 'custom'; })), /schemaVersion/);
  await assert.rejects(readLayoutDocument(invalid(expanded, raw => {
    raw.objects.find(item => item.id === 'table-a').catalogId = 'meeting-chair';
    raw.parentFingerprint = expanded.fingerprint;
  }), () => expanded), /Keep the catalog identity/);
  await assert.rejects(readLayoutDocument(invalid(parent, raw => { raw.parentFingerprint = expanded.fingerprint; }), () => expanded), /requires version 2/);
});
