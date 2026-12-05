import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonical } from '../../scripts/scoped-case-journal.mjs';
import { evaluateResponses, fixture as F, guidedResponses, journal, key, measures, report, roles }
  from '../../demos/aster-ladder/ladder-case.mjs';

const identity = { asset: F.asset, occurrence: F.occurrence };
const inspection = { ...identity, identity: 'qr', responses: guidedResponses, evidence: F.inspectionEvidence };
const workCase = { case: F.corrective, asset: F.asset, replacement: F.replacement };
const commands = [
  ['inspect', inspection],
  ['disposition', { case: F.corrective, asset: F.asset, decision: 'replace', evidence: F.inspectionEvidence }],
  ['stage', { case: F.corrective, replacement: F.replacement, evidence: F.replacementEvidence }],
  ['perform', { ...workCase, evidence: 'ASTER-LAD-WORK-1' }],
  ['return', { case: F.corrective, work: F.corrective + '-V1', evidence: 'ASTER-LAD-RETURN-1' }],
  ['perform', { ...workCase, evidence: 'ASTER-LAD-WORK-2' }],
  ['verify', { case: F.corrective, work: F.corrective + '-V2', evidence: 'ASTER-LAD-VERIFY-2' }]
];
const send = (previous, action, payload) => journal.preview(previous.raw,
  journal.command(previous.commands.length, action, roles[action], payload));
const empty = () => ({ raw: null, ...journal.empty() });
const run = (count = commands.length) => commands.slice(0, count).reduce((current, [action, data]) =>
  send(current, action, data), empty());

test('Independent ladder oracle reconciles recorded inspection, one corrective case and bounded returned work', () => {
  const prior = measures(run(0).state);
  assert.deepEqual([prior.expected, prior.performed, prior.originalAvailable, prior.correctiveCases], [1, 0, 1, 0]);
  const inspected = measures(run(1).state);
  assert.deepEqual([inspected.performed, inspected.passed, inspected.criticalOccurrences, inspected.criticalResponses,
    inspected.correctiveCases, inspected.openCases, inspected.originalAvailable], [1, 0, 1, 2, 1, 1, 0]);
  for (const count of [2, 3, 4, 5, 6]) {
    const current = measures(run(count).state);
    assert.deepEqual([current.replacementAvailable, current.originalRetired, current.openCases, current.verifiedCases], [0, 0, 1, 0]);
  }
  const final = report(run());
  assert.deepEqual(final.work.map(item => [item.status, item.performer, item.reviewer]),
    [['Returned', 'Technician', 'Independent verifier'], ['Verified', 'Technician', 'Independent verifier']]);
  assert.deepEqual([final.measures.performed, final.measures.passed, final.measures.openCases, final.measures.verifiedCases,
    final.measures.originalRetired, final.measures.replacementAvailable, final.measures.financialAmount], [1, 0, 0, 1, 1, 1, null]);
  assert.deepEqual(final.occurrence.responses, inspection.responses);
});

test('Pass, not found, review and hold retain distinct dispositions and cannot stage replacement', () => {
  const safe = { ...guidedResponses, sideRails: 'Pass', removeFromService: 'No' };
  const passed = send(empty(), 'inspect', { ...inspection, identity: 'manual', responses: safe, evidence: null });
  const notFound = send(empty(), 'not-found', identity);
  const review = send(empty(), 'inspect', { ...inspection, responses: { ...safe, labels: 'Review' } });
  const hold = send(run(1), 'disposition', { ...commands[1][1], decision: 'hold' });
  assert.equal(measures(passed.state).passed, 1);
  assert.deepEqual([measures(notFound.state).performed, measures(notFound.state).unresolvedIdentity,
    measures(notFound.state).originalAvailable], [0, 1, null]);
  assert.deepEqual([measures(review.state).passed, measures(review.state).criticalOccurrences,
    measures(review.state).correctiveCases], [0, 0, 0]);
  for (const item of [passed, notFound, review, hold]) assert.throws(() => send(item, ...commands[2]), /required/);
  assert.equal(measures(hold.state).replacementAvailable, 0);
});

test('Identity, checklist, evidence, role and ordering rules reject wrong or incomplete actions', () => {
  assert.throws(() => send(empty(), 'inspect', { ...inspection, asset: 'LAD-104' }), /match/);
  assert.throws(() => send(empty(), 'inspect', { ...inspection, occurrence: 'different period' }), /match/);
  assert.throws(() => evaluateResponses({ ...guidedResponses, feet: '' }), /six/);
  assert.throws(() => send(empty(), 'inspect', { ...inspection, evidence: 'other' }), /admitted/);
  assert.throws(() => send(run(1), 'inspect', inspection), /already recorded/);
  assert.throws(() => send(run(3), ...commands[6]), /latest eligible/);
  assert.throws(() => send(run(4), 'verify', { ...commands[6][1], work: F.corrective + '-V1' }), /latest eligible/);
  assert.throws(() => send(run(6), 'verify', { ...commands[6][1], evidence: 'wrong' }), /latest eligible/);
  assert.throws(() => journal.command(4, 'verify', 'Technician', commands[6][1]), /role/);
  assert.throws(() => journal.command(4, 'pay', 'Treasury', {}), /role/);
});

test('Canonical checkpoint is command-only and replay rejects unknown fields, wrong scope and injected state', () => {
  const final = run();
  const envelope = JSON.parse(final.raw);
  assert.deepEqual(journal.restore(final.raw), { commands: final.commands, state: final.state });
  const invalid = [{ ...envelope, state: { original: 'Active' } }, { ...envelope, source: 'wrong' },
    { ...envelope, commands: [envelope.commands[0], envelope.commands[0]] },
    { ...envelope, commands: [envelope.commands[1]] }];
  for (const value of invalid) assert.throws(() => journal.restore(canonical(value)));
  assert.throws(() => journal.restore(final.raw + ' '), /exact downloaded/);
  assert.throws(() => journal.restore(' '.repeat(32769)), /32 KiB/);
  const altered = { ...final.commands[0], payload: { ...inspection, identity: 'manual' } };
  assert.throws(() => journal.preview(final.raw, altered), /Conflicting/);
  assert.equal(journal.preview(final.raw, final.commands[0]).raw, final.raw);
});

test('Preview, confirmation, failed write, invalid restore and scoped reset preserve prior or unrelated state', () => {
  const otherKey = 'portfolio-aster-hall-service-v1';
  const memory = new Map([[otherKey, 'protected']]);
  const storage = { getItem: name => memory.get(name) ?? null,
    setItem: (name, value) => memory.set(name, value), removeItem: name => memory.delete(name) };
  const preview = run(1);
  assert.equal(journal.load(storage).raw, null);
  const saved = journal.commit(storage, null, preview.commands[0]);
  assert.equal(saved.raw, preview.raw);
  assert.throws(() => journal.commit(storage, null, preview.commands[0]), /saved case changed/);
  const failing = { ...storage, setItem() { throw Error('storage unavailable'); } };
  assert.throws(() => journal.recover(failing, saved.raw, run().raw), /storage unavailable/);
  assert.throws(() => journal.recover(storage, saved.raw, '{}'), /fields/);
  assert.equal(memory.get(key), saved.raw);
  assert.equal(journal.recover(storage, saved.raw, run().raw).raw, run().raw);
  journal.recover(storage, run().raw, null);
  assert.equal(journal.load(storage).raw, null);
  assert.equal(memory.get(otherKey), 'protected');
});
