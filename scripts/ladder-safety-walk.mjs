// Presentation-only field scene. The existing guide owns every inspection and review command.
import * as model from './ladder-assurance.mjs?v=20261208.laq2';
export function mountSafetyWalk(root,host,missionCase){
 const doc=root.ownerDocument,section=doc.createElement('section'),asset=model.assets.find(a=>a.id===missionCase.id);
 section.className='lq-field';section.setAttribute('aria-labelledby','lq-field-title');
 section.innerHTML=`<header class="lq-field-header"><div><p class="lq-field-eyebrow">Frontline experience / assurance</p><h2 id="lq-field-title">The safety walk.</h2><p>One asset. One reported exception. One accountable record.</p></div><span>Sample preparation studio</span></header>
 <div class="lq-field-grid"><div class="lq-field-picture">
 <div class="lq-field-photo"><img class="lq-field-image" src="art/safety-walk-scene.webp" alt="Representative portable step ladder in a review alcove; not a depiction of the reported condition." width="1050" height="700" decoding="async">
 <div class="lq-field-hotspots"><button type="button" class="lq-field-pin lq-tag-pin" data-lq-field-tagpoint aria-label="01 Match ladder tag">01</button><button type="button" class="lq-field-pin lq-report-pin" data-lq-field-reportpoint aria-label="02 Read reported observation">02</button></div></div><div class="lq-photo-record"><span><small>Asset record</small><strong>LAQ-FX-21</strong></span><span data-lq-field-tag hidden class="lq-photo-disposition"><small>Recorded disposition</small><strong data-lq-field-tag-label></strong></span><span class="lq-photo-observation">Reported observation in the record</span></div>
 </div><aside class="lq-field-rail" aria-label="Mission asset evidence">
 <div class="lq-field-record"><span class="lq-field-label">01 / Asset identification</span><strong>LAQ-FX-21</strong><small>Swatch review alcove · May 2027</small><button data-lq-field-select type="button">Match the fictional tag</button></div>
 <div class="lq-field-record"><span class="lq-field-label">02 / Source observation</span><strong>Frame defect reported</strong><small>Use the existing fictional observation card.</small><button type="button" data-lq-field-report>Read observation</button></div>
 <div class="lq-field-record lq-field-decision"><span class="lq-field-label">Confirmed asset disposition</span><strong data-lq-field-state>No recorded hold</strong><p data-lq-field-summary>Awaiting inspection record. No clearance is provided.</p><button type="button" data-lq-field-review>Review inventory of evidence</button></div></aside></div>
 <p class="lq-field-foot">Representative equipment image. Reported conditions and disposition come from the existing fictional record; not a physical ladder inspection method or equipment authorization.</p>`;
 host.before(section);const q=s=>section.querySelector(s),tag=q('[data-lq-field-tagpoint]'),report=q('[data-lq-field-reportpoint]'),select=q('[data-lq-field-select]'),reportButton=q('[data-lq-field-report]'),review=q('[data-lq-field-review]');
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
 return {update,dispose(){section.remove();tag.removeEventListener('click',match);select.removeEventListener('click',match);report.removeEventListener('click',observe);reportButton.removeEventListener('click',observe);review.removeEventListener('click',showReview)}};
}
