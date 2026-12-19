import { createPlan, order, recipe, stages } from '../model.mjs';

const original = createPlan('baseline');
export const interruptedAt = 150;
export const restorationAt = 210;
export const shiftEnd = order.due;
const interruptedBatch = 3;
const finalStage = stages.length - 1;

function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const member of Object.values(value)) freeze(member);
    Object.freeze(value);
  }
  return value;
}

const flatten = batches => batches.flatMap(({id, operations}) =>
  operations.map(({start, end}, stage) => ({batch:id, stage, start, end})));
const originalOps = flatten(original.batches);
const interrupted = originalOps.find(o => o.batch === interruptedBatch && o.stage === 0);
const remaining = interrupted.end - interruptedAt;
const unaffected = originalOps.filter(o => o.batch < interruptedBatch);
const prefix = freeze([
  ...unaffected, {...interrupted, end:interruptedAt, pause:true},
]);

// Single fixture: after the first two batches, each work center has one slot.
// B3 retains 30 minutes of completed fabrication; B4 waits for the same center.
const ready = stages.map((_, stage) =>
  Math.max(...unaffected.filter(o => o.stage === stage).map(o => o.end)));
ready[0] = restorationAt;
const affected = original.batches.filter(({id}) => id >= interruptedBatch).flatMap(({id, operations}) => {
  let priorEnd = restorationAt;
  return operations.map(({start:oldStart, end:oldEnd}, stage) => {
    const duration = id === interruptedBatch && stage === 0 ? remaining : oldEnd-oldStart;
    const start = Math.max(ready[stage], priorEnd);
    const end = start + duration;
    ready[stage] = priorEnd = end;
    return {batch:id, stage, start, end};
  });
});
const execution = freeze([...prefix, ...affected]);
export const originalSchedule = freeze(original.batches.map(({id, operations}) => ({
  batch:id, windows:operations.map(o => [{...o}]),
})));
export const revisedSchedule = freeze(original.batches.map(({id}) => ({
  batch:id, windows:stages.map((_,stage) =>
    execution.filter(o => o.batch === id && o.stage === stage).map(({start,end}) => ({start,end}))),
})));
export const originalFinish = original.batches.at(-1).end;
export const revisedFinish = revisedSchedule.at(-1).windows.at(-1).at(-1).end;

export function initialState() {
  return freeze({minute:0, released:false, interrupted:false, reported:false, restored:false,
    approved:false, resumed:false, operations:originalOps.map(({batch,stage}) =>
      ({batch,stage,status:'waiting',segments:[],started:null})), inspections:[], events:[], materialIssues:[]});
}

export function available(state) {
  if (!state.released) return ['release'];
  if (!state.interrupted) return ['interrupt'];
  const actions = [];
  if (!state.reported) actions.push('report');
  if (state.minute < restorationAt) actions.push('advance');
  if (state.minute === restorationAt && state.reported && !state.restored) actions.push('restore');
  if (state.restored && !state.approved) actions.push('approve');
  if (state.approved && !state.resumed) actions.push('resume');
  if (state.resumed && state.minute < revisedFinish) actions.push('finish');
  return actions;
}

function event(state, kind, detail = {}) {
  state.events.push({minute:state.minute, kind, ...detail});
}

function applyBoundary(state, slot, boundary) {
  const {batch,stage,start,end,pause} = slot;
  const record = state.operations.find(o => o.batch === batch && o.stage === stage);
  const detail = {batch,stage};
  if (boundary === 'start') {
    if (!['waiting','paused'].includes(record.status)) throw new Error('Operation already started');
    if (stage > 0 && state.operations.find(o => o.batch === batch && o.stage === stage-1).status !== 'complete')
      throw new Error('Prior operation is not complete');
    if (state.operations.some(o => o.stage === stage && o.status === 'underway'))
      throw new Error('Work center is already occupied');
    record.started = start;
    record.status = 'underway';
    event(state,'operation-started',detail);
    return;
  }
  if (record.status !== 'underway' || record.started !== start) throw new Error('Operation is not underway');
  record.segments.push({start,end});
  record.started = null;
  record.status = pause ? 'paused' : 'complete';
  event(state,pause ? 'operation-paused' : 'operation-completed',detail);
  if (stage === finalStage) {
    if (state.inspections.some(i => i.batch === batch)) throw new Error('Inspection already recorded');
    const inspection = {batch,minute:state.minute,accepted:order.batch,held:0,scrap:0};
    state.inspections.push(inspection);
    event(state,'inspection-recorded',{batch,accepted:inspection.accepted});
  }
}

function advance(state, target, calendar) {
  // At ties, finish a prior job before the next job takes the work center.
  const from = state.minute;
  const boundaries = calendar.flatMap(slot => [
    {slot,at:slot.end,boundary:'end',rank:0},
    {slot,at:slot.start,boundary:'start',rank:1},
  ]).filter(({at}) => at > from && at <= target)
    .sort((a,b) => a.at-b.at || a.rank-b.rank || a.slot.stage-b.slot.stage || a.slot.batch-b.slot.batch);
  for (const {slot,at,boundary} of boundaries) {
    state.minute = at;
    applyBoundary(state,slot,boundary);
  }
  state.minute = target;
}

export function transition(state, action) {
  if (!available(state).includes(action)) throw new RangeError('This step is blocked until its prerequisites are recorded.');
  const next = structuredClone(state);
  switch (action) {
    case 'release':
      next.released = true;
      next.materialIssues.push({minute:0, units:original.units,
        housings:original.units*recipe.housings,elements:original.units*recipe.elements});
      event(next,'materials-issued',{units:original.units});
      applyBoundary(next,prefix[0],'start');
      break;
    case 'interrupt':
      advance(next,interruptedAt,prefix);
      next.interrupted = true;
      event(next,'interruption-observed',{batch:interruptedBatch,stage:0});
      break;
    case 'report':
      next.reported = true;
      event(next,'operator-reported',{observedAt:interruptedAt});
      break;
    case 'advance':
      advance(next,restorationAt,prefix);
      event(next,'restoration-point-reached');
      break;
    case 'restore':
      next.restored = true;
      event(next,'center-restored');
      break;
    case 'approve':
      next.approved = true;
      event(next,'planner-approved',{forecastFinish:revisedFinish});
      break;
    case 'resume':
      next.resumed = true;
      event(next,'work-resumed',{batch:interruptedBatch,remaining});
      applyBoundary(next,affected[0],'start');
      break;
    case 'finish':
      advance(next,revisedFinish,execution);
      break;
  }
  return freeze(next);
}

export function operationProgress(state, op) {
  return op.segments.reduce((sum,{start,end}) => sum+end-start,0)
    + (op.started === null ? 0 : state.minute-op.started);
}

export function reconcile(state) {
  const issued = state.materialIssues.reduce((sum,o) => sum+o.units,0);
  const accepted = state.inspections.reduce((sum,o) => sum+o.accepted,0);
  const held = state.inspections.reduce((sum,o) => sum+o.held,0);
  const scrap = state.inspections.reduce((sum,o) => sum+o.scrap,0);
  return {orderUnits:order.units,issued,accepted,held,scrap,awaitingInspection:issued-accepted-held-scrap,notIssued:order.units-issued};
}

export function originalDuration(batch,stage) {
  const {start,end} = originalOps.find(o => o.batch === batch && o.stage === stage);
  return end-start;
}
