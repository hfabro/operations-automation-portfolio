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
  const invoiceId = 'ASTER-CA01-DOC-01';
  const input = Object.freeze({ itemId: policy.itemId, purposeId: policy.purposeId, quantity: 2 });
  const samples = Object.freeze([
    Object.freeze({ id: 'CA01-WATCH-01', date: '2026-10-14', celsius: 94, quality: 'Seeded watch', operatingState: null }),
    Object.freeze({ id: 'CA01-WATCH-02', date: '2026-11-16T08:30:00.000Z', celsius: 93, quality: 'Good', operatingState: 'Reference duty' }),
  ]);
  const roles = Object.freeze({
    monitor: 'Maintenance reviewer', release: 'Maintenance reviewer', stage: 'Requester', approve: 'Purchasing approver',
    'receive-first': 'Receiving', invoice: 'AP', 'receive-second': 'Receiving', post: 'AP', authorize: 'Payment approver',
    pay: 'Treasury', perform: 'Service technician', verify: 'Maintenance verifier', return: 'Maintenance verifier',
  });
  const workDates = ['2026-11-17', '2026-11-18'];
  const workEvidence = Object.freeze(workDates.map((date, index) => Object.freeze({
    performedAt: date + 'T10:00:00.000Z',
    samples: Object.freeze([85, 86].map((celsius, sample) => Object.freeze({
      id: 'CA01-WORK-' + (index + 1) + '-OBS-' + (sample + 1),
      at: date + 'T' + (11 + sample) + ':00:00.000Z', quality: 'Good', operatingState: 'Reference duty', celsius,
    }))),
  })));
  const negativeEvidence = Object.freeze([
    Object.freeze({ id: 'CA01-UNQUALIFIED', at: '2026-11-17T12:30:00.000Z', celsius: 86, quality: 'Bad', operatingState: 'Reference duty' }),
    Object.freeze({ id: 'CA01-OTHER-DUTY', at: '2026-11-17T12:40:00.000Z', celsius: 85, quality: 'Good', operatingState: 'Unloaded' }),
    Object.freeze({ id: 'CA01-ABOVE-WATCH', at: '2026-11-17T12:50:00.000Z', celsius: 91, quality: 'Good', operatingState: 'Reference duty' }),
    Object.freeze({ id: 'CA01-TOO-LATE', at: '2026-11-20T12:00:00.000Z', celsius: 85, quality: 'Good', operatingState: 'Reference duty' }),
  ]);
  const limit = 64;
  const envelope = Object.freeze({ format: 'ASTER-HALL-SERVICE', version: 1, snapshot, caseId, policyId: policy.id });
  const exact = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const clone = value => JSON.parse(JSON.stringify(value));

  function create() {
    return { revision: 0, commands: [], review: null, purchasing: J.create(), work: [] };
  }

  function prepare(state, action, actor, evidence = []) {
    if (!Object.hasOwn(roles, action)) throw Error('Unknown service action.');
    return { id: policy.scope + '-' + (state.revision + 1), action, actor, expectedRevision: state.revision, caseId,
      ...(action === 'verify' ? { evidence } : {}) };
  }

  function available(state, action) {
    const p = state.purchasing;
    const line = p.erp.lines[0], document = p.documents[0], work = state.work.at(-1);
    const valid = {
      monitor: !state.review, release: !state.review,
      stage: state.review?.decision === 'release' && !p.requests.length,
      approve: p.requests[0]?.status === 'Coded',
      'receive-first': line?.received === 0,
      invoice: line?.received === 1 && !document,
      'receive-second': line?.received === 1 && document?.status === 'Held',
      post: document?.status === 'Ready', authorize: document?.status === 'Posted', pay: document?.status === 'Authorized',
      perform: line?.received === 2 && state.work.length < workEvidence.length && (!work || work.status === 'returned'),
      verify: work?.status === 'recorded', return: work?.status === 'recorded',
    };
    return !!valid[action];
  }

  function verification(work, ids) {
    if (!Array.isArray(ids) || ids.length !== 2 || new Set(ids).size !== 2) throw Error('Choose two distinct verification observations.');
    const records = [...workEvidence.flatMap(entry => entry.samples), ...negativeEvidence];
    const start = Date.parse(work.performedAt);
    for (const id of ids) {
      const row = records.find(sample => sample.id === id);
      if (!row || row.quality !== 'Good' || row.operatingState !== 'Reference duty' || row.celsius >= 90 ||
          Date.parse(row.at) <= start || Date.parse(row.at) > start + 86400000) {
        throw Error('Verification needs good, comparable post-work observations below the watch threshold within 24 hours.');
      }
    }
  }

  function purchaseAction(state, action) {
    const line = state.purchasing.erp.lines[0];
    if (action === 'stage') return ['stage', { requestId, ...input }];
    if (action === 'approve') return ['approve', { requestId, reason: 'Approved scoped illustrative CA-01 service package.' }];
    if (action === 'receive-first' || action === 'receive-second') {
      return ['receive', { poLineId: line.id, quantity: 1, receiptReference: policy.scope + (action === 'receive-first' ? '-ACCEPT-01' : '-ACCEPT-02') }];
    }
    if (action === 'invoice') return ['import', {
      documentId: invoiceId, poLineId: line.id, supplierId: line.supplier,
      number: policy.scope + '-BILL-01', quantity: line.quantity, priceCents: line.priceCents, currency: 'USD',
    }];
    return [action, { documentId: invoiceId }];
  }

  function dispatch(state, command) {
    const { action, actor, expectedRevision, id, evidence } = command;
    if (!exact(command, prepare({ revision: expectedRevision }, action, actor, evidence)) || !Number.isSafeInteger(expectedRevision) ||
        expectedRevision < 0 || actor !== roles[action]) throw Error('Unsupported command, actor or case reference.');
    const prior = state.commands.find(item => item.id === id);
    if (prior) {
      if (!exact(command, prior)) throw Error('Command ID already has a different decision.');
      return state;
    }
    if (expectedRevision !== state.revision) throw Error('This preview is stale. Refresh before confirming.');
    if (state.revision >= limit) throw Error('Service journal limit reached.');
    if (!available(state, action)) {
      if ((action === 'stage' || action === 'approve') && state.review?.decision !== 'release') {
        throw Error('A reviewed release is required before purchasing.');
      }
      throw Error('The prerequisites for this service action are incomplete.');
    }
    const next = clone(state);
    if (action === 'monitor' || action === 'release') {
      next.review = { id: policy.scope + '-REVIEW-01', decision: action, actor, snapshot,
        evidence: samples.map(sample => sample.id), workOrder: action === 'release' ? policy.workOrder : null };
    } else if (action === 'perform') {
      const version = next.work.length + 1;
      next.work.push({ id: policy.scope + '-WORK-V' + version, version, status: 'recorded', actor, caseId,
        workOrder: policy.workOrder, reviewId: next.review.id, requestId, poLineId: next.purchasing.erp.lines[0].id,
        receiptIds: next.purchasing.receipts.map(row => row.id), performedAt: workEvidence[version - 1].performedAt });
    } else if (action === 'verify' || action === 'return') {
      const work = next.work.at(-1);
      if (action === 'verify') verification(work, evidence);
      work.status = action === 'verify' ? 'verified' : 'returned';
      work.verification = { id: work.id + '-REVIEW', actor, evidence: action === 'verify' ? clone(evidence) : [],
        reason: action === 'verify' ? 'Checked independent, comparable post-work observations.' : 'Illustrative independent return for rework.' };
    } else {
      const [type, payload] = purchaseAction(next, action);
      next.purchasing = J.dispatch(next.purchasing, {
        id, type, actor, payload, expectedRevision: next.purchasing.revision,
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

  function recover(storage, expected, raw) {
    const state = raw === null ? create() : restore(raw);
    if (storage.getItem(storageKey) !== expected) throw Error('The saved service journal changed. Reload before confirming.');
    if (raw === null) storage.removeItem(storageKey);
    else storage.setItem(storageKey, raw);
    return { state, raw };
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

  function preview(state, action, actor, observations) {
    const command = prepare(state, action, actor, observations);
    dispatch(state, command);
    return { command, mapping: coding.resolve(input, policy.master()), snapshot, caseId };
  }

  function evidenceReport(state) {
    return { format: 'ASTER-HALL-SERVICE-REPORT', version: 1, fictional: true, revision: state.revision,
      caseId, snapshot, asset: policy.asset, site: policy.site, condition: samples, disposition: clone(state.review),
      finances: R.compile(state.purchasing), receipts: clone(state.purchasing.receipts), work: clone(state.work),
      latestVerified: Number(state.work.at(-1)?.status === 'verified'),
      verificationSources: workEvidence.flatMap(row => row.samples).filter(sample =>
        state.work.some(work => work.verification?.evidence.includes(sample.id))) };
  }

  return Object.freeze({ create, dispatch, preview, load, commit, recover, serialize, restore, available,
    report: state => R.compile(state.purchasing), evidenceReport, snapshot, samples, workEvidence, roles, storageKey, caseId, requestId });
});
