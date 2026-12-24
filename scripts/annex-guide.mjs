// Independent annex guide adapter. Unlinked until route integration and browser acceptance.
import * as api from './annex-workflows.mjs?v=20261207.annexr2';
import {mountMission,missionOutcome} from './annex-mission.mjs?v=20261209.df1';
const evidenceLabels=Object.freeze({
  "accept-review": "Accept responsibility for review",
  "temporary-response-recorded": "Initial fictional response recorded",
  "follow-up-response-recorded": "Additional fictional response recorded",
  "independent-check-clear": "Independent check found the example condition clear",
  "independent-check-not-clear": "Independent check found the condition still present"
});
const stateLabels=Object.freeze({
  "draft": "Not submitted",
  "submitted": "Request recorded",
  "open": "Awaiting owner",
  "owned": "Response required",
  "response-recorded": "Independent review required",
  "needs-follow-up": "Additional response required",
  "verified-closed": "Verified closed in simulation"
});
const actionLabels=Object.freeze({
  "submit": "Record request",
  "assign": "Accept ownership",
  "record-response": "Record response",
  "verify": "Record independent review",
  "restart": "Restart this case"
});
const roleLabels=Object.freeze({
  "reporter": "Reporter",
  "coordinator": "Facilities coordinator",
  "responder": "Responder",
  "reviewer": "Independent reviewer"
});
const errorLabels=Object.freeze({
  "wrong-route": "Choose the role responsible for this observation.",
  "missing-or-invalid-observation": "Confirm the stated observation first.",
  "missing-or-invalid-evidence": "Select an evidence outcome before continuing.",
  "invalid-transition": "This action is not currently eligible.",
  "stale-preview": "The case changed. Review the current record and prepare a new confirmation.",
  "invalid-preview": "The confirmation is no longer valid. Prepare it again.",
  "wrong-role": "The selected role cannot perform this action.",
  "unknown-case": "Choose a valid teaching case."
});

function createGuide(kind,initialView="observe"){
 let session=api.createSession(kind),id=api.scenarios[kind][0].id,view=kind==="condition"&&initialView==="review"?"review":"observe",pending=null,notice="";
 const drafts=new Map();
 function emptyDraft(){return {observed:false,route:"",reference:false,evidence:""}}
 function draft(){if(!drafts.has(id))drafts.set(id,emptyDraft());return drafts.get(id)}
 function snapshot(){const fixture=api.getCase(kind,id),record=api.findRecord(session,id),action=api.nextAction(session,id);
 return Object.freeze({kind,id,view,fixture,record,action,session,draft:Object.freeze({...draft()}),pending,notice});}
 function discard(message=""){if(pending)notice=message||"Confirmation cancelled. Draft retained.";else notice=message;pending=null;}
 function selectCase(key){if(!api.getCase(kind,key))return false;if(id===key)return true;discard("Case selected. Only this case is shown.");id=key;return true}
 function setView(value){if(kind!=="condition"||!["observe","review"].includes(value))return false;if(view!==value){discard();view=value;}return true}
 function field(key,value){
  if(pending)return false;
  const s=snapshot();
  if(s.kind==="intake"&&s.action==="submit"){
   if((key==="observed"||key==="reference")&&typeof value==="boolean"){draft()[key]=value;return true}
   if(key==="route"&&["","receiving-lead","quality-lead"].includes(value)){draft().route=value;return true}
  }
  if(s.kind==="condition"&&s.view==="review"&&key==="evidence"&&api.evidenceOptions(s.session,s.id).includes(value)){draft().evidence=value;return true}
  return false
 }
 function fail(code){notice=errorLabels[code]||"No change recorded. Review the current case.";return {ok:false,code}}
 function prepare(){
  if(pending)return fail("invalid-preview");
  const s=snapshot(),d=s.draft;
  if(!s.action||kind==="condition"&&view!=="review")return fail("invalid-transition");
  const input=s.action==="submit"?{id,action:s.action,actor:"reporter",route:d.route,observation:d.observed?s.fixture.observation:"",reference:d.reference?s.fixture.reference:null}:{id,action:s.action,actor:({assign:"coordinator","record-response":"responder",verify:"reviewer"})[s.action],evidence:api.evidenceOptions(s.session,s.id).includes(d.evidence)?d.evidence:""};
  const result=api.commandFor(session,input);
  if(!result.ok)return fail(result.code);
  pending=result.preview;notice="Review the proposed change. Nothing has been recorded yet.";return {ok:true,preview:pending};
 }
 function requestRestart(){if(pending)return fail("invalid-preview");const result=api.prepareRestart(session,id);if(!result.ok)return fail(result.code);pending=result.preview;notice="Restart affects only this case and clears its draft and simulated history.";return {ok:true,preview:pending}}
 function cancel(){if(!pending)return false;discard();return true}
 function commit(token){
  if(!pending||token!==pending||token.id!==id)return fail("stale-preview");
  const result=token.action==="restart"?api.restart(session,token,true):api.confirm(session,token);
  if(!result.ok){pending=null;return fail(result.code)}
  session=result.session;pending=null;
  if(token.action==="restart"){drafts.delete(id);notice="This case restarted. Other case records were preserved."}
  else{draft().evidence="";notice=kind==="intake"?"Request recorded. Work has not been completed.":"Simulated evidence recorded. "+stateLabels[api.findRecord(session,id).state]+"."}
  return {ok:true};
 }
 return Object.freeze({snapshot,selectCase,setView,field,prepare,requestRestart,cancel,commit});
}

function esc(value){return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch])}

function previewConsequence(p){
 if(p.action==="submit")return p.reference?"The request would reach its accountable owner with linked evidence; work remains incomplete.":"The request would reach its accountable owner without a linked evidence reference; work remains incomplete.";
 if(p.action==="assign")return "An owner would be recorded; the condition would still require a response.";
 if(p.action==="record-response")return "A response would be recorded; independent verification would still be required.";
 if(p.action==="verify")return p.evidence==="independent-check-clear"?"The case would close in the simulation based on the recorded independent check; this is not real repair verification.":"The case would stay open and require additional response; the unresolved condition remains visible.";
 return "";
}
function renderGuide(s,{includeNav=true}={}){
 const f=s.fixture,r=s.record,d=s.draft,action=s.action,p=s.pending,location=api.locations.find(l=>l.id===f.location);
 const choose=api.scenarios[s.kind].map(c=>{const rec=api.findRecord(s.session,c.id);return '<button type="button" data-annex-case="'+esc(c.id)+'" aria-pressed="'+(c.id===s.id)+'"'+(p?' disabled':'')+'><strong>'+esc(api.locations.find(l=>l.id===c.location).name)+'</strong><span>'+esc(c.id+' · '+stateLabels[rec.state])+'</span></button>'}).join("");
 const nav=s.kind==="condition"?'<nav class="annex-views" aria-label="Condition views"><button type="button" data-annex-view="observe" data-tab="0" aria-pressed="'+(s.view==="observe")+'"'+(p?' disabled':'')+'>Observation</button><button id="admin" type="button" data-annex-view="review" data-tab="1" aria-pressed="'+(s.view==="review")+'"'+(p?' disabled':'')+'>Review queue</button></nav>':'';
 const map=s.kind==="condition"?'<details class="annex-details"><summary>Conceptual annex map · 12 × 8 m</summary><div class="annex-map" role="group" aria-label="Six fictional locations">'+api.locations.map(l=>'<div'+(l.id===f.location?' data-selected="true"':'')+'><strong>'+esc(l.name)+'</strong><span>'+esc(l.id===f.location?'Selected case location':'Conceptual area')+'</span></div>').join("")+'</div><p>Illustrative location partition only, not a surveyed facility or verified travel route.</p></details>':'';
 const history='<details class="annex-details" data-annex-history><summary>Case history · '+r.history.length+' recorded '+(r.history.length===1?'event':'events')+'</summary>'+(r.history.length?'<ol>'+r.history.map(h=>'<li><strong>'+esc(roleLabels[h.actor]+' · '+actionLabels[h.action])+'</strong><span>'+esc(evidenceLabels[h.evidence]||h.evidence)+'</span><small>'+esc(stateLabels[h.state])+'</small></li>').join("")+'</ol>':'<p>No committed events yet.</p>')+'</details>';
 let work="";
 if(p){
  const details=p.action==="restart"?'<p>Restore '+esc(f.id)+' to its original fictional state. Other cases remain unchanged.</p>':p.action==="submit"?'<p>'+esc(p.observation)+'</p><dl><dt>Accountable role</dt><dd>'+esc(f.owner)+'</dd><dt>Reference</dt><dd>'+esc(p.reference||'None')+'</dd></dl>':'<p>'+esc(evidenceLabels[p.evidence])+'</p><p>Recorded by: '+esc(roleLabels[p.actor])+'</p>';
  work='<section class="annex-decision" aria-labelledby="annex-stage"><h3 id="annex-stage" tabindex="-1">Confirm '+esc(actionLabels[p.action].toLowerCase())+'</h3>'+details+(previewConsequence(p)?'<p data-annex-tradeoff><strong>If confirmed:</strong> '+esc(previewConsequence(p))+'</p>':'')+'<p>No change is saved until confirmed.</p><div class="annex-actions"><button type="button" data-annex-confirm class="annex-primary">'+esc(p.action==="restart"?"Confirm restart":"Confirm decision")+'</button><button type="button" data-annex-cancel>Cancel</button></div></section>';
 }else if(s.kind==="intake"&&r.receipt){
  const receipt=r.receipt;
  work='<section class="annex-decision" aria-labelledby="annex-stage"><h3 id="annex-stage" tabindex="-1">Request recorded</h3><dl><dt>Receipt</dt><dd>'+esc(receipt.id)+'</dd><dt>Next owner</dt><dd>'+esc(receipt.owner)+'</dd><dt>Evidence reference</dt><dd>'+esc(receipt.reference||"None")+'</dd></dl><p>Only the simulated request is recorded. No execution or closure is represented.</p></section>';
 }else if(s.kind==="intake"){
  work='<section class="annex-decision" aria-labelledby="annex-stage"><h3 id="annex-stage" tabindex="-1">Confirm the observation and route</h3><p>Why this matters: name who is responsible for the next action and provide the evidence needed to understand the request. Submission is not completed work.</p><label class="annex-check"><input type="checkbox" data-annex-field="observed"'+(d.observed?' checked':'')+'> I confirm the stated fictional observation.</label><label class="annex-field">Accountable role<select data-annex-field="route"><option value="">Choose the next owner</option><option value="receiving-lead"'+(d.route==="receiving-lead"?' selected':'')+'>Receiving lead</option><option value="quality-lead"'+(d.route==="quality-lead"?' selected':'')+'>Quality lead</option></select></label><details class="annex-details"'+(d.reference?' open':'')+'><summary>Optional fictional evidence reference</summary><label class="annex-check"><input type="checkbox" data-annex-field="reference"'+(d.reference?' checked':'')+'> Include '+esc(f.reference)+'</label><p>No file is uploaded.</p></details><button type="button" data-annex-prepare class="annex-primary">Review request</button></section>';
 }else if(s.view==="observe"){
  work='<section class="annex-decision" aria-labelledby="annex-stage"><h3 id="annex-stage" tabindex="-1">Observed condition</h3><p>'+esc(f.urgency)+'. This is a seeded teaching observation, not a submitted real incident or a safety determination.</p><button type="button" data-annex-view="review" class="annex-primary">Open case review</button></section>';
 }else if(action){
  const options=api.evidenceOptions(s.session,s.id);
  work='<section class="annex-decision" aria-labelledby="annex-stage"><h3 id="annex-stage" tabindex="-1">'+esc(actionLabels[action])+'</h3><p>Acting as: '+esc(roleLabels[({assign:"coordinator","record-response":"responder",verify:"reviewer"})[action]])+'.</p><p>Why this matters: '+esc(action==="assign"?"A named owner makes the next step accountable.":action==="record-response"?"Recording a response shows what was done in the simulation; it does not prove the condition is gone.":"Record what the independent check actually found: clear closes the simulated case; not clear keeps it open for additional response.")+'</p><fieldset><legend>Choose the recorded outcome</legend>'+options.map(v=>'<label class="annex-check"><input type="radio" name="annex-evidence" data-annex-field="evidence" value="'+esc(v)+'"'+(d.evidence===v?' checked':'')+'> '+esc(evidenceLabels[v])+'</label>').join("")+'</fieldset><button type="button" data-annex-prepare class="annex-primary">Review decision</button></section>';
 }else{
  work='<section class="annex-decision" aria-labelledby="annex-stage"><h3 id="annex-stage" tabindex="-1">Verified closed in simulation</h3><p>The independent reviewer recorded a clear check. This is not actual equipment clearance or regulatory acceptance.</p></section>';
 }
 work=work.replace("</section>",'<p class="annex-error" data-annex-error hidden></p></section>'.replace(/\\'/g,"'"));
 return (includeNav?nav:"")+'<div class="annex-layout"><aside class="annex-cases" aria-label="Choose a teaching case"><h2>Choose a case</h2>'+choose+'</aside><article class="annex-record"><div class="annex-kicker">'+esc(s.id+' · '+location.name)+'</div><h2 id="annex-case-title" tabindex="-1">'+esc(stateLabels[r.state])+'</h2><p>'+esc(f.observation)+'</p><p class="annex-owner">Accountable owner: '+esc(r.owner||"Not assigned")+'</p>'+work+map+history+(!p?'<button type="button" data-annex-restart class="annex-secondary">Restart this case</button>':'')+'</article></div>';
}

function mountAnnexGuide(root,{kind,win=window}={}){
 if(!root||typeof root.querySelector!=="function")throw TypeError("Guide root required.");
 if(root.dataset.annexMounted==="true")throw Error("Guide is already mounted.");
 const guide=createGuide(kind,win.location.hash==="#admin"?"review":"observe");
 const doc=root.ownerDocument;
 // Retain the parsed fragment element and its ancestors; replacement loses native :target in some engines.
 const persistent=kind==="condition",body=persistent?root.querySelector(".annex-content"):doc.createElement("div");
 const stage=persistent?body?.querySelector("[data-annex-stage-body]"):body;
 const nav=persistent?body?.querySelector(".annex-views"):null;
 const observe=nav?.querySelector('[data-annex-view="observe"]'),review=nav?.querySelector("#admin");
 if(!body||!stage||(persistent&&(!observe||!review)))throw Error("Annex markup is incompatible; reload the page.");
 const live=doc.createElement("p");
 body.className="annex-content";live.className="annex-message";live.setAttribute("role","status");live.setAttribute("aria-live","polite");live.setAttribute("aria-atomic","true");
 if(persistent)root.append(live);else root.replaceChildren(body,live);
 root.classList.add("annex-guide");const mission=root.hasAttribute("data-annex-mission-enabled")?mountMission(root,body,kind):null;
 const desk=kind==="condition"?doc.querySelector("[data-fd-queue]"):null;
 // A management projection of the same native records; no new record authority.
 function paintDesk(s){
  if(!desk)return;
  const states=s.session.cases.map(r=>r.state),groups=[["Awaiting owner",states.filter(v=>v==="open").length],["Response or follow-up",states.filter(v=>v==="owned"||v==="needs-follow-up").length],["Independent review",states.filter(v=>v==="response-recorded").length],["Verified closed",states.filter(v=>v==="verified-closed").length]];
  desk.querySelector("[data-fd-counts]").innerHTML=groups.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+value+'</dd></div>').join("");
  desk.querySelector("[data-fd-cases]").innerHTML=api.scenarios.condition.map(f=>{
   const r=api.findRecord(s.session,f.id),loc=api.locations.find(l=>l.id===f.location),next=api.nextAction(s.session,f.id);
   return '<article class="fd-case" data-fd-record="'+esc(f.id)+'" data-fd-state="'+esc(r.state)+'"><div class="fd-case-title"><p>'+esc(f.id)+'</p><h4>'+esc(loc.name)+'</h4><strong class="fd-state">'+esc(stateLabels[r.state])+'</strong></div><p>'+esc(f.observation)+'</p><dl><div><dt>Owner</dt><dd>'+esc(r.owner||"Not assigned")+'</dd></div><div><dt>Evidence events</dt><dd>'+r.history.length+'</dd></div></dl><button type="button" data-fd-case="'+esc(f.id)+'" aria-pressed="'+(s.id===f.id)+'"'+(s.pending?' disabled':'')+'>'+esc(next?actionLabels[next]:"Inspect closed case")+'</button></article>';
  }).join("");
  const history=desk.querySelector("[data-fd-history]");history.hidden=!s.record.history.length;history.disabled=!!s.pending;
  desk.hidden=false;
 }
 function openDeskCase(id,historyOnly=false){
  if(!desk||guide.snapshot().pending||!guide.selectCase(id))return;
  guide.setView("review");const u=new URL(win.location.href);u.hash="admin";if(u.href!==win.location.href)win.history.pushState(null,"",u);
  paint(null);mission?.ensureVisible();
  if(historyOnly){const h=body.querySelector("[data-annex-history]");if(h){h.open=true;focusControl("[data-annex-history] summary");return}}
  focusControl("#annex-stage");
 }
 function onDeskClick(event){const b=event.target.closest("button");if(!b||b.disabled||!desk?.contains(b))return;if(b.hasAttribute("data-fd-case"))openDeskCase(b.dataset.fdCase);else if(b.hasAttribute("data-fd-history"))openDeskCase(guide.snapshot().id,true)}
 desk?.addEventListener("click",onDeskClick);
 let landingFrame=0;
 function focusControl(selector,contextual=false){
  const target=body.querySelector(selector);if(!target)return;
  const reveal=contextual?nav:target,decision=!!mission&&selector==="#annex-stage",block=contextual||decision?"start":"nearest";if(contextual||decision)mission?.ensureVisible();if(!mission?.focusWithin(target,block,reveal)){target.focus({preventScroll:true});reveal.scrollIntoView({block,behavior:"instant"})}
 }
 function landReview(){const active=doc.activeElement;if(win.location.hash==="#admin"&&guide.snapshot().view==="review"&&!review.disabled&&(active===review||active===doc.body||active===doc.documentElement))focusControl("#admin",true)}
 function scheduleLanding(){
  if(landingFrame)win.cancelAnimationFrame(landingFrame);
  landingFrame=win.requestAnimationFrame(()=>{landingFrame=0;landReview()});
 }
 function paint(focus,completionEvent=null){
  const s=guide.snapshot();
  if(persistent){
   observe.hidden=false;review.textContent="Review queue";
   for(const control of [observe,review]){control.disabled=!!s.pending;control.setAttribute("aria-pressed",String(control.dataset.annexView===s.view))}
  }
  stage.innerHTML=renderGuide(s,{includeNav:!persistent});live.textContent=s.notice;mission?.update(s);paintDesk(s);
  if(completionEvent&&mission?.presentOutcome?.(completionEvent))return;
  if(focus)focusControl(focus,focus==="#admin"||focus==='[data-annex-view="observe"]');
 }
 function notify(){const message=guide.snapshot().notice;live.textContent=message;const error=body.querySelector("[data-annex-error]");if(error){error.textContent=message;error.hidden=false}}
 function route(view,recordHistory){
  if(landingFrame){win.cancelAnimationFrame(landingFrame);landingFrame=0;}
  if(!recordHistory&&guide.snapshot().view===view){if(view==="review")scheduleLanding();return;}
  guide.setView(view);
  if(recordHistory){const u=new URL(win.location.href);u.hash=view==="review"?"admin":"system";if(u.href!==win.location.href)win.history.pushState(null,"",u)}
  paint(view==="review"?"#admin":'[data-annex-view="observe"]');
  if(view==="review"&&!mission)scheduleLanding();
 }
 function historyChanged(){if(kind==="condition"){const hash=win.location.hash;if(hash==="#admin")route("review",false);else if(hash===""||hash==="#system")route("observe",false)}}
 function onChange(event){const input=event.target.closest("[data-annex-field]");if(!input||!body.contains(input))return;guide.field(input.dataset.annexField,input.type==="checkbox"?input.checked:input.value)}
 function onClick(event){const btn=event.target.closest("button");if(!btn||!body.contains(btn)||btn.disabled)return;
  if(btn.hasAttribute("data-annex-case")){if(guide.selectCase(btn.dataset.annexCase))paint("#annex-case-title");return}
  if(btn.hasAttribute("data-annex-view")){route(btn.dataset.annexView,true);return}
  if(btn.hasAttribute("data-annex-prepare")){if(guide.prepare().ok)paint("#annex-stage");else notify();return}
  if(btn.hasAttribute("data-annex-restart")){if(guide.requestRestart().ok)paint("#annex-stage");else notify();return}
  if(btn.hasAttribute("data-annex-cancel")){const isRestart=guide.snapshot().pending?.action==="restart";guide.cancel();paint(isRestart?"[data-annex-restart]":"[data-annex-prepare]");return}
  if(btn.hasAttribute("data-annex-confirm")){const before=guide.snapshot(),complete=!!missionOutcome({...before,pending:null});const r=guide.commit(before.pending);paint("#annex-stage",r.ok&&!complete&&missionOutcome(guide.snapshot())?event:null)}
 }
 body.addEventListener("change",onChange);body.addEventListener("click",onClick);
 win.addEventListener("popstate",historyChanged);win.addEventListener("hashchange",historyChanged);
 paint(persistent&&win.location.hash==="#admin"?"#admin":null);
 if(persistent&&win.location.hash==="#admin"){
  if(doc.readyState==="loading"||doc.readyState==="interactive")doc.addEventListener("DOMContentLoaded",scheduleLanding,{once:true});
  scheduleLanding();
 }
 root.dataset.annexMounted="true";
 return Object.freeze({getSnapshot:guide.snapshot,dispose(){desk?.removeEventListener("click",onDeskClick);mission?.dispose();if(landingFrame)win.cancelAnimationFrame(landingFrame);doc.removeEventListener("DOMContentLoaded",scheduleLanding);body.removeEventListener("change",onChange);body.removeEventListener("click",onClick);win.removeEventListener("popstate",historyChanged);win.removeEventListener("hashchange",historyChanged);root.removeAttribute("data-annex-mounted")}});
}

export {createGuide,renderGuide,mountAnnexGuide};
