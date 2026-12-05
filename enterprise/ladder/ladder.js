import { checkpointLimit } from '../../scripts/scoped-case-journal.js';
import { checklist, evaluateResponses, fixture as F, guidedResponses, journal, key, measures, report, roles }
  from './ladder-case.js';

const get = id => document.getElementById(id);
const put = (id, value) => { get(id).textContent = value; };
const html = (id, value) => { get(id).innerHTML = value; };
const esc = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const facts = rows => rows.map(([label, value]) => '<div><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>').join('');
const choice = (id, label, values, placeholder) => '<div class="ladder-field"><label for="' + id + '">' + esc(label) +
  '</label><select id="' + id + '"><option value="">' + esc(placeholder) + '</option>' +
  values.map(([value, name]) => '<option value="' + esc(value) + '">' + esc(name) + '</option>').join('') + '</select></div>';
const button = (action, label, primary = true) => '<button type="button" class="button button-' + (primary ? 'primary' : 'secondary') +
  '" data-command="' + action + '">' + esc(label) + '</button>';

const identity = { asset: F.asset, occurrence: F.occurrence };
const mappedWork = { case: F.corrective, asset: F.asset, replacement: F.replacement };
const inspectionStage = ['Record the inspection', 'Resolve the fictional asset identity and record the six responses.'];
const actionLabels = { inspect: 'Record inspection', 'not-found': 'Record not found', disposition: 'Record disposition',
  stage: 'Stage replacement work', perform: 'Record work evidence', return: 'Return work', verify: 'Verify revised work' };
const dialog = get('case-dialog');
let current = { raw: null, ...journal.empty() };
let invalid = false, pending = null, fileGeneration = 0;

try {
  current.raw = sessionStorage.getItem(key);
  if (current.raw !== null) current = { raw: current.raw, ...journal.restore(current.raw) };
} catch (error) {
  invalid = true;
  put('recovery-status', 'The saved case could not be opened. Review an exact checkpoint or reset this case. ' + error.message);
}

function step() {
  const { occurrence, corrective, decision, staged, work } = current.state;
  const latest = work.at(-1);
  if (!occurrence) return { index: 0, action: 'inspect', heading: inspectionStage[0], copy: inspectionStage[1] };
  if (!corrective || !occurrence.criticalResponses) return { index: -1, heading: 'Inspection record complete',
    copy: occurrence.status === 'Not found' ? 'Asset identity remains unresolved. No inspection or replacement was recorded.' :
      occurrence.exception ? 'The label exception needs separate review. This case admits replacement only for a critical finding.' :
        'This occurrence passed. It created no corrective case or replacement action.' };
  if (!decision) return { index: 1, action: 'disposition', heading: 'Review the out-of-service disposition',
    copy: 'The critical finding opened one corrective case. Choose whether to use the supplied replacement candidate or keep the case on hold.' };
  if (decision === 'hold') return { index: -1, heading: 'Corrective case on hold',
    copy: 'The original stays out of service. The reviewed hold leaves replacement unavailable.' };
  if (!staged) return { index: 2, action: 'stage', heading: 'Stage the replacement scope',
    copy: 'Correlate the separate candidate ASTER-LAD-02 and its supplied evidence with this corrective case.' };
  if (!latest || latest.status === 'Returned') return { index: 3, action: 'perform', heading: latest ? 'Record revised work' : 'Record work evidence',
    copy: latest ? 'Version 2 includes the original-retirement record and the missing replacement readiness evidence.' :
      'Version 1 provides the retirement proposal. The independently reviewed replacement readiness record is still missing.' };
  if (latest.status === 'Verified') return { index: -1, heading: 'Corrective case verified',
    copy: 'The original remains retired. The replacement is ready within this scenario. Both work versions and the failed inspection remain in the evidence.' };
  return { index: 4, action: latest.version === 1 ? 'return' : 'verify',
    heading: latest.version === 1 ? 'Return incomplete work' : 'Independently verify the revised work',
    copy: latest.version === 1 ? 'Version 1 lacks replacement readiness evidence. Return it with the documented exception.' :
      'Review the admitted retirement and readiness evidence for version 2. Verification closes this corrective case.' };
}

function controls(next) {
  if (invalid || !next.action) return '';
  const role = choice('case-role', 'Acting role', Object.values(roles).filter((value, index, all) => all.indexOf(value) === index)
    .map(value => [value, value]), 'Choose a simulated role');
  if (next.action === 'inspect') {
    const fields = choice('case-identity-method', 'Asset identification',
      [['qr', 'Simulated QR · ' + F.asset], ['manual', 'Manual confirmation · ' + F.asset]], 'Choose an identification method') +
      checklist.map(item => choice('check-' + item.id, item.label, item.options.map(option => [option, option]), 'Choose a response')).join('');
    return '<div class="ladder-actions">' + button('guided', 'Load fictional finding', false) +
      '</div><div class="ladder-checks">' + role + fields + '</div><div class="ladder-actions">' + button('inspect', 'Preview inspection') +
      button('not-found', 'Record not found', false) + '</div>';
  }
  const decision = next.action === 'disposition' ? choice('case-decision', 'Disposition decision',
    [['replace', 'Use the supplied replacement candidate'], ['hold', 'Hold the corrective case']], 'Choose a decision') : '';
  return '<div class="ladder-checks">' + role + decision + '</div><div class="ladder-actions">' +
    button(next.action, 'Preview ' + ({ disposition: 'disposition', stage: 'work scope', perform: 'work record',
      return: 'return', verify: 'verification' })[next.action]) + '</div>';
}

function draw() {
  const { state, commands } = current;
  const next = step();
  html('case-identity', facts([['Original / replacement', F.asset + ' / ' + F.replacement],
    ['Inspection occurrence', F.occurrence], ['Review period', F.period], ['Case revision', commands.length]]));
  html('workflow-action', '<h2 id="workspace-title" tabindex="-1">' + esc(invalid ? 'Review saved case' : next.heading) +
    '</h2><p>' + esc(invalid ? 'Use Downloads and recovery to review a saved checkpoint or reset this case.' : next.copy) + '</p>');
  html('case-controls', controls(next));
  const done = [!!state.occurrence, !!state.decision, state.staged, !!state.work.length, state.work.at(-1)?.status === 'Verified'];
  const labels = [['Inspect', 'Inspector'], ['Review disposition', 'Safety reviewer'], ['Stage corrective work', 'Facilities planner'],
    ['Record work', 'Technician'], ['Verify or return', 'Independent verifier']];
  html('case-steps', labels.map(([label, role], index) => '<li' +
    (index === next.index && !invalid ? ' aria-current="step"' : '') + '><strong>' + esc(label) + '</strong><span>' +
    esc(role + (done[index] ? ' · Recorded' : index === next.index && !invalid ? ' · Current' : '')) + '</span></li>').join(''));
  const m = measures(state);
  html('case-metrics', facts([['Inspections performed / expected', m.performed + ' / ' + m.expected],
    ['Inspection outcomes passed', m.passed], ['Critical responses / occurrences', m.criticalResponses + ' / ' + m.criticalOccurrences],
    ['Open / verified corrective cases', m.openCases + ' / ' + m.verifiedCases], ['Original asset', state.original],
    ['Replacement asset', state.replacement]]));
  const occurrence = state.occurrence;
  const inspectionRows = occurrence ? [['Outcome', occurrence.criticalResponses ? 'Critical exception' :
    occurrence.exception ? 'Review required' : occurrence.status === 'Performed' ? 'Passed' : occurrence.status],
  ['Asset / occurrence', F.asset + ' / ' + F.occurrence], ['Identification', { qr: 'Simulated QR', manual: 'Manual confirmation' }[occurrence.identity] ?? 'Unresolved']] : [];
  if (occurrence?.responses) {
    for (const item of checklist) inspectionRows.push([item.label, occurrence.responses[item.id]]);
    if (occurrence.evidence) inspectionRows.push(['Admitted evidence', occurrence.evidence + ' · Fictional checklist exception']);
  }
  html('inspection-evidence', occurrence ? '<dl class="ladder-facts">' + facts(inspectionRows) + '</dl>' : '<p>The expected occurrence is open.</p>');
  const caseRows = [['Corrective case', state.corrective ?? 'None recorded'], ['Reviewed decision',
    { replace: 'Use supplied replacement candidate', hold: 'Hold open' }[state.decision] ?? 'None recorded']];
  html('work-evidence', '<dl class="ladder-facts">' + facts(caseRows) + '</dl>' + (state.work.length
    ? '<ol class="ladder-work-list">' + state.work.map(item => '<li><strong>' + esc('Version ' + item.version + ' · ' + item.status) +
      '</strong><span>' + esc(item.id + ' · ' + item.performer + ' · ' + item.evidence) + '</span>' +
      (item.reviewer ? '<span>' + esc(item.reviewer + ' · ' + item.reviewEvidence) + '</span>' : '') + '</li>').join('') + '</ol>'
    : '<p>No work evidence recorded.</p>'));
  html('case-journal', commands.length ? commands.map(item => '<li><strong>' + esc(actionLabels[item.action]) +
    '</strong><span>' + esc(item.actor + ' · ' + item.id + ' · ' + item.source) + '</span></li>').join('') : '<li>No commands saved.</li>');
  get('download-report').disabled = get('download-checkpoint').disabled = invalid;
}

function payload(action) {
  const state = current.state;
  switch (action) {
    case 'inspect': {
      const responses = Object.fromEntries(checklist.map(item => [item.id, get('check-' + item.id).value]));
      return { ...identity, identity: get('case-identity-method').value, responses,
        evidence: evaluateResponses(responses).exception ? F.inspectionEvidence : null };
    }
    case 'not-found': return identity;
    case 'disposition': return { case: F.corrective, asset: F.asset, decision: get('case-decision').value, evidence: F.inspectionEvidence };
    case 'stage': return { case: F.corrective, replacement: F.replacement, evidence: F.replacementEvidence };
    case 'perform': return { ...mappedWork, evidence: 'ASTER-LAD-WORK-' + (state.work.length + 1) };
    case 'return':
    case 'verify': return { case: F.corrective, work: state.work.at(-1).id, evidence: 'ASTER-LAD-' +
        action.toUpperCase() + '-' + state.work.at(-1).version };
    default: throw Error('Choose an available action.');
  }
}

function presentReview(title, message, rows, nextRaw, kind) {
  pending = { previousRaw: current.raw, nextRaw, kind };
  put('review-title', title);
  put('review-message', message);
  html('review-facts', facts(rows));
  put('review-error', '');
  dialog.showModal();
}

function preview(action) {
  const role = get('case-role').value;
  if (role !== roles[action]) throw Error('Choose the ' + roles[action] + ' role for this action.');
  const command = journal.command(current.commands.length, action, role, payload(action));
  const next = journal.preview(current.raw, command);
  const rows = [['Acting role', role], ['Source / destination', F.source + ' → ' + F.occurrence],
    ['Expected revision', current.commands.length], ['Original disposition', next.state.original],
    ['Replacement disposition', next.state.replacement]];
  if (next.state.corrective) rows.push(['Corrective case', next.state.corrective]);
  if (action === 'disposition') rows.push(['Decision', next.state.decision === 'replace' ? 'Use supplied replacement candidate' : 'Hold open']);
  if (command.payload.evidence) rows.push(['Evidence reference', command.payload.evidence]);
  if (action === 'inspect') rows.push(['Inspection responses', checklist.map(item =>
    item.label + ' · ' + command.payload.responses[item.id]).join(' / ')]);
  presentReview(actionLabels[action], 'Confirm this change to the scoped fictional case journal.', rows, next.raw, 'action');
}

get('case-controls').addEventListener('click', event => {
  const command = event.target.closest('[data-command]')?.dataset.command;
  if (!command) return;
  fileGeneration++;
  if (command === 'guided') {
    get('case-identity-method').value = 'qr';
    for (const item of checklist) get('check-' + item.id).value = guidedResponses[item.id];
    put('case-status', 'Fictional findings loaded for review.');
    return;
  }
  try { preview(command); } catch (error) { put('case-status', error.message); }
});

get('cancel-action').onclick = () => dialog.close();
dialog.addEventListener('close', () => { if (!dialog.open) pending = null; });
get('confirm-action').onclick = () => {
  if (!pending) return;
  try {
    const { previousRaw, nextRaw, kind } = pending;
    current = journal.recover(sessionStorage, previousRaw, nextRaw);
    invalid = false;
    dialog.close();
    draw();
    put('case-status', kind === 'action' ? 'Confirmed case revision ' + current.commands.length + '.' : '');
    if (kind === 'action') get('workspace-title').focus();
    else {
      put('recovery-status', kind === 'reset' ? 'Only this case was reset.' : 'Checkpoint restored at revision ' + current.commands.length + '.');
      get(kind === 'reset' ? 'reset-case' : 'checkpoint-file').focus();
    }
  } catch (error) { put('review-error', error.message + ' No change was confirmed.'); }
};

get('checkpoint-file').addEventListener('change', async event => {
  const input = event.currentTarget;
  const candidate = input.files[0];
  input.value = '';
  if (!candidate) return;
  const attempt = ++fileGeneration;
  const previous = current.raw;
  try {
    if (candidate.size > checkpointLimit) throw Error('Checkpoint exceeds the 32 KiB limit.');
    const data = await candidate.arrayBuffer();
    if (attempt !== fileGeneration || previous !== current.raw || dialog.open) return;
    const raw = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(data);
    const restored = journal.restore(raw);
    presentReview('Restore this checkpoint?', 'The checkpoint replaces the journal for this case after confirmation.',
      [['Source case', F.occurrence], ['Current revision', invalid ? 'Unreadable' : current.commands.length],
        ['Checkpoint revision', restored.commands.length], ['Original disposition', restored.state.original],
        ['Replacement disposition', restored.state.replacement]], raw, 'restore');
  } catch (error) {
    if (attempt === fileGeneration) put('recovery-status', error.message);
  }
});
get('reset-case').onclick = () => {
  fileGeneration++;
  presentReview('Reset this case?', 'Reset removes the confirmed commands for this ladder case.',
    [['Source case', F.occurrence], ['Current revision', invalid ? 'Unreadable' : current.commands.length]], null, 'reset');
};

function download(name, data) {
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  put('recovery-status', 'Download prepared for revision ' + current.commands.length + '.');
}
get('download-report').onclick = () => download('aster-ladder-case-report.json', JSON.stringify(report(current), null, 2) + '\n');
get('download-checkpoint').onclick = () => download('aster-ladder-checkpoint.json', journal.serialize(current.commands));
draw();
get('ladder-app').hidden = false;
get('ladder-startup').hidden = true;
