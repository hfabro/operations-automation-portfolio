/* Guided spatial response over the native seven-record fixture. */
(function(){
 'use strict';
 const source=window.BUILDING_OPERATIONS_DATA,M=window.BuildingOperationsModel;
 if(!source||!M){document.querySelector('[data-action-message]').textContent='Scenario source is unavailable. No decisions can be recorded. Reload when the local source is available.';return;}
 let state=M.create(source.reports),pending=null;
 const $=selector=>document.querySelector(selector),dialog=$('[data-confirmation]');
 const escapeHtml=value=>String(value).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const message=text=>{$('[data-action-message]').textContent=text;};
 function facts(item){return item.id+' · '+item.zone+' / '+item.asset+' · '+item.severity+' priority · '+item.owner+' · '+item.status;}
 function select(id,origin){const markers=origin.closest('[data-markers]');state=M.inspect(state,id);message('');render();const target=$(markers?'[data-markers] [data-select="'+id+'"]':'[data-queue] [data-select="'+id+'"]');target?.focus({preventScroll:true});}
 function choose(id){try{state=M.choose(state,id);message('');render();}catch(error){message(error.message);}}
 function centerExistingInspection(item){const map=$('[data-map]'),canvas=map.querySelector('.cad-canvas');if(item)map.scrollLeft=item.x/100*canvas.clientWidth-map.clientWidth/2;}
 $('.bo-legacy-inspection').addEventListener('toggle',event=>{if(event.currentTarget.open)centerExistingInspection(M.selected(state));});
 function render(){
  const item=M.selected(state),record=state.reports.find(r=>r.id===state.caseId),list=M.visible(state),metrics=M.metrics(state);
  const view=source.views.find(v=>v.id===state.view);
  $('[data-map-title]').textContent=view.title;$('[data-map-subtitle]').textContent=view.subtitle;
  $('[data-zones]').innerHTML=state.view==='machine'?machinePlan():buildingPlan();
  $('[data-markers]').innerHTML=list.map(r=>'<button type="button" class="report-marker severity-'+r.severity+'" style="left:'+r.x+'%;top:'+r.y+'%" data-select="'+r.id+'" aria-label="'+escapeHtml(facts(r))+'" aria-current="'+(r.id===state.selectedId)+'"></button>').join('');
  $('[data-queue]').innerHTML=list.length?list.map(r=>'<button type="button" class="queue-item" data-select="'+r.id+'" aria-current="'+(r.id===state.selectedId)+'"><div><strong>'+escapeHtml(r.id+' · '+r.summary)+'</strong><small>'+escapeHtml(facts(r))+'</small></div></button>').join(''):'<p class="empty-state">No records match these filters. Return to the guided case to continue.</p>';
  centerExistingInspection(item);
  document.querySelectorAll('[data-select]').forEach(button=>button.addEventListener('click',()=>select(button.dataset.select,button)));
  $('[data-queue-count]').textContent=list.length+' shown';
  for(const name of ['active','priority','work'])$('[data-kpi-'+name+']').textContent=metrics[name];
  $('[data-kpi-view]').textContent=view.label;
  $('[data-detail-id]').textContent=item?facts(item):'No eligible record selected';
  $('[data-detail-summary]').textContent=item?item.summary:'Choose a visible marker or queue record for read-only inspection.';
  $('[data-detail-text]').textContent=item?item.detail:'';
  $('[data-detail-note]').textContent=item?.verificationNote||'';
  const eligible=item&&item.id===state.caseId;
  const resolved=record?.status==='Resolved';
  $('.bo-metrics').hidden=!record;$('.bo-scope').hidden=!record;
  $('[data-step-context]').textContent=record?'Guided case '+record.id+' · Simulated owner: '+record.owner:'Two predefined fictional cases';
  $('[data-step-heading]').textContent=!record?'Choose a condition to review':resolved?'Verified synthetic closure':!eligible?'Guided case is outside the current selection':record.status==='Open'?'Acknowledge the condition':record.status==='Acknowledged'?'Request corrective work':'Review the modeled follow-up';
  $('[data-case-facts]').textContent=record?facts(record):'Building: AHU-02 · Machine: PKG-04-SL. Both begin as high-priority open observations.';
  $('[data-case-condition]').textContent=record?record.summary:'';
  $('[data-step-copy]').textContent=!record?'Choose a case, confirm ownership and review one decision at a time.':resolved?'The case is resolved with a retained verification note. This is a scenario outcome, not a real inspection or equipment command.':!eligible?'No action can target a hidden or different record. Return to the guided case to restore its view and selection.':record.status==='Open'?record.detail:record.status==='Acknowledged'?'Record a Work requested state for '+record.owner+'. This does not create a CMMS transaction or actuate equipment.':'Scenario verification evidence: '+M.verificationNote+' This supplied note is fictional, not a real inspection result.';
  $('[data-guided-note]').textContent=resolved?record.verificationNote:'';
  const host=$('[data-step-actions]');host.replaceChildren();
  function button(label,action){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',action);host.append(b);return b;}
  if(!record)M.cases.forEach(id=>button(id==='OPS-1042'?'Review Building · AHU-02':'Review Machine · PKG-04-SL',()=>choose(id)));
  else if(!eligible&&!resolved)button('Return to guided case',()=>choose(state.caseId));
  else if(!resolved){const action=record.status==='Open'?'acknowledge':record.status==='Acknowledged'?'work':'resolve';const b=button({acknowledge:'Review acknowledgment',work:'Review work request',resolve:'Review verification'}[action],()=>begin(action,b));b.dataset.action=action;}
  $('[data-progress]').replaceChildren(...['Acknowledge','Request work','Verify closure'].map((name,i)=>{const li=document.createElement('li');const step=!record?0:record.status==='Open'?0:record.status==='Acknowledged'?1:record.status==='Work requested'?2:3;li.textContent=name+' · '+(i<step?'Complete':i===step?'Current':'Upcoming');if(i===step)li.setAttribute('aria-current','step');return li;}));
  $('[data-history]').textContent=state.history.filter(r=>r.id===state.caseId).map(r=>r.status).join(' → ')||'No confirmed lifecycle decisions.';
  // Project the existing case and confirmed model history; no separate state or write path.
  const decisions=state.history.filter(entry=>entry.id===state.caseId);
  $('[data-board-case]').textContent=record?'Case '+record.id:'No case selected';
  $('[data-board-owner]').textContent=record?'Responsible team: '+record.owner:'Choose a case to identify its responsible team.';
  $('[data-board-state]').textContent=record?record.status:'Awaiting selection';
  const checkpointActions=['acknowledge','work','resolve'];
  document.querySelectorAll('[data-board-check]').forEach((checkpoint,index)=>{
   const completed=decisions.some(entry=>entry.action===checkpointActions[index]);
   const current=!!record&&!resolved&&((record.status==='Open'&&index===0)||(record.status==='Acknowledged'&&index===1)||(record.status==='Work requested'&&index===2));
   checkpoint.dataset.phase=completed?'complete':current?'current':'pending';
   checkpoint.querySelector('[data-board-label]').textContent=completed?'Confirmed':current?'Next decision':'Not started';
   if(current)checkpoint.setAttribute('aria-current','step');else checkpoint.removeAttribute('aria-current');
  });
  $('[data-board-evidence]').textContent=decisions.length+' confirmed '+(decisions.length===1?'decision':'decisions');
  $('[data-board-verification]').textContent=resolved&&record.verificationNote?'Supplied scenario verification accepted and retained. Not a real inspection result.':'Closure requires a supplied scenario verification record; a work request alone is not closure.';
  $('[data-case-switch]').hidden=!record;
  $('[data-view-filter]').value=state.view;$('[data-type-filter]').value=state.type;$('[data-status-filter]').value=state.status;
 }
 function begin(action,trigger){try{const command=M.preview(state,state.caseId,action,M.verificationNote);pending={command,trigger};$('[data-confirm-title]').textContent='Confirm '+({acknowledge:'acknowledgment',work:'work request',resolve:'synthetic verification'}[action]);$('[data-confirm-copy]').textContent=facts(M.selected(state))+' → '+({acknowledge:'Acknowledged',work:'Work requested',resolve:'Resolved'}[action])+'. '+(action==='resolve'?M.verificationNote:'Only this selected case will change.');$('[data-confirm-message]').textContent='';dialog.showModal();}catch(error){message('Decision held. '+error.message);}}
 function cancel(){const trigger=pending?.trigger;pending=null;if(trigger?.isConnected)trigger.focus();}
 $('[data-cancel]').addEventListener('click',()=>{dialog.close();cancel();});dialog.addEventListener('cancel',cancel);
 $('[data-confirm]').addEventListener('click',()=>{if(!pending||!dialog.open)return;try{state=M.commit(state,pending.command);pending=null;dialog.close();message('');render();$('[data-step-heading]').focus({preventScroll:true});$('[data-step-heading]').scrollIntoView({block:'nearest'});}catch(error){$('[data-confirm-message]').textContent='Decision held. '+error.message;}});
 for(const name of ['view','type','status'])$('[data-'+name+'-filter]').addEventListener('change',()=>{state=M.filter(state,$('[data-view-filter]').value,$('[data-type-filter]').value,$('[data-status-filter]').value);message('Inspection filters changed. Confirmed records are preserved.');render();});
 M.cases.forEach(id=>{const b=document.createElement('button');b.type='button';b.textContent=id==='OPS-1042'?'Building · AHU-02':'Machine · PKG-04-SL';b.addEventListener('click',()=>choose(id));$('[data-case-switch]').append(b);});
 $('[data-demo-restart]').disabled=false;$('[data-demo-restart]').addEventListener('click',()=>{const revision=state.revision;if(!window.confirm('Restart the current guided case? Its in-memory lifecycle changes will be cleared; other records are preserved.'))return;try{state=M.restart(state,source.reports,revision);message('Current case restarted. Other records preserved.');render();}catch(error){message('Restart held. '+error.message);}});
 $('[data-architecture]').innerHTML=source.architecture.map(r=>'<p><strong>'+escapeHtml(r.name)+'</strong> · '+escapeHtml(r.detail)+'</p>').join('');
 render();
  function buildingPlan(){return[
    '<svg class="cad-plan" viewBox="0 0 1000 560" role="img" aria-label="Synthetic CAD-style building schematic">',
    '<g class="cad-grid-reference"><text x="112" y="31">01</text><text x="342" y="31">02</text><text x="565" y="31">03</text><text x="815" y="31">04</text><text x="24" y="145">A</text><text x="24" y="255">B</text><text x="24" y="365">C</text><text x="24" y="475">D</text></g>',
    '<g class="cad-dimensions"><path d="M70 47H930M70 41V53M930 41V53M47 70V490M41 70H53M41 490H53"/><text x="464" y="43">86.0 m</text><text x="34" y="300" transform="rotate(-90 34 300)">42.0 m</text></g>',
    '<g class="cad-zone-fill"><path d="M76 76H278V484H76Z"/><path d="M314 76H664V484H314Z"/><path d="M700 76H924V254H700Z"/><path d="M700 290H924V484H700Z"/></g>',
    '<g class="cad-walls"><path d="M70 70H930V490H70Z"/><path d="M284 70V490M308 70V490M670 70V490M694 70V490M694 260H930M694 284H930"/></g>',
    '<g class="cad-columns"><circle cx="356" cy="134" r="7"/><circle cx="482" cy="134" r="7"/><circle cx="608" cy="134" r="7"/><circle cx="356" cy="280" r="7"/><circle cx="482" cy="280" r="7"/><circle cx="608" cy="280" r="7"/><circle cx="356" cy="426" r="7"/><circle cx="482" cy="426" r="7"/><circle cx="608" cy="426" r="7"/></g>',
    '<g class="cad-docks"><path d="M70 150H49V210H70M70 254H49V314H70M70 358H49V418H70"/><text x="81" y="184">DOCK 01</text><text x="81" y="288">DOCK 02</text><text x="81" y="392">DOCK 03</text></g>',
    '<g class="cad-doors"><path d="M284 118H250M250 118A34 34 0 0 1 284 152M308 360H342M342 360A34 34 0 0 1 308 394M670 192H636M636 192A34 34 0 0 1 670 226M694 330H728M728 330A34 34 0 0 1 694 364"/></g>',
    '<g class="cad-equipment"><rect x="337" y="174" width="82" height="172"/><rect x="438" y="174" width="82" height="172"/><rect x="539" y="174" width="82" height="172"/><path d="M325 365H635V405H325Z M345 375H615M345 395H615"/><circle cx="350" cy="385" r="5"/><circle cx="390" cy="385" r="5"/><circle cx="430" cy="385" r="5"/><circle cx="470" cy="385" r="5"/><circle cx="510" cy="385" r="5"/><circle cx="550" cy="385" r="5"/><circle cx="590" cy="385" r="5"/></g>',
    '<g class="cad-utilities"><rect x="725" y="112" width="74" height="92"/><path d="M738 128H786M738 143H786M738 158H786M738 173H786"/><rect x="824" y="112" width="72" height="92"/><circle cx="846" cy="142" r="11"/><circle cx="875" cy="142" r="11"/><path d="M846 165V190M875 165V190"/></g>',
    '<g class="cad-racking"><path d="M724 319H752V458H724ZM770 319H798V458H770ZM816 319H844V458H816ZM862 319H890V458H862Z"/><path d="M724 345H752M724 371H752M724 397H752M724 423H752M770 345H798M770 371H798M770 397H798M770 423H798M816 345H844M816 371H844M816 397H844M816 423H844M862 345H890M862 371H890M862 397H890M862 423H890"/></g>',
    '<g class="cad-labels"><text x="97" y="105">RECEIVING</text><text x="97" y="121">ZONE R-01</text><text x="424" y="105">PRODUCTION</text><text x="424" y="121">CELLULAR AREA P-01</text><text x="748" y="105">UTILITIES</text><text x="748" y="121">MECH / ELEC U-01</text><text x="758" y="311">WAREHOUSE</text><text x="758" y="327">STORAGE W-01</text><text x="299" y="302" transform="rotate(-90 299 302)">EGRESS CORRIDOR C-01</text></g>',
    '<g class="cad-flow"><path d="M110 448H246M116 442L110 448L116 454M240 442L246 448L240 454"/><path d="M350 446H620M614 440L620 446L614 452"/></g>',
    '<g class="cad-north"><path d="M951 86V142M951 86L940 105M951 86L962 105"/><text x="945" y="76">N</text></g>',
    '</svg>'
  ].join("");}
  function machinePlan(){return[
    '<svg class="cad-plan" viewBox="0 0 1000 560" role="img" aria-label="Synthetic CAD-style packaging cell schematic">',
    '<g class="cad-grid-reference"><text x="132" y="31">01</text><text x="356" y="31">02</text><text x="575" y="31">03</text><text x="800" y="31">04</text><text x="24" y="145">A</text><text x="24" y="275">B</text><text x="24" y="425">C</text></g>',
    '<g class="cad-dimensions"><path d="M65 52H935M65 46V58M935 46V58M45 82V478M39 82H51M39 478H51"/><text x="464" y="47">CELL ENVELOPE 24.0 m</text><text x="32" y="316" transform="rotate(-90 32 316)">14.0 m</text></g>',
    '<g class="cad-guarding"><path d="M65 82H935V478H65Z"/><path d="M82 99H918V461H82Z"/></g>',
    '<g class="cad-flow"><path d="M102 278H885M870 266L885 278L870 290"/></g>',
    '<g class="cad-machine"><rect x="105" y="224" width="176" height="108" rx="4"/><path d="M121 246H265M121 278H265M121 310H265"/><circle cx="135" cy="246" r="6"/><circle cx="175" cy="246" r="6"/><circle cx="215" cy="246" r="6"/><circle cx="255" cy="246" r="6"/><rect x="334" y="174" width="188" height="198" rx="5"/><path d="M362 198H494V348H362Z M385 221H471V325H385Z"/><rect x="558" y="221" width="136" height="112" rx="4"/><circle cx="589" cy="277" r="19"/><circle cx="663" cy="277" r="19"/><rect x="718" y="238" width="165" height="80" rx="4"/><path d="M739 254H861M739 278H861M739 302H861"/><rect x="756" y="350" width="128" height="84" rx="4"/><path d="M775 370H865V414H775Z M794 350V434M846 350V434"/></g>',
    '<g class="cad-sensors"><circle cx="287" cy="278" r="8"/><path d="M287 266V252M277 258L287 252L297 258"/><circle cx="538" cy="278" r="8"/><path d="M538 266V252M528 258L538 252L548 258"/><circle cx="707" cy="278" r="8"/><path d="M707 266V252M697 258L707 252L717 258"/></g>',
    '<g class="cad-panels"><rect x="338" y="401" width="54" height="38"/><path d="M348 411H382M348 421H373"/><rect x="642" y="393" width="54" height="46"/><circle cx="657" cy="408" r="4"/><circle cx="672" cy="408" r="4"/><path d="M651 424H687"/></g>',
    '<g class="cad-labels"><text x="145" y="211">INFEED</text><text x="145" y="349">PKG-04-IN</text><text x="392" y="160">SEALER</text><text x="390" y="389">PKG-04-SL</text><text x="577" y="207">VISION / QA</text><text x="577" y="349">PKG-04-VS</text><text x="758" y="224">CONVEYOR</text><text x="758" y="335">PKG-04-CV</text><text x="773" y="452">PALLETIZER · PKG-04-PL</text><text x="81" y="103">SAFETY PERIMETER / CONTROLLED ACCESS</text></g>',
    '<g class="cad-access"><path d="M65 370H98M98 370A33 33 0 0 1 65 403"/><text x="107" y="391">GATE G-01</text><path d="M935 136H902M902 136A33 33 0 0 0 935 169"/><text x="802" y="153">GATE G-02</text></g>',
    '<g class="cad-north"><path d="M951 86V142M951 86L940 105M951 86L962 105"/><text x="945" y="76">N</text></g>',
    '</svg>'
  ].join("");}

})();
