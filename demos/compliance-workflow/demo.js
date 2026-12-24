/* Independently designed guided decision surface. Native model owns every mutation. */
(function(){
 'use strict';
 const $=s=>document.querySelector(s),M=window.IndependentAssuranceModel,F=window.IndependentAssuranceFixture,root=document.documentElement;
 const dialog=$('[data-confirmation]'),actions=$('[data-step-actions]'),heading=$('[data-step-heading]'),message=$('[data-validation]'),restart=$('[data-demo-restart]');
 let state,pending=null,opener=null,lastConfirm=null;
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const set=(q,v)=>{$(q).textContent=v;};
 function theme(next){root.dataset.theme=next;$('[data-theme-toggle]').setAttribute('aria-pressed',String(next==='dark'));$('[data-theme-toggle]').setAttribute('aria-label','Switch to '+(next==='dark'?'light':'dark')+' theme');$('meta[name=theme-color]').content=getComputedStyle(root).getPropertyValue('--brand-canvas').trim();}
 $('[data-theme-toggle]').addEventListener('click',()=>{theme(root.dataset.theme==='dark'?'light':'dark');document.dispatchEvent(new Event('portfolio-theme-override'));});
 document.addEventListener('portfolio-theme-change',()=>theme(root.dataset.theme==='dark'?'dark':'light'));theme(root.dataset.theme==='dark'?'dark':'light');
 function action(label,detail,type,payload,primary=false){
  const b=el('button',label,primary?'qa-primary':'');b.type='button';b.dataset.action=type;if(payload.case)b.dataset.case=payload.case;if(payload.outcome)b.dataset.outcome=payload.outcome;if(payload.owner)b.dataset.owner=payload.owner;if(detail)b.append(el('span',detail));
  b.addEventListener('click',e=>{if(e.detail>1||(e.detail>0&&lastConfirm&&performance.now()-lastConfirm.time<350&&Math.hypot(e.clientX-lastConfirm.x,e.clientY-lastConfirm.y)<=6))return;request(b,label,type,payload);});actions.append(b);
 }
 function facts(p,m){
  const pairs=[['Master ID',m.id+' · Rev '+m.revision],['Cadence',m.frequency],['Due date',m.due],['Scenario date',state.source.asOf],['Occurrence',p?p.id:'Not generated'],['Illustrative tolerance','±'+m.tolerancePa+' Pa']];
  $('[data-facts]').replaceChildren(...pairs.map(([k,v])=>{const n=el('div');n.append(el('dt',k),el('dd',v));return n;}));
 }
 function comparison(p){
  const dest=$('[data-comparison]');dest.replaceChildren();if(!p?.owner)return;
  const evidence=p.evidence||state.source.cases[p.scenario],result=M.evaluate({...p,evidence},state.source.asOf);
  const box=el('div',undefined,'qa-comparison'),header=el('div',undefined,'qa-report-head');
  header.append(el('b',evidence.report||'Missing report'),el('span',(p.evidence?'Review recorded':'Supplied report · not yet recorded')+' · '+(evidence.date||'No date')));box.append(header);
  if(result.errors.length){box.append(el('p','Evidence held: '+result.errors.join(' '),'qa-summary'));dest.append(box);return;}
  const tolerance=p.master.tolerancePa,extent=Math.max(1,tolerance*3,...result.comparisons.map(r=>Math.abs(r.error)));
  box.append(el('p',result.failed?result.failed+' of '+result.comparisons.length+' comparisons outside ±'+tolerance+' Pa; closure blocked.':'Both comparisons within ±'+tolerance+' Pa. '+(result.late?'Report is late.':'Report is on or before due date.'),'qa-summary'));
  for(const r of result.comparisons){
   const card=el('article',undefined,'qa-reading');card.dataset.reference=String(r.reference);if(!r.within)card.dataset.fail='true';
   const line=el('div',undefined,'qa-reading-head');line.append(el('span',r.reference+' Pa reference'),el('strong',r.indicated+' Pa indicated'));card.append(line,el('p',(r.error>0?'+':'')+r.error+' Pa error · '+(r.within?'Within tolerance':'Outside tolerance'),'qa-reading-status'));
   const scale=el('div',undefined,'qa-scale');scale.setAttribute('aria-hidden','true');scale.style.setProperty('--qa-band-start',(50-50*tolerance/extent)+'%');scale.style.setProperty('--qa-band-end',(50-50*tolerance/extent)+'%');scale.style.setProperty('--qa-marker',(50+50*r.error/extent)+'%');scale.append(el('span',undefined,'qa-band'),el('span',undefined,'qa-zero'),el('span',undefined,'qa-marker'));
   const labels=el('div',undefined,'qa-scale-labels');labels.setAttribute('aria-hidden','true');labels.append(el('span','−'+extent+' Pa'),el('span','0'),el('span','+'+extent+' Pa'));card.append(scale,labels);box.append(card);
  }
  if(evidence.note)box.append(el('p',evidence.note,'qa-note'));dest.append(box);
 }
 function progress(p){
  const stage=!p?0:!p.owner?1:!p.evidence?2:!p.submitted?3:4;
  $('[data-progress]').replaceChildren(...['Generate','Ownership','Evidence','Decision'].map((label,i)=>{const n=el('li');n.append(el('b',label),el('span',i<stage?'Complete':i===stage?'Current':'Pending'));if(i<stage)n.dataset.complete='';if(i===stage)n.setAttribute('aria-current','step');return n;}));
 }
 // Read-only register projection. Archived dates and current disposition come from M.report.
 function calendar(r,m){
  const p=r.current,active=$('[data-cycle-state]'),format=date=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'));
  const status=p?p.status:'Not generated';
  const rows=r.prior.map(h=>({due:h.due,status:h.status,record:h.id,detail:h.report+' / Closed '+format(h.completed),state:'complete'}));
  rows.push({due:m.due,status,record:p?p.id:m.id,detail:p?.followUp?'Follow-up '+p.followUp.id:p?.evidence?p.evidence.report+' / Reviewed':p?.owner?'Evidence not reviewed':'Due occurrence',state:p?.status==='Complete'?'complete':p?.status==='Exception open'?'exception':'pending',current:true});
  $('[data-cycle-list]').replaceChildren(...rows.map(row=>{
   const li=el('li',undefined,'qa-cycle-row');li.dataset.state=row.state;if(row.current)li.dataset.current='';
   const date=el('time',format(row.due),'qa-cycle-date');date.dateTime=row.due;
   const info=el('div',undefined,'qa-cycle-info');
   if(row.current){info.append(active,el('span',row.record),el('small',row.detail));}else{info.append(el('strong',row.status),el('span',row.record),el('small',row.detail));}
   li.append(date,info);return li;
  }));
  set('[data-cycle-year]',state.source.asOf.slice(0,4));
  set('[data-cycle-due]','Due '+format(m.due));
  set('[data-cycle-count]',r.prior.length+' archived / '+(p?p.status:'Not generated'));
  set('[data-cycle-obligation]',!p?'Generate the due occurrence to begin.':p.status==='Complete'?'Reviewed obligation closed.':p.followUp?'Obligation unresolved; linked follow-up open.':'Obligation remains unresolved until a valid decision.');
  $('[data-cycle-state]').dataset.cycleState=rows.at(-1).state;
  $('[data-cycle-record]').hidden=!p?.submitted;
  $('[data-cycle]').hidden=false;$('[data-cycle-summary]').hidden=false;
 }
 $('[data-cycle-record]').addEventListener('click',()=>{const evidence=$('.qa-evidence');evidence.open=true;const summary=evidence.querySelector('summary');summary.focus();summary.scrollIntoView({block:'start',behavior:'auto'});});
 function render(move=false){
  const r=M.report(state),p=r.current,m=p?p.master:state.source.master;actions.replaceChildren();facts(p,m);progress(p);comparison(p);calendar(r,m);
  set('[data-occurrence-status]',p?p.status:'Not generated');set('[data-ownership]',p?.owner?'Owner: '+p.owner:'Owner not assigned');
  set('[data-record-summary]',p?p.id+' · '+p.status+' · '+(p.evidence?'Report '+p.evidence.report+' dated '+p.evidence.date:'No reviewed report'):'No occurrence generated.');
  set('[data-note]',p?.evidence?.note||'No exception explanation recorded.');
  set('[data-follow-up]',p?.followUp?'Follow-up '+p.followUp.id+' · '+p.followUp.state+' · Owner '+p.followUp.owner+'. Simulated reminder queued; no notification sent.':p?.submitted?'No follow-up required.':'No follow-up created.');
  $('[data-history]').replaceChildren(...r.prior.map(h=>{const n=el('article');n.append(el('h4',h.id),el('p',h.status+' · Due '+h.due),el('p',h.report+' · Completed '+h.completed));return n;}));
  $('[data-events]').replaceChildren(...r.events.map(e=>el('li',[e.type,e.id,e.owner,e.report,e.status,e.followUp].filter(Boolean).join(' · '))));
  if(!p){set('[data-step-context]','01 / Planner');heading.textContent='Choose an evidence case';set('[data-step-copy]','Generate one fictional requirement occurrence. Choose a passing report or a comparison outside tolerance.');action('Routine verification','Both readings within tolerance.','generate',{case:'pass'},true);action('Condition exception','One reading outside tolerance.','generate',{case:'exception'});}
  else if(!p.owner){set('[data-step-context]','02 / Accountability');heading.textContent='Assign accountable ownership';set('[data-step-copy]',p.id+' snapshots '+m.id+' revision '+m.revision+'. Confirm the default authorized owner.');action('Assign '+m.owner,'Accountable for this occurrence.','assign',{owner:m.owner},true);}
  else if(!p.evidence){set('[data-step-context]','03 / Evidence review');heading.textContent='Inspect the supplied comparison';set('[data-step-copy]',m.asset+'. Review the report and its numerical evidence before recording it.');action('Record evidence review','Preserve the report reference and readings.','review',{},true);}
  else if(!p.submitted){const e=r.comparison;set('[data-step-context]','04 / Lifecycle decision');heading.textContent=e.errors.length?'Evidence incomplete':e.failed?'Retain an owned exception':'Complete the requirement';set('[data-step-copy]',e.errors.length?e.errors.join(' '):e.failed?'Completion is blocked. The obligation remains unresolved until a separate follow-up is verified.':'The reviewed report and accountable owner support closure.');if(!e.errors.length){const outcome=e.failed?'Exception open':'Complete';action(e.failed?'Open owned exception':'Complete occurrence',e.failed?'Create the linked fictional follow-up.':'Lock the reviewed occurrence record.','submit',{outcome},true);}}
  else{set('[data-step-context]','Outcome / Record locked');heading.textContent=p.status;set('[data-step-copy]',p.followUp?'The obligation is unresolved. '+p.followUp.id+' remains open with '+p.followUp.owner+'. No real notification or equipment decision occurred.':'The reviewed occurrence is complete and locked. The prior archive is unchanged.');}
  if(move)heading.focus();
 }
 function request(b,label,type,payload){
  if(pending||dialog.open)return;message.textContent='';
  try{pending=M.preview(state,type,payload);opener=b;set('[data-confirm-title]',label);set('[data-confirm-message]','');const p=state.packet,desc={generate:'Generate a distinct fictional occurrence from the current master.',assign:'Record '+payload.owner+' as accountable owner.',review:'Record the supplied report without changing its readings.',submit:'Record '+payload.outcome+' and lock the occurrence. No real release or notification.'};let detail=desc[type];if(p&&(type==='review'||type==='submit')){const e=p.evidence||state.source.cases[p.scenario],r=M.evaluate({...p,evidence:e},state.source.asOf);detail+=' '+e.report+' · '+r.failed+' of '+r.comparisons.length+' outside tolerance.';}set('[data-confirm-copy]',(p?p.id+' · ':'')+detail);dialog.showModal();$('[data-cancel]').focus();}
  catch(e){pending=null;message.textContent='Decision held: '+e.message;}
 }
 function dismiss(){pending=null;dialog.close();if(opener?.isConnected)opener.focus();opener=null;}
 $('[data-cancel]').addEventListener('click',dismiss);dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});dialog.addEventListener('close',()=>{if(!dialog.open)pending=null;});
 $('[data-confirm]').addEventListener('click',e=>{if(!pending||!dialog.open)return;try{const action=pending.action;state=M.commit(state,pending);if(e.detail>0)lastConfirm={time:performance.now(),x:e.clientX,y:e.clientY};pending=null;dialog.close();opener=null;render(true);const p=state.packet;const confirmations={generate:'Occurrence '+p.id+' generated from the master.',assign:'Accountable owner recorded: '+p.owner+'.',review:'Comparison report '+(p.evidence?.report||'')+' reviewed; lifecycle decision still pending.',submit:p.status==='Complete'?'Occurrence completed and locked.':'Exception recorded and locked; the obligation remains unresolved.'};message.textContent=confirmations[action];}catch(error){set('[data-confirm-message]','Decision held: '+error.message);}});
 restart.addEventListener('click',()=>{if(!state||pending)return;const cmd=M.preview(state,'reset');if(!window.confirm('Restart this demo? The current occurrence and session event trail will be cleared. Prior archive remains.'))return;try{state=M.commit(state,cmd);render(true);message.textContent='This demonstration was restarted.';}catch(e){message.textContent='Restart held: '+e.message;}});
 try{if(!M||!F)throw Error('Scenario source is unavailable.');state=M.create(F);render();restart.disabled=false;}catch(e){actions.replaceChildren();message.textContent='Scenario source is unavailable. Guided actions are disabled.';}
})();
