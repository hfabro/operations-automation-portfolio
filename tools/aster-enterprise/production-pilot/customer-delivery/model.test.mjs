import assert from 'node:assert/strict';
import test from 'node:test';
import {source, initialState, transition, reconcile, customerPreview, available} from './model.mjs';

const run=(...actions)=>actions.reduce(transition,initialState());
const check=(s,expected)=>{
  const b=reconcile(s);
  assert.deepEqual(b,{ordered:24,accepted:18,inAssembly:6,qualityHeld:0,scrap:0,...expected});
  assert.equal(b.open+b.shipped,b.ordered);
  assert.equal(b.shipped+b.availableToShip+b.reserved,b.accepted);
};
test('handoff keeps the original order, cutoff, exact inspections and one materials issue',()=>{
  assert.deepEqual([source.orderId,source.minute,source.ordered,source.accepted,source.inAssembly,source.conditionalFinish,source.partialAllowed],
    ['AW-PILOT-001',480,24,18,6,525,true]);
  assert.deepEqual(source.inspections.map(i=>[i.batch,i.minute,i.accepted]),[[1,135,6],[2,195,6],[3,465,6]]);
  assert.deepEqual(source.materialIssues,[{minute:0,units:24,housings:24,elements:48}]);
  assert.ok(Object.isFrozen(source.inspections[0]) && Object.isFrozen(source.materialIssues[0]));
});
test('proposal can change and does not commit, reserve, dispatch, or show a customer update',()=>{
  const s=run('partial','hold','partial');
  assert.equal(s.proposed,'partial');
  assert.equal(s.confirmed,null);
  check(s,{shipped:0,open:24,reserved:0,pendingDispatch:0,availableToShip:18,backordered:0});
  assert.equal(customerPreview(s),null);
});
test('confirmed partial plan is not dispatch; explicit dispatch creates one exact record',()=>{
  const s=run('partial','confirm');
  check(s,{shipped:0,open:24,reserved:0,pendingDispatch:18,availableToShip:18,backordered:6});
  assert.match(customerPreview(s),/No units have shipped yet.*no[t] promised a delivery date/);
  const done=transition(s,'dispatch');
  check(done,{shipped:18,open:6,reserved:0,pendingDispatch:0,availableToShip:0,backordered:6});
  assert.deepEqual(done.shipments,[{id:'AW-PILOT-001-SHIP-01',orderId:'AW-PILOT-001',units:18,minute:480}]);
  assert.match(customerPreview(done),/18 units shipped.*6 units remain backordered.*minute 525 only if staffing continues/);
  assert.equal(s.shipments.length,0);
});
test('hold reserves accepted stock for the order, distinct from hold for quality',()=>{
  const s=run('hold','confirm');
  check(s,{shipped:0,open:24,reserved:18,pendingDispatch:0,availableToShip:0,backordered:0});
  assert.deepEqual(s.shipments,[]);
  assert.match(customerPreview(s),/reserving 18.*No units have shipped.*all 24 units remain open.*staffing is not confirmed/);
});
test('wrong order, duplicate dispatch and changing a confirmed decision are blocked',()=>{
  for(const [s,actions] of [[initialState(),['dispatch','confirm','ship-24']],
    [run('partial'),['dispatch']],[run('partial','confirm'),['hold','confirm']],
    [run('hold','confirm'),['dispatch','partial','confirm']],
    [run('partial','confirm','dispatch'),['dispatch','confirm','partial']]]) {
    for (const a of actions) assert.throws(()=>transition(s,a),RangeError);
  }
  assert.deepEqual(available(run('hold','confirm')),[]);
  assert.deepEqual(available(run('partial','confirm','dispatch')),[]);
});
