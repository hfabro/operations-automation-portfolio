import { stages } from '../model.mjs';
import { initialState, available, transition, reconcile, operationProgress, originalDuration,
  originalSchedule, revisedSchedule, originalFinish, revisedFinish, shiftEnd } from './model.mjs';

const $ = id => document.getElementById(id);
const actionButtons = Array.from(document.querySelectorAll('[data-action]'));
let state = initialState();

const statusText = s => {
  if (!s.released) return 'Release the order to record the one material issue and begin Fabrication.';
  if (!s.interrupted) return 'The order is released. Advance to minute 150 to see the Fabrication interruption.';
  if (!s.reported && s.minute === 150) return 'Batch 3 paused after 30 of 60 minutes of fabrication. Batch 1’s inspection is recorded, Batch 2 is in assembly, and Batch 4 is waiting. Record the operator report. You can advance unaffected work with or without the report.';
  if (!s.reported) return 'Batch 2 completed inspection at minute 195. Affected work is still blocked. Record the operator report before recording restoration.';
  if (s.minute === 150) return 'The operator report is recorded. Advance unaffected work to minute 210; this does not restore Fabrication or restart work.';
  if (!s.restored) return 'Batch 2’s inspection is recorded. Record that Fabrication is restored at minute 210; restoration does not restart work.';
  if (!s.approved) return 'Fabrication is restored, but Batches 3 and 4 are still blocked. Review and approve the revised schedule.';
  if (!s.resumed) return 'The planner approved the revision. Batch 3 is still paused and Batch 4 is waiting. Resume affected work as a separate step.';
  if (s.minute < revisedFinish) return 'Batch 3 resumed with 30 minutes of fabrication left. Batch 4 will wait for that work center. Advance to verify the remaining inspections.';
  return 'All four inspections are recorded. The last one finished at minute 375, with 24 accepted units and no second material issue.';
};

function node(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}
const minutes = ({start,end}) => start + '–' + end;
function schedule(target, rows) {
  const list = node('ol',undefined,'schedule');
  for (const {batch,windows} of rows) {
    const li = node('li');
    li.append(node('strong','Batch ' + batch));
    windows.forEach((parts,i) => li.append(node('span',stages[i] + ': ' + parts.map(minutes).join(' + '))));
    list.append(li);
  }
  $(target).replaceChildren(list);
}
const statusLabels = {waiting:'Waiting', underway:'Underway', paused:'Paused', complete:'Complete'};
function operations() {
  const cards = [];
  for (const {batch} of originalSchedule) {
    const article = node('article',undefined,'batch');
    article.append(node('h3','Batch ' + batch));
    const list = node('ul',undefined,'operations-list');
    for (const op of state.operations.filter(o => o.batch === batch)) {
      const duration = originalDuration(batch,op.stage);
      const work = operationProgress(state,op);
      const elapsed = work === 0 ? '' : ' · ' + work + ' of ' + duration + ' min';
      const recorded = state.released ? statusLabels[op.status] : 'Not released';
      const history = op.segments.length ? ' · recorded ' + op.segments.map(minutes).join(' + ') : '';
      list.append(node('li',stages[op.stage] + ': ' + recorded + elapsed + history));
    }
    article.append(list);
    cards.push(article);
  }
  $('operations').replaceChildren(...cards);
}
const eventText = {
  'materials-issued': e => 'Material issued once for ' + e.units + ' units.',
  'interruption-observed': () => 'Fabrication interruption observed.',
  'operator-reported': e => 'Operator report recorded for the minute ' + e.observedAt + ' interruption.',
  'restoration-point-reached': () => 'Unaffected work advanced; Fabrication is still blocked.',
  'center-restored': () => 'Fabrication restored. Approval still required.',
  'planner-approved': () => 'Planner approved the revised schedule.',
  'work-resumed': e => 'Batch ' + e.batch + ' resumed with ' + e.remaining + ' minutes left in Fabrication.',
  'operation-started': e => 'Batch ' + e.batch + ' started ' + stages[e.stage] + '.',
  'operation-paused': e => 'Batch ' + e.batch + ' paused in ' + stages[e.stage] + '.',
  'operation-completed': e => 'Batch ' + e.batch + ' completed ' + stages[e.stage] + '.',
  'inspection-recorded': e => 'Batch ' + e.batch + ': ' + e.accepted + ' accepted at inspection.',
};
function render() {
  const allowed = available(state);
  actionButtons.forEach(button => {
    button.disabled = !allowed.includes(button.dataset.action);
    button.hidden = button.disabled;
  });
  $('reset').disabled = !state.released;
  $('clock').textContent = 'Minute ' + state.minute + ' / ' + shiftEnd;
  $('status').textContent = statusText(state);
  $('original-note').textContent = (state.released ? 'Released plan, kept as recorded. ' : 'Not yet released. ')
    + 'Final inspection: minute ' + originalFinish + ' of ' + shiftEnd + '.';
  $('revised-note').textContent = state.interrupted
    ? (state.resumed ? 'Approved and resumed. ' : state.approved ? 'Approved, but work has not resumed. Conditional until then. '
      : 'Conditional on restoration, approval and resumption at minute 210. ')
      + 'Forecast final inspection: minute ' + revisedFinish + ' of ' + shiftEnd + '.'
    : 'No revised forecast yet.';
  if (state.interrupted) schedule('revised',revisedSchedule);
  else $('revised').replaceChildren();
  operations();
  const {issued,accepted,awaitingInspection,held,scrap,notIssued} = reconcile(state);
  $('balance').textContent = 'Issued: ' + issued + '. Accepted: ' + accepted + '. Awaiting inspection: '
    + awaitingInspection + '. Held: ' + held + '. Scrap: ' + scrap + '. Not issued: ' + notIssued + '.';
  const issue = state.materialIssues[0];
  $('issue').textContent = issue
    ? 'One issue at minute 0: ' + issue.housings + ' housings and ' + issue.elements + ' filter elements.'
    : 'No materials issued.';
  $('inspections').replaceChildren(...(state.inspections.length
    ? state.inspections.map(e => node('li','Batch ' + e.batch + ' at minute ' + e.minute + ': ' + e.accepted + ' accepted.'))
    : [node('li','No recorded inspections yet.')]));
  $('history').replaceChildren(...(state.events.length
    ? state.events.map(e => node('li','Minute ' + e.minute + ': ' + eventText[e.kind](e)))
    : [node('li','No recorded events yet.')]));
}
function nextFocus() {
  (actionButtons.find(button => !button.disabled) ?? $('operations-title')).focus();
}
for (const button of actionButtons) button.addEventListener('click',() => {
  state = transition(state,button.dataset.action);
  render();
  nextFocus();
});
$('reset').addEventListener('click',() => {
  state = initialState();
  render();
  nextFocus();
});
schedule('original',originalSchedule);
render();
$('session').hidden = false;
