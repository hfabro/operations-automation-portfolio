// Independent fictional fixture; no real fleet or meter data.
export const revision='fleet-assurance-r1';
export const chargers=Object.freeze([{id:'FA-C01',watts:6000},{id:'FA-C02',watts:9000}].map(Object.freeze));
export const snapshot='2027-04-12T12:00:00Z';
export const slots=24;
const rows=[
 ['FA-V17','FA-B71',24000,'Idle',44,4,0,86,12],
 ['FA-V23','FA-B82',18000,'Charging',26,8,0,122,10],
 ['FA-V31','FA-B95',32000,'Idle',58,2,0,149,20],
 ['FA-V46','FA-B14',28000,'Working',71,3,0,192,24],
 ['FA-V52','FA-B26',24000,'Idle',0,6,0,0,18],
 ['FA-V64','FA-B39',18000,'Idle',63,31,0,104,22],
 ['FA-V79','FA-B48',32000,'Idle',39,5,2,94,16],
 ['FA-V88','FA-B53',28000,'Idle',null,null,null,null,24]
];
export const fixture=Object.freeze(rows.map(([id,battery,capacityWh,state,soc,age,faults,activeMinutes,deadline])=>Object.freeze({id,battery,capacityWh,state,soc,age,faults,activeMinutes,deadline})));
export const feeder=Object.freeze([32,34,38,41,46,49,45,39,35,31,28,26,24,22,23,25,28,33,38,42,40,35,29,26].map(x=>x*1000));
export const defaults=Object.freeze({asset:'All',threshold:35,target:90});
const fields=['id','battery','capacityWh','state','soc','age','faults','activeMinutes','deadline'].sort().join('|');
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const nullable=(n,min,max)=>n===null||integer(n,min,max);
const sum=(xs,f)=>xs.reduce((a,x)=>a+f(x),0);
const deep=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(deep);Object.freeze(x)}return x};
export function validateSource(source=fixture){
 if(!Array.isArray(source)||!source.length||source.length>100)throw Error('Invalid fleet source');
 const ids=new Set(),batteries=new Set();
 return deep(source.map(r=>{
  if(!r||Object.keys(r).sort().join('|')!==fields||!/^FA-V[0-9]{2}$/.test(r.id)||!/^FA-B[0-9]{2}$/.test(r.battery)||ids.has(r.id)||batteries.has(r.battery)||!integer(r.capacityWh,1000,100000)||r.capacityWh%100!==0||!['Idle','Charging','Working'].includes(r.state)||!nullable(r.soc,0,100)||!nullable(r.age,0,1440)||!nullable(r.faults,0,99)||!nullable(r.activeMinutes,0,240)||!integer(r.deadline,1,slots))throw Error('Invalid or duplicate fleet observation');
  ids.add(r.id);batteries.add(r.battery);return {...r}
 }));
}
export function validateFilters(f,source=fixture){
 if(!f||Object.keys(f).sort().join('|')!=='asset|target|threshold'||!(f.asset==='All'||source.some(r=>r.id===f.asset))||!integer(f.threshold,20,80)||!integer(f.target,80,100)||f.target<f.threshold)throw Error('Choose a valid asset, whole-number readiness threshold (20–80%) and target (80–100%).');
 return Object.freeze({...f});
}
function classify(r,f){
 const issues=[];
 if(r.faults===null||r.age===null||r.soc===null)issues.push('Missing evidence');
 if(r.age!==null&&r.age>20)issues.push('Stale evidence');
 if(r.faults!==null&&r.faults>0)issues.push('Battery fault');
 if(r.soc!==null&&r.soc<f.threshold)issues.push('Below threshold');
 if(r.state==='Charging')issues.push('Charging');
 const withheld=issues.some(x=>['Missing evidence','Stale evidence','Battery fault'].includes(x));
 return {...r,issues,readiness:withheld?'Evidence hold':issues.length?'Not ready':'Ready for review',chargeEligible:!withheld&&r.state!=='Working',exclusion:withheld?'Evidence hold':r.state==='Working'?'Working; not confirmed parked':null};
}
function schedule(records,f,release){
 const jobs=records.filter(r=>r.chargeEligible).map(r=>{const requestedBatteryWh=Math.max(0,f.target-r.soc)*r.capacityWh/100;return {id:r.id,capacityWh:r.capacityWh,soc:r.soc,deadline:r.deadline,requestedBatteryWh,requestedGridWh:Math.ceil(requestedBatteryWh*10/9),allocatedGridWh:0}}).sort((a,b)=>a.deadline-b.deadline||a.id.localeCompare(b.id));
 const allocations=[],intervals=feeder.map((baseWatts,slot)=>{
  const occupied=new Set();let gridWh=0;
  if(slot>=release)for(const c of chargers){
   const job=jobs.find(j=>j.deadline>slot&&!occupied.has(j.id)&&j.allocatedGridWh<j.requestedGridWh);
   if(!job)continue;
   const wh=Math.min(c.watts/2,job.requestedGridWh-job.allocatedGridWh);
   occupied.add(job.id);job.allocatedGridWh+=wh;gridWh+=wh;allocations.push({slot,charger:c.id,asset:job.id,gridWh:wh});
  }
  return {slot,baseWatts,gridWh,chargingWatts:gridWh*2,totalWatts:baseWatts+gridWh*2}
 });
 const assets=jobs.map(j=>{const batteryWh=Math.min(j.requestedBatteryWh,Math.floor(j.allocatedGridWh*9/10)),departureSOC=(j.soc*j.capacityWh/100+batteryWh)*100/j.capacityWh;return {...j,batteryWh,lossWh:j.allocatedGridWh-batteryWh,unmetGridWh:j.requestedGridWh-j.allocatedGridWh,departureSOC,complete:j.requestedGridWh===j.allocatedGridWh,thresholdPass:departureSOC>=f.threshold}});
 const requestedGridWh=sum(assets,r=>r.requestedGridWh),allocatedGridWh=sum(assets,r=>r.allocatedGridWh),batteryWh=sum(assets,r=>r.batteryWh),peakWatts=Math.max(...intervals.map(r=>r.totalWatts));
 const eligible=assets.length,withheld=records.filter(r=>r.exclusion==='Evidence hold').length,workingExcluded=records.filter(r=>r.exclusion==='Working; not confirmed parked').length;
 return {release,assets,allocations,intervals,eligible,withheld,workingExcluded,requestedGridWh,allocatedGridWh,unmetGridWh:requestedGridWh-allocatedGridWh,batteryWh,lossWh:allocatedGridWh-batteryWh,energyCostUSD:allocatedGridWh/1000*.13,peakWatts,peakSlots:intervals.filter(r=>r.totalWatts===peakWatts).map(r=>r.slot),pilotPass:eligible>0&&withheld===0&&assets.every(r=>r.complete&&r.thresholdPass)};
}
export function project(filters=defaults,source=fixture){
 const data=validateSource(source),f=validateFilters(filters,data),records=data.filter(r=>f.asset==='All'||r.id===f.asset).map(r=>classify(r,f)),known=records.filter(r=>r.soc!==null),activity=records.filter(r=>r.activeMinutes!==null);
 const immediate=schedule(records,f,0),staggered=schedule(records,f,6);
 return deep({revision,snapshot,filters:f,records,summary:{count:records.length,working:records.filter(r=>r.state==='Working').length,idle:records.filter(r=>r.state==='Idle').length,charging:records.filter(r=>r.state==='Charging').length,ready:records.filter(r=>r.readiness==='Ready for review').length,held:records.filter(r=>r.readiness==='Evidence hold').length,notReady:records.filter(r=>r.readiness==='Not ready').length,knownSOC:known.length,meanSOC:known.length?sum(known,r=>r.soc)/known.length:null,knownActivity:activity.length,utilization:activity.length?sum(activity,r=>r.activeMinutes)/(activity.length*240)*100:null},immediate,staggered,comparison:{equalRequest:immediate.requestedGridWh===staggered.requestedGridWh,peakDifferenceWatts:immediate.peakWatts-staggered.peakWatts,allocatedDifferenceWh:immediate.allocatedGridWh-staggered.allocatedGridWh,eligibleForReview:immediate.pilotPass&&staggered.pilotPass&&staggered.peakWatts<immediate.peakWatts,annualSavingsUSD:null,demandSavingsUSD:null}});
}
export function exportEvidence(report){
 return JSON.stringify({format:'fictional-fleet-assurance',version:1,...report,assumptions:{source:'Independent fictional exhibition crate depot',slotMinutes:30,windowStart:snapshot,efficiency:.9,freshnessMinutes:20,activityLookbackMinutes:240,chargers,energyOnlyUSDPerKWh:.13,actualTariff:null,operatingApproval:false}},null,2)+'\n';
}
