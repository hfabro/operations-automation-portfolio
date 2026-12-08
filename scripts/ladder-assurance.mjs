// Independently authored fictional asset-assurance exercise. Not an inspection standard or equipment authorization.
export const revision="ladder-assurance-r1";
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
export const periods=freeze(["2027-05","2027-06"]);
export const groups=freeze([{id:"sample",name:"Sample preparation studio"},{id:"archive",name:"Reference archive"}]);
export const assets=freeze([
 {id:"LAQ-FX-21",group:"sample",location:"Swatch review alcove",type:"Portable step ladder",tag:"TAG-LAQ-21"},
 {id:"LAQ-FX-34",group:"sample",location:"Sample rack vestibule",type:"Portable platform ladder",tag:"TAG-LAQ-34"},
 {id:"LAQ-FX-52",group:"archive",location:"Reference catalog aisle",type:"Portable step ladder",tag:"TAG-LAQ-52"}
]);
export const checklist=freeze([
 {id:"frame",label:"Frame observation",options:["clear","defect"],critical:true},
 {id:"standing",label:"Standing surface observation",options:["clear","defect"],critical:true},
 {id:"contact",label:"Contact surface observation",options:["clear","defect"],critical:true},
 {id:"marking",label:"Identification marking observation",options:["clear","review","defect"],critical:false},
 {id:"connection",label:"Connection observation",options:["clear","defect"],critical:true},
 {id:"hold",label:"Explicit hold requested",options:["no","yes"],critical:true}
]);
const asset=id=>assets.find(a=>a.id===id);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const exact=(o,keys)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>own(o,k));
export const occurrenceId=(id,period)=>asset(id)&&periods.includes(period)?id+"@"+period:null;
const reject=code=>freeze({ok:false,code});
export function evaluate(responses){
 if(!exact(responses,checklist.map(x=>x.id))||checklist.some(x=>!x.options.includes(responses[x.id])))return null;
 const exceptions=checklist.filter(x=>["defect","review","yes"].includes(responses[x.id]));
 const critical=exceptions.some(x=>x.critical),corrective=critical||exceptions.some(x=>responses[x.id]==="defect");
 return freeze({exception:exceptions.length>0,critical,corrective,exceptions:exceptions.map(x=>x.id),disposition:critical?"Held":exceptions.length?"Review required":"No new exception"});
}
export const recordFor=(s,id,period)=>s.occurrences.find(o=>o.id===occurrenceId(id,period))||null;
const eventsFor=(s,id)=>s.events.filter(e=>e.assetId===id);
export function assetState(s,id){
 if(!asset(id))return null;
 let state="No recorded hold";for(const e of eventsFor(s,id)){
  if(e.kind==="missing"&&state!=="Retired"&&state!=="Held")state="Unresolved";
  if(e.kind==="inspect"&&state!=="Retired"){if(e.evaluation.critical)state="Held";else if(e.evaluation.exception&&state!=="Held")state="Review required";else if(!e.evaluation.exception&&state==="Unresolved")state="No recorded hold";}
  if(e.kind==="review"&&e.decision==="retire")state="Retired";
  if(e.kind==="review"&&e.decision==="retain-hold")state="Held";
 }
 return state;
}
export function createSession(){
 const seed=freeze({id:"LAQ-FX-21@2027-04",assetId:"LAQ-FX-21",period:"2027-04",kind:"historical",disposition:"Prior fictional observation recorded",sequence:1});
 return freeze({revision,version:0,sequence:1,occurrences:[],events:[seed],pending:null});
}
export function history(s,id){return freeze(eventsFor(s,id))}
export function evidenceFor(id,period,outcome){const o=occurrenceId(id,period);return o&&outcome?.exception?o+":OBS-"+outcome.exceptions.join("+"):null}
export function eligible(s,id,period){
 if(!occurrenceId(id,period)||assetState(s,id)==="Retired")return freeze([]);
 const o=recordFor(s,id,period);
 if(!o)return freeze(["missing","inspect"]);
 if(o.status==="Not found")return freeze(["inspect"]);
 if(o.status==="Inspected"&&o.evaluation.exception&&!o.review)return freeze(["review"]);
 return freeze([]);
}
function command(s,c){
 if(!c||!asset(c.assetId)||!periods.includes(c.period))return reject("unknown-occurrence");
 const id=occurrenceId(c.assetId,c.period),o=recordFor(s,c.assetId,c.period);
 if(!eligible(s,c.assetId,c.period).includes(c.action))return reject("not-eligible");
 if(c.action==="missing"){
  if(!exact(c,["action","assetId","period","reason"])||c.reason!=="expected-tag-not-located")return reject("missing-evidence-required");
  return freeze({ok:true,payload:{...c,id}});
 }
 if(c.action==="inspect"){
  if(!exact(c,["action","assetId","period","identity","tag","responses","evidence","acknowledged"])||!["qr","manual"].includes(c.identity)||c.tag!==asset(c.assetId).tag)return reject("identity-mismatch");
  const evaluation=evaluate(c.responses);if(!evaluation)return reject("six-responses-required");
  if(c.acknowledged!==true)return reject("acknowledgment-required");
  if(c.evidence!==evidenceFor(c.assetId,c.period,evaluation))return reject("exception-evidence-mismatch");
  return freeze({ok:true,payload:{...c,id,responses:{...c.responses},evaluation}});
 }
 if(c.action==="review"){
  if(!exact(c,["action","assetId","period","decision","evidence"])||!["retain-hold","retire"].includes(c.decision)||c.evidence!==o.evidence)return reject("review-evidence-mismatch");
  return freeze({ok:true,payload:{...c,id}});
 }
 return reject("unsupported-action");
}
export function prepare(s,c){
 if(s.pending)return reject("confirmation-pending");const result=command(s,c);if(!result.ok)return result;
 const pending=freeze({revision,version:s.version,payload:result.payload});
 return freeze({ok:true,preview:pending,session:{...s,pending}});
}
export function cancel(s){return freeze({...s,pending:null})}
export function confirm(s,token){
 if(!s.pending||token!==s.pending||token.version!==s.version)return reject("invalid-preview");
 const p=token.payload,{id,assetId,period,action}=p,o=recordFor(s,assetId,period),sequence=s.sequence+1;
 if(!eligible(s,assetId,period).includes(action))return reject("not-eligible");
 let next,event;
 if(action==="missing"){
  next={id,assetId,period,status:"Not found",inspectionId:null,identity:null,evaluation:null,evidence:null,review:null,missingRecorded:true};
  event={kind:"missing",id:id+":MISSING",assetId,period,reason:p.reason,sequence};
 }else if(action==="inspect"){
  next={id,assetId,period,status:"Inspected",inspectionId:id+":INS",identity:p.identity,tag:p.tag,responses:p.responses,evaluation:p.evaluation,evidence:p.evidence,acknowledged:true,correctiveId:p.evaluation.corrective?id+":CA":null,noticeId:p.evaluation.exception?id+":NOTICE":null,review:null,missingRecorded:o?.missingRecorded===true};
  event={kind:"inspect",id:next.inspectionId,assetId,period,identity:p.identity,evaluation:p.evaluation,evidence:p.evidence,correctiveId:next.correctiveId,noticeId:next.noticeId,sequence};
 }else if(action==="review"){
  const review={id:id+":REVIEW",reviewer:"Fictional independent assurance reviewer",decision:p.decision,evidence:p.evidence};
  next={...o,review};event={kind:"review",...review,assetId,period,sequence};
 }else return reject("unsupported-action");
 return freeze({ok:true,session:{...s,version:s.version+1,sequence,pending:null,occurrences:o?s.occurrences.map(x=>x===o?next:x):[...s.occurrences,next],events:[...s.events,event]}});
}
export function project(s,period,group="all"){
 if(!periods.includes(period)||!(group==="all"||groups.some(g=>g.id===group)))return null;
 const rows=assets.filter(a=>group==="all"||a.group===group).map(a=>({assetId:a.id,group:a.group,location:a.location,assetState:assetState(s,a.id),record:recordFor(s,a.id,period)}));
 const inspected=rows.filter(x=>x.record?.status==="Inspected").length,missing=rows.filter(x=>x.record?.status==="Not found").length,retired=rows.filter(x=>!x.record&&x.assetState==="Retired").length;
 return freeze({period,group,rows,expected:rows.length,inspected,missing,retired,due:rows.length-inspected-missing-retired,exceptions:rows.filter(x=>x.record?.evaluation?.exception).length,openReviews:rows.filter(x=>x.record?.evaluation?.exception&&!x.record.review).length});
}
export function exportEvidence(s){return JSON.stringify({format:"fictional-ladder-assurance-evidence",revision,version:s.version,assets,occurrences:s.occurrences,events:s.events},null,2)}
