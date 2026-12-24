// Presentation-only field scene. The existing guide owns every inspection and review command.
import * as model from './ladder-assurance.mjs?v=20261208.laq2';
export function mountSafetyWalk(root,host,missionCase){
 const doc=root.ownerDocument,section=host.previousElementSibling,asset=model.assets.find(a=>a.id===missionCase.id);
 // Older cached HTML has no static panel; preserve the native app until navigation refreshes.
 if(!section?.classList.contains('lq-field'))return {update(){},dispose(){}};
 const q=s=>section.querySelector(s),tag=q('[data-lq-field-tagpoint]'),report=q('[data-lq-field-reportpoint]'),select=q('[data-lq-field-select]'),reportButton=q('[data-lq-field-report]'),review=q('[data-lq-field-review]');
 let state=null,record=null,disposition=null;
 const nativeClick=sel=>{const n=root.querySelector(sel);if(n&&!n.disabled){n.click();return true}return false};
 const nativeFocus=sel=>{const n=root.querySelector(sel);if(n&&!n.disabled){n.focus({preventScroll:true});n.scrollIntoView({block:'center',behavior:'instant'});return true}return false};
 function choose(id,value){const n=root.querySelector('#'+id);if(n&&n.value!==value){n.value=value;n.dispatchEvent(new doc.defaultView.Event('change',{bubbles:true}))}}
 function goAsset(){if(state.view!=='execute')nativeClick('[data-lq-view=execute]');if(state.group!=='all'&&state.group!==asset.group)choose('lq-group','all');if(state.period!==missionCase.period)choose('lq-period',missionCase.period);if(state.id!==missionCase.id)choose('lq-asset',missionCase.id)}
 function match(){if(!state||state.pending)return;goAsset();if(state.eligible.includes('inspect')&&!state.draft.identity)nativeClick('[data-lq-qr]');else if(state.eligible.includes('review'))nativeFocus('[data-lq-decision]');else if(state.eligible.includes('inspect'))nativeFocus('[data-lq-answer]');else nativeFocus('#lq-heading')}
 function observe(){if(!state||state.pending)return;goAsset();const n=root.querySelector('.lq-mission-clue');if(n){n.open=true;nativeFocus('.lq-mission-clue summary')}}
 function showReview(){if(!state||state.pending)return;if(record?.status==='Inspected'&&record.evaluation.exception&&!record.review){goAsset();nativeFocus('[data-lq-decision]')}else{if(state.period!==missionCase.period)choose('lq-period',missionCase.period);if(state.group!=='all'&&state.group!==asset.group)choose('lq-group','all');nativeClick('#register')}}
 tag.addEventListener('click',match);select.addEventListener('click',match);report.addEventListener('click',observe);reportButton.addEventListener('click',observe);review.addEventListener('click',showReview);
 function update(s){state=s;record=model.recordFor(s.session,missionCase.id,missionCase.period);disposition=model.assetState(s.session,missionCase.id);
 const status=q('[data-lq-field-state]'),summary=q('[data-lq-field-summary]'),svgTag=q('[data-lq-field-tag]');status.textContent=disposition;section.dataset.disposition=disposition;
 if(disposition==='Held'||disposition==='Retired'){svgTag.removeAttribute('hidden');q('[data-lq-field-tag-label]').textContent=disposition.toUpperCase()}else svgTag.setAttribute('hidden','');
 const selected=s.id===missionCase.id&&s.period===missionCase.period,independent=record?.status==='Inspected'&&record.evaluation.exception&&!record.review;
 if(record?.review)summary.textContent='Independent '+(record.review.decision==='retire'?'retirement':'hold retention')+' recorded. No equipment clearance.';
 else if(independent)summary.textContent='Inspection recorded; independent disposition required.';
 else if(record?.status==='Not found')summary.textContent='Missing observation recorded; no inspection.';
 else if(record?.status==='Inspected')summary.textContent='Inspection recorded; no equipment clearance.';
 else if(selected&&s.draft.identity)summary.textContent='Asset identity matched; observations remain a draft.';
 else summary.textContent='Awaiting inspection record. No clearance is provided.';
 select.textContent=selected&&s.draft.identity?'Continue inspection':record?.status==='Inspected'?'Open selected record':'Match the fictional tag';review.textContent=independent?'Open independent disposition':'Open register and evidence';
 for(const n of [tag,report,select,reportButton,review])n.disabled=!!s.pending;
 tag.setAttribute('aria-label','01 '+select.textContent);report.setAttribute('aria-label','02 '+reportButton.textContent);
 }
 return {update,dispose(){section.querySelectorAll('button').forEach(b=>b.disabled=true);tag.removeEventListener('click',match);select.removeEventListener('click',match);report.removeEventListener('click',observe);reportButton.removeEventListener('click',observe);review.removeEventListener('click',showReview)}};
}
