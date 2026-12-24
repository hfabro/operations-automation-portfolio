// D3h: native mount adapters for the remaining twelve canonical routes.
// No persistent storage, document replacement or journal ownership in this module.
import {factoryRoutes,routeURL,resolveFactoryTarget} from './factory-routes.js';

const purchaseKey='portfolio-phase2-connected-v1';
const confirmChange=message=>window.confirm(message);
const definitions=Object.freeze({
 ladder:{load:()=>import('../enterprise/ladder/ladder-controller.js'),mount:'mountLadder',resetKey:'portfolio-aster-ladder-v1',resetFocus:'#reset-case',resetStatus:'#recovery-status',resetMessage:'Only this ladder case was restarted.'},
 stock:{load:()=>import('../enterprise/replenishment/stock-controller.js'),mount:'mountStock',resetKey:'portfolio-aster-stock-v1',resetFocus:'#stock-reset',resetStatus:'#stock-recovery-status',resetMessage:'Only this stock case was restarted.'},
 hall:{load:()=>import('../business-intelligence/aster-hall-controller.js?v=97ac4e9e65528423'),mount:'mountHall',resetKey:'portfolio-aster-hall-service-v1',resetFocus:'#hall-step-heading',resetStatus:'#hall-status',resetMessage:'Only this CA-01 case was restarted.'},
 machine:{load:()=>import('../business-intelligence/machine-intelligence-controller.js?v=608deed361eae013'),mount:'mountMachine'},
 report:{load:()=>import('../business-intelligence/business-report-controller.js?v=e25a11a6569a07dc'),mount:'mountReport'},
 work:{load:()=>import('../business-intelligence/work-execution-controller.js?v=0e97e3520e3fb86c'),mount:'mountWork'},
 inbox:{load:()=>import('../business-intelligence/document-inbox-controller.js?v=74526721d1addb95'),mount:'mountInbox'},
 batch:{load:()=>import('../business-intelligence/invoice-batch-controller.js'),mount:'mountBatch'},
 management:{load:()=>import('../business-intelligence/management-overview-controller.js?v=6845b66c2e8178ef'),mount:'mountManagement'},
 finance:{load:()=>import('../business-intelligence/finance-resolution-controller.js'),mount:'mountFinance'},
 methods:{load:()=>import('../business-intelligence/data-and-methods-controller.js'),mount:'mountMethods'},
 showcase:{load:()=>import('../business-intelligence/showcase-controller.js?v=1a10552dcca923be'),mount:'mountShowcase'}
});
export const remainingFactoryRoutes=Object.freeze(Object.keys(definitions));
export function factoryResetContract(route){
 const d=Object.hasOwn(definitions,route)?definitions[route]:null;
 return d?.resetKey?Object.freeze({key:d.resetKey,focus:d.resetFocus,status:d.resetStatus,message:d.resetMessage}):null;
}
// The host supplies a mount-local navigation callback. Handoffs carry only validated,
// one-shot route arguments; the router owns URL normalization and history.
export async function prepareFactoryMount(route){
 if(!Object.hasOwn(definitions,route)||!Object.hasOwn(factoryRoutes,route))throw Error('Unregistered factory mount.');
 const d=definitions[route],mod=await d.load(),mount=mod[d.mount];
 if(typeof mount!=='function')throw Error('Native controller unavailable: '+route);
 return (root,{lease,entrySearch='',navigate,reset,native=globalThis})=>{
  lease.assertActive();
  const storage=lease.storage,read=lease.read,batch=lease.batch;
  const assertSnapshot=expected=>batch(expected,{});
  const resolveLink=href=>new URL(href,routeURL(route)).href;
  const go=(id,search='',hash='',expected)=>{
   lease.assertActive();
   const target=resolveFactoryTarget(routeURL(id)+search+hash,routeURL(route));
   if(target.kind!=='route'||target.route!==id)throw Error('Invalid factory handoff.');
   navigate(target,expected===undefined?undefined:()=>assertSnapshot({[purchaseKey]:expected}));
  };
  const resetCase=raw=>{lease.assertActive();reset(d.resetKey,raw);};
  switch(route){
   case 'ladder':return mount(root,{storage,resetCase});
   case 'stock':return mount(root,{storage,resetCase,policy:native.AsterStockPolicy,purchasing:native.Journey,reporting:native.BusinessReport});
   case 'hall':return mount(root,{storage,resetCase,service:native.AsterHallService});
   case 'machine':case 'work':case 'batch':return mount(root,{native,storage,batch,confirmChange});
   case 'report':return mount(root,{native,storage:{getItem:key=>{
    if(key!==purchaseKey)throw Error('Unregistered report source.');return read(key);
   }},entrySearch:entrySearch||'?source=current',openWorkflow({source,expected,invoiceId}){
    if(source!=='journal')throw Error('Guided example replacement is not admitted from reporting. Use the explicit linked example in work execution.');
    assertSnapshot({[purchaseKey]:expected});
    if(invoiceId){
     if(expected===null||!native.Journey.restore(expected).documents.some(row=>row.id===invoiceId))throw Error('The selected invoice is no longer present.');
     go('purchasing','?'+new URLSearchParams({invoice:invoiceId}),'#invoice-trail',expected);
    }else go('purchasing','','',expected);
   }});
   case 'inbox':return mount(root,{native,storage,batch,confirmChange,resolveLink,openReceipt({route:target,search,expected}){
    if(!['purchasing','report'].includes(target))throw Error('Unregistered receipt handoff.');
    assertSnapshot({[purchaseKey]:expected});go(target,search,target==='report'?'#report-document-detail':'#invoice-trail',expected);
   }});
   case 'management':return mount(root,{native,read,assertSnapshot,entrySearch,resolveLink,openLink(href,expected){
    const target=resolveFactoryTarget(resolveLink(href),routeURL(route));
    if(target.kind!=='route'||!['finance','purchasing','report'].includes(target.route))return false;
    const current=new URLSearchParams(target.entrySearch).get('source')!=='example';
    const pinned=current?Object.fromEntries([purchaseKey,'portfolio-phase2-machines-v1','portfolio-phase2-work-v1'].map(k=>[k,k===purchaseKey?expected:read(k)])):null;
    if(pinned)assertSnapshot(pinned);
    lease.assertActive();navigate(target,pinned?()=>assertSnapshot(pinned):undefined);return true;
   }});
   case 'finance':return mount(root,{native,storage,batch,confirmChange,entrySearch,openRequest(id,raw){
    assertSnapshot({[purchaseKey]:raw});if(!native.Journey.restore(raw).requests.some(row=>row.id===id))throw Error('Created request missing.');
    go('purchasing','?'+new URLSearchParams({request:id}),'#journey-heading',raw);
   }});
   case 'methods':return mount(root,{native,read,assertSnapshot,entrySearch});
   case 'showcase':return mount(root,{native,read,assertSnapshot,resolveLink});
   default:throw Error('Unregistered factory mount.');
  }
 };
}
