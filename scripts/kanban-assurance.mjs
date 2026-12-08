// Original fictional consumables exercise. No purchasing, external signals or employer records.
export const revision="kanban-assurance-r1";
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
export const points=freeze([
 {id:"KB-FX-17",name:"Media sample assembly bench",tag:"TAG-KB-17",mode:"storefront"},
 {id:"KB-FX-43",name:"Specimen shipping station",tag:"TAG-KB-43",mode:"direct"},
 {id:"KB-FX-68",name:"Test coupon preparation",tag:"TAG-KB-68",mode:"storefront"}
]);
export const items=freeze([
 {id:"KB-M01",name:"Sample backing cards",unit:"pack",central:18},
 {id:"KB-M02",name:"Protective sleeves",unit:"pack",central:7},
 {id:"KB-M03",name:"Specimen separator pads",unit:"bundle",central:3},
 {id:"KB-M04",name:"Coupon identification tabs",unit:"roll",central:0}
]);
export const slots=freeze([
 {id:"KB-S17A",pointId:"KB-FX-17",itemId:"KB-M01",opening:2,minimum:2,standard:6,capacity:10,trigger:"Reorder marker exposed"},
 {id:"KB-S17B",pointId:"KB-FX-17",itemId:"KB-M02",opening:1,minimum:1,standard:4,capacity:8,trigger:"Minimum count reached"},
 {id:"KB-S17C",pointId:"KB-FX-17",itemId:"KB-M04",opening:0,minimum:1,standard:3,capacity:5,trigger:"Reserve exhausted"},
 {id:"KB-S43A",pointId:"KB-FX-43",itemId:"KB-M03",opening:1,minimum:1,standard:5,capacity:8,trigger:"Reserve opened"},
 {id:"KB-S68A",pointId:"KB-FX-68",itemId:"KB-M02",opening:2,minimum:2,standard:4,capacity:8,trigger:"Reorder marker exposed"},
 {id:"KB-S68B",pointId:"KB-FX-68",itemId:"KB-M01",opening:6,minimum:2,standard:6,capacity:12,trigger:"Minimum count reached"}
]);
const lookup=(rows,id)=>rows.find(x=>x.id===id);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const exact=(o,keys)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>own(o,k));
const reject=code=>freeze({ok:false,code});
const whole=n=>Number.isSafeInteger(n)&&n>0;
export const requestKey=(slotId,type="replenish")=>lookup(slots,slotId)&&type==="replenish"?slotId+"|"+type:null;
export const outstanding=r=>r.quantity-r.fulfilled;
export const openRequests=s=>freeze(s.requests.filter(r=>outstanding(r)>0));
export const openFor=(s,slotId)=>openRequests(s).find(r=>r.key===requestKey(slotId))||null;
export function resolveTag(tag){const point=points.find(p=>p.tag===tag);return point?freeze({point,slots:slots.filter(x=>x.pointId===point.id)}):null}
function event(sequence,kind,fields){return freeze({id:"KB-E-"+String(sequence).padStart(4,"0"),sequence,kind,...fields})}
function makeRequest(sequence,slotId,quantity){const slot=lookup(slots,slotId);return freeze({id:"KB-R-"+String(sequence).padStart(4,"0"),key:requestKey(slotId),type:"replenish",pointId:slot.pointId,slotId,itemId:slot.itemId,quantity,fulfilled:0,createdSequence:sequence,owner:"Fictional replenishment coordinator"})}
export function createSession(){
 const seed=makeRequest(1,"KB-S17B",4),second=makeRequest(2,"KB-S68A",4);
 return freeze({revision,version:0,sequence:2,balances:Object.fromEntries(slots.map(x=>[x.id,x.opening])),central:Object.fromEntries(items.map(x=>[x.id,x.central])),requests:[seed,second],events:[event(1,"request",{requestId:seed.id,slotId:seed.slotId,itemId:seed.itemId,quantity:seed.quantity,role:"Requester",observed:1,minimum:1,tag:"TAG-KB-17"}),event(2,"request",{requestId:second.id,slotId:second.slotId,itemId:second.itemId,quantity:second.quantity,role:"Requester",observed:2,minimum:2,tag:"TAG-KB-68"})],pending:null});
}
export function slotState(s,id){
 const slot=lookup(slots,id);if(!slot)return null;const item=lookup(items,slot.itemId),open=openFor(s,id),balance=s.balances[id],needed=balance<=slot.minimum,quantity=Math.min(slot.standard,slot.capacity-balance);
 return freeze({...slot,itemName:item.name,unit:item.unit,balance,central:s.central[item.id],needed,quantity,open,eligible:needed&&!open&&quantity>0});
}
export function requestEligibility(s,tag,selected){
 const route=resolveTag(tag);if(!route)return reject("unknown-tag");
 if(!Array.isArray(selected)||!selected.length||new Set(selected).size!==selected.length||selected.some(id=>!route.slots.some(x=>x.id===id)))return reject("invalid-selection");
 if(route.point.mode==="direct"&&(selected.length!==1||selected[0]!==route.slots[0].id))return reject("invalid-selection");
 const rows=selected.map(id=>slotState(s,id));if(rows.some(x=>x.open))return reject("duplicate-open-request");if(rows.some(x=>!x.eligible))return reject("threshold-not-met");
 return freeze({ok:true,rows:rows.map(({id,pointId,itemId,quantity,balance,minimum,unit})=>({slotId:id,pointId,itemId,quantity,observed:balance,minimum,unit}))});
}
function command(s,c){
 if(!c||typeof c!=="object")return reject("invalid-command");
 if(c.action==="request"){
  if(!exact(c,["action","role","tag","selected"])||c.role!=="requester")return reject("role-or-fields-invalid");
  const result=requestEligibility(s,c.tag,c.selected);if(!result.ok)return result;return freeze({ok:true,payload:{action:"request",role:"requester",tag:c.tag,rows:result.rows}});
 }
 if(c.action==="refill"){
  if(!exact(c,["action","role","requestId","quantity","evidence"])||c.role!=="restocker")return reject("role-or-fields-invalid");
  const r=lookup(s.requests,c.requestId);if(!r||outstanding(r)<=0)return reject("request-not-open");
  const slot=lookup(slots,r.slotId),max=Math.min(outstanding(r),s.central[r.itemId],slot.capacity-s.balances[r.slotId]);
  if(!whole(c.quantity)||c.quantity>max)return reject("refill-exceeds-available");
  if(c.evidence!==r.id+":TRANSFER-"+(s.sequence+1))return reject("transfer-evidence-mismatch");
  return freeze({ok:true,payload:{...c,slotId:r.slotId,itemId:r.itemId,unit:lookup(items,r.itemId).unit,remaining:outstanding(r)-c.quantity}});
 }
 if(c.action==="consume"){
  if(!exact(c,["action","role","tag","slotId","quantity"])||c.role!=="requester")return reject("role-or-fields-invalid");
  const route=resolveTag(c.tag),slot=lookup(slots,c.slotId);
  if(!route||!slot||slot.pointId!==route.point.id)return reject("unknown-tag-or-slot");
  if(!whole(c.quantity)||c.quantity>s.balances[slot.id])return reject("consumption-exceeds-stock");
  return freeze({ok:true,payload:{...c,itemId:slot.itemId,unit:lookup(items,slot.itemId).unit,remaining:s.balances[slot.id]-c.quantity}});
 }
 return reject("unsupported-action");
}
export function prepare(s,c){if(s.pending)return reject("confirmation-pending");const v=command(s,c);if(!v.ok)return v;const pending=freeze({revision,version:s.version,payload:v.payload});return freeze({ok:true,preview:pending,session:{...s,pending}})}
export function cancel(s){return freeze({...s,pending:null})}
export function refillLimit(s,id){const r=lookup(s.requests,id);if(!r||outstanding(r)<=0)return 0;return Math.min(outstanding(r),s.central[r.itemId],lookup(slots,r.slotId).capacity-s.balances[r.slotId])}
export function transferEvidence(s,id){return lookup(s.requests,id)?id+":TRANSFER-"+(s.sequence+1):null}
export function confirm(s,token){
 if(!s.pending||token!==s.pending||token.version!==s.version)return reject("invalid-preview");
 const p=token.payload;let sequence=s.sequence,requests=s.requests.slice(),events=s.events.slice(),balances={...s.balances},central={...s.central};
 if(p.action==="request"){
  const check=requestEligibility(s,p.tag,p.rows.map(x=>x.slotId));if(!check.ok)return check;
  if(JSON.stringify(check.rows)!==JSON.stringify(p.rows))return reject("invalid-preview");
  for(const row of p.rows){const r=makeRequest(++sequence,row.slotId,row.quantity);requests.push(r);events.push(event(sequence,"request",{requestId:r.id,slotId:r.slotId,itemId:r.itemId,quantity:r.quantity,role:"Requester",observed:row.observed,minimum:row.minimum,tag:p.tag}))}
 }else if(p.action==="refill"){
  const r=lookup(requests,p.requestId);if(!r||p.quantity>refillLimit(s,r.id)||p.evidence!==transferEvidence(s,r.id))return reject("invalid-preview");
  balances[r.slotId]+=p.quantity;central[r.itemId]-=p.quantity;requests=requests.map(x=>x.id===r.id?freeze({...x,fulfilled:x.fulfilled+p.quantity}):x);events.push(event(++sequence,"refill",{requestId:r.id,slotId:r.slotId,itemId:r.itemId,quantity:p.quantity,evidence:p.evidence,role:"Restocker"}));
 }else if(p.action==="consume"){
  if(p.quantity>balances[p.slotId])return reject("invalid-preview");
  balances[p.slotId]-=p.quantity;events.push(event(++sequence,"consume",{slotId:p.slotId,itemId:p.itemId,quantity:p.quantity,tag:p.tag,role:"Requester"}));
 }else return reject("unsupported-action");
 return freeze({ok:true,session:{revision,version:s.version+1,sequence,requests,events,balances,central,pending:null}});
}
export function project(s){
 const rows=items.map(i=>{const local=slots.filter(x=>x.itemId===i.id),opening=i.central+local.reduce((sum,x)=>sum+x.opening,0),point=local.reduce((sum,x)=>sum+s.balances[x.id],0),consumed=s.events.filter(e=>e.itemId===i.id&&e.kind==="consume").reduce((sum,e)=>sum+e.quantity,0),transferred=s.events.filter(e=>e.itemId===i.id&&e.kind==="refill").reduce((sum,e)=>sum+e.quantity,0),outstandingQty=openRequests(s).filter(r=>r.itemId===i.id).reduce((sum,r)=>sum+outstanding(r),0);return {...i,opening,central:s.central[i.id],point,consumed,transferred,outstanding:outstandingQty,reconciled:opening===s.central[i.id]+point+consumed}});
 const open=openRequests(s),partial=open.filter(r=>r.fulfilled>0).length,completed=s.requests.length-open.length;
 return freeze({requests:s.requests.length,open:open.length,partial,completed,blockedSlots:slots.filter(x=>!!openFor(s,x.id)).length,belowThreshold:slots.filter(x=>slotState(s,x.id).needed).length,shortageRequests:open.filter(r=>refillLimit(s,r.id)===0).length,rows,queue:open.map(r=>({...r,remaining:outstanding(r),available:refillLimit(s,r.id),state:r.fulfilled?"Partially refilled":"Requested"}))});
}
export function exportEvidence(s){return JSON.stringify({format:"fictional-kanban-assurance-evidence",revision,version:s.version,points,items,slots,requests:s.requests,events:s.events,inventory:project(s)},null,2)}
