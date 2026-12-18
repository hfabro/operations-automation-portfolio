import {createFactorySession} from '../../scripts/factory-session.js';
import {mountFactoryHost} from '../../scripts/factory-host.js';
import {mountLadder} from '../../enterprise/ladder/ladder-controller.js';
import {mountStock} from '../../enterprise/replenishment/stock-controller.js';
import {mountHall} from '../../business-intelligence/aster-hall-controller.js?v=88f67bb2d18e4f6b';
import {mountMachine} from '../../business-intelligence/machine-intelligence-controller.js';
import {mountReport} from '../../business-intelligence/business-report-controller.js';
import {mountWork} from '../../business-intelligence/work-execution-controller.js';
import {mountJourney} from '../../business-intelligence/connected-journey-controller.js';
import {mountDocuments} from '../../business-intelligence/connected-documents.js';
import {mountInvoiceTrail} from '../../business-intelligence/invoice-trail.js';
import {mountInbox} from '../../business-intelligence/document-inbox-controller.js';
import {mountBatch} from '../../business-intelligence/invoice-batch-controller.js';
import * as Ladder from '../../enterprise/ladder/ladder-case.js';
import * as Stock from '../../enterprise/replenishment/stock-case.js';
import {sources} from '../../enterprise/executive/evidence.js';
import {mountExecutive} from '../../enterprise/executive/executive-controller.js';
import {mountManagement} from '../../business-intelligence/management-overview-controller.js';
import {mountFinance} from '../../business-intelligence/finance-resolution-controller.js';
import {mountMethods} from '../../business-intelligence/data-and-methods-controller.js';
import {mountShowcase} from '../../business-intelligence/showcase-controller.js';
const g=globalThis,J=g.Journey,M=g.Machines,W=g.WorkExecution,S=g.AsterHallService;
const stock=Stock.createStockCase(g.AsterStockPolicy,J,g.BusinessReport);
const apis={purchasing:J,maintenance:M,work:W,ca01:S,ladder:Ladder.journal,stock:stock.journal};
const registry=sources.map(({id,key})=>({id,key,validate:apis[id].restore}));
const keys=Object.fromEntries(registry.map(({id,key})=>[id,key]));
let current,lastContext,staleContext,staleButton,staleKey;
const createSession=()=>current=createFactorySession(registry);
const root=document.getElementById('main');
for(const type of ['pagehide','pageshow','popstate'])window.addEventListener(type,event=>console.log('CF02_LIFECYCLE_EVENT '+JSON.stringify({type,persisted:event.persisted??null,trusted:event.isTrusted})));
const template=id=>document.getElementById(id+'-template');
const url=path=>new URL(path,location.href).href;
// One-shot mount context only: no journal, invoice identity or query in host history.
let pendingEntry=null;
function navigateEntry(context,route,search){
 if(pendingEntry)throw Error('A factory handoff is already pending.');
 pendingEntry={route,search};
 try{context.navigate(route);}finally{pendingEntry=null;}
}
function takeEntry(route,fallback=''){
 if(pendingEntry?.route!==route)return fallback;
 const {search}=pendingEntry;pendingEntry=null;return search;
}
mountFactoryHost({root,createSession,routes:{
 overview:{template:template('overview'),nativeURL:url('../../enterprise/#sites'),heading:'h2',rootClass:'container'},
 ladder:{template:template('ladder'),nativeURL:url('../../enterprise/ladder/'),heading:'h1',rootClass:'container ladder-main',
   sourceKey:Ladder.key,resetFocus:'#reset-case',resetStatus:'#recovery-status',resetMessage:'Only this case was reset.',
   mount(element,context){lastContext=context;return mountLadder(element,{storage:context.lease.storage,resetCase:raw=>context.reset({[Ladder.key]:raw})});}},
 stock:{template:template('stock'),nativeURL:url('../../enterprise/replenishment/'),heading:'h1',rootClass:'container stock-page',
   sourceKey:Stock.key,resetFocus:'#stock-reset',resetStatus:'#stock-recovery-status',resetMessage:'Only this stock case was reset.',
   mount(element,context){lastContext=context;return mountStock(element,{storage:context.lease.storage,policy:g.AsterStockPolicy,purchasing:J,reporting:g.BusinessReport,resetCase:raw=>context.reset({[Stock.key]:raw})});}},
 hall:{template:template('hall'),nativeURL:url('../../business-intelligence/aster-hall-service.html'),heading:'h1',rootClass:'container bi-public-page',
   sourceKey:S.storageKey,resetFocus:'#hall-step-heading',resetStatus:'#hall-status',resetMessage:'Only this CA-01 case was reset.',
   mount(element,context){lastContext=context;return mountHall(element,{service:S,storage:context.lease.storage,resetCase:raw=>context.reset({[S.storageKey]:raw})});}},
 machine:{template:template('machine'),nativeURL:url('../../business-intelligence/machine-intelligence.html'),heading:'h1',rootClass:'container bi-public-page',sourceKey:keys.maintenance,
   mount(element,context){lastContext=context;return mountMachine(element,{native:g,storage:context.lease.storage,batch:context.lease.batch,confirmChange:message=>window.confirm(message)});}},
 report:{template:template('report'),nativeURL:url('../../business-intelligence/business-report.html'),heading:'h1',rootClass:'container bi-public-page',readOnly:true,
   mount(element,context){lastContext=context;return mountReport(element,{native:g,storage:{getItem:key=>{if(key!==keys.purchasing)throw Error('Unregistered report source.');return context.lease.read(key);}},entrySearch:takeEntry('report','?source=current'),openWorkflow({source,expected,invoiceId}){
   if(source!=='journal')throw Error('Guided example replacement is not admitted from reporting; use explicit linked work example replacement.');
   context.lease.batch({[keys.purchasing]:expected},{});
   if(invoiceId){
     if(expected===null||!J.restore(expected).documents.some(row=>row.id===invoiceId))throw Error('The selected invoice is no longer present.');
     navigateEntry(context,'purchasing','?'+new URLSearchParams({invoice:invoiceId}));
   }else context.navigate('purchasing');
 }});}},
 work:{template:template('work'),nativeURL:url('../../business-intelligence/work-execution.html'),heading:'h1',rootClass:'container bi-public-page',sourceKey:keys.work,
   mount(element,context){lastContext=context;return mountWork(element,{native:g,storage:context.lease.storage,batch:context.lease.batch,confirmChange:message=>window.confirm(message)});}},
 executive:{template:template('executive'),nativeURL:url('../../enterprise/executive/'),heading:'h1',rootClass:'container exec-main',readOnly:true,
   mount(element,context){
     lastContext=context;
     return mountExecutive(element,{native:g,read:key=>context.lease.read(key),assertSnapshot:expected=>context.lease.batch(expected,{}),
       reportBase:'https://hfabro.github.io/operations-automation-portfolio/enterprise/executive/',
       resolveLink:href=>new URL(href,url('../../enterprise/executive/')).href});
   }},
 management:{template:template('management'),nativeURL:url('../../business-intelligence/management-overview.html'),heading:'h1',rootClass:'container bi-public-page',readOnly:true,
   mount(element,context){lastContext=context;return mountManagement(element,{native:g,read:key=>context.lease.read(key),assertSnapshot:expected=>context.lease.batch(expected,{}),entrySearch:takeEntry('management'),
     resolveLink:href=>url('../../business-intelligence/'+href),openLink(href,expected){
       const target=new URL(href,url('../../business-intelligence/management-overview.html'));
       const routes={'finance-resolution.html':'finance','connected-journey.html':'purchasing','business-report.html':'report'};
       const route=routes[target.pathname.split('/').at(-1)];
       if(!route)return false;
       if(target.origin!==location.origin||!target.pathname.startsWith(new URL(url('../../business-intelligence/')).pathname))throw Error('Unregistered management handoff.');
       if(target.searchParams.get('source')!=='example')context.lease.batch({[keys.purchasing]:expected},{});
       navigateEntry(context,route,target.search);return true;
     }});}},
 finance:{template:template('finance'),nativeURL:url('../../business-intelligence/finance-resolution.html'),heading:'h1',rootClass:'container bi-public-page',sharedSourceKey:keys.purchasing,
   mount(element,context){lastContext=context;return mountFinance(element,{native:g,storage:context.lease.storage,batch:context.lease.batch,confirmChange:message=>window.confirm(message),entrySearch:takeEntry('finance'),
     openRequest(id,raw){context.lease.batch({[keys.purchasing]:raw},{});if(!J.restore(raw).requests.some(row=>row.id===id))throw Error('Created request missing.');navigateEntry(context,'purchasing','?'+new URLSearchParams({request:id}));}
   });}},
 methods:{template:template('methods'),nativeURL:url('../../business-intelligence/data-and-methods.html'),heading:'h1',rootClass:'container bi-public-page',readOnly:true,
   mount(element,context){lastContext=context;return mountMethods(element,{native:g,read:key=>context.lease.read(key),assertSnapshot:expected=>context.lease.batch(expected,{}),entrySearch:takeEntry('methods')});}},
 showcase:{template:template('showcase'),nativeURL:url('../../business-intelligence/index.html'),heading:'h1',rootClass:'container bi-public-page',readOnly:true,
   mount(element,context){lastContext=context;return mountShowcase(element,{native:g,read:key=>context.lease.read(key),assertSnapshot:expected=>context.lease.batch(expected,{}),resolveLink:href=>url('../../business-intelligence/'+href),openLink(link){
     const target=new URL(link.href),routes={'connected-journey.html':'purchasing','business-report.html':'report','machine-intelligence.html':'machine','work-execution.html':'work','management-overview.html':'management','document-inbox.html':'inbox','invoice-batch.html':'batch','finance-resolution.html':'finance','data-and-methods.html':'methods'};
     const route=routes[target.pathname.split('/').at(-1)];
     if(!route||target.origin!==location.origin||!target.pathname.startsWith(new URL(url('../../business-intelligence/')).pathname)||target.hash)return false;
     context.lease.assertActive();navigateEntry(context,route,target.search);return true;
   }});}},
 inbox:{template:template('inbox'),nativeURL:url('../../business-intelligence/document-inbox.html'),heading:'h1',rootClass:'container bi-public-page',sharedSourceKey:keys.purchasing,
   mount(element,context){
     lastContext=context;
     return mountInbox(element,{native:g,storage:context.lease.storage,batch:context.lease.batch,confirmChange:message=>window.confirm(message),resolveLink:href=>url('../../business-intelligence/'+href),openReceipt({route,search,expected}){
       context.lease.batch({[keys.purchasing]:expected},{});
       navigateEntry(context,route,search);
     }});
   }},
 batch:{template:template('batch'),nativeURL:url('../../business-intelligence/invoice-batch.html'),heading:'h1',rootClass:'container bi-public-page',sharedSourceKey:keys.purchasing,
   mount(element,context){lastContext=context;return mountBatch(element,{native:g,storage:context.lease.storage,batch:context.lease.batch,confirmChange:message=>window.confirm(message)});}},
 purchasing:{template:template('purchasing'),nativeURL:url('../../business-intelligence/connected-journey.html'),heading:'h1',rootClass:'container bi-public-page',sourceKey:keys.purchasing,
 resetFocus:'#journey-reset',resetStatus:'#journey-status',resetMessage:'Only the unlinked purchasing journey was reset.',
 mount(element,context){
   lastContext=context;const confirmChange=message=>window.confirm(message),storage=context.lease.storage;
   const entrySearch=takeEntry('purchasing'),events=new AbortController();
   const journey=mountJourney(element,{native:g,storage,batch:context.lease.batch,confirmChange,reload(){throw Error('Use explicit context refresh.');},resetCase:raw=>context.reset({[keys.purchasing]:raw}),entrySearch});
   let editor,trail;
   try{editor=mountDocuments(element,{native:g,ui:journey.ui,confirmChange,volatile:true});
   trail=mountInvoiceTrail(element,{native:g,ui:journey.ui,storage,entrySearch,resolveLink:href=>href.startsWith('#')?href:url('../../business-intelligence/'+href)});
   // The native trail link validates its source first; honor its cancellation.
   element.addEventListener('click',event=>{
     const link=event.target.closest?.('#invoice-trail-financial a');
     if(!link||!element.contains(link)||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||link.hasAttribute('download')||(link.target&&link.target!=='_self'))return;
     const target=new URL(link.href),reportURL=new URL(url('../../business-intelligence/business-report.html'));
     if(target.origin!==reportURL.origin||target.pathname!==reportURL.pathname)return;
     event.preventDefault();
     try{
       const id=element.querySelector('#journey-document-select').value,measure=target.searchParams.get('measure'),raw=storage.getItem(keys.purchasing);
       const validURL=reportURL.href+'?source=current&invoice='+encodeURIComponent(id)+'&measure='+measure+'#report-document-detail';
       if(!id||!['openCommitment','invoiced','unpaid','paid'].includes(measure)||target.href!==validURL||raw===null||J.serialize(journey.ui.getState())!==J.serialize(J.restore(raw))||!journey.ui.getState().documents.some(row=>row.id===id))throw Error('Invoice report handoff is no longer valid. Refresh the selected invoice.');
       context.lease.batch({[keys.purchasing]:raw},{});
       navigateEntry(context,'report',target.search);
     }catch(error){element.querySelector('#invoice-trail-status').textContent=error.message;}
   },{signal:events.signal});}
   catch(error){events.abort();trail?.dispose();editor?.dispose();journey.dispose();throw error;}
   return Object.freeze({dispose(){events.abort();trail.dispose();editor.dispose();journey.dispose();}});
 }}
}});
function use(fn){const lease=current.open();try{return fn(lease);}finally{lease.close();}}
globalThis.cf02Lifecycle=Object.freeze({
 snapshot:()=>use(lease=>Object.fromEntries(registry.map(({id,key})=>[id,lease.read(key)]))),
 seed:(id,raw)=>use(lease=>lease.batch({[keys[id]]:lease.read(keys[id])},{[keys[id]]:raw})),
 remember:()=>{staleContext=lastContext;staleButton=root.querySelector('#confirm-action,#stock-confirm,#hall-confirm');staleKey=staleButton.id==='stock-confirm'?Stock.key:staleButton.id==='hall-confirm'?S.storageKey:Ladder.key;},
 stale:(raw)=>{staleButton.click();try{staleContext.lease.batch({[staleKey]:null},{[staleKey]:raw});return 'accepted';}catch(error){return error.message;}},
 attemptReset:expected=>{try{lastContext.reset(expected);return 'accepted';}catch(error){return error.message;}},
 wrongHallActor:()=>use(lease=>{try{const state=S.restore(lease.read(S.storageKey));S.preview(state,'verify',S.roles.perform,S.workEvidence[0].samples.map(x=>x.id));return 'accepted';}catch(error){return error.message;}}),
 writes:()=>current.stats().writes
});
