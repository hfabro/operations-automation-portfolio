// Planning-only fictional common-period energy/fleet reference. No actual site or bills.

function energyFixture(){
  const start=Date.UTC(2026,10,19,6),slots=Array.from({length:48},(_,i)=>new Date(start+i*1800000).toISOString());
  const scope="ASTER-ENERGY-STUDY-R1",site="ASTER-STUDY-SITE-01";
  const vehicles=[{id:"V01",battery:"B01",charger:"C01",capacityWh:30000,initialWh:16000,reserveWh:6000,chargeLimitW:12000},{id:"V02",battery:"B02",charger:"C02",capacityWh:30000,initialWh:16000,reserveWh:6000,chargeLimitW:12000}];
  const base=slots.map((at,i)=>({at,wh:i>=16&&i<32?30000:15000}));
  const use=vehicles.flatMap(v=>[16,20,30].map(i=>({vehicle:v.id,at:slots[i],wh:4000})));
  const observed=slots.flatMap((at,i)=>[{scope,site,meter:"MAIN",at,wh:base[i].wh+([22,23].includes(i)?12000:0),quality:"Good"},...vehicles.map(v=>({scope,site,meter:v.charger,at,wh:[22,23].includes(i)?6000:0,quality:"Good"}))]);
  return {scope,site,slots,vehicles,use,observed,efficiencyBp:9000,boundary:"independent synthetic study, physical site unmapped; UTC half-hour grid; no actual bill or equipment mapping"};
}

function reconcileMeters(f,rows){
  if(!Array.isArray(rows)||rows.length>1000)throw Error("Invalid bounded readings");
  const meters=["MAIN",...f.vehicles.map(v=>v.charger)],times=new Set(f.slots),map=new Map();
  for(const r of rows){
    if(!r||r.scope!==f.scope||r.site!==f.site||!meters.includes(r.meter)||!times.has(r.at)||!Number.isSafeInteger(r.wh)||r.wh<0||r.wh>1e8||!["Good","Bad","Uncertain"].includes(r.quality))throw Error("Invalid reading identity, unit basis or quality");
    const k=r.meter+"|"+r.at;if(map.has(k))throw Error("Duplicate meter interval");map.set(k,r);
  }
  const intervals=f.slots.map(at=>{
    const selected=meters.map(m=>map.get(m+"|"+at)),main=selected[0]?.quality==="Good"?selected[0].wh:null;
    const charger=selected.slice(1).every(r=>r?.quality==="Good")?selected.slice(1).reduce((s,r)=>s+r.wh,0):null;
    if(main!==null&&charger!==null&&charger>main)throw Error("Submeter energy exceeds parent");
    return {at,mainWh:main,chargerWh:charger,nonFleetWh:main===null||charger===null?null:main-charger};
  });
  const complete=intervals.every(r=>r.nonFleetWh!==null);
  const summarize=k=>{const good=intervals.filter(r=>r[k]!==null);return {count:good.length,expected:f.slots.length,partialWh:good.reduce((s,r)=>s+r[k],0),totalWh:good.length===f.slots.length?good.reduce((s,r)=>s+r[k],0):null,peakW:good.length===f.slots.length?Math.max(...good.map(r=>2*r[k])):null}};
  return {complete,intervals,main:summarize("mainWh"),charging:summarize("chargerWh"),nonFleet:summarize("nonFleetWh")};
}

function chargingPlan(f,rows,chargeSlots){
  const observed=reconcileMeters(f,rows);
  if(!observed.complete)return {status:"UNAVAILABLE",reason:"Incomplete comparable meter coverage"};
  if(!Array.isArray(chargeSlots)||chargeSlots.length>96)throw Error("Invalid charging schedule");
  const times=new Set(f.slots),vehicles=new Map(f.vehicles.map(v=>[v.id,v])),schedule=new Map(),use=new Map(f.use.map(u=>[u.vehicle+"|"+u.at,u.wh]));
  for(const c of chargeSlots){
    const v=vehicles.get(c.vehicle),k=c.vehicle+"|"+c.at;
    if(!v||!times.has(c.at)||c.charger!==v.charger||!Number.isSafeInteger(c.wh)||c.wh<=0||2*c.wh>v.chargeLimitW||schedule.has(k)||use.has(k))throw Error("Invalid charge assignment, limit or operating conflict");
    if(c.wh*f.efficiencyBp%10000!==0)throw Error("Nonintegral stored energy outside fixture precision");
    schedule.set(k,c.wh);
  }
  const observedByVehicle=new Map(f.vehicles.map(v=>[v.id,rows.filter(r=>r.meter===v.charger).reduce((s,r)=>s+r.wh,0)]));
  const states=new Map(f.vehicles.map(v=>[v.id,{wh:v.initialWh,charged:0,used:0,min:v.initialWh,max:v.initialWh}]));
  const intervals=[];
  for(const r of observed.intervals){
    let acWh=0;
    for(const v of f.vehicles){
      const k=v.id+"|"+r.at,s=states.get(v.id),ac=schedule.get(k)||0,used=use.get(k)||0;
      s.wh+=ac*f.efficiencyBp/10000-used;s.charged+=ac;s.used+=used;s.min=Math.min(s.min,s.wh);s.max=Math.max(s.max,s.wh);acWh+=ac;
      if(s.wh<v.reserveWh||s.wh>v.capacityWh)throw Error("Battery reserve or capacity violated");
    }
    intervals.push({at:r.at,nonFleetWh:r.nonFleetWh,chargingWh:acWh,mainWh:r.nonFleetWh+acWh});
  }
  for(const v of f.vehicles){const s=states.get(v.id);if(s.charged!==observedByVehicle.get(v.id))throw Error("Unequal vehicle AC energy; scenario not comparable");if(s.wh!==v.initialWh+s.charged*f.efficiencyBp/10000-s.used)throw Error("Battery conservation failed")}
  const totalWh=intervals.reduce((s,r)=>s+r.mainWh,0),peakW=Math.max(...intervals.map(r=>2*r.mainWh));
  if(totalWh!==observed.main.totalWh)throw Error("Site energy conservation failed");
  return {status:"MODELED_FEASIBLE",intervals,totalWh,peakW,baselinePeakW:observed.main.peakW,peakReductionW:observed.main.peakW-peakW,vehicles:[...states].map(([id,s])=>({id,...s})),boundary:"same-day, equal-energy hypothetical shift; not billed demand or savings"};
}

function scenarioSchedule(f,slots=[10,11]){
  return f.vehicles.flatMap(v=>slots.map(i=>({vehicle:v.id,charger:v.charger,at:f.slots[i],wh:6000})));
}

function runReferenceTests(){
 const names=[],check=(v,m="assertion failed")=>{if(!v)throw Error(m)},throws=fn=>{let fail=false;try{fn()}catch{fail=true}check(fail,"expected rejection")},test=(n,fn)=>{fn();names.push(n)};
 const f=energyFixture(),run=(slots)=>chargingPlan(f,f.observed,scenarioSchedule(f,slots));
 test("48 half-hour intervals and explicit meter lineage",()=>check(f.slots.length===48&&f.observed.length===144&&f.slots[0]==="2026-11-19T06:00:00.000Z"));
 test("whole meter includes charger submeters once",()=>{const m=reconcileMeters(f,f.observed);check(m.complete&&m.main.totalWh===984000&&m.charging.totalWh===24000&&m.nonFleet.totalWh===960000)});
 test("coincident demand maximum",()=>{const m=reconcileMeters(f,f.observed);check(m.main.peakW===84000&&m.nonFleet.peakW===60000&&m.charging.peakW===24000)});
 test("shift conserves AC energy and reduces modeled peak",()=>{const x=run([10,11]);check(x.totalWh===984000&&x.peakW===60000&&x.peakReductionW===24000)});
 test("baseline replay matches measured fixture",()=>{const x=run([22,23]);check(x.peakW===84000&&x.peakReductionW===0)});
 test("battery terminal energy and efficiency reconcile",()=>{const x=run([10,11]);check(x.vehicles.every(v=>v.wh===14800&&v.charged===12000&&v.used===12000&&v.min>=6000&&v.max===26800))});
 test("missing charger makes complete comparison unavailable",()=>{const rows=f.observed.slice(1);check(!reconcileMeters(f,rows).complete&&chargingPlan(f,rows,scenarioSchedule(f)).status==="UNAVAILABLE")});
 test("bad quality not treated as zero",()=>{const rows=f.observed.map((r,i)=>i===1?{...r,quality:"Bad"}:r);const m=reconcileMeters(f,rows);check(m.main.totalWh===984000&&m.charging.totalWh===null&&m.charging.count===47)});
 test("duplicate interval rejected",()=>throws(()=>reconcileMeters(f,[...f.observed,f.observed[0]])));
 test("wrong site or non-grid timestamp rejected",()=>{throws(()=>reconcileMeters(f,[{...f.observed[0],site:"other"}]));throws(()=>reconcileMeters(f,[{...f.observed[0],at:"2026-11-19T06:01:00.000Z"}]))});
 test("submeter cannot exceed parent",()=>{const rows=f.observed.map((r,i)=>i===1?{...r,wh:50000}:r);throws(()=>reconcileMeters(f,rows))});
 test("late charge violates minimum reserve",()=>throws(()=>run([33,34])));
 test("driving and charging conflict",()=>throws(()=>run([16,17])));
 test("unequal AC energy cannot claim comparable peak",()=>throws(()=>run([10])));
 test("charger mismatch or power limit rejected",()=>{const c=scenarioSchedule(f);throws(()=>chargingPlan(f,f.observed,[{...c[0],charger:"C02"},...c.slice(1)]));throws(()=>chargingPlan(f,f.observed,[{...c[0],wh:7000},...c.slice(1)]))});
 test("duplicate vehicle slot rejected",()=>{const c=scenarioSchedule(f);throws(()=>chargingPlan(f,f.observed,[...c,c[0]]))});
 test("overcharge rejected",()=>throws(()=>run([8,9,10])));
 return names;
}

export {energyFixture, reconcileMeters, chargingPlan, scenarioSchedule, runReferenceTests};
