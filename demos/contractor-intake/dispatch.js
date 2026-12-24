import {visits,reports,labels,initialState,suggest,decide,summary} from './dispatch-model.mjs';
const get=id=>document.getElementById(id);
let state=initialState(), index=0, result=null;
const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el};
const comparison=(report,target,prior)=>{const table=node('table',undefined,'dispatch-matrix');const head=table.createTHead().insertRow();for(const title of ['Evidence','Incoming',prior?'Prior arrival':'Visit register']){const th=node('th',title);th.scope='col';head.append(th)}const body=table.createTBody();for(const [label,key] of factKeys){const row=body.insertRow();const th=node('th',label);th.scope='row';row.append(th);row.insertCell().textContent=report[key]||'Not supplied';row.insertCell().textContent=target?(target[!prior&&key==='visit'?'id':key]||'Not recorded'):'No candidate';}return table;};
const factKeys=[['Source reference','source'],['Visit reference','visit'],['Asset','asset'],['Service date','date'],['Service','service'],['Provider','provider']];
const names={link:'Linked',duplicate:'Exact repeat',review:'Held for review',create:'Draft created'};
function paint(){
 const s=summary(state);for(const k of ['pending','visits','drafts'])get(k).textContent=s[k];
 get('arrivals').replaceChildren(...reports.map((r,i)=>{const li=node('li');const ev=state.history[i];li.append(node('span',r.arrival,'dispatch-ref'),node('strong',r.source),node('small',ev?names[ev.action]:i===index?'Reviewing':'Waiting'));if(i===index)li.setAttribute('aria-current','step');if(ev)li.dataset.done='true';return li}));
 const r=reports[index], event=state.history[index], complete=index>=reports.length;
 get('report').replaceChildren();get('compare').replaceChildren();get('actions').replaceChildren();
 get('decision-label').hidden=complete;
 if(!complete){
  get('review-heading').textContent='Read report '+r.arrival;
  const doc=node('article',undefined,'dispatch-document');doc.append(node('p','SERVICE REPORT / '+r.source,'dispatch-doc-label'),node('p',r.note,'dispatch-note'));get('report').append(doc);
  const candidate=visits.find(v=>v.id===r.visit)||visits.find(v=>v.date===r.date&&v.service===r.service);
  const prior=state.history.slice(0,index).find(e=>e.report.source===r.source);
  get('compare').append(node('h3',prior?'Prior arrival '+prior.report.arrival:candidate?'Candidate visit '+candidate.id:'No matching visit found'),node('p',prior?'Compare the immutable source reference and report fields.':candidate?'Compare the existing visit against the report.':'Verify the supplied identity before creating a draft.'));
  get('compare').append(comparison(r,prior?prior.report:candidate,!!prior));
  if(prior)get('compare').append(node('p','Prior report note: '+prior.report.note));
  for(const [key,label] of Object.entries(labels)){const b=node('button',label,'dispatch-action');b.type='button';b.dataset.action=key;b.disabled=!!event;b.addEventListener('click',()=>{const d=decide(state,key);result=d.message;if(d.ok)state=d.state;paint();if(d.ok){if(index<reports.length-1)get('next').focus();else get('reset').focus()}else get('actions').querySelector('[data-action="'+key+'"]').focus()});get('actions').append(b)};
  get('next').hidden=!event||index>=reports.length-1;
 }else{get('review-heading').textContent='All four arrivals reviewed';get('next').hidden=true;get('report').append(node('p','The visit has been reconciled without losing the incoming evidence.'));}
 get('notification').textContent=result||'Choose a disposition based on the evidence.';
 const reg=get('register');reg.replaceChildren(...visits.map(v=>{const a=node('article',undefined,'dispatch-register-record');a.append(node('span',v.id,'dispatch-ref'),node('strong',v.service),node('p',v.asset+' / '+v.date),node('small','Existing visit · retained'));return a}),...state.drafts.map(v=>{const a=node('article',undefined,'dispatch-register-record draft');a.append(node('span',v.id,'dispatch-ref'),node('strong',v.service),node('p',v.asset+' / '+v.date),node('small',v.status));return a}));
 get('history').replaceChildren(...state.history.map(e=>{const li=node('li');li.append(node('strong',e.report.arrival+' · '+names[e.action]),node('span',e.report.source+' → '+(e.target||'unlinked')),node('small',e.reason));return li}));
 if(!state.history.length)get('history').append(node('li','No dispositions recorded yet.'));
 const done=s.pending===0;get('debrief').hidden=!done;get('reset').hidden=!done;
 get('debrief').replaceChildren(node('h3','Shift debrief'),node('p',s.linked+' linked · '+s.duplicates+' exact repeat · '+s.held+' held · '+s.drafts+' new draft'),node('p','The original visit remains one record. Four arrivals are retained in history. The held report needs more evidence; the draft needs coordinator review.'));
}
get('next').addEventListener('click',()=>{if(state.history[index])index++;result=null;paint();get('review-heading').focus();});
get('reset').addEventListener('click',()=>{state=initialState();index=0;result=null;paint();get('review-heading').focus();});
paint();get('dispatch').hidden=false;

