import { order, stages } from '../model.mjs';
import { initialState as baseline, transition as priorStep, originalSchedule,
  originalDuration, reconcile, operationProgress } from '../disruption/model.mjs';

export { reconcile, operationProgress, stages, originalSchedule };
export const cutoff = order.due;
const lateRestoration = 360;
const decisionAt = 210;
const primary = 'primary', alternate = 'alternate', assembly = 'assembly', inspection = 'inspection';
const centers = [primary, assembly, inspection];
export const choices = {wait:'Wait for the primary center', move:'Move Batch 4 to the alternate'};
const slot = (batch, stage, center, start, end) => ({batch,stage,center,start,end});
const history = originalSchedule.slice(0,2).flatMap(({batch,windows}) =>
  windows.flatMap((window,stage) => window.map(({start,end}) => slot(batch,stage,centers[stage],start,end))));
const paused = {...originalSchedule[2].windows[0][0], end:150};
history.push(slot(3,0,primary,paused.start,paused.end));

function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const member of Object.values(value)) freeze(member);
    Object.freeze(value);
  }
  return value;
}

function buildPlan(selection) {
  const slots = [];
  const moved = selection === 'move';
  const ready = [lateRestoration, ...centers.slice(1).map(center =>
    Math.max(...history.filter(o => o.center === center).map(o => o.end)))];
  const setup = moved ? {center:alternate,start:decisionAt,end:decisionAt+30} : null;
  for (const batch of moved ? [4,3] : [3,4]) {
    const onAlternate = moved && batch === 4;
    let predecessor = onAlternate ? setup.end : lateRestoration;
    for (const [stage,center] of centers.entries()) {
      const start = onAlternate && stage === 0 ? predecessor : Math.max(predecessor,ready[stage]);
      const duration = originalDuration(batch,stage) - (batch === 3 && stage === 0 ? paused.end-paused.start : 0);
      const end = start + duration;
      slots.push(slot(batch,stage,onAlternate && stage === 0 ? alternate : center,start,end));
      predecessor = end;
      if (!(onAlternate && stage === 0)) ready[stage] = end;
    }
  }
  const operations = [...history,...slots];
  const projectedInspections = operations.filter(o=>o.stage === 2).sort((a,b)=>a.end-b.end);
  return {operations,slots,setup, finish:projectedInspections.at(-1).end,
    dueUnits:projectedInspections.filter(o=>o.end<=cutoff).length*order.batch};
}
export const plans = freeze({wait:buildPlan('wait'),move:buildPlan('move')});

export function initialState() {
  return freeze({...baseline(), lateKnown:false, selection:null, alternateReady:false, setupDone:false});
}

export function available(s) {
  if (!s.released) return ['release'];
  if (!s.interrupted) return ['interrupt'];
  if (!s.reported) return ['report'];
  if (!s.lateKnown) return ['learn'];
  if (!s.approved) return ['wait','move',...(s.selection ? ['approve'] : [])];
  if (s.selection === 'move' && !s.alternateReady) return ['ready'];
  if (s.minute < lateRestoration) return ['to360'];
  if (!s.restored) return ['restore'];
  if (!s.resumed) return ['resume'];
  if (s.minute < cutoff) return ['finish'];
  return [];
}

function record(s,kind,detail={}) {
  s.events.push({minute:s.minute,kind,...detail});
}
const operation = (s,batch,stage) => s.operations.find(o=>o.batch===batch && o.stage===stage);

function start(s,job) {
  const {batch,stage,center} = job;
  const op = operation(s,batch,stage);
  if (!['waiting','paused'].includes(op.status) ||
      (stage>0 && operation(s,batch,stage-1).status!=='complete') ||
      s.operations.some(o=>o.status==='underway' && o.center===center))
    throw new Error('Operation prerequisites or capacity not met');
  if ((center===primary && (!s.restored || !s.resumed)) ||
      (center===alternate && (batch!==4 || !s.alternateReady || !s.setupDone)))
    throw new Error('Fabrication center is not ready for this batch');
  op.started = s.minute;
  op.status = 'underway';
  op.center = center;
  record(s,'operation-started',{batch,stage,center});
}

function complete(s,job) {
  const {batch,stage,center} = job;
  const op = operation(s,batch,stage);
  if (op.status!=='underway' || op.started!==job.start) throw new Error('Operation is not underway');
  op.segments.push({start:job.start,end:job.end});
  op.started = null;
  op.status = 'complete';
  record(s,'operation-completed',{batch,stage,center});
  if (stage===2) {
    if (s.inspections.some(i=>i.batch===batch)) throw new Error('Inspection already recorded');
    s.inspections.push({batch,minute:s.minute,accepted:order.batch,held:0,scrap:0});
    record(s,'inspection-recorded',{batch,accepted:order.batch});
  }
}

function advance(s,target,{holdPrimary=false}={}) {
  if (target > cutoff || target < s.minute) throw new RangeError('Outside the authorized shift');
  const p = plans[s.selection];
  const boundaries = p.slots.flatMap(job=>[
    {at:job.end,rank:0,run:()=>complete(s,job)},
    {at:job.start,rank:1,run:()=>start(s,job)},
  ]);
  if (p.setup) boundaries.push({at:p.setup.end,rank:0,run:()=>{
    s.setupDone = true; record(s,'alternate-setup-completed');
  }});
  const from = s.minute;
  for (const b of boundaries.filter(b=>b.at>from && b.at<=target &&
      !(holdPrimary && b.at===lateRestoration && b.rank===1))
      .sort((a,b)=>a.at-b.at || a.rank-b.rank)) {
    s.minute=b.at;
    b.run();
  }
  s.minute=target;
}

export function transition(s,action) {
  if (!available(s).includes(action)) throw new RangeError('This step is blocked until its prerequisites are recorded.');
  if (['release','interrupt','report','learn'].includes(action)) {
    const base = priorStep(s,action==='learn' ? 'advance' : action);
    if (action!=='learn') return base;
    // The old fixture calls this restoration-point-reached. Retain its actual upstream
    // work but not this label: primary restoration has not happened in this scenario.
    const next = structuredClone(base);
    if (next.events.pop()?.kind !== 'restoration-point-reached')
      throw new Error('The baseline no longer ends at the expected handoff');
    next.lateKnown=true;
    record(next,'late-restoration-learned',{expectedAt:lateRestoration});
    return freeze(next);
  }
  const next = structuredClone(s);
  if (action==='wait' || action==='move') next.selection=action;
  if (action==='approve') {
    next.approved=true;
    record(next,'planner-approved',{selection:next.selection});
  }
  if (action==='ready') {
    next.alternateReady=true;
    record(next,'alternate-readiness-recorded',{batch:4});
    record(next,'alternate-setup-started',{batch:4});
  }
  if (action==='to360') advance(next,lateRestoration,{holdPrimary:true});
  if (action==='restore') {
    next.restored=true;
    record(next,'primary-restoration-recorded');
  }
  if (action==='resume') {
    next.resumed=true;
    record(next,'primary-execution-resumed',{batch:3});
    start(next,plans[next.selection].slots.find(o=>o.batch===3 && o.stage===0));
  }
  if (action==='finish') {
    advance(next,cutoff);
    record(next,'shift-cutoff');
  }
  return freeze(next);
}
