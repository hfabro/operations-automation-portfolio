// Independent environmental control guide; native model owns evidence eligibility.
import * as model from "./environmental-controls.mjs?v=20261207.ec1";
const states={open:"Evidence required",exception:"Correction required",review:"Independent review required",complete:"Verified complete"};
const actions={inspect:"Record inspection evidence",correct:"Record correction evidence",verify:"Review recorded evidence",restart:"Restart this occurrence"};
const evidence={
 "return-marker-confirmed":"Return marker matches the intended stream",
 "return-marker-missing":"Return marker absent or inconsistent",
 "return-marker-restored":"Return marker restored and stream reconciled",
 "sample-identity-confirmed":"Sample identity matches collection point",
 "sample-identity-missing":"Sample identity absent or inconsistent",
 "sample-identity-reconciled":"Sample identity and collection point reconciled",
 "recovery-id-confirmed":"Recovery identifier matches intended stream",
 "recovery-id-mismatch":"Recovery identifier does not match",
 "recovery-id-reconciled":"Recovery identifier reconciled",
 "accept-evidence":"Accept the recorded fictional evidence",
 "return-for-correction":"Return evidence for correction"
};
const errors={"missing-or-invalid-evidence":"Select an eligible evidence outcome.","wrong-owner":"Only the designated fictional role can record this step.","stale-preview":"The occurrence changed. Prepare a fresh confirmation.","invalid-transition":"This step is no longer eligible."};
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
export function createGuide(initialView="calendar"){
 let session=model.createSession(),id=model.fixtures[0].id,view=initialView==="report"?"report":"calendar",pending=null,notice="",error="";
 const drafts=new Map();
 function snapshot(){return Object.freeze({session,id,view,pending,notice,error,draft:drafts.get(id)||"",fixture:model.fixtures.find(f=>f.id===id),record:model.recordFor(session,id),eligible:model.eligible(session,id)})}
 function clear(){pending=null;error="";notice=""}
 function select(key){if(pending||!model.recordFor(session,key))return false;id=key;view="execution";clear();return true}
 function setView(next){if(!["calendar","execution","report"].includes(next))return false;if(next!==view){clear();view=next}return true}
 function field(value){if(pending||view!=="execution"||!model.eligible(session,id)?.evidence.includes(value))return false;drafts.set(id,value);error="";return true}
 function fail(code){error=errors[code]||"No change recorded. Review the occurrence.";notice="";return {ok:false,code}}
 function begin(restart=false){
  if(pending||view!=="execution")return fail("invalid-transition");
  const e=model.eligible(session,id);
  const result=restart?model.prepareRestart(session,id):e?model.prepare(session,{id,action:e.action,actor:e.actor,evidence:drafts.get(id)||""}):{ok:false,code:"invalid-transition"};
  if(!result.ok)return fail(result.code);pending=result.preview;error="";notice="Review the proposed change. Nothing has been recorded.";return {ok:true,preview:pending}
 }
 function cancel(){if(!pending)return false;clear();notice="Confirmation cancelled. Draft retained.";return true}
 function commit(token){
  if(!pending||token!==pending||token.id!==id)return fail("stale-preview");
  const result=token.action==="restart"?model.restart(session,token,true):model.confirm(session,token);
  if(!result.ok){pending=null;return fail(result.code)}
  session=result.session;drafts.delete(id);clear();notice=token.action==="restart"?"This occurrence restarted. Other records and the snapshot were retained.":"Evidence recorded. Management snapshot is unchanged until refreshed.";return {ok:true}
 }
 function refresh(){if(view!=="report"||pending)return false;session=model.refresh(session);clear();notice="Management snapshot refreshed.";return true}
 return Object.freeze({snapshot,select,setView,field,begin,cancel,commit,refresh});
}
const button=(id,label,extra="")=>'<button type="button" data-ec-'+id+extra+'>'+esc(label)+'</button>';
const status=r=>states[r.state];
function calendar(s){
 return '<section aria-labelledby="ec-heading"><h2 id="ec-heading" tabindex="-1">Scheduled controls</h2><p>Teaching date: '+esc(model.asOf)+'. Select an occurrence to review its evidence. Planned dates do not establish execution.</p><div class="ops-cards">'+model.fixtures.map(f=>{const r=model.recordFor(s.session,f.id);return '<article class="ops-card"><h3>'+esc(f.requirement)+'</h3><p>'+esc(f.id+' · '+f.due)+'</p><p>'+esc(f.owner+' · '+status(r)+(r.state!=="complete"&&f.due<model.asOf?" · Overdue":""))+'</p>'+button("case","Open occurrence",'="'+f.id+'"')+'</article>'}).join("")+'</div></section>';
}
function execution(s){
 const f=s.fixture,r=s.record,e=s.eligible,p=s.pending;
 const chooser=model.fixtures.map(x=>'<button type="button" data-ec-case="'+esc(x.id)+'" aria-pressed="'+(x.id===s.id)+'"'+(p?' disabled':'')+'><strong>'+esc(x.requirement)+'</strong><span>'+esc(x.id+' · '+status(model.recordFor(s.session,x.id)))+'</span></button>').join("");
 let decision;
 if(p)decision='<h3 id="ec-stage" tabindex="-1">Confirm '+esc(actions[p.action].toLowerCase())+'</h3><p>'+esc(p.action==="restart"?"Reset this occurrence to its original fictional state.":p.actor+" · "+evidence[p.evidence])+'</p><p>No change is recorded until confirmed.</p><div class="annex-actions">'+button("confirm",p.action==="restart"?"Confirm restart":"Confirm decision",' class="annex-primary"')+button("cancel","Cancel")+'</div>';
 else if(e)decision='<h3 id="ec-stage" tabindex="-1">'+esc(actions[e.action])+'</h3><p>Acting as: '+esc(e.actor)+'</p><fieldset><legend>Choose the fictional evidence outcome</legend>'+e.evidence.map(v=>'<label class="annex-check"><input type="radio" name="ec-evidence" data-ec-evidence value="'+esc(v)+'"'+(s.draft===v?' checked':'')+'> '+esc(evidence[v])+'</label>').join("")+'</fieldset>'+button("prepare","Review decision",' class="annex-primary"');
 else decision='<h3 id="ec-stage" tabindex="-1">Verified complete in simulation</h3><p>Evidence accepted by the fictional independent reviewer. This is not actual regulatory acceptance or certification.</p>';
 const history='<details class="annex-details"><summary>Evidence history · '+r.history.length+' events</summary>'+(r.history.length?'<ol>'+r.history.map(h=>'<li><strong>'+esc(h.actor+' · '+actions[h.action])+'</strong><span>'+esc(evidence[h.evidence])+'</span><small>'+esc(states[h.state])+'</small></li>').join("")+'</ol>':'<p>No committed evidence yet.</p>')+'</details>';
 return '<div class="annex-layout"><aside class="annex-cases" aria-label="Choose a scheduled occurrence"><h2>Choose an occurrence</h2>'+chooser+'</aside><article class="annex-record"><p class="annex-kicker">'+esc(f.id+' · Due '+f.due)+'</p><h2 id="ec-heading" tabindex="-1">'+esc(status(r))+'</h2><p>'+esc(f.observation)+'</p><p>Accountable role: '+esc(f.owner)+'</p><p>Corrective action: <strong>'+(r.actionOpen?"Open · acceptance required":"None open")+'</strong></p><details class="annex-details"><summary>Evidence criterion</summary><p>'+esc(f.criterion)+'</p></details><section class="annex-decision" aria-labelledby="ec-stage">'+decision+'<p data-ec-error class="annex-error"'+(s.error?'':' hidden')+'>'+esc(s.error)+'</p></section>'+history+(p?"":button("restart","Restart this occurrence"))+'</article></div>';
}
function report(s){
 const q=s.session.report,m=q.metrics,stale=q.sourceRevision!==s.session.version;
 const metrics=[["Scheduled",m.total],["Complete",m.complete],["Remaining",m.remaining],["Overdue",m.overdue],["Due next 7 days",m.dueNext7],["Awaiting review",m.awaitingReview],["Open actions",m.openActions],["Completion",m.completionRate.toFixed(1)+"%"]];
 return '<section aria-labelledby="ec-heading"><h2 id="ec-heading" tabindex="-1">ENVIRONMENTAL CONTROL EVIDENCE</h2><p>Management snapshot · teaching date '+esc(q.asOf)+'</p><p data-ec-freshness>Snapshot revision '+q.sourceRevision+' · Operational revision '+s.session.version+' · '+(stale?"Stale — refresh to include confirmed changes":"Current")+'</p>'+button("refresh","Refresh management snapshot",' class="annex-primary"')+'<div class="ops-kpis">'+metrics.map(([k,v])=>'<div class="ops-kpi"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join("")+'</div><div class="ops-table-wrap" tabindex="0" role="region" aria-label="Snapshot occurrence detail"><table><caption>Snapshot occurrence detail</caption><thead><tr>'+["Occurrence","Due","Owner","State","Open action","Evidence events"].map(k=>'<th scope="col">'+k+'</th>').join("")+'</tr></thead><tbody>'+q.rows.map(r=>'<tr>'+[r.id+" · "+r.requirement,r.due,r.owner,states[r.state],r.actionOpen?"Yes":"No",r.evidenceCount].map(v=>'<td>'+esc(v)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div><p>Refresh copies confirmed operational state only; it does not execute work or certify compliance.</p></section>';
}
export function renderGuide(s){return s.view==="calendar"?calendar(s):s.view==="report"?report(s):execution(s)}
export function mountGuide(root,{win=window}={}){
 if(root.dataset.ecMounted==="true")throw Error("Already mounted");
 const doc=root.ownerDocument,nav=root.querySelector("[data-ec-nav]"),stage=root.querySelector("[data-ec-stage]"),live=root.querySelector("[data-ec-live]");
 const views=nav&&[...nav.querySelectorAll("[data-ec-view]")];
 if(!stage||!live||!views||views.length!==3||!nav.querySelector("#report"))throw Error("Environmental control markup incompatible; reload.");
 const hashView=()=>win.location.hash==="#report"?"report":win.location.hash==="#execution"?"execution":"calendar";
 const guide=createGuide(hashView());if(hashView()==="execution")guide.setView("execution");
 root.classList.add("annex-guide");let frame=0;
 function focus(selector,contextual=false){const node=root.querySelector(selector);if(!node)return;node.focus({preventScroll:true});(contextual?nav:node).scrollIntoView({block:contextual?"start":"nearest",behavior:"instant"})}
 function schedule(){if(frame)win.cancelAnimationFrame(frame);frame=win.requestAnimationFrame(()=>{frame=0;if(hashView()==="report"&&guide.snapshot().view==="report")focus("#report",true)})}
 function paint(selector){const s=guide.snapshot();for(const b of views){b.hidden=false;b.disabled=!!s.pending;b.textContent=({calendar:"Calendar",execution:"Task execution",report:"Management snapshot"})[b.dataset.ecView];b.setAttribute("aria-pressed",String(b.dataset.ecView===s.view))}stage.innerHTML=renderGuide(s);live.textContent=s.notice;if(selector)focus(selector,selector==="#report")}
 function route(view,history){if(history){const u=new URL(win.location.href);u.hash=view==="report"?"report":view==="execution"?"execution":"system";if(u.href!==win.location.href)win.history.pushState(null,"",u)}if(guide.snapshot().view!==view)guide.setView(view);paint(view==="report"?"#report":'[data-ec-view="'+view+'"]');if(view==="report")schedule()}
 function historyChanged(){const v=hashView();if(guide.snapshot().view!==v)route(v,false);else if(v==="report")schedule()}
 function change(e){const field=e.target.closest("[data-ec-evidence]");if(field&&root.contains(field))guide.field(field.value)}
 function click(e){const b=e.target.closest("button");if(!b||!root.contains(b)||b.disabled)return;
  if(b.hasAttribute("data-ec-view"))return route(b.dataset.ecView,true);
  if(b.hasAttribute("data-ec-case")){if(guide.select(b.dataset.ecCase)){const u=new URL(win.location.href);u.hash="execution";if(u.href!==win.location.href)win.history.pushState(null,"",u);paint("#ec-heading")}return}
  if(b.hasAttribute("data-ec-prepare")||b.hasAttribute("data-ec-restart")){const result=guide.begin(b.hasAttribute("data-ec-restart"));if(result.ok)paint("#ec-stage");else{const error=stage.querySelector("[data-ec-error]");error.hidden=false;error.textContent=guide.snapshot().error;live.textContent=guide.snapshot().error}return}
  if(b.hasAttribute("data-ec-cancel")){const restart=guide.snapshot().pending?.action==="restart";guide.cancel();paint(restart?"[data-ec-restart]":"[data-ec-prepare]");return}
  if(b.hasAttribute("data-ec-confirm")){guide.commit(guide.snapshot().pending);paint("#ec-stage");return}
  if(b.hasAttribute("data-ec-refresh")){guide.refresh();paint("[data-ec-refresh]")}
 }
 root.addEventListener("click",click);root.addEventListener("change",change);win.addEventListener("popstate",historyChanged);win.addEventListener("hashchange",historyChanged);
 paint(hashView()==="report"?"#report":null);if(hashView()==="report"){if(doc.readyState!=="complete")doc.addEventListener("DOMContentLoaded",schedule,{once:true});schedule()}root.dataset.ecMounted="true";
 return Object.freeze({getSnapshot:guide.snapshot,dispose(){if(frame)win.cancelAnimationFrame(frame);doc.removeEventListener("DOMContentLoaded",schedule);root.removeEventListener("click",click);root.removeEventListener("change",change);win.removeEventListener("popstate",historyChanged);win.removeEventListener("hashchange",historyChanged);root.removeAttribute("data-ec-mounted")}});
}
