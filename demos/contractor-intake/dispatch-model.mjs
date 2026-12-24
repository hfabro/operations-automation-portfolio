// Fictional, private design proof; no connector, extraction, or work execution.
export const visits = Object.freeze([Object.freeze({ id: 'VIS-014', asset: 'PKG-04', date: '2027-05-12', service: 'Packaging equipment inspection', provider: 'Northline Service (fictional)' })]);
export const reports = Object.freeze([
  { arrival: 'IN-101', source: 'SR-784', visit: 'VIS-014', asset: 'PKG-04', date: '2027-05-12', service: 'Packaging equipment inspection', provider: 'Northline Service (fictional)', note: 'Report submitted for the scheduled packaging equipment inspection.' },
  { arrival: 'IN-102', source: 'SR-784', visit: 'VIS-014', asset: 'PKG-04', date: '2027-05-12', service: 'Packaging equipment inspection', provider: 'Northline Service (fictional)', note: 'Report submitted for the scheduled packaging equipment inspection.' },
  { arrival: 'IN-103', source: 'SR-791', visit: '', asset: '', date: '2027-05-12', service: 'Packaging equipment inspection', provider: 'Northline Service (fictional)', note: 'Packaging inspection note; equipment identification not included.' },
  { arrival: 'IN-104', source: 'SR-806', visit: 'VIS-028', asset: 'PKG-09', date: '2027-05-14', service: 'Packaging equipment assessment', provider: 'Northline Service (fictional)', note: 'Assessment request for additional packaging equipment, with equipment and service reference supplied.' }
].map(Object.freeze));
const fields = ['source','visit','asset','date','service','provider','note'];
const same = (a,b) => fields.every(k => a[k] === b[k]);
export const labels = Object.freeze({link:'Link to existing visit',duplicate:'Record exact repeat',review:'Hold for human review',create:'Create intake draft'});
export function initialState(){return {history:[],drafts:[]};}
export function suggest(state, report){
  const previous = state.history.find(e => e.report.source === report.source);
  if(previous) return same(previous.report,report) ? {action:'duplicate',target:previous.target,reason:'The source reference and complete report content match a prior arrival.'} : {action:'review',target:null,reason:'A reused source reference has changed content. A reviewer must resolve it.'};
  if(!report.source || !report.visit || !report.asset || !report.date || !report.service || !report.provider)
    return {action:'review',target:null,reason:'Required identity or service evidence is missing; similarity is not enough.'};
  const candidate = visits.find(v=>v.id===report.visit);
  if(candidate) return ['asset','date','service','provider'].every(k=>candidate[k]===report[k])
    ? {action:'link',target:candidate.id,reason:'Visit reference, asset, service, date and provider agree.'}
    : {action:'review',target:null,reason:'The visit exists, but its supporting fields disagree.'};
  if(visits.some(v=>v.asset===report.asset && v.date===report.date && v.service===report.service && v.provider===report.provider))
    return {action:'review',target:null,reason:'A similar visit has a different reference. Resolve the conflict before creating another record.'};
  return {action:'create',target:null,reason:'Complete identity and service evidence; no corresponding visit in the sample register.'};
}
export function decide(state, action){
  const report=reports[state.history.length];
  if(!report) return {ok:false,state,message:'All arrivals have been reviewed.'};
  const expected=suggest(state,report);
  if(action!==expected.action) return {ok:false,state,message:'Not recorded. '+expected.reason};
  const target=action==='create'?'INT-'+String(state.drafts.length+1).padStart(3,'0'):expected.target;
  const event={report,action,target,reason:expected.reason};
  const drafts=action==='create'?[...state.drafts,{id:target,source:report.source,asset:report.asset,date:report.date,service:report.service,status:'Pending coordinator review'}]:state.drafts;
  return {ok:true,state:{history:[...state.history,event],drafts},message:action==='link'?'Linked to '+target+'. Existing visit retained.':action==='duplicate'?'Repeat retained in arrival history. No new visit or draft.':action==='review'?'Held unlinked for human review. Source retained.':'Draft '+target+' created. No work order or dispatch authorized.'};
}
export function summary(state){return {pending:reports.length-state.history.length,visits:visits.length,drafts:state.drafts.length,linked:state.history.filter(e=>e.action==='link').length,duplicates:state.history.filter(e=>e.action==='duplicate').length,held:state.history.filter(e=>e.action==='review').length};}

