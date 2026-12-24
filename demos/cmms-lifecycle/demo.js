/* Guided presentation: all business writes go through the native model. */
(async function(){
 'use strict';
 const $=s=>document.querySelector(s),M=window.CmmsLifecycleModel,data=window.CMMS_DEMO_DATA;
 const root=document.documentElement;
 function theme(next){root.dataset.theme=next;const t=$('[data-theme-toggle]');t.setAttribute('aria-pressed',String(next==='dark'));t.setAttribute('aria-label','Switch to '+(next==='dark'?'light':'dark')+' theme');const meta=$('meta[name=theme-color]');meta.content=getComputedStyle(root).getPropertyValue('--brand-canvas').trim();}
 $('[data-theme-toggle]').addEventListener('click',()=>{theme(root.dataset.theme==='dark'?'light':'dark');document.dispatchEvent(new Event('portfolio-theme-override'));});
 document.addEventListener('portfolio-theme-change',()=>theme(root.dataset.theme==='dark'?'dark':'light'));theme(root.dataset.theme==='dark'?'dark':'light');
 const dialog=$('[data-confirmation]'),actions=$('[data-step-actions]'),heading=$('[data-step-heading]'),message=$('[data-validation]');
 let state,pending=null,opener=null,lastConfirm=null,device=null,mission=null;
 function focusDecision(node){if(!device?.focusWithin(node,"nearest"))node.focus();}
 function mountMission(mountDeviceShell){
  const app=$("#cmms-device"),bar=el("div",undefined,"cm-mode-bar");
  bar.classList.add("shell");bar.innerHTML='<div><strong>Operate the maintenance app</strong><small>Scroll inside the device. Switch modes without losing the occurrence.</small></div><div class="cm-modes" role="group" aria-label="Application presentation"><button type="button" data-cm-mode="phone" aria-pressed="true">Phone</button><button type="button" data-cm-mode="tablet" aria-pressed="false">Tablet</button><button type="button" data-cm-mode="workspace" aria-pressed="false">Workspace</button></div>';
  app.before(bar);app.classList.add("cm-device-app");mission=el("section",undefined,"cm-mission");mission.setAttribute("aria-label","Maintenance mission");mission.innerHTML='<div class="cm-mission-chrome"><span aria-hidden="true" class="cm-app-mark">PM</span><div><strong>Maintenance operations</strong><small>Guided business challenge</small></div></div><p class="eyebrow" data-cm-mission>Mission 05 / 06</p><p data-cm-objective></p><details class="cm-brief"><summary>Mission briefing</summary><p>Your goal: make a reliable maintenance decision. Check the results, confirm who reviewed them and decide what to do if something looks wrong. You will see what the record proves, and what remains unverified.</p></details>';
  app.prepend(mission);device=mountDeviceShell(app,{label:"CMMS maintenance application"});
  // In a nested device viewport, WebKit's default pointer focus can scroll the
  // outer document between mousedown and mouseup. Keep native click activation;
  // keyboard focus and modal focus management remain unchanged.
  app.addEventListener("mousedown",event=>{
   if(event.button!==0||pending||app.dataset.cmMode==="workspace")return;
   const target=event.target.closest("button,summary,.cm-result-actions a");
   if(!target||!app.contains(target)||target.closest("dialog")||target.disabled)return;
   event.preventDefault();
  });
  app.addEventListener("click",event=>{
   if(event.detail===0||app.dataset.cmMode==="workspace")return;
   const target=event.target.closest("summary");
   if(!target||!app.contains(target))return;
   // A disclosure still receives focus for subsequent keyboard interaction.
   const x=window.scrollX,y=window.scrollY,inner=app.scrollTop;
   target.focus({preventScroll:true});
   if(window.scrollX!==x||window.scrollY!==y)window.scrollTo({left:x,top:y,behavior:"instant"});
   if(app.scrollTop!==inner)app.scrollTop=inner;
  });
  const buttons=[...bar.querySelectorAll("[data-cm-mode]")];function mode(next){app.dataset.cmMode=next;device.setMode(next);for(const b of buttons)b.setAttribute("aria-pressed",String(b.dataset.cmMode===next));}
  for(const b of buttons)b.addEventListener("click",()=>{if(!pending)mode(b.dataset.cmMode)});mode("phone");
 }
 function updateMission(p){if(!mission)return;set("[data-cm-mission]",!p?"Mission 05 / 06 · Choose your case":p.plannedCase==="routine"?"Mission 05 · Routine PM":"Mission 06 · Condition exception");set("[data-cm-objective]",!p?"Keep equipment reliable. Choose how the inspection begins.":!p.scenario?"Record the applicable checks so the team can demonstrate what was required.":!p.signed?"Review the evidence before signing. A signature records accountability, not a repair.":!p.submitted?"Submit to protect the evidence and route unresolved concerns.":p.status==="Supervisor review"?"Warning signs need a decision. Choose what should happen next.":p.status==="Completed"?"Mission complete · Routine checks recorded and protected.":"Mission complete · Decision recorded; repair is not verified.");}
 const set=(s,v)=>{$(s).textContent=v;};
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 function card(title,lines,flag=false){const n=el('article',undefined,'cm-data-card');if(flag)n.dataset.exception='true';n.append(el('h4',title));for(const l of lines)n.append(el('p',l));return n;}
 function repeatedActivation(event){return event.detail>1||(event.detail>0&&lastConfirm&&performance.now()-lastConfirm.time<350&&Math.hypot(event.clientX-lastConfirm.x,event.clientY-lastConfirm.y)<=6);}
 function button(label,description,action,payload,primary=false){const b=el('button',label,primary?'cm-primary':'');b.type='button';b.dataset.action=action;if(payload.case)b.dataset.case=payload.case;if(action==='disposition')b.dataset.disposition=payload.value;if(description)b.append(el('span',description));b.addEventListener('click',event=>{if(repeatedActivation(event)){message.textContent='Repeated click held. Select the current decision again.';return;}request(b,label,action,payload);});actions.append(b);}
 function facts(asset,p){const pairs=[['Asset ID',asset.id],['Template',asset.template+' · Rev '+asset.revision],['Cadence / due',asset.cadence+' · '+asset.due],['Estimated work',asset.hours.toFixed(1)+' hours'],['Criticality',asset.criticality],['Occurrence',p?p.id:'Not generated']];const d=$('[data-plan-facts]');d.replaceChildren(...pairs.map(([k,v])=>{const n=el('div');n.append(el('dt',k),el('dd',v));return n;}));}
 function debrief(p){const box=$("[data-cm-debrief]");if(!box)return;const complete=!!p?.submitted&&p.status!=="Supervisor review";box.hidden=!complete;if(!complete){set("[data-cm-result-copy]","");set("[data-cm-result-checks]","");set("[data-cm-result-issues]","");return;}const outcomes={"Completed":"The routine check was recorded, signed and locked. The team can show which checks were performed; this does not guarantee future reliability.","Corrective work requested":"The warning signs are documented and corrective work was requested. The risk is visible, but a repair has not been verified.","Accept with monitoring":"Monitoring was selected rather than immediate corrective work. The concern remains visible; a repair or risk elimination has not been verified.","Returned for rework":"The submitted record is protected and sent back for review. The exercise is complete, but the maintenance concern remains unresolved."};set("[data-cm-result-copy]",outcomes[p.status]||"A decision was recorded. No repair is verified.");set("[data-cm-result-checks]",String(p.tasks.length));set("[data-cm-result-issues]",String(M.issues(p).length));}
 function contextCopy(p){if(!p)return 'Generation snapshots the applicable template revision.';if(!p.submitted)return p.signed?'Technician sign-off recorded. Submission is still pending.':'Review the versioned task evidence before submitting.';return 'The packet is locked. '+(p.status==='Supervisor review'?'Supervisor disposition is required.':p.status==='Completed'?'Routine work recorded as complete.':p.status==='Returned for rework'?'Returned work remains unresolved.':'The recorded disposition is a simulated decision, not completed corrective work.');}
 function evidence(p){
  const box=$('[data-decision-evidence]');box.replaceChildren();if(!p||!p.scenario)return;
  const issues=M.issues(p),reading=p.tasks.find(x=>x.id==='T03');
  const n=el('div',undefined,'cm-reading');n.append(el('strong',reading.value+' '+reading.unit),el('p','Supply fan vibration · illustrative range '+reading.min+'–'+reading.max+' '+reading.unit),el('p',issues.length?issues.length+' routed signals':'Within modeled ranges'));box.append(n);
  if(issues.length){const ul=el('ul',undefined,'cm-issues');for(const issue of issues)ul.append(el('li',issue));box.append(ul);}
  const review=el('section',undefined,'cm-review');review.setAttribute('aria-label','Evidence for current decision');
  const list=el('dl');for(const t of p.tasks){const row=el('div');row.append(el('dt',t.id+' · '+t.title),el('dd',[t.status,t.type==='reading'?t.value+' '+t.unit:'',t.evidenceCaptured?'Simulated evidence captured':''].filter(Boolean).join(' · ')));list.append(row);}
  review.append(list);if(p.note)review.append(el('p','Technician note: '+p.note,'cm-review-note'));box.append(review);
 }
 function progress(p){const stages=['Plan','Evidence','Submit','Disposition'];let active=0;if(p){active=!p.scenario?1:!p.submitted?2:p.status==='Supervisor review'?3:4;}const list=$('[data-progress]');list.replaceChildren(...stages.map((label,i)=>{const n=el('li'),na=i===3&&p?.status==='Completed';const status=na?'Not required':i<active?'Complete':i===active?'Current':'Pending';n.dataset.state=status==='Complete'?'complete':status.toLowerCase();if(i===active)n.setAttribute('aria-current','step');n.append(el('b',String(i+1).padStart(2,'0')+' '+label),el('span',status));return n;}));}

 function renderPlanner(p,asset){
  const board=$('#cm-planner');if(!board)return;
  set('[data-cm-planner-name]',asset.name);set('[data-cm-planner-template]',asset.template+' · Rev '+asset.revision);set('[data-cm-planner-date]',asset.due);set('[data-cm-planner-hours]',asset.hours.toFixed(1)+' h');set('[data-cm-planner-packet]',p?.id||'Not generated');set('[data-cm-planner-status]',p?.status||'Awaiting plan');set('[data-cm-planner-note]',contextCopy(p));
  $('[data-cm-due]').replaceChildren(...state.source.assets.map(a=>{const n=el('article',undefined,'cm-due-row');n.dataset.selected=String(a.id===asset.id);n.append(el('span',a.due,'cm-due-date'));const b=el('div');b.append(el('strong',a.name),el('small',a.cadence+' · '+a.hours.toFixed(1)+' h'));n.append(b,el('span',a.id===asset.id?(p?'Active record':'Selected for exercise'):'Plan reference','cm-due-tag'));return n;}));
  $('[data-cm-planner-capacity]').replaceChildren(...M.capacity(state).map(w=>{const n=el('div',undefined,'cm-capacity-row'),bar=el('span',undefined,'cm-capacity-track'),fill=el('i');bar.setAttribute('aria-hidden','true');fill.style.width=Math.min(100,w.percentage)+'%';bar.append(fill);n.append(el('span',w.week),bar,el('strong',w.planned+' / '+w.available+' h · '+w.percentage+'%'));return n;}));
  for(const button of board.querySelectorAll('[data-cm-planner-case]'))button.hidden=!!p;
  $('[data-cm-planner-resume]').hidden=!p;$('[data-cm-planner-record]').hidden=!p;board.hidden=false;
 }
 for(const b of document.querySelectorAll('[data-cm-planner-case]'))b.addEventListener('click',()=>{if(!state||state.packet)return;request(b,b.textContent,'generate',{assetId:'FAC-AHU-014',case:b.dataset.cmPlannerCase});});
 $('[data-cm-planner-resume]').addEventListener('click',()=>{device?.ensureVisible();const target=$('[data-cm-debrief]').hidden?heading:$('#cm-debrief-title');if(!device?.focusWithin(target,'start'))target.focus();});
 $('[data-cm-planner-record]').addEventListener('click',()=>{const detail=$('.cm-evidence');detail.open=true;device?.ensureVisible();if(!device?.focusWithin(detail.querySelector('summary'),'start'))detail.querySelector('summary').focus();});
 function render(move=false){const p=state.packet,asset=p?p.asset:state.source.assets.find(a=>a.id==='FAC-AHU-014');if(!asset)throw Error('Scenario source is unavailable.');
  actions.replaceChildren();facts(asset,p);set('[data-packet-status]',p?p.status:'Awaiting plan');set('[data-packet-note]',contextCopy(p));set('[data-occurrence-id]',p?p.id+' · '+p.asset.template+' Rev '+p.asset.revision:'No occurrence generated.');set('[data-sign-state]',p?.signed?'Signed by Demo Technician':'Not signed');set('[data-closeout-note]',p?.note?'Technician note: '+p.note:'No exception note recorded.');
  $('[data-task-list]').replaceChildren(...(p?p.tasks.map(t=>card(t.id+' · '+t.title,['Result: '+t.status,...(t.type==='reading'?['Reading: '+(t.value||'Not recorded')+' '+t.unit,'Illustrative range '+t.min+'–'+t.max+' '+t.unit]:[]),'Evidence: '+(t.evidenceCaptured?'Simulated evidence captured':t.evidence?'Required for issue or blocked response':'Not required')],['Issue found','Blocked'].includes(t.status)||M.issues(p).some(x=>x.startsWith(t.id+':')))):[]));
  $('[data-asset-list]').replaceChildren(...state.source.assets.map(a=>card(a.name,[a.id+' · '+a.area,a.template+' Rev '+a.revision,a.cadence+' · '+a.due+' · '+a.hours.toFixed(1)+' h · '+a.criticality+' criticality'])));
  $('[data-capacity]').replaceChildren(...M.capacity(state).map(w=>card(w.week,[w.planned+' / '+w.available+' h',w.percentage+'% planned'])));
  $('[data-watchlist]').replaceChildren(...M.watchlist(state).map(w=>card(w.asset+' · Score '+w.score,[w.condition+' × '+w.criticality+' × '+w.recurrence,w.reason,'Review priority: '+w.tone])));
  $('[data-history]').replaceChildren(...state.history.map(h=>el('li',h.time+' · '+h.text)));
  debrief(p);evidence(p);progress(p);updateMission(p);renderPlanner(p,asset);
  if(!p){set('[data-step-context]','01 / Planner');heading.textContent='Choose your challenge';set('[data-step-copy]','An air handler is due for maintenance. What if its checks are normal—or reveal a warning?');button('Routine check','Normal equipment readings.','generate',{assetId:asset.id,case:'routine'},true);button('Warning signs','Wear and a reading above the example limit.','generate',{assetId:asset.id,case:'exception'});}
  else if(!p.scenario){set('[data-step-context]','02 / Technician');heading.textContent='Start with the right checks';set('[data-step-copy]','The system keeps the exact inspection instructions with this record, so later changes cannot rewrite what was required.');button('Review inspection results','','load',{case:p.plannedCase},true);}
  else if(!p.signed){set('[data-step-context]','03 / Technician');heading.textContent='Would you sign off on these results?';set('[data-step-copy]','Review the supplied checks and readings. Signing confirms that the technician reviewed the evidence—not that every concern is resolved.');button('Apply technician sign-off','','sign',{},true);}
  else if(!p.submitted){set('[data-step-context]','03 / Technician');heading.textContent='Make the record accountable';set('[data-step-copy]','The system checks that the required information and sign-off are present. Submitting protects this record and sends warning signs for review.');button('Validate and submit','','submit',{},true);}
  else if(p.status==='Supervisor review'){set('[data-step-context]','04 / Supervisor');heading.textContent='What should happen next?';set('[data-step-copy]',M.issues(p).length+' concerns are flagged. You are the supervisor: choose a response. A decision is not proof that the equipment has been repaired.');button('Create corrective action',dispositionTradeoff[M.dispositions[1]],'disposition',{value:M.dispositions[1]},true);button('Accept with monitoring',dispositionTradeoff[M.dispositions[0]],'disposition',{value:M.dispositions[0]});button('Return for rework',dispositionTradeoff[M.dispositions[2]],'disposition',{value:M.dispositions[2]});}
  else{set('[data-step-context]','Outcome / Record locked');heading.textContent=p.status;set('[data-step-copy]',contextCopy(p)+' Review what your decision achieved, then compare the other challenge.');}
  if(move){const result=$('[data-cm-debrief]'),title=$('#cm-debrief-title');
   if(result&&!result.hidden&&title){
    device?.ensureVisible();
    if(!device?.focusWithin(title,"start",result)){title.focus({preventScroll:true});result.scrollIntoView({block:"start",behavior:"instant"});}
   }else if(p){device?.ensureVisible();if(!device?.focusWithin(heading,"start")){heading.focus({preventScroll:true});heading.scrollIntoView({block:"start",behavior:"instant"});}}else focusDecision(heading);
  }
 }
 const dispositionTradeoff=Object.freeze({
  "Corrective work requested":"Requests investigation or correction. The concern remains open; no repair is verified.",
  "Accept with monitoring":"Records continued monitoring rather than immediate corrective work. The concern and risk remain.",
  "Returned for rework":"Returns the submitted record for further review. The maintenance concern remains unresolved."
 });
 function request(b,label,action,payload){if(pending||dialog.open)return;message.textContent='';try{
   const command=M.preview(state,action,payload);pending=command;opener=b;set('[data-confirm-title]',label);set('[data-confirm-message]','');
   const p=state.packet,scope=p?p.id:'New AHU-M-04 Rev 3 occurrence';
   const notes={generate:'Generate the '+payload.case+' case from the selected fictional plan. No real work order is created.',load:'Record only the supplied fictional task responses. Sign-off is separate.',sign:'Apply simulated technician sign-off to the reviewed occurrence.',submit:'Validate the packet and lock the record. Exceptions route to supervisor review.',disposition:'Record '+payload.value+'. '+(dispositionTradeoff[payload.value]||'')+' No physical work is authorized.'};
   set('[data-confirm-copy]',scope+' · '+notes[action]);const summary=$('[data-confirm-evidence]');summary.replaceChildren();if(p&&p.scenario&&['sign','submit','disposition'].includes(action)){const issues=M.issues(p);summary.append(el('p',p.tasks.length+' task results · '+issues.length+' exception signals · '+(p.signed?'Signed':'Not signed')));if(issues.length){const list=el('ul');for(const issue of issues)list.append(el('li',issue));summary.append(list);}if(p.note)summary.append(el('p',p.note));}dialog.showModal();$('[data-cancel]').focus();
  }catch(e){message.textContent='Decision held: '+e.message;}}
 function dismiss(){pending=null;dialog.close();if(opener?.isConnected)focusDecision(opener);opener=null;}
 $('[data-cancel]').addEventListener('click',dismiss);dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});dialog.addEventListener('close',()=>{if(!dialog.open)pending=null;});
 $('[data-confirm]').addEventListener('click',event=>{if(!pending||!dialog.open)return;try{state=M.commit(state,pending);if(event.detail>0)lastConfirm={time:performance.now(),x:event.clientX,y:event.clientY};pending=null;dialog.close();opener=null;render(true);message.textContent='Confirmed. '+contextCopy(state.packet);}catch(e){set('[data-confirm-message]','Decision held: '+e.message);}});
 // Suppress a second pointer activation at the old modal confirmation position
 // before native focus can leave the newly revealed result, even outside the frame.
 function protectTerminal(event){if(event.detail===0||!lastConfirm||performance.now()-lastConfirm.time>=350||Math.hypot(event.clientX-lastConfirm.x,event.clientY-lastConfirm.y)>6||$('[data-cm-debrief]').hidden)return;event.preventDefault();event.stopImmediatePropagation();}
 document.addEventListener('mousedown',protectTerminal,true);
 document.addEventListener('click',protectTerminal,true);
 const restart=$('[data-demo-restart]');
 // The second click of a modal confirmation can hit newly revealed terminal
 // controls in the same location. Use the same guard as native decisions,
 // including on links and replay; keyboard activation remains available.
 $('[data-cm-debrief]').addEventListener('click',event=>{
  if(!event.target.closest('.cm-result-actions button,.cm-result-actions a'))return;
  if(repeatedActivation(event)){event.preventDefault();event.stopImmediatePropagation();message.textContent='Repeated click held. Select your next challenge action again.';}
 },true);
 $('[data-cm-compare]').addEventListener('click',()=>restart.click());
 restart.addEventListener('click',()=>{if(!state||pending)return;const token=M.preview(state,'reset');if(!window.confirm('Restart this demo? Current entries and session history will be cleared.'))return;try{state=M.commit(state,token);render(true);message.textContent='This demonstration was restarted.';}catch(e){message.textContent='Restart held: '+e.message;}});
 try{if(!M)throw Error('Scenario source is unavailable.');state=M.create(data);let shell;try{shell=await import("../../scripts/device-shell.mjs?v=20261209.d3");}catch{}if(shell?.mountDeviceShell)mountMission(shell.mountDeviceShell);render();restart.disabled=false;}catch(e){actions.replaceChildren();message.textContent='Scenario source is unavailable. Guided actions are disabled.';}
})();
