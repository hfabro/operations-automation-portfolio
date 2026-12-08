// Independently invented, fixed UTC half-hour energy teaching data; no live source.
export const revision="electrical-assurance-r1";
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
export const dates=freeze(Array.from({length:28},(_,i)=>"2027-02-"+String(i+1).padStart(2,"0")));
export const meters=freeze([{id:"EA-FX-11",name:"Media test benches"},{id:"EA-FX-29",name:"Specimen conditioning room"}]);
export const assumptions=freeze({intervalMinutes:30,timeBasis:"UTC",temperatureSplitF:45,deliveryCentsPerKWh:4.2,illustrativeKgPerKWh:0.31,reductionPercent:[0,5,10,20],currency:"USD"});
export const defaultFilters=freeze({start:dates[0],end:dates.at(-1),meter:"combined",type:"All",temp:"All",dow:"All",reduction:0});
const index=date=>dates.indexOf(date);
const dateContext=date=>{const d=index(date),dow=(d+1)%7,temperature=29+(d*11+5)%33;return {date,dow,weekend:dow===0||dow===6,temperature,band:temperature>=assumptions.temperatureSplitF?"Warm":"Cool"}};
const schedule=(day,slot)=>!day.weekend&&slot>=16&&slot<32;
const slotKey=(date,slot)=>date+"T"+String(Math.floor(slot/2)).padStart(2,"0")+":"+(slot%2?"30":"00")+":00Z";
const key=(meter,date,slot)=>meter+"|"+slotKey(date,slot);
const missing=new Set([key("EA-FX-11",dates[3],22),key("EA-FX-29",dates[17],35),key("EA-FX-29",dates[23],4)]);
export function buildFixture(){
 const out=[];
 for(const date of dates)for(let slot=0;slot<48;slot++)for(const meter of meters){
  const d=index(date),day=dateContext(date),working=schedule(day,slot),k=key(meter.id,date,slot);
  if(missing.has(k))continue;
  const watts=meter.id==="EA-FX-11"?100*(162+(working?526:0)+(d*19+slot*7)%54):100*(94+(working?133:0)+Math.max(0,45-day.temperature)*5+(d*7+slot*11)%31);
  out.push({meter:meter.id,date,slot,watts:meter.id==="EA-FX-11"&&d===6&&slot===3?0:watts});
 }
 return freeze(out);
}
export const fixture=buildFixture();
const sum=(rows,fn)=>rows.reduce((a,r)=>a+fn(r),0);
const safe=n=>Number.isSafeInteger(n)&&n>=0&&n<=10000000&&n%2===0;
const exact=(o,fields)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===fields.length&&fields.every(k=>Object.prototype.hasOwnProperty.call(o,k));
const error=code=>freeze({ok:false,code});
export function validateSource(source){
 if(!Array.isArray(source))return error("source-not-array");
 const seen=new Set();
 for(const row of source){
  if(!exact(row,["meter","date","slot","watts"])||!meters.some(m=>m.id===row.meter)||index(row.date)<0||!Number.isInteger(row.slot)||row.slot<0||row.slot>=48||!safe(row.watts))return error("invalid-source-row");
  const k=key(row.meter,row.date,row.slot);if(seen.has(k))return error("duplicate-meter-interval");seen.add(k);
 }
 return freeze({ok:true,expected:dates.length*48*meters.length,observed:source.length,missing:dates.length*48*meters.length-source.length});
}
export function validateFilters(f){
 if(!exact(f,Object.keys(defaultFilters))||index(f.start)<0||index(f.end)<0||index(f.start)>index(f.end)||!["combined",...meters.map(m=>m.id)].includes(f.meter)||!["All","Weekday","Weekend"].includes(f.type)||!["All","Warm","Cool"].includes(f.temp)||!["All","0","1","2","3","4","5","6"].includes(f.dow)||!assumptions.reductionPercent.includes(f.reduction))return error("invalid-filters");
 return freeze({ok:true});
}
const mean=values=>values.length?sum(values,x=>x)/values.length:null;
const maximum=values=>values.length?Math.max(...values):null;
const minimum=values=>values.length?Math.min(...values):null;
const percentile95=values=>values.length?values.slice().sort((a,b)=>a-b)[Math.ceil(values.length*.95)-1]:null;
const ratio=(a,b)=>b!==null&&b!==0?a/b:null;
const kwh=wh=>wh===null?null:wh/1000;
const kw=w=>w===null?null:w/1000;
export function heatMatrix(rows){
 const cells=Array.from({length:48},(_,slot)=>Array.from({length:7},(_,dow)=>{const all=rows.filter(r=>r.slot===slot&&r.dow===dow),values=all.filter(r=>r.watts!==null).map(r=>r.watts);return {expected:all.length,observed:values.length,meanKW:kw(mean(values))}}));
 const values=cells.flat().filter(x=>x.meanKW!==null).map(x=>x.meanKW),min=minimum(values),max=maximum(values);
 return freeze({min,max,cells:cells.map(row=>row.map(c=>({...c,shade:c.meanKW===null?null:min===max?2:Math.min(4,Math.floor((c.meanKW-min)/(max-min)*5))})))});
}
export function project(filters=defaultFilters,source=fixture){
 const valid=validateSource(source);if(!valid.ok)return valid;const f=validateFilters(filters);if(!f.ok)return f;
 const map=new Map(source.map(r=>[key(r.meter,r.date,r.slot),r.watts]));
 const selectedMeters=filters.meter==="combined"?meters.map(m=>m.id):[filters.meter];
 const included=dates.filter(date=>{const d=dateContext(date);return date>=filters.start&&date<=filters.end&&(filters.type==="All"||(filters.type==="Weekend")===d.weekend)&&(filters.temp==="All"||filters.temp===d.band)&&(filters.dow==="All"||Number(filters.dow)===d.dow)});
 const makeRow=(date,slot)=>{const context=dateContext(date),parts=selectedMeters.map(m=>({meter:m,watts:map.get(key(m,date,slot))??null})),watts=parts.some(p=>p.watts===null)?null:sum(parts,p=>p.watts);return {id:slotKey(date,slot),...context,slot,working:schedule(context,slot),parts,watts,wh:watts===null?null:watts/2}};
 const rows=included.flatMap(date=>Array.from({length:48},(_,slot)=>makeRow(date,slot)));
 const observed=rows.filter(r=>r.watts!==null),values=observed.map(r=>r.watts),totalWh=observed.length?sum(observed,r=>r.wh):null,peak=maximum(values),avg=mean(values),off=observed.filter(r=>!r.working),on=observed.filter(r=>r.working),coverage=ratio(observed.length,rows.length);
 const daily=included.map(date=>{const all=rows.filter(r=>r.date===date),good=all.filter(r=>r.watts!==null);return {date,temperature:dateContext(date).temperature,expected:all.length,observed:good.length,energyKWh:good.length?kwh(sum(good,r=>r.wh)):null,peakKW:kw(maximum(good.map(r=>r.watts))),minKW:kw(minimum(good.map(r=>r.watts))),complete:good.length===all.length}});
 const profile=Array.from({length:48},(_,slot)=>{const all=rows.filter(r=>r.slot===slot),good=all.filter(r=>r.watts!==null);return {slot,expected:all.length,observed:good.length,meanKW:kw(mean(good.map(r=>r.watts)))}});
 const weather=["Cool","Warm"].map(band=>{const all=rows.filter(r=>r.band===band),good=all.filter(r=>r.watts!==null);return {band,expected:all.length,observed:good.length,meanKW:kw(mean(good.map(r=>r.watts)))}});
 // Only current-half selected intervals can pair with the same slot exactly 14 days earlier.
 // Same weekday, schedule and temperature band are necessary, not sufficient for causal attribution.
 const candidates=rows.filter(r=>index(r.date)>=14),pairs=[];
 let unmatchedWeather=0,unmatchedMissing=0;
 for(const row of candidates){const prior=makeRow(dates[index(row.date)-14],row.slot);if(row.band!==prior.band||row.working!==prior.working||row.dow!==prior.dow){unmatchedWeather++;continue}if(row.watts===null||prior.watts===null){unmatchedMissing++;continue}pairs.push({current:row.id,reference:prior.id,band:row.band,working:row.working,currentWh:row.wh,referenceWh:prior.wh,deltaWh:row.wh-prior.wh})}
 const comparison={eligible:candidates.length,matched:pairs.length,unmatchedWeather,unmatchedMissing,currentKWh:pairs.length?kwh(sum(pairs,p=>p.currentWh)):null,referenceKWh:pairs.length?kwh(sum(pairs,p=>p.referenceWh)):null,deltaKWh:pairs.length?kwh(sum(pairs,p=>p.deltaWh)):null,pairs};
 // Hypothetical reduction only during observed non-operating intervals. Round down to even W
 // so all half-hour Wh remain exact. Missing intervals are never imputed.
 const scenarioRows=observed.map(r=>{const avoidedW=r.working?0:Math.floor(r.watts*filters.reduction/200)*2;return {id:r.id,avoidedW,modeledW:r.watts-avoidedW,avoidedWh:avoidedW/2}});
 const avoidedWh=observed.length?sum(scenarioRows,r=>r.avoidedWh):null,modeledPeak=maximum(scenarioRows.map(r=>r.modeledW));
 const delivery=e=>e===null?null:e/1000*assumptions.deliveryCentsPerKWh/100;
 const projection={ok:true,revision,filters:{...filters},source:valid,selectedMeters,expected:rows.length,observed:observed.length,missing:rows.length-observed.length,coverage,complete:rows.length>0&&observed.length===rows.length,completeDays:daily.filter(d=>d.complete).length,energyKWh:kwh(totalWh),peakKW:kw(peak),peakIntervals:peak===null?[]:observed.filter(r=>r.watts===peak).map(r=>r.id),averageKW:kw(avg),minKW:kw(minimum(values)),p95KW:kw(percentile95(values)),peakAverage:ratio(peak,avg),nonOperatingKWh:observed.length?kwh(sum(off,r=>r.wh)):null,nonOperatingShare:ratio(observed.length?sum(off,r=>r.wh):null,totalWh),operatingMeanKW:kw(mean(on.map(r=>r.watts))),nonOperatingMeanKW:kw(mean(off.map(r=>r.watts))),estimatedCO2T:totalWh===null?null:totalWh/1000*assumptions.illustrativeKgPerKWh/1000,deliveryUSD:delivery(totalWh),fullBillUSD:null,priorYear:null,daily,profile,weather,meanDailyTemperature:mean(included.map(d=>dateContext(d).temperature)),matrix:heatMatrix(rows),comparison,scenario:{percent:filters.reduction,eligibleObserved:off.length,avoidedKWh:kwh(avoidedWh),modeledKWh:totalWh===null?null:kwh(totalWh-avoidedWh),modeledPeakKW:kw(modeledPeak),peakDifferenceKW:peak===null?null:kw(peak-modeledPeak),deliveryOnlyAvoidedUSD:delivery(avoidedWh),demandChargeAvoidedUSD:null},rows};
 return freeze(projection);
}
export function exportEvidence(filters=defaultFilters,source=fixture){
 const p=project(filters,source);if(!p.ok)return null;
 return JSON.stringify({format:"fictional-electrical-assurance-evidence",revision,assumptions,filters:p.filters,selectedMeters:p.selectedMeters,evidenceClass:"Independent synthetic intervals; no actual meter or invoice",summary:Object.fromEntries(Object.entries(p).filter(([k])=>!["rows","daily","profile","matrix","weather","comparison","scenario"].includes(k))),daily:p.daily,weather:p.weather,comparison:p.comparison,scenario:p.scenario,intervals:p.rows},null,2);
}
