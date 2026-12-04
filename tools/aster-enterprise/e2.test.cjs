const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { test } = require('node:test');
const prefix = '../bi-prototype/preview/';
const S = require(prefix + 'aster-hall-service.js');
const H = require(prefix + 'aster-hall-policy.js');
const J = require(prefix + 'journey-rules.js');
const R = require(prefix + 'report-model.js');
const M = require(prefix + 'management-scenarios.js');
const sha = value => createHash('sha256').update(value).digest('hex');
const act = (state, action) => S.dispatch(state, S.preview(state, action, S.roles[action]).command);
const flow = (...actions) => actions.reduce(act, S.create());
const accepted = ['release','stage','approve','receive-first','invoice','receive-second'];
const observations = version => S.workEvidence[version - 1].samples.map(row => row.id);

test('Released Lakeside empty and management bytes retain their legacy checkpoints and projection', () => {
  const checkpoint = J.serialize(M.example().purchasing);
  assert.equal(sha(checkpoint), 'ce7f576ace08f6bebfd2629ea3f1a201104c2535f0c01844213892457ad384ae');
  assert.equal(sha(J.serialize(J.create())), '80748c9737df168a4b7eaaab9ef983eec44f4c9c5499c8c29881b6e10b1a4050');
  assert.equal(J.serialize(J.restore(checkpoint)), checkpoint);
  assert.equal(sha(JSON.stringify(R.compile(J.restore(checkpoint)))), '5fd4757864efcfd59e78928edd19b7ec5f11892fbe28082cb611d0b24d10aab9');
});

test('Exact case stays read only until confirmation, then cumulatively releases, stages and approves', () => {
  const initial = S.create();
  const monitored = act(initial, 'monitor');
  assert.equal(monitored.purchasing.requests.length, 0);
  assert.throws(() => act(monitored, 'stage'), /reviewed release/);
  assert.throws(() => act(initial, 'stage'), /reviewed release/);
  assert.throws(() => S.preview(initial, 'release', 'Requester'), /actor/);
  const released = act(initial, 'release');
  const preview = S.preview(released, 'stage', S.roles.stage);
  assert.equal(released.purchasing.requests.length, 0);
  assert.deepEqual([preview.snapshot, preview.mapping.coding.asset, preview.mapping.coding.workOrder, preview.mapping.coding.netCents],
    ['ASTER-HALL-CA01-20261014-R1','aster:compressor','ASTER-WO-CA01-01',48000]);
  const staged = S.dispatch(released, preview.command);
  assert.equal(staged.purchasing.requests[0].id, S.requestId);
  assert.deepEqual(S.report(staged).costRows, []);
  const approved = act(staged, 'approve');
  const line = approved.purchasing.erp.lines[0];
  assert.deepEqual([line.po,line.quantity,line.priceCents,line.allocations[0].basisPoints],['ASTER-CA01-PO-0001',2,24000,10000]);
  const row = S.report(approved).costRows[0];
  assert.deepEqual([row.ordered,row.openCommitment,row.invoiced,row.paid],[48000,48000,0,0]);
  assert.deepEqual(S.restore(S.serialize(approved)), approved);
});

test('No arbitrary profiles, altered authority, or cross-scenario restoration', () => {
  const scoped = J.forProfile(H.id);
  assert.throws(() => J.forProfile('override'), /Unsupported/);
  assert.throws(() => scoped.restore(J.serialize(J.create())), /policy snapshot/);
  assert.throws(() => J.restore(scoped.serialize(scoped.create())), /policy snapshot/);
  assert.throws(() => S.restore(S.serialize(flow('release')).replace(H.id, 'SYN-MASTER-1')), /canonical/);
  assert.throws(() => S.restore(S.serialize(flow('release')).replaceAll(S.caseId, 'PUMP-04')), /case reference/);
  const injected = scoped.create();
  injected.master.assets[H.asset] = 'Lakeside';
  assert.throws(() => scoped.serialize(injected), /scoped policy/);
});

test('Duplicate, stale and failed writes preserve confirmed state and unrelated journal bytes', () => {
  const values = new Map([['portfolio-phase2-connected-v1', 'unchanged']]);
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  const empty = S.load(storage);
  const release = S.preview(empty.state, 'release', S.roles.release).command;
  const monitor = S.preview(empty.state, 'monitor', S.roles.monitor).command;
  const confirmed = S.commit(storage, empty, release);
  assert.equal(S.commit(storage, confirmed, release), confirmed);
  assert.throws(() => S.commit(storage, empty, release), /changed/);
  assert.throws(() => S.dispatch(confirmed.state, monitor), /different decision/);
  const stage = S.preview(confirmed.state, 'stage', S.roles.stage).command;
  assert.throws(() => S.commit({ ...storage, setItem: () => { throw Error('storage quota'); } }, confirmed, stage), /quota/);
  assert.deepEqual(S.load(storage), confirmed);
  assert.equal(values.get('portfolio-phase2-connected-v1'), 'unchanged');
});

test('Independent CA-01 receipt, posting, payment and work oracles reconcile at each stage', () => {
  let current = flow(...accepted.slice(0,3));
  const totals = () => {
    const row = S.report(current).costRows[0];
    return [row.openCommitment,row.receivedUninvoiced,row.invoiced,row.unpaid,row.paid];
  };
  assert.deepEqual(totals(), [48000,0,0,0,0]);
  current = act(current,'receive-first');
  assert.deepEqual(totals(), [48000,24000,0,0,0]);
  current = act(current,'invoice');
  assert.equal(current.purchasing.documents[0].status,'Held');
  assert.match(current.purchasing.documents[0].evaluations.at(-1).reasons.join(' '),/receipt|acceptance/i);
  assert.throws(() => act(current,'post'), /prerequisites/);
  assert.throws(() => act(current,'pay'), /prerequisites/);
  assert.throws(() => act(current,'perform'), /prerequisites/);
  current = act(current,'receive-second');
  assert.equal(current.purchasing.documents[0].status,'Ready');
  assert.deepEqual(totals(),[48000,48000,0,0,0]);
  assert.equal(act(current,'perform').work.length,1);
  current = act(current,'post');
  assert.deepEqual(totals(),[0,0,48000,48000,0]);
  current = act(current,'authorize');
  assert.deepEqual(totals(),[0,0,48000,48000,0]);
  current = act(current,'pay');
  assert.deepEqual(totals(),[0,0,48000,0,48000]);
  assert.equal(S.evidenceReport(current).latestVerified,0);
  current = act(current,'perform');
  assert.equal(S.evidenceReport(current).latestVerified,0);
  current = S.dispatch(current,S.preview(current,'verify',S.roles.verify,observations(1)).command);
  const report = S.evidenceReport(current);
  assert.equal(report.latestVerified,1);
  assert.deepEqual(totals(),[0,0,48000,0,48000]);
  assert.equal(report.work[0].poLineId,report.finances.costRows[0].lineId);
  assert.deepEqual(report.work[0].receiptIds, report.receipts.map(receipt=>receipt.id));
  assert.deepEqual(report.verificationSources.map(row=>row.celsius),[85,86]);
  assert.deepEqual(S.restore(S.serialize(current)),current);
});

test('Verifier role and evidence gates remain independent and rework appends a work version', () => {
  const first = flow(...accepted,'perform');
  for (const ids of [[],[observations(1)[0],observations(1)[0]], ...[
    'CA01-WATCH-02','CA01-UNQUALIFIED','CA01-OTHER-DUTY','CA01-ABOVE-WATCH','CA01-TOO-LATE',
  ].map(id=>[observations(1)[0],id])]) {
    assert.throws(()=>S.preview(first,'verify',S.roles.verify,ids), /verification|observations/i);
  }
  assert.throws(()=>S.preview(first,'verify',S.roles.perform,observations(1)),/actor/);
  const returned = act(first,'return'), replay = act(returned,'perform');
  assert.equal(replay.work[0].status,'returned');
  assert.throws(()=>S.preview(replay,'verify',S.roles.verify,observations(1)),/post-work/);
  const done = S.dispatch(replay,S.preview(replay,'verify',S.roles.verify,observations(2)).command);
  assert.deepEqual(done.work.map(work=>work.status),['returned','verified']);
  assert.equal(S.evidenceReport(done).latestVerified,1);
  assert.throws(()=>act(done,'return'),/prerequisites/);
});

test('Native matching holds unsupported supplier, price and currency and rejects receipt overrun', () => {
  const engine = J.forProfile(H.id);
  const base = flow(...accepted.slice(0,4)).purchasing;
  const line = base.erp.lines[0];
  const issue = { poLineId:line.id,documentId:'ASTER-CA01-BAD',supplierId:H.supplier,number:'ASTER-CA01-TEST',quantity:1,priceCents:24000,currency:'USD' };
  for (const change of [{supplierId:'SYN-SUP-01'},{priceCents:25000},{currency:'CAD'}]) {
    const next = engine.dispatch(base,{id:'mismatch',type:'import',actor:'AP',payload:{...issue,...change}});
    assert.equal(next.documents[0].status,'Held');
  }
  for (const [quantity,receiptReference] of [[2,'NEW'],[1,'ASTER-CA01-ACCEPT-01'],[.5,'FRACTIONAL']]) {
    assert.throws(()=>engine.dispatch(base,{id:'receipt',type:'receive',actor:'Receiving',payload:{poLineId:line.id,quantity,receiptReference}}), /quantity|already recorded/);
  }
});
