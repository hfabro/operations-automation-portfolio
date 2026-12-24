import {initialState,status,progress,options,actions,apply} from './condition-model.mjs';
const get=id=>document.getElementById(id), node=(tag,t,cls)=>{const el=document.createElement(tag);if(t!==undefined)el.textContent=t;if(cls)el.className=cls;return el};
const stages=['Observed','Classified','Assigned','Responded','Reviewing','Verified','Closed','Learned'];
const prompts={
 observed:['Classify the observation','Determine what type of condition the reported revision discrepancy represents.'],
 classified:['Assign accountability','A controlled response needs a named owner and a separate verifier.'],
 assigned:['Record the response','The sample owner reports that both stations now display revision 04. Record the response, without claiming independent verification.'],
 response:['Verify the response','The owner’s statement is evidence of response, not independent confirmation. Review the first check or advance to the review deadline.'],
 incomplete:['Resolve missing evidence','Station A is independently checked. Station B is still missing evidence. Review the complete sample check or advance to the deadline.'],
 overdue:['Escalate the overdue review','The verification deadline has passed without complete evidence. Escalation preserves the open condition.'],
 escalated:['Review independent evidence','The fictional independent reviewer now submits evidence from both stations. Review it to establish verification.'],
 verified:['Decide whether to close','Both stations have independent revision evidence. Record closure; do not conflate it with the prevention lesson.'],
 closed:['Capture the lesson','Record a prevention lesson after closure, preserving the original evidence.'],
 learned:['Exercise complete','The response, independent verification, closure and prevention lesson remain inspectable.']
};
let state=initialState(),feedback='';
function render(){
 get('current-status').textContent=status(state);get('owner').textContent=state.owner||'Unassigned';get('verification-count').textContent=state.independent.length+' / 2';
 get('progress').replaceChildren(...stages.map((label,i)=>{const li=node('li',label);if(i+1<progress(state))li.dataset.done='true';if(i+1===progress(state))li.setAttribute('aria-current','step');return li}));
 for(const station of document.querySelectorAll('[data-station]')){const id=station.dataset.station,verified=state.independent.includes(id);station.querySelector('[data-revision-label]').textContent=verified?'Verified revision':'Reported revision';station.querySelector('[data-revision]').textContent=state.response||id==='A'?'04':'03';station.querySelector('[data-check]').textContent=verified?'Independently verified':state.response?'Owner response only':id==='A'?'Not independently checked':'Discrepancy reported';station.querySelector('[data-detail]').textContent=verified?'Reviewer confirmed revision 04.':state.response?'Revision 04 reported; verification not complete.':id==='A'?'Current revision reported.':'Revision 03 is obsolete in this exercise.';station.dataset.state=verified?'verified':state.response?'pending':id==='B'?'exception':'pending';}
 const [title,context]=prompts[state.phase];get('decision-title').textContent=title;get('decision-context').textContent=context;
 get('action-buttons').replaceChildren(...options(state).map(action=>{const b=node('button',actions[action],'condition-action');b.type='button';b.dataset.action=action;b.addEventListener('click',()=>{const d=apply(state,action);feedback=d.message;state=d.state;render();if(d.ok)get('decision-title').focus();else get('action-buttons').querySelector('[data-action="'+action+'"]').focus()});return b}));
 get('condition-feedback').textContent=feedback||'Select the next action.';
 get('history').replaceChildren(...state.history.map((e,i)=>{const li=node('li');li.append(node('span',String(i+1).padStart(2,'0'),'condition-seq'),node('strong',e.action),node('span',e.actor,'condition-actor'),node('p',e.evidence));return li}));get('event-count').textContent=state.history.length+' events retained';
 const done=state.phase==='learned';get('debrief').hidden=!done;get('reset').hidden=!done;get('debrief').replaceChildren(node('h3','Debrief'),node('p','1 observation · 1 accountable owner · 2 independent checks · '+(state.escalated?'1 escalation':'No escalation')+' · 1 verified closure · 1 prevention lesson.'));
}
get('reset').addEventListener('click',()=>{state=initialState();feedback='';render();get('decision-title').focus()});render();get('condition').hidden=false;
