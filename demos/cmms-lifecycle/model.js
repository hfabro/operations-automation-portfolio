/* Native CMMS lifecycle authority. Synthetic, deterministic, no DOM or storage. */
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.CmmsLifecycleModel=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const copy=v=>JSON.parse(JSON.stringify(v));
 const results=Object.freeze(['Not started','Done','Issue found','N/A','Blocked']);
 const dispositions=Object.freeze(['Accept with monitoring','Corrective work requested','Returned for rework']);
 const exceptionNote='Elevated condition and visible wear recorded in this synthetic packet; supervisor disposition required.';
 const assert=(condition,message)=>{if(!condition)throw Error(message);};
 const readingApplicable=t=>t.type==='reading'&&!['N/A','Blocked'].includes(t.status);
 const numeric=v=>typeof v==='string'&&v.trim()!==''&&Number.isFinite(Number(v));
 function create(data){
  assert(data&&Array.isArray(data.assets)&&data.assets.length&&Array.isArray(data.capacity)&&Array.isArray(data.watchlist),'Scenario source is unavailable.');
  return {source:copy(data),sequence:1842,revision:0,packet:null,history:[{time:'08:00',text:'Synthetic planning session opened',tone:'neutral'}]};
 }
 function history(s,text,tone='neutral'){const m=480+s.history.length*7;s.history.unshift({time:String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0'),text,tone});}
 function draft(s){assert(s.packet&&!s.packet.submitted&&s.packet.status==='In progress','No editable occurrence.');return s.packet;}
 function work(p){return p.signed||p.note.trim()!==''||p.tasks.some(t=>t.status!=='Not started'||t.value!==''||t.evidenceCaptured);}
 function issues(p){if(!p)return [];const list=[];for(const t of p.tasks){
  if(['Issue found','Blocked'].includes(t.status))list.push(t.id+': '+t.status);
  if(readingApplicable(t)&&numeric(t.value)){const n=Number(t.value);if(n<t.min||n>t.max)list.push(t.id+': '+n+' '+t.unit+' outside '+t.min+'–'+t.max);}
 }return list;}
 function validate(p,{requireSign=true}={}){if(!p)return ['Generate an occurrence first.'];const problems=[];for(const t of p.tasks){
  if(!results.includes(t.status)||t.status==='Not started')problems.push(t.id+' needs a controlled result.');
  if(readingApplicable(t)&&!numeric(t.value))problems.push(t.id+' needs a finite reading.');
  if(['Issue found','Blocked'].includes(t.status)&&t.evidence&&!t.evidenceCaptured)problems.push(t.id+' needs simulated evidence for the exception.');
 }if(issues(p).length&&!p.note.trim())problems.push('Add a closeout note for the exception.');if(requireSign&&!p.signed)problems.push('Apply the demo technician sign-off.');return problems;}
 function invalidate(s,p){if(p.signed){p.signed=false;history(s,'Technician sign-off cleared after an edit','warn');}}
 function available(s){const p=s.packet;if(!p)return ['generate','reset'];if(p.submitted){return p.status==='Supervisor review'&&!p.disposition&&issues(p).length?['disposition','generate','reset']:['generate','reset'];}return ['generate','load','edit','note','sign','submit','reset'];}
 function apply(s,action,payload){
  assert(available(s).includes(action),'Lifecycle transition is not permitted.');
  let p=s.packet;
  switch(action){
   case 'generate':{
    const a=s.source.assets.find(x=>x.id===payload.assetId);assert(a,'Unknown asset.');
    if(p&&!p.submitted)assert(payload.replace===true,'Confirm replacement of the in-progress occurrence.');
    if(p&&p.submitted&&p.status==='Supervisor review')assert(payload.replace===true,'Confirm leaving the pending review.');
    if(p&&!p.submitted)history(s,p.id+' replaced after explicit confirmation','warn');
    if(p&&p.status==='Supervisor review')history(s,p.id+' pending review left after explicit confirmation','warn');
    if(payload.case!==undefined)assert(['routine','exception'].includes(payload.case),'Unknown guided case.');
    const asset=copy(a);
    s.packet={id:'PM-SYN-'+s.sequence++,asset,status:'In progress',tasks:asset.tasks.map(t=>({...copy(t),status:'Not started',value:'',evidenceCaptured:false})),note:'',signed:false,submitted:false,disposition:null,plannedCase:payload.case||null,scenario:null};
    history(s,s.packet.id+' generated from '+asset.template+' Rev '+asset.revision,'good');break;
   }
   case 'load':{
    p=draft(s);assert(!work(p),'This occurrence has work in progress.');assert(['routine','exception'].includes(payload.case),'Unknown scenario.');assert(!p.plannedCase||p.plannedCase===payload.case,'Scenario does not match the planned case.');
    p.tasks.forEach((t,i)=>{t.status=payload.case==='exception'&&i===1?'Issue found':'Done';t.evidenceCaptured=payload.case==='exception'&&i===1;if(t.type==='reading')t.value=String(payload.case==='exception'&&i===2?t.max+1.3:t.target);});
    p.scenario=payload.case;p.note=payload.case==='exception'?exceptionNote:'';history(s,payload.case==='exception'?'Exception scenario loaded with transparent threshold logic':'Routine scenario loaded from target readings',payload.case==='exception'?'warn':'neutral');break;
   }
   case 'edit':{
    p=draft(s);const t=p.tasks.find(t=>t.id===payload.taskId);assert(t,'Unknown task.');
    const field=payload.field,value=payload.value;assert(['status','value','evidenceCaptured'].includes(field),'Unknown task field.');
    if(field==='status')assert(results.includes(value),'Unknown task result.');
    if(field==='value')assert(t.type==='reading'&&typeof value==='string','Reading field not applicable.');
    if(field==='evidenceCaptured')assert(typeof value==='boolean','Evidence flag must be boolean.');
    if(t[field]!==value){invalidate(s,p);t[field]=value;}break;
   }
   case 'note':p=draft(s);assert(typeof payload.value==='string','Invalid note.');if(p.note!==payload.value){invalidate(s,p);p.note=payload.value;}break;
   case 'sign':p=draft(s);assert(!p.signed,'Already signed.');p.signed=true;history(s,p.id+' signed by Demo Technician','good');break;
   case 'submit':{
    p=draft(s);const problems=validate(p);assert(!problems.length,problems.join(' '));const n=issues(p).length;p.submitted=true;p.status=n?'Supervisor review':'Completed';history(s,p.id+' submitted'+(n?' with '+n+' routed exception'+(n===1?'':'s'):' and closed cleanly'),n?'warn':'good');break;
   }
   case 'disposition':{
    assert(p&&p.submitted&&p.status==='Supervisor review'&&!p.disposition&&issues(p).length,'No eligible submitted exception.');
    assert(dispositions.includes(payload.value),'Unknown supervisor disposition.');
    p.disposition=payload.value;p.status=payload.value;history(s,p.id+': '+payload.value,payload.value==='Returned for rework'?'warn':'good');break;
   }
   case 'reset':s.packet=null;s.history=[{time:'08:00',text:'Synthetic planning session reset',tone:'neutral'}];break;
   default:throw Error('Unknown command.');
  }s.revision++;return s;
 }
 function preview(s,action,payload={}){
  assert(payload&&typeof payload==='object'&&!Array.isArray(payload),'Invalid command payload.');
  const command={action,payload:copy(payload),expectedRevision:s.revision,expectedId:s.packet?s.packet.id:null};
  apply(copy(s),action,command.payload);return command;
 }
 function commit(s,c){assert(c&&c.expectedRevision===s.revision&&c.expectedId===(s.packet?s.packet.id:null),'Occurrence or revision changed. Review again.');return apply(copy(s),c.action,copy(c.payload));}
 function capacity(s){return s.source.capacity.map(w=>({...w,percentage:Math.round(w.planned/w.available*100)}));}
 function watchlist(s){return s.source.watchlist.map(w=>({...w,score:w.condition*w.criticality*w.recurrence})).sort((a,b)=>b.score-a.score).map(w=>({...w,tone:w.score>=15?'high':w.score>=7?'medium':'low'}));}
 return Object.freeze({results,dispositions,exceptionNote,create,issues,validate,available,preview,commit,capacity,watchlist});
});
