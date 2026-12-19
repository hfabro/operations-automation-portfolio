import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlan, stages } from '../model.mjs';
import { initialState, transition, available, operationProgress, reconcile, originalDuration,
  originalSchedule, revisedSchedule, originalFinish, revisedFinish, shiftEnd } from './model.mjs';

const play = (...actions) => actions.reduce(transition,initialState());
const disrupted = ['release','interrupt'];
const recovery = ['report','advance','restore','approve','resume'];
const op = (s,batch,stage) => s.operations.find(o => o.batch === batch && o.stage === stage);
const all = [...disrupted,...recovery,'finish'];

test('uses the actual original plan and isolates the interrupted operation at minute 150',() => {
  assert.deepEqual(originalSchedule,createPlan('baseline').batches.map(({id,operations}) =>
    ({batch:id,windows:operations.map(window => [window])})));
  assert.deepEqual([originalFinish,revisedFinish,shiftEnd],[315,375,480]);
  const state=play(...disrupted);
  assert.equal(state.minute,150);
  assert.deepEqual(state.inspections,[{batch:1,minute:135,accepted:6,held:0,scrap:0}]);
  assert.deepEqual(op(state,3,0),{batch:3,stage:0,status:'paused',segments:[{start:120,end:150}],started:null});
  assert.equal(operationProgress(state,op(state,3,0)),30);
  assert.equal(op(state,4,0).status,'waiting');
  assert.equal(op(state,2,1).status,'underway');
  assert.equal(operationProgress(state,op(state,2,1)),30);
  assert.equal(op(state,3,1).status,'waiting');
});

test('unaffected work proceeds even with no operator report; the affected work stays blocked',() => {
  const interrupted=play(...disrupted);
  const snapshot=JSON.stringify(interrupted);
  const state=transition(interrupted,'advance');
  assert.equal(JSON.stringify(interrupted),snapshot);
  assert.equal(state.minute,210);
  assert.deepEqual(state.inspections.map(i=>[i.batch,i.minute]),[[1,135],[2,195]]);
  assert.deepEqual(state.inspections[0],interrupted.inspections[0]);
  assert.deepEqual(op(state,3,0),op(interrupted,3,0));
  assert.equal(op(state,4,0).status,'waiting');
  assert.deepEqual([state.reported,state.restored,state.approved,state.resumed],[false,false,false,false]);
  assert.deepEqual(available(state),['report']);
  for(const action of ['restore','approve','resume','finish','release','interrupt','advance'])
    assert.throws(()=>transition(state,action),RangeError);
  const report=transition(state,'report');
  assert.deepEqual(report.events.at(-1),{minute:210,kind:'operator-reported',observedAt:150});
  assert.deepEqual(available(report),['restore']);
});

test('restoration, approval and resumption are separate guarded records',() => {
  const reported=play(...disrupted,'report');
  assert.deepEqual(available(reported),['advance']);
  assert.throws(()=>transition(reported,'restore'),RangeError);
  const restored=play(...disrupted,'report','advance','restore');
  assert.deepEqual(available(restored),['approve']);
  assert.throws(()=>transition(restored,'resume'),RangeError);
  const approved=transition(restored,'approve');
  assert.deepEqual(op(approved,3,0),op(restored,3,0));
  assert.deepEqual(op(approved,4,0),op(restored,4,0));
  assert.throws(()=>transition(approved,'finish'),RangeError);
  const resumed=transition(approved,'resume');
  assert.deepEqual(resumed.events.filter(e=>['center-restored','planner-approved','work-resumed'].includes(e.kind))
    .map(e=>[e.kind,e.minute]),[['center-restored',210],['planner-approved',210],['work-resumed',210]]);
  assert.equal(resumed.events.find(e=>e.kind==='work-resumed').remaining,30);
  assert.deepEqual(op(resumed,3,0),{batch:3,stage:0,status:'underway',segments:[{start:120,end:150}],started:210});
  assert.equal(op(resumed,4,0).status,'waiting');
  for(const action of ['release','report','restore','approve','resume']) assert.throws(()=>transition(resumed,action),RangeError);
});

test('completed records are preserved; forecasts have no overlap, rework or duplicate material issue',() => {
  const stopped=play(...disrupted);
  const done=play(...all);
  assert.deepEqual(done,play(...all));
  assert.deepEqual(done.events.slice(0,stopped.events.length),stopped.events);
  assert.ok(done.events.every((e,i)=>!i || e.minute>=done.events[i-1].minute));
  for(const prior of stopped.operations.filter(x=>x.status==='complete'))
    assert.deepEqual(op(done,prior.batch,prior.stage),prior);
  assert.deepEqual(done.inspections.map(i=>[i.batch,i.minute]),[[1,135],[2,195],[3,315],[4,375]]);
  assert.deepEqual(done.inspections[0],stopped.inspections[0]);
  assert.deepEqual(revisedSchedule[2].windows[0],[{start:120,end:150},{start:210,end:240}]);
  assert.deepEqual(revisedSchedule[3].windows[0],[{start:240,end:300}]);
  for(const [stage] of stages.entries()) {
    const segments=done.operations.filter(o=>o.stage===stage).flatMap(o=>o.segments).sort((a,b)=>a.start-b.start);
    assert.ok(segments.every((s,i)=>!i || s.start>=segments[i-1].end));
    if (stage===0) assert.ok(segments.every(s=>s.end<=150 || s.start>=210));
  }
  for(const operation of done.operations) {
    const {batch,stage,segments,status}=operation;
    if (stage) assert.ok(segments[0].start>=op(done,batch,stage-1).segments.at(-1).end);
    assert.equal(status,'complete');
    assert.equal(operationProgress(done,operation),originalDuration(batch,stage));
  }
  assert.deepEqual(done.materialIssues,[{minute:0,units:24,housings:24,elements:48}]);
  assert.equal(done.events.filter(e=>e.kind==='materials-issued').length,1);
  assert.deepEqual(reconcile(stopped),{orderUnits:24,issued:24,accepted:6,held:0,scrap:0,awaitingInspection:18,notIssued:0});
  assert.deepEqual(reconcile(done),{orderUnits:24,issued:24,accepted:24,held:0,scrap:0,awaitingInspection:0,notIssued:0});
  assert.deepEqual(available(done),[]);
  assert.throws(()=>transition(done,'finish'),RangeError);
  assert.throws(()=>{ done.inspections[0].minute=0; },TypeError);
  assert.equal(initialState().inspections.length,0);
});
