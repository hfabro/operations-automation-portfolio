import {createFactorySession} from '../../scripts/factory-session.js';
import {mountFactoryHost} from '../../scripts/factory-host.js';
import {mountLadder} from '../../enterprise/ladder/ladder-controller.js';
import {mountStock} from '../../enterprise/replenishment/stock-controller.js';
import {mountHall} from '../../business-intelligence/aster-hall-controller.js';
import {mountMachine} from '../../business-intelligence/machine-intelligence-controller.js';
import {mountReport} from '../../business-intelligence/business-report-controller.js';
import {mountWork} from '../../business-intelligence/work-execution-controller.js';
import * as Ladder from '../../enterprise/ladder/ladder-case.js';
import * as Stock from '../../enterprise/replenishment/stock-case.js';
import {sources} from '../../enterprise/executive/evidence.js';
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
   mount(element,context){lastContext=context;return mountReport(element,{native:g,storage:{getItem:key=>{if(key!==keys.purchasing)throw Error('Unregistered report source.');return context.lease.read(key);}},entrySearch:'?source=current',openWorkflow(){throw Error('Purchasing handoff is not admitted in this reporting subgate.');}});}},
 work:{template:template('work'),nativeURL:url('../../business-intelligence/work-execution.html'),heading:'h1',rootClass:'container bi-public-page',sourceKey:keys.work,
   mount(element,context){lastContext=context;return mountWork(element,{native:g,storage:context.lease.storage,batch:context.lease.batch,confirmChange:message=>window.confirm(message)});}}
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
