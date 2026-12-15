// Shared structured intake mount. Native batch rules remain the decision authority.
export function mountBatch(root,{native,storage,batch,confirmChange}={}){
 if(!root||!native||!storage||typeof confirmChange!=='function')throw Error('Batch mount dependencies required.');
 const doc=root.ownerDocument,events=new AbortController();let active=true;
 const on=(element,type,handler)=>element.addEventListener(type,event=>{if(active)handler(event);},{signal:events.signal});
 const B=native.InvoiceBatch,X=native.BatchScenarios,J=native.Journey,D=native.InvoiceDocuments,$=s=>root.querySelector(s),node=(tag,text)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;return e;},key='portfolio-phase2-connected-v1',example=X.example();
 const maintenanceKey='portfolio-phase2-machines-v1',workKey='portfolio-phase2-work-v1';
 let pinned=null,dependencies=null;
 function capture(){const raw=storage.getItem(key);return {raw,dependencies:batch?{[maintenanceKey]:storage.getItem(maintenanceKey),[workKey]:storage.getItem(workKey)}:{}};}
 function pin(snapshot){pinned=snapshot.raw;dependencies=snapshot.dependencies;}
 function assertFresh(){if(!active||storage.getItem(key)!==pinned)throw Error('Purchasing journal changed. Preview this batch again before staging.');if(batch)for(const [id,raw] of Object.entries(dependencies))if(storage.getItem(id)!==raw)throw Error('Linked source changed. Preview this batch again before staging.');}
 function requireReplacementSafe(){if(!batch)return;const m=dependencies[maintenanceKey],w=dependencies[workKey];if((m!==null&&native.Machines.restore(m).revision>0)||(w!==null&&native.WorkExecution.restore(w).revision>0))throw Error('Linked maintenance or work evidence prevents purchasing-only replacement.');}
 let source='example',preview=B.prepare(example.journey,example.csv,example.batchId),dirty=false,filter='all';$('#batch-csv').value=example.csv;
 const message=text=>{$('#batch-status').textContent=text;};
 function current(text=storage.getItem(key)){if(text===null)return J.create();try{return J.restore(text);}catch(e){throw Error('Saved purchasing journal unavailable. Open the purchasing workflow to restore a validated checkpoint or explicitly restart. '+e.message);}}
 // Capture exact source bytes and read dependencies when the visitor previews.
 function render(){
  $('#batch-example').setAttribute('aria-pressed',String(source==='example'));$('#batch-current').setAttribute('aria-pressed',String(source==='current'));
  $('#batch-context').textContent=source==='example'?'Guided purchasing seed · revision 9 · read-only until explicitly staged. Your saved journal has not been replaced.':'Current purchasing context · preview revision '+preview.sourceRevision+' · read again before staging.';
  $('#stage-batch').disabled=dirty||$('#batch-role').value!=='AP';
  $('#batch-counts').textContent=preview.counts.documents+' documents · '+preview.counts.lines+' lines · '+preview.counts.ready+' ready · '+preview.counts.held+' held';
  const choices=[['all','All documents'],...([...new Set(preview.results.map(r=>r.queue))].map(q=>[q,q==='posted'?'Already posted':D.queues[q]||q]))];if(!choices.some(([q])=>q===filter))filter='all';
  $('#batch-queues').replaceChildren(...choices.map(([queue,label])=>{const b=node('button');b.type='button';b.setAttribute('aria-pressed',String(queue===filter));b.append(node('span',label),node('strong',queue==='all'?preview.results.length:preview.results.filter(r=>r.queue===queue).length));on(b,'click',()=>{filter=queue;$('#batch-document-detail').replaceChildren();render();});return b;}));
  const effects=$('#batch-existing-effects');effects.replaceChildren();if(preview.affectedExisting.length){effects.append(node('strong','This candidate batch would change existing pending-document reviews.'));const list=node('ul');preview.affectedExisting.forEach(e=>list.append(node('li',e.documentId+': '+e.before+' → '+e.after+' · '+e.reasons.join(' '))));effects.append(list);}
  const body=$('#batch-documents');body.replaceChildren();for(const result of preview.results.filter(r=>filter==='all'||r.queue===filter)){const tr=node('tr'),td=node('td'),b=node('button',result.documentId);b.type='button';on(b,'click',()=>detail(result));td.append(b);tr.append(td,node('td',result.status+' · '+(result.queue==='posted'?'Already posted':D.queues[result.queue]||result.queue)),node('td',result.lineCount),node('td',(result.declaredNetCents/100).toFixed(2)+' '+result.currency),node('td',result.owner||'No unposted review owner'));body.append(tr);}
 }
 function detail(result){
  const target=$('#batch-document-detail'),dl=node('dl');target.replaceChildren(node('h3',result.documentId+' · document and line evidence'));for(const [key,value]of [['Primary queue',result.queue],['Owner',result.owner||'No unposted owner'],['Declared / calculated net',(result.declaredNetCents/100).toFixed(2)+' / '+(result.calculatedNetCents/100).toFixed(2)+' '+result.currency],['Source data rows',result.sourceRows.map(r=>r.dataRow).join(', ')]])dl.append(node('dt',key),node('dd',String(value)));const reasons=node('ul');result.reasons.forEach(r=>reasons.append(node('li',r)));target.append(dl,reasons);
  for(const line of result.lines){const section=node('section');section.className='batch-line-evidence';section.append(node('h4',line.lineId+' · '+line.poLineId));if(line.coding)section.append(node('p','Inherited account: '+line.coding.account+' · work order '+line.coding.workOrder),node('p','Cost distribution: '+line.coding.allocations.map(a=>a.costCenter+' '+a.basisPoints/100+'%').join(' / ')),node('p',line.coding.source));else section.append(node('p','No accounting code inferred. Resolve the PO/supplier reference first.'));target.append(section);}
  const details=node('details'),summary=node('summary','Original structured input rows'),pre=node('pre',JSON.stringify(result.sourceRows,null,2));details.append(summary,pre);target.append(details);
 }
 function prepare(nextSource=source){const snapshot=batch||nextSource==='current'?capture():null,next=B.prepare(nextSource==='example'?example.journey:current(snapshot.raw),example.csv,example.batchId);if(snapshot)pin(snapshot);source=nextSource;preview=next;dirty=false;filter='all';$('#batch-document-detail').replaceChildren();message('Complete batch previewed against revision '+next.sourceRevision+'. No documents posted or payments created.');render();}
 function perform(action){try{action();}catch(e){message('Action held; prior valid preview and saved journal preserved. '+e.message);}}
 on($('#batch-role'),'change',render);on($('#preview-batch'),'click',()=>perform(()=>prepare()));
 on($('#batch-example'),'click',()=>perform(()=>{$('#batch-csv').value=example.csv;$('#batch-reference').value=example.batchId;prepare('example');}));
 on($('#batch-current'),'click',()=>perform(()=>prepare('current')));
 on($('#stage-batch'),'click',()=>perform(()=>{
  if(dirty||$('#batch-role').value!=='AP')throw Error('Use AP with a current complete preview.');
  if(batch&&dependencies===null)throw Error('Preview the complete batch against the current temporary source before staging.');
  if(batch)assertFresh();
  const captured=storage.getItem(key);let base=current(captured);
  const matches=J.serialize(base)===preview.sourceCheckpoint,already=preview.commands.every(c=>base.commands.some(x=>x.id===c.id));
  if(source==='example'&&!matches&&!already){
   requireReplacementSafe();
   if((batch||base.revision)&&!confirmChange(batch?'Replace only the unlinked temporary purchasing journal with the guided batch?':'Stage the guided batch by replacing the current fictional purchasing journal with its example context? Maintenance/work checkpoints remain as they are and may refer to prior purchasing records.'))return;
   base=example.journey;
  }else if(batch&&!already&&!confirmChange('Stage the complete reviewed batch into temporary purchasing? No posting or payment.'))return;
  if(batch)assertFresh();
  const result=B.stage(preview,base),nextPreview=B.prepare(result,example.csv,example.batchId),raw=J.serialize(result);
  if(storage.getItem(key)!==captured)throw Error('Saved purchasing journal changed during staging. Preview the batch again before replacing saved progress.');
  if(batch)batch({[key]:captured,...dependencies},{[key]:raw});else storage.setItem(key,raw);
  if(batch)pin(capture());
  source='current';preview=nextPreview;dirty=false;filter='all';$('#batch-document-detail').replaceChildren();message(already?'Batch already staged. Stable action IDs prevented duplicate documents.':'Complete batch staged atomically. Review holds and post eligible documents separately in purchasing.');render();
 }));
 if(batch){dirty=true;$('#batch-context').textContent='Preview against the temporary purchasing source before staging.';}
 message('Guided batch preview: eight invoice headers, nine lines, one ready document and seven owned holds. No saved journal has changed.');render();
 return Object.freeze({dispose(){if(!active)return;active=false;events.abort();dependencies=null;pinned=null;}});
}
