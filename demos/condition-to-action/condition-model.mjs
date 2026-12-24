// Fictional architecture prototype, entirely in-memory, no production system.
export const observation=Object.freeze({id:'OBS-028',record:'COND-028',area:'Display stations A and B',controlledRevision:'04',reportedRevision:'03',note:'Station B displays an older revision of the packing checklist. Station A displays the current revision.'});
const event=(actor,action,evidence)=>({actor,action,evidence});
const stages=Object.freeze(['Observed','Classified','Assigned','Response recorded','Verification pending','Verified','Closed','Learning recorded']);
export const actions=Object.freeze({
 classify:'Classify as document-control discrepancy',ignore:'Dismiss as no issue',machine:'Classify as equipment failure',
 assign:'Assign operations supervisor',unowned:'Leave without owner',response:'Record owner response',
 close:'Close condition',initial:'Review initial independent check',deadline:'Advance to review deadline',
 escalate:'Escalate overdue check',complete:'Review complete independent evidence',learn:'Record prevention lesson',
 accept:'Accept owner response as verification'
});
export function initialState(){return {phase:'observed',owner:null,response:false,independent:[],escalated:false,overdue:false,history:[event('Reporting associate','Observation recorded',observation.note)]};}
export function status(state){return {observed:'Observed',classified:'Classified',assigned:'Assigned',response:'Response recorded',incomplete:'Verification pending',overdue:'Verification overdue',escalated:'Verification pending',verified:'Verified',closed:'Closed',learned:'Learning recorded'}[state.phase];}
export function progress(state){return stages.indexOf(state.phase==='overdue'?'Verification pending':status(state))+1;}
export function options(state){
 switch(state.phase){
 case 'observed':return ['classify','ignore','machine'];
 case 'classified':return ['assign','unowned','close'];
 case 'assigned':return ['response','close'];
 case 'response':return ['initial','deadline','accept','close'];
 case 'incomplete':return ['complete','deadline','close'];
 case 'overdue':return ['escalate','close'];
 case 'escalated':return ['complete','close'];
 case 'verified':return ['close'];
 case 'closed':return ['learn'];
 default:return [];
 }}
export function apply(state,action){
 const reject=message=>({ok:false,state,message});
 const commit=(patch,actor,activity,evidence,message)=>({ok:true,state:{...state,...patch,history:[...state.history,event(actor,activity,evidence)]},message});
 if(!options(state).includes(action))return reject('This action is unavailable in the current record state.');
 if(action==='ignore'||action==='machine')return reject('The supplied observation is a revision discrepancy. It needs document-control classification.');
 if(action==='unowned')return reject('A response cannot proceed without a named accountable role.');
 if(action==='accept')return reject('Owner response is not independent verification. Keep the condition open.');
 if(action==='close'&&state.phase!=='verified')return reject('Closure blocked: both stations must have independent revision evidence.');
 switch(action){
 case 'classify':return commit({phase:'classified'},'Coordinator','Condition classified','Document-control discrepancy. Expected revision 04; obsolete revision 03 reported.','Condition classified. Assign accountable ownership.');
 case 'assign':return commit({phase:'assigned',owner:'Operations supervisor'},'Coordinator','Response assigned','Operations supervisor owns correction; independent quality reviewer owns verification.','Accountability assigned. Response is not yet verified.');
 case 'response':return commit({phase:'response',response:true},'Operations supervisor','Owner response recorded','Owner reports revision 04 displayed at both stations. Independent records not received.','Owner response recorded. Independent verification is still required.');
 case 'initial':return commit({phase:'incomplete',independent:['A']},'Quality reviewer','Partial check received','Station A independently confirmed at revision 04. Station B evidence missing.','Station A verified; Station B remains unverified. Do not close.');
 case 'deadline':return commit({phase:'overdue',overdue:true},'Review clock','Review deadline passed','Independent evidence remains incomplete.','Review overdue. Escalate ownership of the verification.');
 case 'escalate':return commit({phase:'escalated',overdue:false,escalated:true},'Coordinator','Verification escalated','Quality review lead notified within the fictional record; verification remains pending.','Escalation recorded. No closure or verification by escalation alone.');
 case 'complete':return commit({phase:'verified',independent:['A','B']},'Independent quality reviewer','Complete check received','Both Station A and Station B display revision 04, independently confirmed in the sample.','Both stations independently verified. The condition is eligible for closure.');
 case 'close':return commit({phase:'closed'},'Coordinator','Condition closed','Owner response plus independent evidence for both stations; closure recorded.','Closed on documented evidence. Capture the prevention lesson.');
 case 'learn':return commit({phase:'learned'},'Coordinator','Learning recorded','Add a controlled-copy check to the example document-change review. Ownership retained.','Exercise complete. Prevention lesson recorded separately from corrective closure.');
 default:return reject('No action recorded.');
 }}
