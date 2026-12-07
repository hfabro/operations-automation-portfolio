import assert from 'node:assert/strict';
import {newUtilityTopology} from '../../work/industrial-facility/services.js';
import {simulate as legacy} from '../../work/facility-utility-tracing/facility-model.js';
const id=k=>'aster:'+k;
const zones={utilities:[-12.5,-7.5,-3,.2],process:[1,-7.1,12.5,.2],assembly:[1,2,12.5,7.5],logistics:[-12.5,2,-2,7.5]};
const bodies=[
 ['source','CH-01','utilities',[-5.1,0,-4.9],[2.8,1.65,1.85]],
 ['compressor','CA-01','utilities',[-10.3,0,-3.05],[2.35,2,1.57]],
 ['switchgear','EL-01','utilities',[-10.1,0,-5.58],[2.35,2.15,1.08]],
 ['stores','ST-01','logistics',[-8.9,0,5.65],[5.1,2.35,1.65]],
 ['laser','LC-01','process',[4,0,-4.9],[4.4,2.2,2.5]],
 ['seam-weld','SW-01','process',[9.4,0,-3.7],[3.2,2,2.1]],
 ['assembly-bench','AS-01','assembly',[4,0,4.7],[3.6,1.7,2.1]],
 ['thermal-test','QT-01','assembly',[9.6,0,4.5],[3.4,2.3,2.5]]
];
const markers=[['header',[-3.4,2.8,-2.8]],['fab-cooling',[1.3,2.8,-4.9]],['test-cooling',[2.4,2.8,4.5]],['air-process',[2.3,3.36,-2.45]],['air-pack',[3.6,3.36,4.56]],['power-production',[1.02,4.48,-4.88]],['power-utilities',[-12,4.48,-2.55]]];
const byId=Object.fromEntries([...bodies.map(([k,tag,zone,at,size])=>[id(k),{tag,zone,at,size}]),...markers.map(([k,at])=>[id(k),{at}])]);
assert.equal(Object.keys(byId).length,bodies.length+markers.length);
assert.equal(new Set(bodies.map(b=>b[1])).size,bodies.length);
const rect=([k,tag,zone,[x,y,z],[w,h,d]])=>({k,zone,l:x-w/2,r:x+w/2,b:z-d/2,t:z+d/2,h:y+h});
const overlaps=(a,b)=>Math.min(a.r,b.r)>Math.max(a.l,b.l)&&Math.min(a.t,b.t)>Math.max(a.b,b.b);
for(const [i,a] of bodies.map(rect).entries()){
 const [l,b,r,t]=zones[a.zone];
 assert.ok(a.l>=l&&a.r<=r&&a.b>=b&&a.t<=t&&a.h<=5.6,'out of zone: '+a.k);
 assert.ok(bodies.map(rect).slice(i+1).every(x=>!overlaps(a,x)),'body overlap: '+a.k);
 for(const aisle of [{l:-1.8,r:-.35,b:-7.7,t:7.65},{l:-13.1,r:13.1,b:.75,t:1.68}])assert.ok(!overlaps(a,aisle),'aisle overlap: '+a.k);
}
const cool=newUtilityTopology({source:'header',elevation:2.8,branches:{'fab-cooling':[['laser',21],['seam-weld',13]],'test-cooling':[['thermal-test',16]]}},byId,id);
cool.edges.unshift({from:id('source'),to:id('header'),points:[[-5.1,0,-4.9],[-5.1,2.8,-4.9],[-3.4,2.8,-4.9],[-3.4,2.8,-2.8]]});
cool.endpoints=cool.endpoints.map(x=>({...x,path:[id('source'),...x.path]}));
const air=newUtilityTopology({source:'compressor',elevation:3.36,branches:{'air-process':[['laser',12],['seam-weld',9]],'air-pack':[['assembly-bench',15],['thermal-test',6]]}},byId,id);
const power=newUtilityTopology({source:'switchgear',elevation:4.48,branches:{'power-production':[['laser',36],['seam-weld',22],['assembly-bench',6],['thermal-test',9]],'power-utilities':[['source',16],['compressor',14]]}},byId,id);
const cases=[['cooling',cool,'source',[['',0],['fab-cooling',34],['test-cooling',16],['header',50],['source',50]]],['air',air,'compressor',[['',0],['air-process',21],['air-pack',21],['compressor',42]]],['power',power,'switchgear',[['',0],['power-production',73],['power-utilities',30],['switchgear',103]]]];
let count=0;
for(const [name,{edges,endpoints},source,scenarios] of cases){
 assert.equal(new Set(endpoints.map(x=>x.asset)).size,endpoints.length);
 assert.equal(new Set(edges.map(x=>x.from+'>'+x.to)).size,edges.length);
 for(const e of edges){
  assert.deepEqual(e.points[0],byId[e.from].at);
  assert.deepEqual(e.points.at(-1),byId[e.to].at);
  for(const [i,p] of e.points.entries()){
   assert.ok(p.every(Number.isFinite)&&Math.abs(p[0])<=13.5&&p[1]>=0&&p[1]<=5.6&&Math.abs(p[2])<=8.5);
   if(i)assert.equal(p.filter((v,j)=>v!==e.points[i-1][j]).length,1);
  }
 }
 for(const load of endpoints){
  assert.equal(load.path[0],id(source));assert.equal(load.path.at(-1),load.asset);
  for(let i=1;i<load.path.length;i++)assert.ok(edges.some(e=>e.from===load.path[i-1]&&e.to===load.path[i]));
 }
 const total=endpoints.reduce((s,x)=>s+x.amount,0);
 assert.equal(total,scenarios.at(-1)[1]);
 for(const [outage,expected] of scenarios){
  const reached=new Set(outage===source?[]:[id(source)]);
  for(const e of edges)if(reached.has(e.from)&&e.to!==id(outage))reached.add(e.to);
  const actual=endpoints.filter(x=>!reached.has(x.asset)).reduce((s,x)=>s+x.amount,0);
  assert.equal(actual,expected);
  for(const x of endpoints)assert.equal(reached.has(x.asset),!x.path.includes(id(outage)));
  console.log(name,outage||'available',actual+'/'+total);count++;
 }
}
const route=cool.edges.find(e=>e.to===id('laser'));
const [cx,cy,cz]=[2.3,2.8,-4.9];
assert.ok(route.points.some((p,i)=>i&&p[0]>cx&&route.points[i-1][0]<cx&&p[1]===cy&&p[2]===cz&&route.points[i-1][1]===cy&&route.points[i-1][2]===cz));
assert.ok(-6.6<cz&&cz<-3.5&&Math.abs(4.1-cy-1.3)<1e-10);
assert.ok(cool.edges.every(e=>e.from!==id('crossing')&&e.to!==id('crossing')));
assert.deepEqual(['','machining','packaging','header'].map(k=>legacy(k).filter(x=>x.demand&&!x.supplied).reduce((s,x)=>s+x.demand,0)),[0,50,24,74]);
console.log('PASS '+count+' independent service cases, 8 body envelopes, crossing and unchanged legacy graph');
