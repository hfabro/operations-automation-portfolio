import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fixture } from '../../work/workplace-planning/fixture.js';
import { evaluate, evaluateDraft } from '../../work/workplace-planning/model.js';
import { createLayoutDocument, digest, fileLimit, getAnchor, parseLayoutJSON, readLayoutDocument,
  serializeLayout } from '../../work/workplace-planning/exchange.js';

const analysis = evaluate(fixture, fixture.scenario);
const base = analysis.options.find(item => item.id === 'reconfigure');
const exported = await createLayoutDocument(base.id, base.objects, fixture.scenario, { title: 'Reconfigure layout' });
const changed = modify => {
  const data = JSON.parse(serializeLayout(exported));
  delete data.fingerprint;
  data.parentFingerprint = exported.fingerprint;
  modify(data);
  return JSON.stringify(data);
};

test('Four built-ins round-trip deterministically with fixed counts, costs and exact locked source', async () => {
  assert.equal(await digest({ b: 2, a: 1 }), '43258cff783fe7036d8a43033f830adfc60ec037382473548ac742b888292777');
  for (const [index, option] of analysis.options.entries()) {
    const generated = await createLayoutDocument(option.id, option.objects, fixture.scenario, { title: option.label + ' layout' });
    const data = await readLayoutDocument(serializeLayout(generated));
    assert.equal(data.ancestry, 'base');
    assert.equal(serializeLayout(data.document), serializeLayout(generated));
    assert.equal(data.document.objects.length, [120, 136, 144, 160][index]);
    assert.ok(!data.document.lockedContext.spaces.some(space => Object.hasOwn(space, 'capacity')));
    const draft = evaluateDraft(fixture, analysis, { id: 'import-1', baseId: option.id, label: 'Imported',
      history: { present: { objects: data.document.objects } } });
    assert.equal(draft.financial.pv, option.financial.pv);
    assert.deepEqual(draft.gates, option.gates);
  }
});

test('Independent portable six-desk file reconciles demand, geometry, costs and provenance', async () => {
  const example = await readFile(new URL('../../work/workplace-planning/layout-example.json', import.meta.url), 'utf8');
  const result = await readLayoutDocument(example, hash => hash === exported.fingerprint ? exported : undefined);
  const { document, ancestry } = result;
  assert.equal(ancestry, 'verified');
  assert.equal(document.fingerprint, 'fcfe0750d5e1395ce811fd5ba98f3aa17e7352c3a079c3232d1afcea43788564');
  assert.equal(serializeLayout(document), example);
  const addition = document.objects.filter(item => item.id.startsWith('example-desk-'));
  assert.deepEqual(addition.map(({ x, y }) => [x, y]), [[36.15, 7], [37.5, 7], [24, 8.5], [25.35, 8.5], [26.7, 8.5], [28.05, 8.5]]);
  const draft = evaluateDraft(fixture, analysis, { id: 'import-2', baseId: base.id, label: 'Imported',
    history: { present: { objects: document.objects } } });
  assert.deepEqual([draft.total, draft.dedicated, draft.shared, draft.sharedGap, draft.gross], [142, 52, 90, 0, 1200]);
  assert.equal(draft.financial, null);
  assert.equal(draft.gates.find(gate => gate.id === 'electrical').status, 'UNKNOWN');
  assert.equal(analysis.observation.occupiedHours + '/' + analysis.observation.availableHours, '275/360');
  assert.equal(analysis.next.id, 'relocate');
  assert.equal((await readLayoutDocument(example)).ancestry, 'unverified');
  const reordered = JSON.parse(example);
  reordered.objects.reverse();
  assert.equal(serializeLayout((await readLayoutDocument(JSON.stringify(reordered))).document), example);
  const unchanged = await createLayoutDocument(base.id, draft.objects, document.planning, document.proposal, document);
  assert.equal(serializeLayout(unchanged), example);
  const reevaluated = await createLayoutDocument(base.id, draft.objects, { ...document.planning, growth: 2 }, document.proposal, document);
  assert.equal(reevaluated.parentFingerprint, document.fingerprint);
  assert.notEqual(reevaluated.fingerprint, document.fingerprint);
});

test('Strict parsing rejects duplicate or unsafe members, malformed tokens, size, depth and nonfinite values', () => {
  for (const [text, reason] of [
    ['{"x":1,"\\u0078":1}', /Duplicate JSON member/], ['{"x":{"__proto__":{}}}', /Unsupported member/],
    ['{"constructor": {"prototype":true}}', /Unsupported member/], ['{"x":Infinity}', /Invalid JSON/],
    ['{"x":1e999}', /finite/], ['{"x":[1,]}', /Invalid JSON/], ['{"x":"\\u00qf"}', /Invalid JSON/],
    ['{"x":01}', /Invalid JSON/], ['{}false', /Invalid JSON/], ['{"x":"' + 'é'.repeat(fileLimit / 2) + '"}', /256 KiB/],
    ['['.repeat(17) + '0' + ']'.repeat(17), /nesting/], ['[' + '0,'.repeat(500) + '0]', /500 records/]
  ]) assert.throws(() => parseLayoutJSON(text), reason);
  assert.equal({}.x, undefined);
});

test('Foreign, unsafe, malformed and geometrically invalid proposals fail before a draft exists', async () => {
  for (const [edit, reason] of [
    [a => { a.schemaVersion = 'workplace-layout/2'; }, /schemaVersion/],
    [a => { a.units = 'ft'; }, /units/], [a => { a.datasetId = 'other'; }, /datasetId/],
    [a => { a.baseLayoutRevision = 'later'; }, /baseLayoutRevision/],
    [a => { a.baseFingerprint = 'f'.repeat(64); }, /baseFingerprint/],
    [a => { a.parentFingerprint = 'no'; }, /parentFingerprint/],
    [a => { a.lockedContext.spaces[0].access = ['services']; }, /access/],
    [a => { a.lockedContext.spaces[0].capacity = 999; }, /Unexpected field/],
    [a => { a.lockedContext.criteria.workstationM2 = 1; }, /workstationM2/],
    [a => { a.planning.growth = '5'; }, /whole number/], [a => { a.planning.department = 'human'; }, /Unknown department/],
    [a => { a.proposal.notes = '<svg>'; }, /plain/], [a => { a.proposal.title = 'https://example.test'; }, /plain/],
    [a => { a.proposal.notes = 'x'.repeat(501); }, /plain/], [a => { a.financial = { pv: 1 }; }, /Unexpected field/],
    [a => { a.objects[0].status = 'PASS'; }, /Unexpected field/],
    [a => { a.objects.push(a.objects[0]); }, /duplicate workstation/i],
    [a => { a.objects[0].id = 'a_1'; }, /Invalid or duplicate/],
    [a => { a.objects[0].catalogId = 'other'; }, /catalog/], [a => { a.objects[0].spaceId = 'spine'; }, /desk zone/],
    [a => { a.objects[0].rotation = 42; }, /0°/], [a => { a.objects[0].x = -1; }, /extends outside/],
    [a => { a.objects[0].y = 13; }, /circulation strip/], [a => { a.objects[0].x = 1.000000000001; }, /millimetre/],
    [a => { a.objects[0].x = a.objects[1].x; a.objects[0].y = a.objects[1].y; }, /overlaps/]
  ]) await assert.rejects(readLayoutDocument(changed(edit)), reason);
  assert.equal(base.objects.length, 136);
  const tampered = JSON.parse(serializeLayout(exported));
  tampered.proposal.title = 'Changed but signed';
  await assert.rejects(readLayoutDocument(JSON.stringify(tampered)), /Content differs/);
  const other = await getAnchor('existing');
  await assert.rejects(readLayoutDocument(changed(() => {}), () => ({ ...exported, baseFingerprint: other.baseFingerprint })), /different base/);
  await assert.rejects(readLayoutDocument(changed(() => {}), () => ({ ...exported, fingerprint: 'f'.repeat(64) })), /different base or fingerprint/);
});

test('A valid layout with insufficient seat pools is inspectable as blocked, retaining baseline outcomes', async () => {
  const { document } = await readLayoutDocument(changed(a => { a.objects.splice(0, 4); }));
  const draft = evaluateDraft(fixture, analysis, { id: 'separate-draft', baseId: document.baseLayoutId, label: 'Imported',
    history: { present: { objects: document.objects } } });
  assert.equal(draft.status, 'FAIL');
  assert.equal(draft.financial, null);
  assert.ok(draft.dedicatedGap > 0);
  assert.equal(base.total, 136);
});
