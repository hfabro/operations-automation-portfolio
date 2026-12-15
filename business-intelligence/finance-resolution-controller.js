export function mountFinance(root,{native,storage,batch,confirmChange,entrySearch='',openRequest}){
 if(!root||!native||!storage||typeof openRequest!=='function'||typeof confirmChange!=='function')throw Error('Finance mount dependencies required.');
 const doc=root.ownerDocument;let active=true,pinned=null,handedOff=false;
 const maintenanceKey='portfolio-phase2-machines-v1',workKey='portfolio-phase2-work-v1';
 const capture=()=>Object.fromEntries([key,maintenanceKey,workKey].map(k=>[k,storage.getItem(k)]));
 const fresh=expected=>{if(!active||handedOff)throw Error('Finance review revoked.');if(batch){if(!expected)throw Error('Capture a source first.');batch(expected,{});}};
 const replacementSafe=expected=>{if(expected[maintenanceKey]!==null&&native.Machines.restore(expected[maintenanceKey]).revision>0||expected[workKey]!==null&&native.WorkExecution.restore(expected[workKey]).revision>0)throw Error('Linked maintenance or work evidence prevents purchasing-only replacement.');};
 const F=native.FinanceResolution,J=native.Journey,P=native.PolicyReview,$=id=>root.querySelector('#'+id),key='portfolio-phase2-connected-v1';
 const node=(tag,text)=>{const item=doc.createElement(tag);if(text!==undefined)item.textContent=text;return item;},money=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
 const profiles={fac:[{costCenter:'FAC-100',basisPoints:10000}],split:[{costCenter:'FAC-100',basisPoints:7000},{costCenter:'PROD-200',basisPoints:3000}],eng:[{costCenter:'ENG-300',basisPoints:10000}]};
 let state=null,on='2026-11-18',createdDraft=null,epoch=0,sourceChoice=null,pending=null;
 const message=text=>{$('resolution-status').textContent=text;},actor=()=>({role:$('resolution-role').value,personId:$('resolution-person').value});
 function list(entries){const dl=node('dl');for(const [label,value]of entries)dl.append(node('dt',label),node('dd',String(value)));return dl;}
 function invalidateConfirmation(){pending=null;$('resolution-replace').hidden=true;}
 function gates(){
  if(!state)return;const inspection=F.inspect(state,on),proposal=inspection.proposals[0],pendingProposal=proposal?.status==='Pending',independent=pendingProposal&&proposal.proposedBy.personId!==actor().personId;
  $('resolution-propose').disabled=actor().role!=='Finance analyst'||!!proposal;
  for(const id of ['resolution-account','resolution-allocation','resolution-from','resolution-to','resolution-reason'])$(id).disabled=!!proposal;
  const canDecide=pendingProposal&&independent&&actor().role==='Finance approver';$('resolution-approve').disabled=$('resolution-reject').disabled=!canDecide;
  $('resolution-review-gate').textContent=!pendingProposal?'No pending proposal requires a decision.':!independent?'The proposer cannot decide their own proposal. Choose the independent person.':actor().role!=='Finance approver'?'Switch to Finance approver to record the independent decision.':'Independent Finance decision available. Inspect account, distribution and dates first.';
  const datePending=$('resolution-on').value!==on,ready=!datePending&&inspection.evaluation.result.status==='ready'&&inspection.evaluation.appliedProposalIds.length===1;
  $('resolution-create').disabled=!ready||actor().role!=='Requester'||!!createdDraft;
  $('resolution-draft-gate').textContent=createdDraft?'A reviewed draft exists in this workbench copy. Inspect it here or use the guarded purchasing handoff.':!ready?'An effective independently approved rule must resolve this request before a draft can be created.':actor().role!=='Requester'?'Switch to Requester for the explicit recheck and creation of a new purchasing draft.':'Ready for explicit creation of a coded draft; no PO will be created.';
  for(const id of ['resolution-new-id','resolution-on','resolution-check'])$(id).disabled=!!createdDraft;
  $('resolution-open').disabled=!createdDraft||actor().role!=='Requester';
 }
 function render(){
  invalidateConfirmation();$('resolution-content').hidden=!state;if(!state)return;const inspection=F.inspect(state,on),original=inspection.original,result=inspection.evaluation.result,proposal=inspection.proposals[0];
  $('resolution-original').replaceChildren(list([['Captured request',original.id],['Item / work purpose',original.input.itemId+' / '+original.input.purposeId],['Quantity',original.input.quantity],['Original decision',original.status+' · '+original.result.code],['Original policy / owner',original.result.masterVersion+' / '+original.result.owner],['Source',state.source.choice+' · purchasing revision '+inspection.sourceRevision]]));
  if(!proposal)$('resolution-proposal').replaceChildren(node('p','No Finance proposal has been submitted. The original request remains held.'));
  else{
   $('resolution-account').value=proposal.rule.account;$('resolution-from').value=proposal.rule.effectiveFrom;$('resolution-to').value=proposal.rule.effectiveToExclusive;$('resolution-reason').value=proposal.reason;
   const shape=proposal.rule.allocations.map(({costCenter,basisPoints})=>({costCenter,basisPoints})),profile=Object.keys(profiles).find(name=>JSON.stringify(profiles[name])===JSON.stringify(shape));
   if(!profile&&!$('resolution-allocation').querySelector('option[value="retained"]'))$('resolution-allocation').add(new Option('Retained distribution · inspect decision below','retained'));$('resolution-allocation').value=profile||'retained';
   $('resolution-proposal').replaceChildren(list([['Proposal / status',proposal.id+' / '+proposal.status],['Target',proposal.rule.itemId+' / '+proposal.rule.purposeId],['Account',proposal.rule.account],['Distribution',proposal.rule.allocations.map(row=>row.costCenter+' '+row.basisPoints/100+'%').join('; ')],['Effective interval',proposal.rule.effectiveFrom+' inclusive → '+proposal.rule.effectiveToExclusive+' exclusive'],['Proposer',proposal.proposedBy.personId+' / '+proposal.proposedBy.role],['Independent decision',proposal.review?proposal.review.actor.personId+' / '+proposal.review.actor.role+' · '+proposal.review.businessDate+' · '+proposal.review.reason:'Not decided']]));
  }
  const title=node('p',result.status==='ready'?'Ready · dated coding check':'Held · '+result.code);title.className='resolution-decision';const content=[title,node('p','Evaluation date: '+on+'. Original captured decision remains unchanged.')];
  if(result.status==='ready')content.push(list([['Account',result.coding.account],['Cost distribution',result.coding.allocations.map(row=>row.costCenter+' '+row.basisPoints/100+'%').join('; ')],['Catalog supplier / quantity',result.coding.supplier+' / '+result.coding.quantity],['Net request value',money(result.coding.netCents)],['Captured reviewed policy',result.masterVersion+' / '+result.ruleId+' v'+result.ruleVersion]]));else content.push(node('p',result.reason));
  $('resolution-result').replaceChildren(...content);$('resolution-journal').textContent=P.serialize(state.finance);
  $('resolution-draft').hidden=!createdDraft;if(createdDraft){const request=createdDraft.requests.at(-1);$('resolution-draft').replaceChildren(list([['New request',request.id+' · '+request.status],['Retained original hold',request.policySource.sourceRequestId],['Captured Finance rule',request.result.ruleId+' v'+request.result.ruleVersion],['Policy evaluation date',request.result.evaluatedOn],['PO',request.poLineId||'None; Purchasing approval remains separate']]));}else $('resolution-draft').replaceChildren();gates();
 }
 async function openSource(choice,requestId,expectedHash){
  const generation=++epoch;if(!active||handedOff)return;
  try{
   if(!['current','example'].includes(choice))throw Error('Choose an explicit guided or saved-current source.');
   const expected=batch?capture():null;const raw=choice==='current'?(expected?expected[key]:storage.getItem(key)):J.serialize(native.ManagementScenarios.example().purchasing);if(raw===null)throw Error('No saved purchasing journal exists. Choose the guided example explicitly.');
   const purchasing=J.restore(raw),eligible=purchasing.requests.filter(request=>request.status==='Held'&&request.result.code==='NO_APPROVED_MAPPING'&&!purchasing.requests.some(row=>row.policySource?.sourceRequestId===request.id));if(!eligible.length)throw Error('This source has no actionable missing-mapping holds. Retained holds with replacement drafts remain in management evidence.');
   const id=requestId||eligible[0].id;if(!eligible.some(request=>request.id===id))throw Error('The requested hold is not actionable in this source.');
   const hash=await F.fingerprint(purchasing?J.serialize(purchasing):raw);if(!active||generation!==epoch)return;
   if(batch)fresh(expected);
   if(choice==='current'&&storage.getItem(key)!==raw)throw Error('Saved source changed during capture. Choose the current source again.');
   if(expectedHash&&(!/^[a-f0-9]{64}$/.test(expectedHash)||hash!==expectedHash))throw Error('Source changed since the management link was captured. Refresh management and start from the current source; nothing was replaced.');
   const next=F.create(J.serialize(purchasing),id,choice),same=state&&JSON.stringify(state.source)===JSON.stringify(next.source);
   if(!same&&state?.finance.commands.length&&!confirmChange('Replace this temporary Finance review? Its current review decisions will be discarded. Shared purchasing will remain unchanged.'))return;
   if(choice==='current'&&storage.getItem(key)!==raw)throw Error('Saved source changed during confirmation. Choose the current source again.');
   if(!active||generation!==epoch)return;if(batch)fresh(expected);pinned=expected;
   sourceChoice=choice;$('resolution-request').replaceChildren(...eligible.map(request=>new Option(request.id+' · '+request.input.itemId+' / '+request.input.purposeId,request.id)));$('resolution-request').disabled=false;$('resolution-request').value=id;
   if(!same){state=next;on='2026-11-18';createdDraft=null;$('resolution-form').reset();$('resolution-role').value='Finance analyst';$('resolution-person').value='PERSON-A';$('resolution-on').value=on;$('resolution-new-id').value=id.slice(0,60)+'-REVIEWED';}
   $('resolution-fingerprint').textContent='Canonical purchasing checkpoint SHA-256: '+hash;render();message('Captured '+id+' from '+choice+' source at purchasing revision '+purchasing.revision+'. No shared journal was changed.');
  }catch(error){if(!active||generation!==epoch)return;if(!state)$('resolution-content').hidden=true;message('Source unavailable: '+error.message+' Existing evidence and saved journals are preserved.');}
 }
 function act(type,payload){
  try{if(!active||handedOff||!state)throw Error('Choose a captured hold first.');if(batch)fresh(pinned);state=F.dispatch(state,{id:'FIN-'+(state.finance.commands.length+1),type,actor:actor(),businessDate:'2026-11-16',payload});createdDraft=null;render();message(type==='propose'?'Finance proposal retained. A different person must decide; the original hold remains.':type==='approve'?'Independent approval retained. Check its effective date, then switch to Requester for a new draft.':'Independent rejection retained. No mapping or purchasing draft was released.');}
  catch(error){message('Decision blocked: '+error.message+' Prior evidence remains unchanged.');}
 }
 for(const account of P.create().baseline.accounts)$('resolution-account').add(new Option(account,account));
 $('resolution-example').onclick=()=>openSource('example');$('resolution-current').onclick=()=>openSource('current');$('resolution-request').onchange=()=>openSource(sourceChoice,$('resolution-request').value);
 for(const id of ['resolution-role','resolution-person'])$(id).onchange=gates;$('resolution-on').oninput=gates;
 $('resolution-form').onsubmit=event=>{event.preventDefault();const original=F.inspect(state,on).original;act('propose',{proposalId:'MAP-001',itemId:original.input.itemId,purposeId:original.input.purposeId,account:$('resolution-account').value,allocations:profiles[$('resolution-allocation').value],effectiveFrom:$('resolution-from').value,effectiveToExclusive:$('resolution-to').value,reason:$('resolution-reason').value});};
 $('resolution-approve').onclick=()=>act('approve',{proposalId:'MAP-001',reason:$('resolution-review-reason').value});$('resolution-reject').onclick=()=>act('reject',{proposalId:'MAP-001',reason:$('resolution-review-reason').value});
 $('resolution-check').onclick=()=>{try{F.inspect(state,$('resolution-on').value);on=$('resolution-on').value;render();message('Explicit coding check on '+on+'. Original captured hold and shared journal remain unchanged.');}catch(error){message('Date check blocked: '+error.message);}};
 $('resolution-create').onclick=()=>{try{if(batch)fresh(pinned);if(createdDraft)throw Error('A reviewed draft already exists.');if(actor().role!=='Requester')throw Error('Switch to Requester to create the new draft.');if($('resolution-on').value!==on)throw Error('Explicitly check the selected date before creating a draft.');createdDraft=F.draft(state,on,$('resolution-new-id').value);render();message('New coded draft created in this workbench copy. Original hold retained; no PO or expense created.');}catch(error){message('Draft blocked: '+error.message);}};
 function completeHandoff(plan){const id=createdDraft.requests.at(-1).id;if(batch){fresh(pinned);if(plan.replaceRequired)replacementSafe(pinned);if(!plan.alreadyApplied)batch(pinned,{[key]:plan.serialized});handedOff=true;}else storage.setItem(key,plan.serialized);openRequest(id,plan.serialized);}
 $('resolution-open').onclick=()=>{try{if(!createdDraft||actor().role!=='Requester')throw Error('Create the reviewed draft as Requester first.');if(batch)fresh(pinned);const raw=storage.getItem(key),plan=F.handoffPlan(state,on,$('resolution-new-id').value,raw);if(batch&&plan.replaceRequired)replacementSafe(pinned);if(plan.replaceRequired||batch){pending={raw,serialized:plan.serialized};$('resolution-replace').hidden=false;message(plan.replaceRequired?'A different valid saved journal exists. Review the explicit replacement choice below; nothing has been overwritten.':'Confirm the reviewed purchasing draft. The original hold remains; no shared journal has changed.');$('resolution-replace').scrollIntoView({block:'start'});return;}completeHandoff(plan);}catch(error){message('Purchasing handoff blocked: '+error.message+' The saved journal is preserved.');}};
 $('resolution-confirm').onclick=()=>{try{if(batch)fresh(pinned);if(!pending||!createdDraft||actor().role!=='Requester'||storage.getItem(key)!==pending.raw)throw Error('Saved journal changed during confirmation. Review the latest source before continuing.');const plan=F.handoffPlan(state,on,$('resolution-new-id').value,pending.raw);if(plan.serialized!==pending.serialized)throw Error('Reviewed draft changed during confirmation.');completeHandoff(plan);}catch(error){invalidateConfirmation();message('Replacement blocked: '+error.message+' Saved evidence preserved.');}};
 $('resolution-cancel').onclick=()=>{invalidateConfirmation();message('Existing purchasing journal retained. The reviewed draft remains in this temporary workbench.');};
 const entry=new URLSearchParams(entrySearch);if(entry.has('request')||entry.has('source')||entry.has('checkpoint')){if(!entry.get('request')||!entry.get('checkpoint'))message('Source link unavailable: request and checkpoint identity are required. Choose a source explicitly.');else openSource(entry.get('source'),entry.get('request'),entry.get('checkpoint'));}
 return Object.freeze({dispose(){if(!active)return;active=false;epoch++;pending=null;pinned=null;createdDraft=null;state=null;for(const el of root.querySelectorAll('button,select,input,form')){el.onclick=null;el.onchange=null;el.oninput=null;el.onsubmit=null;}}});
}
