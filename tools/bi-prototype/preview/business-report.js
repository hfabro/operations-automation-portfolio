/* Direct report retains its established storage and explicit workflow handoff. */
import {mountReport} from './business-report-controller.js';
const key='portfolio-phase2-connected-v1',storage={getItem:k=>sessionStorage.getItem(k)};
mountReport(document.getElementById('main'),{native:globalThis,storage,entrySearch:location.search,
 openWorkflow({source,raw,expected,invoiceId}){
  if(source==='story'){
   if(expected!==null&&expected!==raw&&!confirm('Replace the saved purchasing value with this validated report scenario? Cancel to keep the existing purchasing journal unchanged. Maintenance and work journals will remain unchanged.'))return;
   if(storage.getItem(key)!==expected)throw Error('Saved purchasing journal changed during confirmation. Review the latest saved progress before replacing it.');
   if(expected!==raw)sessionStorage.setItem(key,raw);
  }
  location.href=invoiceId?'connected-journey.html?invoice='+encodeURIComponent(invoiceId)+'#invoice-trail':'connected-journey.html';
 }
});
