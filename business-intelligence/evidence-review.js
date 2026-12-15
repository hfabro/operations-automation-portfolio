/* Explicit current-source snapshot review; no saved-journal writes or file intake. */
export function mountEvidenceReview(root,{native,capture}){
 const doc=root.ownerDocument,events=new AbortController();let active=true;const E=native.EvidenceBundleReview,$=id=>root.querySelector('#'+id),panel=$('evidence-review'),start=$('evidence-review-start'),clear=$('evidence-review-clear');let epoch=0;
 const node=(tag,text)=>{const value=doc.createElement(tag);value.textContent=text;return value;};
 function reset(message=start.disabled?'Current evidence unavailable. Refresh readable sources before reviewing.':'Choose Review current evidence to capture and reconcile the current snapshot.'){epoch++;panel.dataset.reviewState='empty';panel.setAttribute('aria-busy','false');$('evidence-review-meta').hidden=true;$('evidence-review-results').hidden=true;$('evidence-review-sources').replaceChildren();$('evidence-review-checks').replaceChildren();$('evidence-review-hash').textContent='Not reviewed';$('evidence-review-status').textContent=message;clear.disabled=true;}
 if(!E||typeof capture!=='function')throw Error('Evidence review dependencies required.');
 start.addEventListener('click',async()=>{
  if(!active)return;reset();const ticket=epoch;clear.disabled=false;panel.dataset.reviewState='checking';panel.setAttribute('aria-busy','true');$('evidence-review-status').textContent='Capturing, fingerprinting and reconciling the current simulation snapshot...';
  try{
   const snapshot=capture(),bytes=new TextEncoder().encode(snapshot.text);
   if(!bytes.byteLength||bytes.byteLength>E.maxBytes)throw Error('The supported snapshot review limit is 2 MiB.');
   $('evidence-review-meta').hidden=false;$('evidence-review-name').textContent='Current simulation snapshot';$('evidence-review-size').textContent=bytes.byteLength+' bytes';
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),value=>value.toString(16).padStart(2,'0')).join('');if(!active||ticket!==epoch)return;
   snapshot.assertFresh();const result=E.review(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));snapshot.assertFresh();if(!active||ticket!==epoch)return;
   $('evidence-review-hash').textContent=hash;
   $('evidence-review-sources').replaceChildren(...result.sources.map(source=>{const row=doc.createElement('tr');row.append(node('td',source.label),node('td',source.availability==='saved'?'Saved journal':'Unsaved empty default'),node('td',source.savedRevision===null?'Not saved':String(source.savedRevision)));return row;}));
   $('evidence-review-checks').replaceChildren(...result.checks.map(check=>node('li',check)));$('evidence-review-results').hidden=false;panel.dataset.reviewState='matched';$('evidence-review-status').textContent=result.checks.length+' consistency checks passed for this captured snapshot. Saved progress is unchanged.';
  }catch(error){if(active&&ticket===epoch){panel.dataset.reviewState='held';$('evidence-review-results').hidden=true;$('evidence-review-status').textContent='Review held: '+String(error.message||error).slice(0,300)+' Saved progress is unchanged.';}}
  finally{if(active&&ticket===epoch)panel.setAttribute('aria-busy','false');}
 },{signal:events.signal});
 clear.addEventListener('click',()=>reset(),{signal:events.signal});$('showcase-refresh').addEventListener('click',()=>reset(),{signal:events.signal});reset();
 return Object.freeze({dispose(){if(!active)return;active=false;epoch++;events.abort();}});
}
