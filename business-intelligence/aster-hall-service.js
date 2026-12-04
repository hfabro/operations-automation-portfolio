/* One guided CA-01 case. The outer journal owns correlation and the atomic transaction. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./aster-hall-policy.js'), require('./journey-rules.js'),
      require('./coding-rules.js'), require('./report-model.js'));
  } else root.AsterHallService = factory(root.AsterHallPolicy, root.Journey, root.Coding, root.BusinessReport);
})(globalThis, function (policy, purchasing, coding, reporting) {
  'use strict';
  const J = purchasing.forProfile(policy.id);
  const R = reporting.forProfile(policy.id);
  const storageKey = 'portfolio-aster-hall-service-v1';
  const snapshot = 'ASTER-HALL-CA01-20261014-R1';
  const caseId = 'ASTER-CA01-CONDITION-01';
  const requestId = 'ASTER-CA01-REQ-01';
  const input = Object.freeze({ itemId: policy.itemId, purposeId: policy.purposeId, quantity: 2 });
  const samples = Object.freeze([
    Object.freeze({ id: 'CA01-WATCH-01', date: '2026-10-14', celsius: 94, quality: 'Seeded watch', operatingState: null }),
    Object.freeze({ id: 'CA01-WATCH-02', date: '2026-11-16T08:30:00.000Z', celsius: 93, quality: 'Good', operatingState: 'Reference duty' }),
  ]);
  const roles = Object.freeze({
    monitor: 'Maintenance reviewer', release: 'Maintenance reviewer', stage: 'Requester', approve: 'Purchasing approver',
  });
  const limit = 64;
  const envelope = Object.freeze({ format: 'ASTER-HALL-SERVICE', version: 1, snapshot, caseId, policyId: policy.id });
  const exact = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const clone = value => JSON.parse(JSON.stringify(value));

  function create() {
    return { revision: 0, commands: [], review: null, purchasing: J.create() };
  }

  function prepare(state, action, actor) {
    if (!Object.hasOwn(roles, action)) throw Error('Unknown service action.');
    return { id: policy.scope + '-' + (state.revision + 1), action, actor, expectedRevision: state.revision, caseId };
  }

  function dispatch(state, command) {
    const { action, actor, expectedRevision, id } = command;
    if (!exact(command, prepare({ revision: expectedRevision }, action, actor)) || !Number.isSafeInteger(expectedRevision) ||
        expectedRevision < 0 || actor !== roles[action]) throw Error('Unsupported command, actor or case reference.');
    const prior = state.commands.find(item => item.id === id);
    if (prior) {
      if (!exact(command, prior)) throw Error('Command ID already has a different decision.');
      return state;
    }
    if (expectedRevision !== state.revision) throw Error('This preview is stale. Refresh before confirming.');
    if (state.revision >= limit) throw Error('Service journal limit reached.');
    const next = clone(state);
    if (action === 'monitor' || action === 'release') {
      if (next.review) throw Error('This condition already has a reviewed disposition.');
      next.review = { id: policy.scope + '-REVIEW-01', decision: action, actor, snapshot,
        evidence: samples.map(sample => sample.id), workOrder: action === 'release' ? policy.workOrder : null };
    } else {
      if (next.review?.decision !== 'release') throw Error('A reviewed release is required before purchasing.');
      const payload = action === 'stage' ? { requestId, ...input } :
        { requestId, reason: 'Approved scoped illustrative CA-01 service package.' };
      next.purchasing = J.dispatch(next.purchasing, {
        id, type: action, actor, payload, expectedRevision: next.purchasing.revision,
      });
    }
    next.commands.push(clone(command));
    next.revision++;
    return next;
  }

  function serialize(state) {
    return JSON.stringify({ ...envelope, commands: state.commands });
  }

  function restore(raw) {
    if (typeof raw !== 'string' || raw.length > 32768) throw Error('Invalid service checkpoint size.');
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.commands) || parsed.commands.length > limit) throw Error('Invalid service checkpoint.');
    let state = create();
    for (const cmd of parsed.commands) state = dispatch(state, cmd);
    if (serialize(state) !== raw) throw Error('Checkpoint differs from the canonical scoped replay.');
    return state;
  }

  function load(storage) {
    const raw = storage.getItem(storageKey);
    return { raw, state: raw === null ? create() : restore(raw) };
  }

  function commit(storage, previous, command) {
    if (storage.getItem(storageKey) !== previous.raw) throw Error('The saved service journal changed. Reload before confirming.');
    const state = dispatch(previous.state, command);
    if (state === previous.state) return previous;
    const raw = serialize(state);
    restore(raw);
    storage.setItem(storageKey, raw);
    return { state, raw };
  }

  function preview(state, action, actor) {
    const command = prepare(state, action, actor);
    dispatch(state, command);
    return { command, mapping: coding.resolve(input, policy.master()), snapshot, caseId };
  }

  return Object.freeze({ create, dispatch, preview, load, commit, serialize, restore, report: state => R.compile(state.purchasing),
    snapshot, samples, roles, storageKey, caseId, requestId });
});
