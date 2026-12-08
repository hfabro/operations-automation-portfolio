// Independent teaching model for scheduled environmental controls. No actual regulatory or plant record.
export const revision="environmental-controls-r1";
export const asOf="2027-03-12";
function freeze(x){if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x}
export const fixtures=freeze([
 {id:"EC-FX-01",requirement:"Reusable packaging return check",due:"2027-03-09",owner:"Materials steward",observation:"A fictional return tote awaits a sorting-marker check.",criterion:"The teaching record must identify the tote and intended return stream.",pass:"return-marker-confirmed",exception:"return-marker-missing",correction:"return-marker-restored"},
 {id:"EC-FX-02",requirement:"Sample collection tray review",due:"2027-03-16",owner:"Qualification steward",observation:"A fictional collection tray awaits a sample-container identification check.",criterion:"The teaching record must identify the container and its assigned collection point.",pass:"sample-identity-confirmed",exception:"sample-identity-missing",correction:"sample-identity-reconciled"},
 {id:"EC-FX-03",requirement:"Recovered media container identification",due:"2027-03-05",owner:"Receiving steward",observation:"A fictional recovery container has a legible matching identifier.",criterion:"The teaching record must match the container and recovery stream identifiers.",pass:"recovery-id-confirmed",exception:"recovery-id-mismatch",correction:"recovery-id-reconciled"}
]);
const reject=code=>freeze({ok:false,code});
const fixture=id=>fixtures.find(f=>f.id===id);
export function recordFor(session,id){return session.records.find(r=>r.id===id)||null}
function seed(f,version=0){
 const done=f.id==="EC-FX-03";
 return {id:f.id,version,state:done?"complete":"open",actionOpen:false,history:done?[
 {sequence:1,actor:f.owner,action:"inspect",evidence:f.pass,state:"review"},
 {sequence:2,actor:"Independent reviewer",action:"verify",evidence:"accept-evidence",state:"complete"}
 ]:[]};
}
export function project(records,sourceRevision){
 const rows=records.map(r=>{const f=fixture(r.id);return {id:r.id,requirement:f.requirement,due:f.due,owner:f.owner,state:r.state,actionOpen:r.actionOpen,evidenceCount:r.history.length}});
 const complete=rows.filter(r=>r.state==="complete").length;
 return freeze({asOf,sourceRevision,rows,metrics:{total:rows.length,complete,remaining:rows.length-complete,overdue:rows.filter(r=>r.state!=="complete"&&r.due<asOf).length,dueNext7:rows.filter(r=>r.state!=="complete"&&r.due>=asOf&&r.due<="2027-03-19").length,awaitingReview:rows.filter(r=>r.state==="review").length,openActions:rows.filter(r=>r.actionOpen).length,completionRate:complete/rows.length*100}});
}
export function createSession(){const records=fixtures.map(f=>seed(f));return freeze({revision,version:0,records,report:project(records,0)})}
export function eligible(session,id){
 const r=recordFor(session,id),f=fixture(id);if(!r||!f)return null;
 if(r.state==="open")return freeze({action:"inspect",actor:f.owner,evidence:[f.pass,f.exception]});
 if(r.state==="exception")return freeze({action:"correct",actor:f.owner,evidence:[f.correction]});
 if(r.state==="review")return freeze({action:"verify",actor:"Independent reviewer",evidence:["accept-evidence","return-for-correction"]});
 return null;
}
export function prepare(session,input){
 if(!input||typeof input!=="object")return reject("invalid-command");
 const r=recordFor(session,input.id);if(!r)return reject("unknown-occurrence");
 const e=eligible(session,input.id);if(!e||input.action!==e.action)return reject("invalid-transition");
 if(input.actor!==e.actor)return reject("wrong-owner");
 if(!e.evidence.includes(input.evidence))return reject("missing-or-invalid-evidence");
 return freeze({ok:true,preview:{revision,id:r.id,version:r.version,action:e.action,actor:e.actor,evidence:input.evidence}});
}
function same(a,b){return Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>Object.hasOwn(a,k)&&a[k]===b[k])}
export function confirm(session,preview){
 if(!preview||preview.revision!==revision)return reject("invalid-preview");
 const r=recordFor(session,preview.id);if(!r)return reject("unknown-occurrence");
 if(r.version!==preview.version)return reject("stale-preview");
 const check=prepare(session,preview);if(!check.ok)return check;
 if(!same(preview,check.preview))return reject("invalid-preview");
 const f=fixture(r.id),next=preview.action==="inspect"?(preview.evidence===f.exception?"exception":"review"):preview.action==="correct"?"review":preview.evidence==="accept-evidence"?"complete":"exception";
 const actionOpen=next==="exception"||(next==="review"&&r.actionOpen);
 const updated={...r,version:r.version+1,state:next,actionOpen,history:[...r.history,{sequence:r.history.length+1,actor:preview.actor,action:preview.action,evidence:preview.evidence,state:next}]};
 return freeze({ok:true,session:{...session,version:session.version+1,records:session.records.map(x=>x.id===r.id?updated:x)}});
}
export function refresh(session){return freeze({...session,report:project(session.records,session.version)})}
export function prepareRestart(session,id){const r=recordFor(session,id);return r?freeze({ok:true,preview:{revision,id,version:r.version,action:"restart"}}):reject("unknown-occurrence")}
export function restart(session,preview,confirmed){
 if(confirmed!==true)return reject("cancelled");
 if(!preview||preview.revision!==revision||preview.action!=="restart")return reject("invalid-preview");
 const r=recordFor(session,preview.id);if(!r)return reject("unknown-occurrence");
 if(r.version!==preview.version)return reject("stale-preview");
 if(!same(preview,prepareRestart(session,r.id).preview))return reject("invalid-preview");
 return freeze({ok:true,session:{...session,version:session.version+1,records:session.records.map(x=>x.id===r.id?seed(fixture(r.id),r.version+1):x)}});
}
