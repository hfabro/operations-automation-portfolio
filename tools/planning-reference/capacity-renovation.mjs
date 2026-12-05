// Independently fictional calculation reference; planning only, not deployed runtime.
// Run: node --input-type=module -e "import {runReferenceTests} from './tools/planning-reference/capacity-renovation.mjs'; console.log(runReferenceTests())"

function solveCapacity({tasks,machines,limits=[]}){
  const eps=1e-10,tol=1e-8;
  const validId=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,60}$/.test(x);
  const number=x=>typeof x==="number"&&Number.isFinite(x)&&x>=0&&x<=1e6;
  if(!Array.isArray(tasks)||!Array.isArray(machines)||!Array.isArray(limits)||tasks.length>100||machines.length>50||limits.length>100)throw Error("Invalid bounded capacity inputs");
  const sorted=(arr)=>arr.slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const unique=(arr)=>{if(arr.some(x=>!x||!validId(x.id))||new Set(arr.map(x=>x.id)).size!==arr.length)throw Error("Invalid or duplicate ID");return sorted(arr)};
  const ms=unique(machines),ts=unique(tasks),map=new Map(ms.map(m=>[m.id,m]));
  for(const m of ms)if(!number(m.hours)||!number(m.setup)||m.setup>m.hours)throw Error("Invalid or missing machine time/setup");
  for(const t of ts)if(!number(t.hours)||!validId(t.operation)||!Array.isArray(t.qualified)||new Set(t.qualified).size!==t.qualified.length||t.qualified.some(id=>!map.has(id)))throw Error("Invalid task/qualification");
  const capped=new Map();
  for(const l of limits){const k=l.machine+"|"+l.operation;if(!map.has(l.machine)||!validId(l.operation)||!number(l.hours)||capped.has(k))throw Error("Invalid or duplicate shared operation cap");capped.set(k,l.hours)}
  const required=ts.reduce((s,t)=>s+t.hours,0);
  function run(f){
    const names=["source","sink",...ts.map(t=>"t:"+t.id),...ms.map(m=>"m:"+m.id),...[...capped.keys()].sort().map(k=>"cap:"+k)],index=new Map(names.map((n,i)=>[n,i])),edges=names.map(()=>[]);
    function add(a,b,capacity){const u=index.get(a),v=index.get(b),e={to:v,rev:edges[v].length,left:capacity,capacity};edges[u].push(e);edges[v].push({to:u,rev:edges[u].length-1,left:0,capacity:0});return e}
    const links=[];
    for(const t of ts){add("source","t:"+t.id,t.hours*f);for(const m of t.qualified.slice().sort()){const key=m+"|"+t.operation;const e=add("t:"+t.id,capped.has(key)?"cap:"+key:"m:"+m,t.hours*f);links.push({task:t.id,machine:m,operation:t.operation,e})}}
    for(const [k,h] of [...capped.entries()].sort())add("cap:"+k,"m:"+k.split("|")[0],h);
    for(const m of ms)add("m:"+m.id,"sink",m.hours-m.setup);
    let flow=0,iterations=0;
    while(true){
      const prev=Array(names.length).fill(null),q=[0];prev[0]=[-1,-1];
      for(let j=0;j<q.length&&prev[1]===null;j++){const u=q[j];for(let i=0;i<edges[u].length;i++){const e=edges[u][i];if(e.left>eps&&prev[e.to]===null){prev[e.to]=[u,i];q.push(e.to)}}}
      if(prev[1]===null)break;
      if(++iterations>100000)throw Error("Residual iteration bound");
      let delta=Infinity;for(let v=1;v!==0;){const [u,i]=prev[v];delta=Math.min(delta,edges[u][i].left);v=u}
      for(let v=1;v!==0;){const [u,i]=prev[v],e=edges[u][i];e.left-=delta;edges[v][e.rev].left+=delta;v=u}flow+=delta;
    }
    return {flow,feasible:required*f-flow<=tol,allocations:links.map(({e,...l})=>({...l,hours:Math.max(0,e.capacity-e.left)})).filter(l=>l.hours>eps)};
  }
  let f=1,result=run(1);
  if(!result.feasible){let lo=0,hi=1;for(let i=0;i<52;i++){const mid=(lo+hi)/2;if(run(mid).feasible)lo=mid;else hi=mid}f=lo;result=run(f)}
  const loads=ms.map(m=>({id:m.id,available:m.hours-m.setup,allocated:result.allocations.filter(a=>a.machine===m.id).reduce((s,a)=>s+a.hours,0)}));
  for(const t of ts){const allocated=result.allocations.filter(a=>a.task===t.id).reduce((s,a)=>s+a.hours,0);if(Math.abs(allocated-t.hours*f)>tol*2)throw Error("Allocation reconciliation failed")}
  if(loads.some(m=>m.allocated>m.available+tol))throw Error("Machine overallocated");
  for(const [k,h] of capped){const used=result.allocations.filter(a=>a.machine+"|"+a.operation===k).reduce((s,a)=>s+a.hours,0);if(used>h+tol)throw Error("Operation cap exceeded")}
  return {fraction:f,requiredHours:required,fullDemand:f===1,allocations:result.allocations,loads,unallocatedHours:Math.max(0,required-result.flow),basis:"continuous fixed-mix, same-rate qualified-machine allocation; no finite schedule"};
}

function capacityCase({demandFactor=1,rateFactor=1,extraM4=0,qualifyM6=false,addM7=false,capex=0,opex=0}={}){
  for(const v of [demandFactor,rateFactor,extraM4,capex,opex])if(typeof v!=="number"||!Number.isFinite(v)||v<0)throw Error("Invalid scenario input");
  if(rateFactor===0||extraM4>100||demandFactor>10||rateFactor>10||typeof qualifyM6!=="boolean"||typeof addM7!=="boolean")throw Error("Unsupported scenario");
  const products=[["A",600,[1.5,2,1.2,1],[.99,.98,.99,.99],8],["B",480,[2,1.5,1.8,1.2],[.98,.97,.98,.99],10],["C",450,[2.5,2.2,1.4,1.5],[.99,.98,.97,.98],12]];
  function build(rate,extra,qualify,newMachine){
    const machines=Array.from({length:newMachine?7:6},(_,i)=>({id:"M"+(i+1),hours:36+(i===3?extra:0),setup:0}));
    const tasks=products.flatMap(([p,d,c,y])=>c.map((cycle,i)=>({id:p+"-O"+(i+1),operation:"O"+(i+1),hours:d*demandFactor/y.slice(i).reduce((a,b)=>a*b,1)*cycle/60/(i===2?rate:1),qualified:i===0?["M1","M2"]:i===1?["M2","M3"]:i===2?["M4",...(qualify?["M6"]:[]),...(newMachine?["M7"]:[])]:["M5","M6"]})));
    return {tasks,machines,limits:qualify?[{machine:"M6",operation:"O3",hours:4}]:[]};
  }
  const input=build(rateFactor,extraM4,qualifyM6,addM7),plan=solveCapacity(input),base=solveCapacity(build(1,0,false,false));
  const demand=products.reduce((s,p)=>s+p[1],0)*demandFactor;
  const contribution=products.reduce((s,p)=>s+p[1]*demandFactor*(plan.fraction-base.fraction)*p[4]*50,0);
  const annualNet=contribution-opex,pv=Array.from({length:5},(_,i)=>1/1.1**(i+1)).reduce((a,b)=>a+b,0);
  return {...plan,demand,output:demand*plan.fraction,unmet:demand*(1-plan.fraction),baseOutput:demand*base.fraction,operationHours:Array.from({length:4},(_,i)=>input.tasks.filter(t=>t.operation==="O"+(i+1)).reduce((s,t)=>s+t.hours,0)),annualContribution:contribution,npv:-capex+annualNet*pv};
}

function schedule(tasks){
  if(!Array.isArray(tasks)||tasks.length>100)throw Error("Invalid task list");
  const validId=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,60}$/.test(x);
  const index=new Map();
  for(const t of tasks){if(!t||!validId(t.id)||index.has(t.id)||!Number.isSafeInteger(t.days)||t.days<0||t.days>365||!Array.isArray(t.after)||new Set(t.after).size!==t.after.length)throw Error("Invalid or duplicate task");index.set(t.id,t)}
  const active=new Set(),done=new Map();
  function visit(id){if(done.has(id))return done.get(id);if(!index.has(id)||active.has(id))throw Error("Missing dependency or cycle");active.add(id);const t=index.get(id);const parents=t.after.map(visit);const start=Math.max(0,...parents.map(p=>p.finish)),row={id,start,finish:start+t.days};active.delete(id);done.set(id,row);return row}
  for(const id of [...index.keys()].sort())visit(id);
  return [...done.values()].sort((a,b)=>a.start-b.start||(a.id<b.id?-1:a.id>b.id?1:0));
}

function poolPressure(departments,pools,loading){
  if(!Array.isArray(departments)||!Array.isArray(pools)||departments.length===0||departments.length>12||pools.length>100||!Number.isFinite(loading)||loading<=0||loading>1)throw Error("Invalid pool inputs");
  const ids=departments.map(d=>d.id);
  if(ids.some(x=>typeof x!=="string"||!x)||new Set(ids).size!==ids.length||departments.some(d=>typeof d.peak!=="number"||!Number.isFinite(d.peak)||d.peak<0))throw Error("Invalid departments");
  if(new Set(pools.map(p=>p.id)).size!==pools.length||pools.some(p=>typeof p.id!=="string"||!p.id||!Number.isSafeInteger(p.capacity)||p.capacity<0||!Array.isArray(p.access)||new Set(p.access).size!==p.access.length||p.access.some(id=>!ids.includes(id))))throw Error("Invalid or missing pool capacity/access");
  const rows=[];for(let mask=1;mask<2**departments.length;mask++){const group=departments.filter((_,i)=>mask&(1<<i)),required=Math.ceil(group.reduce((s,d)=>s+d.peak,0)/loading-1e-9),available=pools.filter(p=>group.some(d=>p.access.includes(d.id))).reduce((s,p)=>s+p.capacity,0);rows.push({departments:group.map(d=>d.id),required,available,deficit:Math.max(0,required-available)})}
  const worst=rows.reduce((a,b)=>b.deficit>a.deficit?b:a);
  return {rows,worst,status:worst.deficit?"FAIL":"MODELED_PASS"};
}

function renovationCase({delay=0,swing=48,access=["admin","engineering"]}={}){
  if(!Number.isSafeInteger(delay)||delay<0||delay>30)throw Error("Unsupported commissioning delay");
  const tasks=[{id:"review",days:1,after:[]},{id:"setup",days:1,after:["review"]},{id:"partition",days:3,after:["setup"]},{id:"rebench",days:3,after:["setup"]},{id:"fitout",days:1,after:["partition","rebench"]},{id:"commission",days:1+delay,after:["fitout"]}];
  const timeline=schedule(tasks),closedFrom=timeline.find(t=>t.id==="partition").start,plannedReopen=timeline.find(t=>t.id==="commission").finish,closureDays=plannedReopen-closedFrom;
  const departments=[{id:"admin",peak:18},{id:"engineering",peak:32},{id:"services",peak:30}],commons={id:"commons",capacity:42,access:departments.map(d=>d.id)},studio={id:"studio",capacity:42,access:["admin","engineering"]};
  const before=poolPressure(departments,[commons,studio],.9),after=poolPressure(departments,[commons,{...studio,capacity:48}],.9);
  const during=poolPressure(departments,[commons,{id:"swing",capacity:swing,access}],.9);
  const lines=[["partition",1,2400000],["chairs",16,15000],["desks",6,40000],["tables",2,65000],["swing-setup",1,500000],["move",1,400000],["swing-rental",closureDays,180000]];
  const direct=lines.slice(0,4).reduce((s,l)=>s+l[1]*l[2],0);lines.push(["contingency",1,direct/10]);
  const budgetCents=lines.reduce((s,l)=>s+l[1]*l[2],0);
  return {timeline,closedFrom,plannedReopen,closureDays,before,during,after,lines,budgetCents,readiness:"UNKNOWN",handbackAccepted:false,boundary:"fictional estimate; no actual acceptance or approval"};
}

function runReferenceTests(){
  const results=[];function test(name,fn){fn();results.push(name)}const check=(x,msg="assertion failed")=>{if(!x)throw Error(msg)},near=(a,b,t=1e-5)=>check(Number.isFinite(a)&&Math.abs(a-b)<=t,`${a} != ${b}`),throws=fn=>{let failed=false;try{fn()}catch{failed=true}check(failed,"expected rejection")};
  test("baseline yield-aware workload and proportional output",()=>{const x=capacityCase();[53.4533294334,51.2853412549,38.1316045394,31.2775716347].forEach((h,i)=>near(x.operationHours[i],h));near(x.requiredHours,174.1478468624);near(x.output,1444.47108023);near(x.unmet,85.52891977);check(!x.fullDemand);near(x.loads.find(m=>m.id==="M4").allocated,36)});
  test("rate improvement",()=>{const x=capacityCase({rateFactor:1.1,capex:25000,opex:3000});near(x.operationHours[2],34.6650950358);near(x.output,1530);near(x.annualContribution,41925.9410633,.001);near(x.npv,122559.94,.01)});
  test("extra M4 hours",()=>{const x=capacityCase({extraM4:4,capex:5000,opex:8000});check(x.fullDemand);near(x.npv,123606.01,.01)});
  test("M6 shared O3 cap",()=>{const x=capacityCase({qualifyM6:true,capex:18000,opex:1500});check(x.fullDemand);near(x.npv,135246.12,.01);check(x.allocations.filter(a=>a.machine==="M6"&&a.operation==="O3").reduce((s,a)=>s+a.hours,0)<=4+1e-8)});
  test("new machine hypothetical",()=>{const x=capacityCase({addM7:true,capex:150000,opex:9000});check(x.fullDemand);near(x.npv,-25184.78,.01)});
  test("high demand bottleneck migrates",()=>{const x=capacityCase({demandFactor:1.1,rateFactor:1.1,capex:30000,opex:3600});near(x.output,1577.64079794);near(x.unmet,105.35920206);near(x.npv,203812.97,.01);near(x.loads.filter(m=>["M1","M2","M3"].includes(m.id)).reduce((s,m)=>s+m.allocated,0),108)});
  test("low demand no incremental sale",()=>{const x=capacityCase({demandFactor:.9,rateFactor:1.1,capex:22500,opex:2700});near(x.output,1377);near(x.annualContribution,0);near(x.npv,-32735.12,.01)});
  test("stress case",()=>{const x=capacityCase({demandFactor:1.2,rateFactor:1.05,capex:32500,opex:4200});near(x.output,1516.69463424);near(x.npv,85786.58,.01)});
  test("zero demand",()=>{const x=capacityCase({demandFactor:0});near(x.output,0);check(x.fullDemand)});
  test("setup reserve cannot be double allocated",()=>{const x=solveCapacity({tasks:[{id:"T",operation:"O",hours:34,qualified:["M"]}],machines:[{id:"M",hours:36,setup:3}]});near(x.fraction,33/34);check(!x.fullDemand)});
  test("residual path reroutes flexible task",()=>{const x=solveCapacity({tasks:[{id:"A",operation:"O1",hours:10,qualified:["M1","M2"]},{id:"B",operation:"O2",hours:10,qualified:["M1"]}],machines:[{id:"M1",hours:10,setup:0},{id:"M2",hours:10,setup:0}]});check(x.fullDemand);near(x.allocations.find(a=>a.task==="B"&&a.machine==="M1").hours,10)});
  test("no qualified machine",()=>{const x=solveCapacity({tasks:[{id:"T",operation:"O",hours:10,qualified:[]}],machines:[{id:"M",hours:36,setup:0}]});near(x.fraction,0,1e-8);check(!x.fullDemand)});
  test("reject missing time",()=>throws(()=>solveCapacity({tasks:[],machines:[{id:"M",hours:36}]})));
  test("reject duplicate task and unknown qualification",()=>{const m=[{id:"M",hours:36,setup:0}],t={id:"T",operation:"O",hours:10,qualified:["M"]};throws(()=>solveCapacity({tasks:[t,t],machines:m}));throws(()=>solveCapacity({tasks:[{...t,qualified:["X"]}],machines:m}))});
  test("reject invalid scenario rates",()=>throws(()=>capacityCase({rateFactor:0})));
  test("renovation timeline budget and baseline pools",()=>{const x=renovationCase();check(x.closedFrom===2&&x.plannedReopen===7&&x.closureDays===5);check(x.budgetCents===5111000);check(x.before.worst.deficit===5&&x.during.worst.deficit===0&&x.after.worst.deficit===0);check(x.during.rows.length===7&&!x.handbackAccepted&&x.readiness==="UNKNOWN")});
  test("commissioning delay extends closure cost",()=>{const x=renovationCase({delay:1});check(x.plannedReopen===8&&x.closureDays===6&&x.budgetCents===5291000)});
  test("insufficient swing capacity",()=>{check(renovationCase({swing:46}).during.worst.deficit===1);check(renovationCase({swing:42}).during.worst.deficit===5);check(renovationCase({swing:0}).during.worst.deficit===47)});
  test("aggregate seating cannot override eligibility",()=>{const x=renovationCase({access:["services"]});check(x.during.worst.deficit===14);check(x.during.worst.departments.join(",")==="admin,engineering")});
  test("schedule cycles and missing dependencies rejected",()=>{throws(()=>schedule([{id:"a",days:1,after:["b"]},{id:"b",days:1,after:["a"]}]));throws(()=>schedule([{id:"a",days:1,after:["b"]}]))});
  test("missing and duplicate pool inputs rejected",()=>{throws(()=>renovationCase({swing:null}));throws(()=>poolPressure([{id:"a",peak:1}],[{id:"p",capacity:1,access:["a"]},{id:"p",capacity:1,access:["a"]}],.9))});
  return results;
}

export {solveCapacity,capacityCase,schedule,poolPressure,renovationCase,runReferenceTests};
