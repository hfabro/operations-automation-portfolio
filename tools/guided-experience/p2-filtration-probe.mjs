import assert from 'node:assert/strict';
import {buildWorkload} from '../../work/industrial-planning/capacity.js';
import {solveAllocation} from '../../work/industrial-planning/allocation.js';
// Temporary design probe; proposal inputs from the adjacent contract, not runtime authority.
const rows=[['A',520,[1.8,2.6,1.5,1.1],[.995,.985,.99,.995],650],['B',390,[2.5,2.1,2,1.4],[.99,.98,.985,.99],1150],['C',310,[3,2.8,2.2,1.6],[.985,.975,.985,.99],1450]];
const products=rows.map(([id,demand,,,contributionCents])=>({id,demand,contributionCents}));
const operations=['O1','O2','O3','O4'].map(id=>({id}));
const routing=rows.flatMap(([productId,,cycles,yields])=>operations.map(({id:operationId},i)=>({id:productId+'-'+operationId,productId,operationId,order:i+1,cycleMinutes:cycles[i],yield:yields[i],rateBasis:'same-on-qualified-alternatives'})));
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<=t,a+' vs '+b);
const hours=operations.map((_,i)=>rows.reduce((sum,[,d,c,y])=>sum+d*c[i]/(60*y.slice(i).reduce((a,b)=>a*b,1)),0));
[49.8854848699271,52.72290871182113,38.18490837341436,27.123327073075817].forEach((x,i)=>near(hours[i],x));
const qual={O1:['M1','M2'],O2:['M2','M3'],O3:['M4'],O4:['M5','M6']};
const profiles=[['low',.9,1.1,.9,.9],['base',1,1.1,1,1],['high',1.1,1.1,1.2,1.2],['stress',1.2,1.05,1.3,1.4]];
const alternatives=[['S00',0,0,0,false,false],['S01',18000,2600,0,true,false],['S02',3500,6500,4,false,false],['S03',13000,2200,0,false,true]];
const annuity=Array.from({length:5},(_,i)=>1/1.1**(i+1)).reduce((a,b)=>a+b,0);
function oracle(d,r,extra,trial,setup){
 const [a,b,c,e]=hours.map(h=>h*d);
 const f=Math.min(1,72/a,72/b,108/(a+b),(36+extra+(trial?4:0)-setup)*r/c,72/e);
 assert.ok(e*f<=36,'M5 alone can support packing; trial shared-cap cut is valid in this test');
 return f;
}
let n=0;
for(const [profile,d,r,capitalFactor,opexFactor] of profiles)for(const setup of [0,3,6]){
 const base=oracle(d,1,0,false,setup);
 for(const [id,capital,opex,extra,rate,trial] of alternatives){
  const rateFactor=rate?r:1;
  const tasks=buildWorkload({products,operations,routing},d,rateFactor).map(t=>({...t,qualified:trial&&t.operation==='O3'?['M4','M6']:qual[t.operation]}));
  for(const [i,{id:operation}] of operations.entries())near(tasks.filter(t=>t.operation===operation).reduce((s,t)=>s+t.hours,0),hours[i]*d/(i===2?rateFactor:1));
  const machines=['M1','M2','M3','M4','M5','M6'].map(id=>({id,hours:36+(id==='M4'?extra:0),setup:id==='M4'?setup:0}));
  const result=solveAllocation({tasks,machines,limits:trial?[{machine:'M6',operation:'O3',hours:4}]:[]});
  const expected=oracle(d,rateFactor,extra,trial,setup);
  near(result.fraction,expected);
  for(const a of result.allocations)assert.ok(tasks.find(t=>t.id===a.task).qualified.includes(a.machine));
  if(trial)assert.ok(result.allocations.filter(a=>a.machine==='M6'&&a.operation==='O3').reduce((s,a)=>s+a.hours,0)<=4+1e-7);
  for(const row of result.loads)assert.ok(row.allocated<=row.available+1e-7);
  const output=1220*d*expected,annual=products.reduce((s,p)=>s+p.demand*d*(expected-base)*p.contributionCents*50/100,0);
  const npv=(annual-opex*opexFactor)*annuity-capital*capitalFactor;
  if(profile==='base'&&setup===0){near(output,id==='S00'?1150.1926250680388:1220);near(npv,{S00:0,S01:106191.63611995915,S02:105907.56771926621,S03:112707.95082772254}[id]);}
  if(profile==='high'&&setup===0&&['S02','S03'].includes(id)){near(output,1277.9918056311544);assert.ok(result.bindingMachines.includes('M4'));assert.ok(hours[0]*d*expected+hours[1]*d*expected<108);}
  if(profile==='low'&&setup===0){near(output,1098);if(id!=='S00')assert.ok(npv<0);}
  console.log(JSON.stringify({profile,setup,id,output,annual,npv,bindings:result.bindingMachines}));n++;
 }
}
assert.throws(()=>solveAllocation({tasks:[{id:'bad',operation:'O1',hours:1,qualified:['unknown']}],machines:[{id:'M1',hours:36,setup:0}]}),/qualification/);
console.log('PASS '+n+' proposed capacity/finance cases against independent cuts and native solver, plus invalid qualification rejection.');
