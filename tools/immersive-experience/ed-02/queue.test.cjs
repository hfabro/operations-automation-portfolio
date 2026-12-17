'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {tick}=require('./reference.cjs');
const {event}=require('./event.cjs');
const fixtures=require('./fixtures.json');
const bytes=fs.readFileSync(require.resolve('./fixtures.json'));
console.log('ED02_FIXTURES_SHA256 '+createHash('sha256').update(bytes).digest('hex'));
function reconcile(x,input){
 assert.equal(x.admitted,x.completed.length+x.unfinished);
 assert.equal(x.admitted+x.excluded,input.jobs.length);
 assert.equal(x.admittedService,x.busySeconds+x.remainingService);
 assert.equal(x.busySeconds+x.idleSeconds+x.downSeconds,x.horizon);
 assert.equal(x.energyWattSeconds,x.busySeconds*input.power.busy+x.idleSeconds*input.power.idle+x.downSeconds*input.power.down);
 assert.equal(x.downSeconds,input.stop?input.stop.end-input.stop.start:0);
 assert.ok(x.wipSeconds>=x.busySeconds);
 assert.ok(x.wipSeconds<=x.admitted*x.horizon);
 assert.equal(new Set(x.completed.map(j=>j.id)).size,x.completed.length);
 const eligible=input.jobs.map((j,i)=>({...j,i})).filter(j=>j.at<input.horizon).sort((a,b)=>a.at-b.at||a.i-b.i);
 assert.deepEqual(x.completed.map(j=>j.id),eligible.slice(0,x.completed.length).map(j=>j.id));
 for(let i=0;i<x.completed.length;i++){
  assert.ok(x.completed[i].at<=x.horizon);
  assert.ok(x.completed[i].at>=eligible[i].at+eligible[i].service);
  if(i)assert.ok(x.completed[i].at>x.completed[i-1].at);
 }
 for(const [k,v] of Object.entries(x))if(k!=='completed')assert.ok(Number.isSafeInteger(v)&&v>=0,k);
}
for(const f of fixtures)test(f.name,()=>{for(const fn of [tick,event]){const x=fn(f.input);assert.deepEqual(x,f.expected);reconcile(x,f.input);}});
test('seeded exact differential and conservation',()=>{
 let seed=0xED020024;
 const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n};
 for(let i=0;i<512;i++){
  const horizon=1+rand(100),start=rand(horizon),end=start+1+rand(horizon-start);
  const input={horizon,stop:i%4===0?null:{start,end},power:{busy:rand(101),idle:rand(101),down:rand(101)},jobs:Array.from({length:rand(18)},(_,j)=>({id:'J'+j,at:rand(horizon+1),service:1+rand(20)}))};
  const a=tick(input),b=event(input);assert.deepEqual(a,b,'seeded case '+i);reconcile(a,input);
 }
});
test('missing, invalid, duplicate and bounded exhaustion',()=>{
 const base=fixtures[1].input;
 for(const fn of [tick,event]){
  for(const x of [null,{}, {...base,horizon:0},{...base,stop:undefined},{...base,stop:{start:5,end:5}},{...base,power:{busy:1,idle:1}},{...base,jobs:[{id:'a',at:0,service:0}]},{...base,jobs:[base.jobs[0],base.jobs[0]]},{...base,jobs:[{id:'a',at:11,service:1}]}])assert.throws(()=>fn(x));
  assert.throws(()=>fn(base,1),RangeError);
 }
});
test('all-down interval has no completion and no available-time denominator',()=>{
 const input={horizon:5,stop:{start:0,end:5},power:{busy:30,idle:10,down:5},jobs:[{id:'a',at:0,service:2}]};
 const a=tick(input),b=event(input);assert.deepEqual(a,b);reconcile(a,input);assert.equal(a.completed.length,0);assert.equal(a.wipSeconds,5);assert.equal(a.downSeconds,a.horizon);assert.equal(a.remainingService,2);assert.equal(a.energyWattSeconds,25);
});
