import { exactFields, scopedJournal } from '../../scripts/scoped-case-journal.mjs';

export const fixture = Object.freeze({
  scope: 'aster-hall-ladder', source: 'ASTER-HALL-LADDER-202611-R1', effective: '2026-11-16',
  site: 'aster-enterprise:hall', zone: 'aster:logistics', place: 'Materials & staging',
  asset: 'ASTER-LAD-01', occurrence: 'ASTER-LAD-01-202611-R1', period: 'November 2026',
  corrective: 'ASTER-LAD-01-CA-01', replacement: 'ASTER-LAD-02',
  inspectionEvidence: 'ASTER-LAD-EVIDENCE-01', replacementEvidence: 'ASTER-LAD-CANDIDATE-02'
});

export const roles = Object.freeze({
  inspect: 'Inspector', 'not-found': 'Inspector', disposition: 'Safety reviewer',
  stage: 'Facilities planner', perform: 'Technician', return: 'Independent verifier', verify: 'Independent verifier'
});

export const checklist = Object.freeze([
  ['sideRails', 'Side rails', ['Pass', 'Fail']],
  ['steps', 'Steps / rungs', ['Pass', 'Fail']],
  ['feet', 'Feet', ['Pass', 'Fail']],
  ['labels', 'Labels', ['Pass', 'Review', 'Fail']],
  ['hardware', 'Hardware', ['Pass', 'Fail']],
  ['removeFromService', 'Remove from service in this scenario?', ['No', 'Yes']]
].map(([id, label, options]) => Object.freeze({ id, label, options: Object.freeze(options) })));

export const key = 'portfolio-aster-ladder-v1';
export const guidedResponses = Object.freeze({
  sideRails: 'Fail', steps: 'Pass', feet: 'Pass', labels: 'Pass', hardware: 'Pass', removeFromService: 'Yes'
});

export function evaluateResponses(responses) {
  exactFields(responses, checklist.map(item => item.id));
  if (checklist.some(item => !item.options.includes(responses[item.id]))) throw Error('Record all six supported responses.');
  const criticalResponses = checklist.filter(item => item.id !== 'labels' &&
    ['Fail', 'Yes'].includes(responses[item.id])).length;
  return { criticalResponses, exception: criticalResponses > 0 || responses.labels !== 'Pass',
    correctiveRequired: criticalResponses > 0 || responses.labels === 'Fail' };
}

function exactIdentity(payload) {
  if (payload.asset !== fixture.asset || payload.occurrence !== fixture.occurrence) {
    throw Error('Asset and inspection occurrence must match the case source.');
  }
}

function initial() {
  return { occurrence: null, original: 'Active', corrective: null, decision: null, staged: false,
    replacement: 'Unavailable', work: [] };
}

function inspect(state, payload) {
  exactFields(payload, ['asset', 'occurrence', 'identity', 'responses', 'evidence']);
  exactIdentity(payload);
  if (state.occurrence || !['qr', 'manual'].includes(payload.identity)) throw Error('Occurrence already recorded or identity unresolved.');
  const outcome = evaluateResponses(payload.responses);
  if (payload.evidence !== (outcome.exception ? fixture.inspectionEvidence : null)) {
    throw Error('An exception requires the admitted fictional evidence record.');
  }
  return { ...state, occurrence: { status: 'Performed', ...payload, ...outcome },
    corrective: outcome.correctiveRequired ? fixture.corrective : null,
    original: outcome.criticalResponses ? 'Out of service' : outcome.exception ? 'Review required' : 'Active' };
}

function disposition(state, payload) {
  exactFields(payload, ['case', 'asset', 'decision', 'evidence']);
  if (payload.case !== state.corrective || payload.asset !== fixture.asset || !state.occurrence?.criticalResponses ||
      state.decision || !['replace', 'hold'].includes(payload.decision) || payload.evidence !== fixture.inspectionEvidence) {
    throw Error('An unreviewed critical case and matching safety evidence are required.');
  }
  return { ...state, decision: payload.decision, replacement: payload.decision === 'replace' ? 'Pending verification' : 'Unavailable' };
}

function recordWork(state, payload) {
  exactFields(payload, ['case', 'asset', 'replacement', 'evidence']);
  const previous = state.work.at(-1);
  const version = state.work.length + 1;
  if (payload.case !== state.corrective || payload.asset !== fixture.asset || payload.replacement !== fixture.replacement ||
      !state.staged || version > 2 || previous && previous.status !== 'Returned' ||
      payload.evidence !== 'ASTER-LAD-WORK-' + version) throw Error('Staged work or a reviewed return is required.');
  return { ...state, work: [...state.work, { id: fixture.corrective + '-V' + version, version, status: 'Awaiting review',
    performer: roles.perform, evidence: payload.evidence }] };
}

function reviewWork(state, action, payload) {
  exactFields(payload, ['case', 'work', 'evidence']);
  const latest = state.work.at(-1);
  const accept = action === 'verify';
  const expectedVersion = accept ? 2 : 1;
  if (payload.case !== state.corrective || latest?.status !== 'Awaiting review' || payload.work !== latest.id ||
      latest.version !== expectedVersion || payload.evidence !== 'ASTER-LAD-' + action.toUpperCase() + '-' + expectedVersion) {
    throw Error('Review the latest eligible work version with the admitted independent evidence.');
  }
  const reviewed = { ...latest, status: accept ? 'Verified' : 'Returned', reviewer: roles[action], reviewEvidence: payload.evidence };
  const work = [...state.work.slice(0, -1), reviewed];
  return accept ? { ...state, work, original: 'Retired', replacement: 'Ready in scenario' } : { ...state, work };
}

function reduce(state, { action, payload }) {
  switch (action) {
    case 'inspect': return inspect(state, payload);
    case 'not-found':
      exactFields(payload, ['asset', 'occurrence']);
      exactIdentity(payload);
      if (state.occurrence) throw Error('This inspection occurrence already has a record.');
      return { ...state, occurrence: { ...payload, status: 'Not found' }, original: 'Unresolved' };
    case 'disposition': return disposition(state, payload);
    case 'stage':
      exactFields(payload, ['case', 'replacement', 'evidence']);
      if (payload.case !== state.corrective || payload.replacement !== fixture.replacement ||
          payload.evidence !== fixture.replacementEvidence || state.decision !== 'replace' || state.staged) {
        throw Error('A reviewed replacement decision and the supplied candidate are required.');
      }
      return { ...state, staged: true };
    case 'perform': return recordWork(state, payload);
    case 'return':
    case 'verify': return reviewWork(state, action, payload);
    default: throw Error('Unsupported ladder command.');
  }
}

export const journal = scopedJournal({
  format: 'aster-ladder-checkpoint', scope: fixture.scope, source: fixture.source, key, roles, initial, reduce
});

export function measures(state) {
  const occurrence = state.occurrence;
  const performed = occurrence?.status === 'Performed';
  const verified = state.work.at(-1)?.status === 'Verified';
  return { expected: 1, performed: Number(performed), passed: Number(performed && !occurrence.exception),
    unresolvedIdentity: Number(occurrence?.status === 'Not found'), criticalOccurrences: Number(!!occurrence?.criticalResponses),
    criticalResponses: occurrence?.criticalResponses ?? 0, correctiveCases: Number(!!state.corrective),
    openCases: Number(!!state.corrective && !verified), verifiedCases: Number(verified),
    originalAvailable: ['Unresolved', 'Review required'].includes(state.original) ? null : Number(state.original === 'Active'),
    originalRetired: Number(state.original === 'Retired'), replacementAvailable: Number(state.replacement === 'Ready in scenario'),
    financialAmount: null };
}

export function report(checkpoint) {
  const { state, commands } = checkpoint;
  return { format: 'aster-ladder-case-report', version: 1, scope: fixture, revision: commands.length, measures: measures(state),
    occurrence: state.occurrence, disposition: { original: state.original, corrective: state.corrective, decision: state.decision,
      replacement: state.replacement }, work: state.work, history: commands,
    boundary: 'Fictional simulation. Financial activity and physical safety certification are outside the modeled scope.' };
}
