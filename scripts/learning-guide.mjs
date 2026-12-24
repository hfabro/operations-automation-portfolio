// Independent bilingual awareness guide. Model owns all committed evidence and reporting.
import * as model from "./learning-assurance.mjs?v=20261208.la1";
const validTopic=id=>model.topics.some(t=>t.id===id),validLanguage=l=>l==="en"||l==="es";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const copy={
 en:{open:"Open reading",quiz:"Five-question assessment",ack:"I reviewed this reading and completed the assessment.",prepare:"Review completion",confirm:"Confirm completion",cancel:"Cancel",restart:"Restart this lesson",confirmRestart:"Confirm restart",confirmation:"Review proposed completion",restartTitle:"Review lesson restart",restartText:"Reset only your fictional seat for this lesson, including both language drafts. The other lesson and saved report remain unchanged.",noWrite:"Nothing is recorded until confirmed.",receipt:"Completion recorded",boundary:"Completion records participation and a score, not competence, certification or equipment authorization.",score:"Score",attempts:"Confirmed attempts",language:"Recorded language",reading:"Illustrative reading",answers:"Answer all five questions and acknowledge the reading.",required:"Read the selected language material first.",missing:"Answer all five questions.",missingAck:"Acknowledge the material before continuing.",blocked:"This action is not available.",cancelled:"Confirmation cancelled. Your draft is retained.",saved:"Completion recorded. Refresh the administration snapshot to include this record.",restarted:"This lesson restarted. Other records and the saved snapshot were retained.",stale:"No change recorded. Prepare a fresh confirmation.",review:"Review your responses",correct:"Correct response",your:"Your response"},
 es:{open:"Abrir lectura",quiz:"Evaluación de cinco preguntas",ack:"Revisé esta lectura y completé la evaluación.",prepare:"Revisar finalización",confirm:"Confirmar finalización",cancel:"Cancelar",restart:"Reiniciar esta lección",confirmRestart:"Confirmar reinicio",confirmation:"Revisar la finalización propuesta",restartTitle:"Revisar el reinicio de la lección",restartText:"Restablezca solo su registro ficticio de esta lección, incluidos los borradores de ambos idiomas. La otra lección y el informe guardado no cambian.",noWrite:"No se registra nada hasta confirmar.",receipt:"Finalización registrada",boundary:"La finalización registra participación y una puntuación, no competencia, certificación ni autorización de equipos.",score:"Puntuación",attempts:"Intentos confirmados",language:"Idioma registrado",reading:"Lectura ilustrativa",answers:"Responda las cinco preguntas y confirme que revisó la lectura.",required:"Primero lea el material en el idioma seleccionado.",missing:"Responda las cinco preguntas.",missingAck:"Confirme que revisó el material antes de continuar.",blocked:"Esta acción no está disponible.",cancelled:"Confirmación cancelada. Se conserva su borrador.",saved:"Finalización registrada. Actualice el informe administrativo para incluir este registro.",restarted:"Lección reiniciada. Se conservaron los demás registros y el informe guardado.",stale:"No se registró ningún cambio. Prepare una nueva confirmación.",review:"Revise sus respuestas",correct:"Respuesta correcta",your:"Su respuesta"}
};
const initialDraft=()=>({answers:Array(5).fill(null),acknowledged:false});
const errors={"reading-required":"required","five-answers-required":"missing","acknowledgment-required":"missingAck","invalid-preview":"stale","stale-preview":"stale"};
export function createGuide(initialView="materials"){
 let session=model.createSession(),view=initialView==="admin"?"admin":"materials",id=model.topics[0].id,language="en",reportId=model.topics[0].id,cohort="all",notice="",error="";
 const drafts=new Map(),key=(topic=id,lang=language)=>topic+":"+lang;
 function draft(){return drafts.get(key())||initialDraft()}
 function snapshot(){const record=model.recordFor(session,id);return Object.freeze({session,view,id,language,reportId,cohort,notice,error,topic:model.topics.find(t=>t.id===id),record,opened:session.opened[id]?.[language]===true,draft:Object.freeze({...draft(),answers:Object.freeze([...draft().answers])}),pending:session.pending})}
 function clear(){notice="";error=""}
 function fail(code){notice="";error=copy[language][errors[code]||"blocked"];return {ok:false,code}}
 function selectTopic(next){if(session.pending||view!=="materials"||!validTopic(next))return false;id=next;const r=model.recordFor(session,id);if(r.complete)language=r.language;clear();return true}
 function selectLanguage(next){if(session.pending||view!=="materials"||model.recordFor(session,id).complete||!validLanguage(next))return false;language=next;clear();return true}
 function setView(next){if(!["materials","admin"].includes(next))return false;if(next!==view){if(session.pending)session=model.cancel(session);view=next;clear()}return true}
 function answer(i,v){if(session.pending||view!=="materials"||model.recordFor(session,id).complete||session.opened[id]?.[language]!==true||!Number.isInteger(i)||i<0||i>=5||!Number.isInteger(v)||v<0||v>=3)return false;const d=draft(),answers=[...d.answers];answers[i]=v;drafts.set(key(),{...d,answers});error="";return true}
 function acknowledge(v){if(session.pending||view!=="materials"||model.recordFor(session,id).complete||session.opened[id]?.[language]!==true||typeof v!=="boolean")return false;drafts.set(key(),{...draft(),acknowledged:v});error="";return true}
 function open(){if(view!=="materials")return fail("invalid-view");const result=model.openMaterial(session,id,language);if(!result.ok)return fail(result.code);session=result.session;clear();return {ok:true}}
 function begin(restart=false){if(view!=="materials")return fail("invalid-view");const d=draft(),result=restart?model.prepareRestart(session,id):model.prepare(session,{id,language,answers:d.answers,acknowledged:d.acknowledged});if(!result.ok)return fail(result.code);session=result.session;clear();return {ok:true,preview:result.preview}}
 function cancel(){if(!session.pending)return false;session=model.cancel(session);clear();notice=copy[language].cancelled;return true}
 function commit(token){if(!session.pending||token!==session.pending||token.id!==id)return fail("invalid-preview");const result=model.confirm(session,token);if(!result.ok)return fail(result.code);session=result.session;clear();if(token.action==="restart"){for(const l of ["en","es"])drafts.delete(key(id,l));notice=copy[language].restarted}else{notice=copy[language].saved}return {ok:true}}
 function reportTopic(next){if(session.pending||view!=="admin"||!validTopic(next))return false;reportId=next;clear();return true}
 function reportCohort(next){if(session.pending||view!=="admin"||!(next==="all"||model.cohorts.some(c=>c.id===next)))return false;cohort=next;clear();return true}
 function refresh(){if(session.pending||view!=="admin")return false;session=model.refresh(session);clear();notice="Administration snapshot refreshed.";return true}
 return Object.freeze({snapshot,selectTopic,selectLanguage,setView,answer,acknowledge,open,begin,cancel,commit,reportTopic,reportCohort,refresh});
}
const btn=(action,label,extra="")=>'<button type="button" data-la-'+action+extra+'>'+esc(label)+'</button>';
const option=(value,label,selected)=>'<option value="'+esc(value)+'"'+(selected?' selected':'')+'>'+esc(label)+'</option>';
const select=(id,label,choices,selected,disabled=false)=>'<label class="annex-field" for="'+id+'">'+esc(label)+'<select id="'+id+'"'+(disabled?' disabled':'')+'>'+choices.map(([v,l])=>option(v,l,v===selected)).join("")+'</select></label>';
function materials(s){
 const t=s.topic,r=s.record,p=s.pending,l=s.language,c=copy[l],langLabel=l==="es"?"Español":"English";
 const chooser=select("la-topic","Lesson / Lección",model.topics.map(x=>[x.id,x.title[l]]),s.id,!!p)+select("la-language","Language / Idioma",[["en","English"],["es","Español"]],l,!!p||r.complete);
 let content;
 const receipt=r.complete?'<section aria-labelledby="la-stage"><h3 id="la-stage" tabindex="-1">'+esc(c.receipt)+'</h3><p>'+esc(c.score)+': <strong>'+r.score+'%</strong> · '+esc(c.attempts)+': '+r.attempts+' · '+esc(c.language)+': '+esc(langLabel)+'</p><p>'+esc(c.boundary)+'</p><details class="annex-details"><summary>'+esc(c.review)+'</summary><ol>'+t.questions.map((q,i)=>'<li><strong>'+esc(q.text[l])+'</strong><span>'+esc(c.your)+': '+esc(q.choices[l][r.answers[i]])+'</span><span>'+esc(c.correct)+': '+esc(q.choices[l][q.correct])+'</span></li>').join("")+'</ol></details></section>':"";
 if(p){content='<section class="annex-decision" aria-labelledby="la-stage"><h3 id="la-stage" tabindex="-1">'+esc(p.action==="restart"?c.restartTitle:c.confirmation)+'</h3><p>'+esc(p.action==="restart"?c.restartText:t.title[l]+' · '+langLabel+' · 5/5')+'</p>'+ (p.action==="complete"?'<p>'+esc(c.boundary)+'</p><ol>'+t.questions.map((q,i)=>'<li>'+esc(q.text[l])+' — '+esc(q.choices[l][p.answers[i]])+'</li>').join("")+'</ol>':"")+'<p>'+esc(c.noWrite)+'</p><div class="annex-actions">'+btn("confirm",p.action==="restart"?c.confirmRestart:c.confirm,' class="annex-primary"')+btn("cancel",c.cancel)+'</div></section>'}
 else if(r.complete)content=receipt;
 else if(!s.opened)content='<section class="annex-decision" aria-labelledby="la-stage"><h3 id="la-stage" tabindex="-1">'+esc(c.reading)+'</h3><p>'+esc(c.required)+'</p>'+btn("open",c.open,' class="annex-primary"')+'</section>';
 else content='<section class="annex-decision" aria-labelledby="la-stage"><h3 id="la-stage" tabindex="-1">'+esc(c.reading)+'</h3><p>'+esc(t.reading[l])+'</p></section><section aria-labelledby="la-quiz"><h3 id="la-quiz">'+esc(c.quiz)+'</h3><p>'+esc(c.answers)+'</p>'+t.questions.map((q,i)=>'<fieldset data-la-question="'+i+'"><legend>'+String(i+1)+'. '+esc(q.text[l])+'</legend>'+q.choices[l].map((v,j)=>'<label class="annex-check"><input type="radio" name="la-q'+i+'" data-la-answer="'+i+'" value="'+j+'"'+(s.draft.answers[i]===j?' checked':'')+'> '+esc(v)+'</label>').join("")+'</fieldset>').join("")+'<label class="annex-check"><input type="checkbox" data-la-ack'+(s.draft.acknowledged?' checked':'')+'> '+esc(c.ack)+'</label>'+btn("prepare",c.prepare,' class="annex-primary"')+'</section>';
 return '<section aria-labelledby="la-heading"><h2 id="la-heading" tabindex="-1">Materials &amp; quiz / Materiales y evaluación</h2><p>Fictional seat LA-SEAT-A · '+esc(model.period)+'</p>'+chooser+'<article lang="'+l+'"><h3>'+esc(t.title[l])+'</h3>'+content+'<p class="annex-error" data-la-error'+(s.error?'':' hidden')+'>'+esc(s.error)+'</p>'+(!p?btn("restart",c.restart):"")+'</article></section>';
}
function admin(s){
 const q=s.session.report,m=model.metrics(q,s.reportId,s.cohort),stale=q.sourceRevision!==s.session.version,cohorts=Object.fromEntries(model.cohorts.map(c=>[c.id,c.label]));
 const metrics=[["Assigned seats",m.total],["Completed",m.completed],["Outstanding",m.remaining],["Completion rate",m.completionRate===null?"—":m.completionRate.toFixed(1)+"%"],["Cohorts started",m.startedCohorts],["Cohorts complete",m.completedCohorts],["Average score",m.average===null?"—":m.average.toFixed(1)+"%"]];
 return '<section aria-labelledby="la-heading"><h2 id="la-heading" tabindex="-1">LEARNING COMPLETION</h2><p>Fictional administration snapshot · '+esc(q.period)+'</p>'+select("la-report-topic","Lesson",model.topics.map(t=>[t.id,t.title.en]),s.reportId)+select("la-cohort","Practice cohort",[["all","All practice cohorts"],...model.cohorts.map(c=>[c.id,c.label])],s.cohort)+'<p data-la-freshness>Snapshot revision '+q.sourceRevision+' · Operational revision '+s.session.version+' · '+(stale?"Stale — refresh to include confirmed changes":"Current")+'</p>'+btn("refresh","Refresh report snapshot",' class="annex-primary"')+'<div class="ops-kpis">'+metrics.map(([label,v])=>'<div class="ops-kpi"><span>'+esc(label)+'</span><strong>'+esc(v)+'</strong></div>').join("")+'</div><p>A cohort is complete only when every assigned seat in the selected lesson is complete. Missing scores are excluded from the average; a recorded zero is included. Completion is not certification.</p><div class="ops-table-wrap" tabindex="0" role="region" aria-label="Learning evidence detail"><table><caption>Learning evidence detail</caption><thead><tr>'+["Fictional seat","Practice cohort","State","Score","Attempts","Language"].map(x=>'<th scope="col">'+x+'</th>').join("")+'</tr></thead><tbody>'+m.rows.map(r=>'<tr>'+[r.seatId,cohorts[r.cohort],r.complete?"Complete":"Required",r.score===null?"—":r.score+"%",r.attempts,r.language==="es"?"Español":r.language==="en"?"English":"—"].map(v=>'<td>'+esc(v)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div></section>';
}
export function renderGuide(s){return s.view==="admin"?admin(s):materials(s)}
export function mountGuide(root,{win=window}={}){
 if(root.dataset.laMounted==="true")throw Error("Already mounted");
 const doc=root.ownerDocument,nav=root.querySelector("[data-la-nav]"),stage=root.querySelector("[data-la-stage]"),live=root.querySelector("[data-la-live]"),views=nav&&[...nav.querySelectorAll("[data-la-view]")];
 if(!stage||!live||!views||views.length!==2||!nav.querySelector("#admin"))throw Error("Learning guide markup incompatible; reload.");
 const brief=root.querySelector("[data-la-briefing]"),launch=root.querySelector("[data-la-launch]"),group=root.querySelector("[data-la-group]"),groupReading=root.querySelector("[data-la-group-reading]"),groupTopic=root.querySelector("#la-brief-topic"),back=root.querySelector("[data-la-brief-back]");
 const hashTarget=()=>win.location.hash==="#admin"?"admin":win.location.hash==="#system"?"materials":!brief?"materials":win.location.hash==="#crew"?"crew":win.location.hash==="#briefing"||!win.location.hash?"briefing":"materials";
 const hashView=()=>hashTarget()==="admin"?"admin":"materials",guide=createGuide(hashView());root.classList.add("annex-guide");let frame=0,presentation=hashTarget();
 function focus(selector,contextual=false){const node=root.querySelector(selector);if(!node)return;node.focus({preventScroll:true});(contextual?nav:node).scrollIntoView({block:contextual?"start":"nearest",behavior:"instant"})}
 function schedule(){if(frame)win.cancelAnimationFrame(frame);frame=win.requestAnimationFrame(()=>{frame=0;if(hashView()==="admin"&&guide.snapshot().view==="admin")focus("#admin",true)})}
 function paint(selector){
  const s=guide.snapshot(),showBrief=!!brief&&(presentation==="briefing"||presentation==="crew");
  for(const b of views){b.hidden=false;b.disabled=!!s.pending;b.textContent=b.dataset.laView==="admin"?"Completion administration":"Materials & quiz";b.setAttribute("aria-pressed",String(!showBrief&&b.dataset.laView===s.view))}
  if(brief){brief.hidden=!showBrief;launch.hidden=presentation!=="briefing";group.hidden=presentation!=="crew";back.hidden=showBrief||s.view!=="materials";back.disabled=!!s.pending;
   if(presentation==="crew"){
    groupTopic.innerHTML=model.topics.map(t=>option(t.id,t.title.en,s.id===t.id)).join("");
    groupReading.innerHTML=["en","es"].map(l=>'<article lang="'+l+'"><p class="la-brief-kicker">'+(l==="en"?"ENGLISH":"ESPAÑOL")+'</p><h3>'+esc(s.topic.title[l])+'</h3><p>'+esc(s.topic.reading[l])+'</p></article>').join("");
   }else{groupTopic.replaceChildren();groupReading.replaceChildren()}
  }
  stage.hidden=showBrief;stage.innerHTML=showBrief?"":renderGuide(s);live.lang=s.view==="admin"?"en":s.language;live.textContent=showBrief?"":s.notice;if(selector)focus(selector,selector==="#admin");
 }
 function route(target,history){
  if(history){const u=new URL(win.location.href);u.hash=({admin:"admin",materials:"system",briefing:"briefing",crew:"crew"})[target];if(u.href!==win.location.href)win.history.pushState(null,"",u)}
  if((target==="briefing"||target==="crew")&&guide.snapshot().pending)guide.cancel();
  presentation=target;guide.setView(target==="admin"?"admin":"materials");paint(target==="admin"?"#admin":target==="crew"?"#la-group-heading":target==="briefing"?"#la-brief-title":'[data-la-view="materials"]');if(target==="admin")schedule();
 }
 function historyChanged(){const v=hashTarget();if(presentation!==v||guide.snapshot().view!==hashView())route(v,false);else if(v==="admin")schedule()}
 function change(e){const x=e.target;if(!root.contains(x))return;
  if(x.id==="la-brief-topic"){if(presentation==="crew"&&guide.selectTopic(x.value))paint("#la-brief-topic");return}
  if(x.id==="la-topic"){if(guide.selectTopic(x.value))paint("#la-topic");return}
  if(x.id==="la-language"){if(guide.selectLanguage(x.value))paint("#la-language");return}
  if(x.id==="la-report-topic"){if(guide.reportTopic(x.value))paint("#la-report-topic");return}
  if(x.id==="la-cohort"){if(guide.reportCohort(x.value))paint("#la-cohort");return}
  if(x.hasAttribute("data-la-answer"))guide.answer(Number(x.dataset.laAnswer),Number(x.value));
  else if(x.hasAttribute("data-la-ack"))guide.acknowledge(x.checked);
  else return;
  const error=stage.querySelector("[data-la-error]");if(error){error.hidden=true;error.textContent=""}live.textContent="";
 }
 function notify(result){const s=guide.snapshot(),error=stage.querySelector("[data-la-error]");if(error){error.hidden=false;error.textContent=s.error}live.textContent=s.error;
  if(result.code==="five-answers-required"){const i=s.draft.answers.findIndex(v=>v===null);if(i>=0)focus('[data-la-answer="'+i+'"]')}
  if(result.code==="acknowledgment-required")focus("[data-la-ack]");
 }
 function click(e){const b=e.target.closest("button");if(!b||!root.contains(b)||b.disabled)return;
  if(b.hasAttribute("data-la-brief-action")){
   const target=b.dataset.laBriefAction;if(target==="individual"){route("materials",true);focus("#la-stage");return}if(target==="crew"||target==="briefing")return route(target,true);
  }
  if(b.hasAttribute("data-la-view"))return route(b.dataset.laView,true);
  if(b.hasAttribute("data-la-open")){const r=guide.open();if(r.ok)paint("#la-stage");else notify(r);return}
  if(b.hasAttribute("data-la-prepare")||b.hasAttribute("data-la-restart")){const r=guide.begin(b.hasAttribute("data-la-restart"));if(r.ok)paint("#la-stage");else notify(r);return}
  if(b.hasAttribute("data-la-cancel")){const restart=guide.snapshot().pending?.action==="restart";guide.cancel();paint(restart?"[data-la-restart]":"[data-la-prepare]");return}
  if(b.hasAttribute("data-la-confirm")){const r=guide.commit(guide.snapshot().pending);if(r.ok)paint("#la-stage");else notify(r);return}
  if(b.hasAttribute("data-la-refresh")){guide.refresh();paint("[data-la-refresh]")}
 }
 root.addEventListener("click",click);root.addEventListener("change",change);win.addEventListener("popstate",historyChanged);win.addEventListener("hashchange",historyChanged);
 paint(hashView()==="admin"?"#admin":null);if(hashView()==="admin"){if(doc.readyState!=="complete")doc.addEventListener("DOMContentLoaded",schedule,{once:true});schedule()}root.dataset.laMounted="true";
 return Object.freeze({getSnapshot:guide.snapshot,dispose(){if(frame)win.cancelAnimationFrame(frame);doc.removeEventListener("DOMContentLoaded",schedule);root.removeEventListener("click",click);root.removeEventListener("change",change);win.removeEventListener("popstate",historyChanged);win.removeEventListener("hashchange",historyChanged);root.removeAttribute("data-la-mounted")}});
}
