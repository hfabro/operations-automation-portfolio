import {createFactorySession} from '../../scripts/factory-session.js';
import {mountFactoryHost} from '../../scripts/factory-host.js';
import {mountLadder} from '../../enterprise/ladder/ladder-controller.js';
import * as Ladder from '../../enterprise/ladder/ladder-case.js';
import * as Stock from '../../enterprise/replenishment/stock-case.js';
import {sources} from '../../enterprise/executive/evidence.js';
const g=globalThis,J=g.Journey,M=g.Machines,W=g.WorkExecution,S=g.AsterHallService;
const stock=Stock.createStockCase(g.AsterStockPolicy,J,g.BusinessReport);
const apis={purchasing:J,maintenance:M,work:W,ca01:S,ladder:Ladder.journal,stock:stock.journal};
const registry=sources.map(({id,key})=>({id,key,validate:apis[id].restore}));
const keys=Object.fromEntries(registry.map(({id,key})=>[id,key]));
let current,lastLease,staleLease,staleButton;
const createSession=()=>current=createFactorySession(registry);
const root=document.getElementById('main');
for(const type of ['pagehide','pageshow','popstate'])window.addEventListener(type,event=>console.log('CF02_LIFECYCLE_EVENT '+JSON.stringify({type,persisted:event.persisted??null,trusted:event.isTrusted})));
mountFactoryHost({root,templates:{overview:document.getElementById('overview-template'),ladder:document.getElementById('ladder-template')},
 nativeLinks:{overview:new URL('../../enterprise/#sites',location.href).href,ladder:new URL('../../enterprise/ladder/',location.href).href},createSession,
 mounts:{ladder:(element,context)=>{
   lastLease=context.lease;
   return mountLadder(element,{storage:context.lease.storage,resetCase:raw=>context.reset({[Ladder.key]:raw})});
 }}
});
function use(fn){const lease=current.open();try{return fn(lease);}finally{lease.close();}}
globalThis.cf02Lifecycle=Object.freeze({
 snapshot:()=>use(lease=>Object.fromEntries(registry.map(({id,key})=>[id,lease.read(key)]))),
 seed:(id,raw)=>use(lease=>lease.batch({[keys[id]]:lease.read(keys[id])},{[keys[id]]:raw})),
 remember:()=>{staleLease=lastLease;staleButton=root.querySelector('#confirm-action');},
 stale:(raw)=>{staleButton.click();try{staleLease.batch({[Ladder.key]:null},{[Ladder.key]:raw});return 'accepted';}catch(error){return error.message;}}
});
