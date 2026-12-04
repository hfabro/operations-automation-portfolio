import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../../work/workplace-planning/fixture.js';
import { brief, evaluate, evaluateDraft } from '../../work/workplace-planning/model.js';
import {
  advance, applyCommand, changesFrom, envelope, placementIssue, referenceDesks,
  stepHistory, toPlan, toScene, validateObjects
} from '../../work/workplace-planning/spatial.js';

const analysis = evaluate(fixture, fixture.scenario);
const base = analysis.options.find(option => option.id === 'reconfigure');
const historyFor = objects => ({ past: [], present: { objects, selection: '' }, future: [] });
const draft = objects => ({ id: 'draft-1', baseId: base.id, label: 'Alternative 1', history: historyFor(objects) });
const place = (id, placement) => ({ type: 'place', id, placement });
const six = [[36.15, 7], [37.5, 7], [24, 8.5], [25.35, 8.5], [26.7, 8.5], [28.05, 8.5]];

test('Fixed options reconcile object and zone geometry with historical observation', () => {
  assert.deepEqual(analysis.options.map(option => option.objects.length), [120, 136, 144, 160]);
  for (const option of analysis.options) {
    validateObjects(option, option.objects);
    assert.equal(option.gates.find(gate => gate.id === 'workstations').status, 'PASS');
    assert.equal(option.spaces.reduce((total, space) => total + space.area, 0), option.gross);
    assert.equal(option.spaces.flatMap(space => space.seats).length, option.total);
  }
  assert.deepEqual([analysis.observation.occupiedHours, analysis.observation.availableHours,
    analysis.observation.peak, analysis.observation.sharedPeak], [275, 360, 106, 70]);
});

test('Orthogonal footprint swaps and plan-to-scene conversion are reversible', () => {
  const object = { x: 36.15, y: 7, rotation: 90, catalogId: 'generic-desk' };
  assert.deepEqual(toScene({ ...object, x: 36 }, base), { x: 16, z: -8, yaw: -Math.PI / 2 });
  assert.deepEqual(toPlan(toScene(object, base), base), { x: 36.15, y: 7 });
  assert.deepEqual(envelope(object), { left: 35450, right: 36850, top: 6400, bottom: 7600 });
  assert.deepEqual(envelope({ ...object, rotation: 270 }), envelope(object));
  assert.deepEqual(envelope({ ...object, rotation: 0 }), { left: 35550, right: 36750, top: 6300, bottom: 7700 });
  assert.equal(toScene({ ...object, rotation: 270 }, base).yaw, -3 * Math.PI / 2);
});

test('Preview and command reject the same constraints without partial mutation', () => {
  const before = JSON.stringify(base.objects);
  const specimen = { id: 'trial', ...referenceDesks[0] };
  for (const [delta, issue] of [
    [{ spaceId: 'spine' }, /desk zone/], [{ x: 22.999 }, /outside Project studio/],
    [{ y: 13 }, /circulation strip/], [{ rotation: 45 }, /0°/],
    [{ x: 36.1501 }, /millimetre/], [{ x: Infinity }, /finite/],
    [{ x: 24, y: 2.5 }, /overlaps studio-seat-1/], [{ catalogId: '__proto__' }, /catalog/]
  ]) {
    const object = { ...specimen, ...delta };
    assert.match(placementIssue(base, base.objects, object), issue);
    assert.throws(() => applyCommand(base, base.objects, place(object.id, object)), issue);
  }
  assert.equal(JSON.stringify(base.objects), before);
  assert.throws(() => validateObjects(base, [...base.objects, base.objects[0]]), /duplicate/i);
  assert.match(placementIssue({ ...base, workstationM2: 300 }, [], specimen), /zone area per desk/);
  const touching = { ...specimen, id: 'second', x: 37.35 };
  assert.equal(placementIssue(base, [specimen], touching), '');
  assert.match(placementIssue(base, [specimen], { ...touching, x: 37.349 }), /overlap/);
});

test('Cross-pool placement preserves ID and updates access and history', () => {
  const source = base.objects[0];
  let history = historyFor(base.objects);
  history = { ...history, present: { ...history.present, selection: source.id } };
  const moved = applyCommand(base, base.objects, place(source.id, { ...referenceDesks[0], rotation: 90 }));
  history = advance(history, moved, source.id);
  const evaluated = evaluateDraft(fixture, analysis, { ...draft(moved), history });
  assert.deepEqual([evaluated.total, evaluated.dedicated, evaluated.shared, evaluated.sharedGap], [136, 51, 85, 4]);
  assert.equal(evaluated.spaces.find(s => s.id === 'admin').capacity, 20);
  assert.equal(evaluated.changes.moved[0].id, source.id);
  assert.equal(evaluated.changes.rotated[0].id, source.id);
  assert.equal(moved.find(object => object.id === source.id).spaceId, 'studio');
  const undone = stepHistory(history, 'undo');
  assert.equal(undone.present.objects, base.objects);
  assert.equal(stepHistory(undone, 'redo').present.selection, source.id);
  const copy = applyCommand(base, base.objects, place('new-1', referenceDesks[0]));
  assert.equal(advance(undone, copy, 'new-1').future.length, 0);
  assert.equal(applyCommand(base, copy, { type: 'remove', id: 'new-1' }).length, 136);
  assert.deepEqual(changesFrom(base.objects, copy).added.map(o => o.id), ['new-1']);
  assert.equal(base.objects[0].spaceId, 'admin');
  for (let i = 0; i < 45; i++) history = advance(history, [...history.present.objects], source.id);
  assert.equal(history.past.length, 40);
});

test('Six independent centers reconcile capacity, unresolved approvals, cost and demand overlays', () => {
  const before = JSON.stringify(fixture);
  assert.deepEqual(referenceDesks.map(({ x, y }) => [x, y]), six);
  const objects = six.reduce((current, [x, y], i) => applyCommand(base, current,
    place('oracle-' + i, { catalogId: 'generic-desk', spaceId: 'studio', x, y, rotation: 0 })), base.objects);
  const revised = evaluateDraft(fixture, analysis, draft(objects));
  assert.deepEqual([revised.total, revised.dedicated, revised.shared, revised.sharedGap, revised.gross], [142, 52, 90, 0, 1200]);
  assert.equal(revised.spaces.find(s => s.id === 'studio').capacity, 48);
  assert.equal(revised.spaces.find(s => s.id === 'commons').capacity, 42);
  assert.equal(revised.gates.find(g => g.id === 'meeting').status, 'PASS');
  for (const id of ['electrical', 'structure', 'hvac', 'accessibility', 'egress', 'fire']) {
    assert.equal(revised.gates.find(g => g.id === id).status, 'UNKNOWN');
  }
  assert.equal(revised.status, 'UNKNOWN');
  assert.equal(revised.financial, null);
  assert.match(brief(fixture, analysis, revised), /Unpriced draft/);
  assert.equal(analysis.next.id, 'relocate');
  assert.equal(base.total, 136);
  assert.equal(base.sharedGap, 5);
  assert.equal(evaluateDraft(fixture, analysis, draft(base.objects)).financial.pv, base.financial.pv);
  const growing = evaluate(fixture, { ...fixture.scenario, growth: 10 });
  assert.ok(evaluateDraft(fixture, growing, draft(objects)).sharedGap > 0);
  assert.deepEqual(growing.observation, analysis.observation);
  assert.equal(JSON.stringify(fixture), before);
});
