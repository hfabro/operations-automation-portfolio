/* Pure independent assurance lifecycle. No browser writes or live integrations. */
(function(root,factory){const model=factory();if(typeof module==='object'&&module.exports)module.exports=model;else root.IndependentAssuranceModel=model;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const copy=x=>JSON.parse(JSON.stringify(x)),fail=m=>{throw Error(m);},assert=(v,m)=>{if(!v)fail(m);},nonblank=v=>typeof v==='string'&&v.trim().length>0;
 function iso(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const t=Date.parse(v+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===v;}
 function create(raw){
  const src=copy(raw),m=src?.master;
  assert(m&&nonblank(m.id)&&nonblank(m.title)&&nonblank(m.asset)&&nonblank(m.frequency)&&Number.isInteger(m.revision)&&m.revision>0,'Invalid requirement master');
  assert(iso(src.asOf)&&iso(m.due),'Invalid scenario or due date');
  assert(Array.isArray(m.owners)&&m.owners.length&&m.owners.every(nonblank)&&new Set(m.owners).size===m.owners.length&&m.owners.includes(m.owner),'Invalid owner configuration');
  assert(Array.isArray(m.points)&&m.points.length===2&&m.points.every(Number.isFinite)&&new Set(m.points).size===m.points.length&&Number.isFinite(m.tolerancePa)&&m.tolerancePa>=0,'Invalid comparison points or threshold');
  assert(Array.isArray(src.history)&&src.history.every(h=>nonblank(h.id)&&iso(h.due)&&iso(h.completed)&&nonblank(h.report)&&h.status==='Complete')&&new Set(src.history.map(h=>h.id)).size===src.history.length,'Invalid prior occurrence archive');
  assert(src.cases&&src.cases.pass&&src.cases.exception,'Missing scenario evidence');
  return {source:src,revision:0,sequence:300,packet:null,events:[]};
 }
 function evaluate(packet,asOf){
  const errors=[],m=packet.master,e=packet.evidence;
  if(!m.owners.includes(packet.owner))errors.push('An accountable authorized owner is required.');
  if(!e||!nonblank(e.report))errors.push('A simulated comparison report is required.');
  if(!e||!iso(e.date)||e.date>asOf)errors.push('Report date must be a valid date no later than the scenario date.');
  const readings=Array.isArray(e?.readings)?e.readings:[];
  const matches=readings.length===m.points.length&&m.points.every(p=>readings.filter(r=>r.reference===p).length===1);
  if(!matches||readings.some(r=>!Number.isFinite(r.reference)||!Number.isFinite(r.indicated)))errors.push('Each required reference point needs one finite indicated reading.');
  const comparisons=errors.some(x=>x.startsWith('Each required'))?[]:m.points.map(p=>{const r=readings.find(x=>x.reference===p);const error=r.indicated-r.reference;return {reference:p,indicated:r.indicated,error,within:Math.abs(error)<=m.tolerancePa};});
  return {errors,comparisons,failed:comparisons.filter(r=>!r.within).length,late:iso(e?.date)&&e.date>m.due};
 }
 function apply(s,action,payload={}){
  const p=s.packet;
  if(action==='reset'){s.packet=null;s.events=[];return;}
  if(action==='generate'){
   assert(!p,'An occurrence already exists; confirm a scoped restart.');
   assert(['pass','exception'].includes(payload.case),'Choose a supported scenario.');
   let id;do{id='QA-OCC-'+String(++s.sequence).padStart(4,'0');}while(s.source.history.some(h=>h.id===id));
   s.packet={id,master:copy(s.source.master),scenario:payload.case,owner:null,evidence:null,status:'Scheduled',submitted:false,followUp:null,outcome:null};
   s.events.push({type:'generated',id});return;
  }
  assert(p&&!p.submitted,'A generated, unsubmitted occurrence is required.');
  if(action==='assign'){
   assert(!p.owner,'Owner already assigned.');assert(p.master.owners.includes(payload.owner),'Owner is outside the fictional authorized set.');
   p.owner=payload.owner;p.status='In progress';s.events.push({type:'owner assigned',id:p.id,owner:p.owner});return;
  }
  if(action==='review'){
   assert(p.owner&&!p.evidence,'Assign ownership before reviewing evidence; review once.');
   p.evidence=copy(s.source.cases[p.scenario]);s.events.push({type:'evidence reviewed',id:p.id,report:p.evidence.report});return;
  }
  if(action==='submit'){
   assert(['Complete','Exception open'].includes(payload.outcome),'Unsupported outcome.');
   const result=evaluate(p,s.source.asOf);assert(!result.errors.length,result.errors.join(' '));
   if(payload.outcome==='Complete')assert(result.failed===0,'Out-of-tolerance comparison prevents completion.');
   else{assert(result.failed>0,'No failed comparison supports this exception.');assert(nonblank(p.evidence.note)&&p.evidence.note.trim().length>=8,'Exception explanation is required.');}
   p.status=payload.outcome;p.submitted=true;p.outcome=result;
   if(p.status==='Exception open'){p.followUp={id:p.id+'-F1',owner:p.owner,state:'Open',reason:p.evidence.note};s.events.push({type:'simulated reminder queued',id:p.id,followUp:p.followUp.id});}
   s.events.push({type:'submitted',id:p.id,status:p.status});return;
  }
  fail('Unsupported lifecycle command.');
 }
 function preview(state,action,payload={}){
  const command={revision:state.revision,occurrence:state.packet?.id??null,action,payload:copy(payload)};
  apply(copy(state),action,command.payload);return command;
 }
 function commit(state,command){
  assert(command&&command.revision===state.revision&&command.occurrence===(state.packet?.id??null),'Stale decision; review current occurrence.');
  const next=copy(state);apply(next,command.action,command.payload);next.revision++;return next;
 }
 function report(state){
  const p=state.packet,prior=copy(state.source.history);
  if(!p)return {prior,current:null,unresolved:false,events:copy(state.events)};
  return {prior,current:copy(p),unresolved:p.status!=='Complete',events:copy(state.events),comparison:p.evidence?evaluate(p,state.source.asOf):null};
 }
 return Object.freeze({create,evaluate,preview,commit,report});
});