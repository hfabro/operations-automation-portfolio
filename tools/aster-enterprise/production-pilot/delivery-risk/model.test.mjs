import assert from 'node:assert/strict';
import test from 'node:test';
import { initialState, transition, plans, available, reconcile, operationProgress } from './model.mjs';

const step = (actions,s=initialState()) => actions.split(' ').reduce(transition,s);
const decision = () => step('release interrupt report learn');
const work = (s,batch,stage) => s.operations.find(o=>o.batch===batch && o.stage===stage);

test('both forecasts match the independent timetable, precedence and shared capacity',()=>{
  const oracle={
    wait:[[3,0,'primary',360,390],[3,1,'assembly',390,435],[3,2,'inspection',435,465],
      [4,0,'primary',390,450],[4,1,'assembly',450,495],[4,2,'inspection',495,525]],
    move:[[4,0,'alternate',240,300],[4,1,'assembly',300,345],[4,2,'inspection',345,375],
      [3,0,'primary',360,390],[3,1,'assembly',390,435],[3,2,'inspection',435,465]],
  };
  for(const [key,p] of Object.entries(plans)) {
    assert.deepEqual(p.slots.map(o=>[o.batch,o.stage,o.center,o.start,o.end]),oracle[key]);
    assert.deepEqual([p.dueUnits,p.finish],key==='wait' ? [18,525] : [24,465]);
    for(const center of ['primary','alternate','assembly','inspection']) {
      const slots=p.operations.filter(o=>o.center===center).sort((a,b)=>a.start-b.start);
      for(let i=1;i<slots.length;i++) assert.ok(slots[i-1].end<=slots[i].start);
    }
    for(const batch of [1,2,3,4]) {
      const operations=p.operations.filter(o=>o.batch===batch).sort((a,b)=>a.start-b.start);
      for(let i=1;i<operations.length;i++) assert.ok(operations[i-1].end<=operations[i].start);
    }
  }
  assert.equal(plans.wait.setup,null);
  assert.deepEqual(plans.move.setup,{center:'alternate',start:210,end:240});
});

test('approved plans, alternate readiness, restoration and execution are distinct gates',()=>{
  let s=decision();
  const blocked=(...actions)=>actions.forEach(a=>assert.throws(()=>transition(s,a),RangeError));
  blocked('approve','ready','to360','resume','finish');
  s=step('wait move approve',s);
  assert.equal(s.approved,true);
  assert.equal(work(s,4,0).status,'waiting');
  blocked('wait','move','approve','to360','restore','resume');
  s=step('ready',s);
  assert.equal(s.setupDone,false);
  assert.equal(work(s,4,0).status,'waiting');
  blocked('ready','finish');
  s=step('to360',s);
  assert.equal(s.setupDone,true);
  assert.equal(work(s,3,0).status,'paused');
  assert.equal(work(s,4,0).center,'alternate');
  blocked('resume','finish');
  s=step('restore',s);
  assert.equal(work(s,3,0).status,'paused');
  blocked('finish','restore');
  s=step('resume',s);
  assert.equal(work(s,3,0).center,'primary');
  assert.equal(work(s,3,0).status,'underway');
  blocked('resume','release');
});

for(const choice of ['wait','move']) test(choice+' preserves records, identity and inventory through cutoff',()=>{
  const baseline=decision();
  assert.deepEqual(baseline.inspections.map(i=>[i.batch,i.minute]),[[1,135],[2,195]]);
  assert.equal(operationProgress(baseline,work(baseline,3,0)),30);
  assert.equal(baseline.events.some(e=>e.kind==='restoration-point-reached'),false);
  const s=step(choice+' approve '+(choice==='move'?'ready ':'')+'to360 restore resume finish',baseline);
  assert.equal(s.minute,480);
  assert.deepEqual(s.materialIssues,[{minute:0,units:24,housings:24,elements:48}]);
  assert.deepEqual(s.inspections.slice(0,2),baseline.inspections);
  assert.deepEqual(s.operations.slice(0,6),baseline.operations.slice(0,6));
  assert.deepEqual(work(s,3,0).segments,[{start:120,end:150},{start:360,end:390}]);
  const moved=choice==='move';
  assert.deepEqual(s.inspections.map(i=>[i.batch,i.minute]),moved
    ? [[1,135],[2,195],[4,375],[3,465]] : [[1,135],[2,195],[3,465]]);
  assert.deepEqual(reconcile(s),{orderUnits:24,issued:24,accepted:moved?24:18,
    held:0,scrap:0,awaitingInspection:moved?0:6,notIssued:0});
  assert.equal(work(s,4,1).status,moved?'complete':'underway');
  if(!moved) {
    assert.equal(operationProgress(s,work(s,4,1)),30);
    assert.equal(work(s,4,2).status,'waiting');
  }
  assert.ok(s.events.every((e,i)=>e.minute<=480 && (!i||e.minute>=s.events[i-1].minute)));
  assert.deepEqual(available(s),[]);
  assert.throws(()=>transition(s,'finish'),RangeError);
  assert.deepEqual(initialState().inspections,[]);
});
