/* Explicit current-source snapshot review; no saved-journal writes or file intake. */
(()=>{
 'use strict';const E=window.EvidenceBundleReview,H=window.ShowcaseEvidence,$=id=>document.getElementById(id),panel=$('evidence-review'),start=$('evidence-review-start'),clear=$('evidence-review-clear');let epoch=0;
 const node=(tag,text)=>{const value=document.createElement(tag);value.textContent=text;return value;};
 function reset(message=start.disabled?'Current evidence unavailable. Refresh readable sources before reviewing.':'Choose Review current evidence to capture and reconcile the current snapshot.'){epoch++;panel.dataset.reviewState='empty';panel.setAttribute('aria-busy','false');$('evidence-review-meta').hidden=true;$('evidence-review-results').hidden=true;$('evidence-review-sources').replaceChildren();$('evidence-review-checks').replaceChildren();$('evidence-review-hash').textContent='Not reviewed';$('evidence-review-status').textContent=message;clear.disabled=true;}
 if(!E||!H){start.disabled=true;$('evidence-review-status').textContent='Evidence review unavailable. Reload this page to retry.';return;}
 start.addEventListener('click',async()=>{
  reset();const ticket=epoch;clear.disabled=false;panel.dataset.reviewState='checking';panel.setAttribute('aria-busy','true');$('evidence-review-status').textContent='Capturing, fingerprinting and reconciling the current simulation snapshot...';
  try{
   const snapshot=H.capture(),bytes=new TextEncoder().encode(snapshot.text);
   if(!bytes.byteLength||bytes.byteLength>E.maxBytes)throw Error('The supported snapshot review limit is 2 MiB.');
   $('evidence-review-meta').hidden=false;$('evidence-review-name').textContent='Current simulation snapshot';$('evidence-review-size').textContent=bytes.byteLength+' bytes';
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),value=>value.toString(16).padStart(2,'0')).join('');if(ticket!==epoch)return;
   snapshot.assertFresh();const result=E.review(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));snapshot.assertFresh();if(ticket!==epoch)return;
   $('evidence-review-hash').textContent=hash;
   $('evidence-review-sources').replaceChildren(...result.sources.map(source=>{const row=document.createElement('tr');row.append(node('td',source.label),node('td',source.availability==='saved'?'Saved journal':'Unsaved empty default'),node('td',source.savedRevision===null?'Not saved':String(source.savedRevision)));return row;}));
   $('evidence-review-checks').replaceChildren(...result.checks.map(check=>node('li',check)));$('evidence-review-results').hidden=false;panel.dataset.reviewState='matched';$('evidence-review-status').textContent=result.checks.length+' consistency checks passed for this captured snapshot. Saved progress is unchanged.';
  }catch(error){if(ticket===epoch){panel.dataset.reviewState='held';$('evidence-review-results').hidden=true;$('evidence-review-status').textContent='Review held: '+String(error.message||error).slice(0,300)+' Saved progress is unchanged.';}}
  finally{if(ticket===epoch)panel.setAttribute('aria-busy','false');}
 });
 clear.addEventListener('click',()=>reset());$('showcase-refresh').addEventListener('click',()=>reset());reset();
})();
