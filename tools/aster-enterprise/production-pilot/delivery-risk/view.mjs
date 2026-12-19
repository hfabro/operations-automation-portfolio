import { initialState, available, transition, choices, plans, cutoff, stages,
  originalSchedule, operationProgress, reconcile } from './model.mjs';

const byId = id => document.getElementById(id);
const buttons = [...document.querySelectorAll('[data-action]')];
const names = {primary:'primary',alternate:'alternate',assembly:'Assembly',inspection:'Final inspection'};
const fmt = (start,end) => start+'–'+end;
const rows = (tag, values) => values.map(value => {
  const node=document.createElement(tag);
  node.textContent=value;
  return node;
});

function showPlans() {
  const original = document.createElement('div');
  const title = document.createElement('h3');
  title.textContent='Original plan before the interruption';
  const p = document.createElement('p');
  p.textContent='Final inspection was planned for minute '+originalSchedule.at(-1).windows.at(-1).at(-1).end+'.';
  original.append(title,p);
  byId('comparison').insertBefore(original,byId('plans'));
  for (const [key,plan] of Object.entries(plans)) {
    const panel=document.createElement('article');
    panel.className='panel';
    const heading=document.createElement('h3');
    heading.textContent=choices[key];
    const summary=document.createElement('p');
    summary.textContent=key==='wait'
      ? 'Forecast: '+plan.dueUnits+' of 24 available to ship by minute 480; 6 still in Assembly. Final inspection at '+plan.finish+' only if staffing continues.'
      : 'Forecast: all '+plan.dueUnits+' available by minute '+plan.finish+'. Added alternate setup: 30 minutes ('+fmt(plan.setup.start,plan.setup.end)+').';
    const items=document.createElement('ul');
    items.className='schedule';
    items.append(...rows('li',[3,4].map(batch => 'Batch '+batch+': '+plan.operations.filter(o=>o.batch===batch)
      .map(o=>stages[o.stage]+(o.stage===0 ? ' ('+names[o.center]+')' : '')+' '+fmt(o.start,o.end)+
          (o.end>cutoff ? ' (after shift, conditional)' : '')).join('; ')+'.')));
    panel.append(heading,summary,items);
    byId('plans').append(panel);
  }
}

let state=initialState();
function status(s) {
  if (!s.released) return 'Release the order and issue its materials once.';
  if (!s.interrupted) return 'Advance time to see what stops and what can continue.';
  if (!s.reported) return 'Batch 3 stops halfway through fabrication. Record what the operator observed.';
  if (!s.lateKnown) return 'Batch 2 can finish as planned. Advance to the planner update.';
  if (!s.approved) return s.selection
    ? 'Selected, not approved: '+choices[s.selection]+'. You can still change plans.'
    : 'The primary center will not be ready until minute 360. Compare the two forecasts now.';
  if (s.selection==='move'&&!s.alternateReady) return 'Schedule approved. Record alternate readiness before setup can begin.';
  if (s.minute<360) return 'Schedule approved: '+choices[s.selection]+'. Primary Fabrication is still down.';
  if (!s.restored) return 'The expected restoration time has arrived. Record primary restoration before resuming Batch 3.';
  if (!s.resumed) return 'Primary restoration is recorded. Resume Batch 3 separately.';
  if (s.minute<cutoff) return 'Batch 3 has resumed on the primary. Advance to the deadline to see verified output.';
  return s.selection==='wait'
    ? 'Deadline: 18 units are available to ship and 6 are still in Assembly. Minute 525 is a conditional forecast, not a recorded finish.'
    : 'Deadline: all 24 units are available to ship. Batch 4 passed inspection before Batch 3. No shipment was recorded.';
}

function render() {
  const actions=available(state);
  for (const button of buttons) button.hidden=!actions.includes(button.dataset.action);
  byId('comparison').hidden=!state.lateKnown;
  const shipmentExercise=byId('shipment-exercise');
  if (shipmentExercise) shipmentExercise.hidden=state.minute!==cutoff;
  byId('clock').textContent='Minute '+state.minute+' / '+cutoff;
  byId('status').textContent=status(state);
  const {issued,accepted,held,scrap,awaitingInspection,notIssued}=reconcile(state);
  byId('balance').textContent=accepted+' available to ship (not shipped) · '+awaitingInspection+
    ' open before inspection · '+held+' held · '+scrap+' scrap · '+notIssued+' not issued.';
  const issue=state.materialIssues[0];
  byId('issue').textContent=issue ? 'One material issue: '+issued+' units, '+issue.housings+
    ' housings and '+issue.elements+' elements.' : 'No materials issued.';
  byId('inspections').replaceChildren(...rows('li',state.inspections.map(i=>
    'Batch '+i.batch+' · minute '+i.minute+' · '+i.accepted+' accepted')));
  const blocks=[1,2,3,4].map(batch=>{
    const block=document.createElement('article');
    block.className='batch';
    const heading=document.createElement('h3');
    heading.textContent='Batch '+batch;
    const list=document.createElement('ul');
    list.className='operations-list';
    list.append(...rows('li',state.operations.filter(o=>o.batch===batch).map(o=>stages[o.stage]+
      (o.stage===0 && o.center ? ' ('+names[o.center]+')' : '')+': '+o.status+
      ' · '+operationProgress(state,o)+' min worked')));
    block.append(heading,list);
    return block;
  });
  byId('operations').replaceChildren(...blocks);
  byId('history').replaceChildren(...rows('li',state.events.map(e=>
    'Minute '+e.minute+': '+e.kind.replaceAll('-',' ')+(e.batch ? ' · Batch '+e.batch : '')+
    (Number.isInteger(e.stage) ? ' · '+stages[e.stage] : '')+
    (e.center ? ' · '+names[e.center] : '')+(e.selection ? ' · '+choices[e.selection] : '')+'.')));
}

showPlans();
render();
byId('session').hidden=false;
for (const button of buttons) button.addEventListener('click',()=>{
  state=transition(state,button.dataset.action);
  render();
  if (['wait','move'].includes(button.dataset.action)) return;
  if (state.minute===cutoff) byId('record-title').focus();
  else byId('step-title').focus();
});
byId('record-title').tabIndex=-1;
byId('reset').addEventListener('click',()=>{
  state=initialState();
  render();
  byId('step-title').focus();
});
