// D3h canonical factory host. Static views are generated from trusted source.
import {factoryRoutes,projectBase,resolveFactoryTarget,routeURL} from './factory-routes.js';
import {createFactorySession} from './factory-session.js';
import {prepareFactoryMount,factoryResetContract} from './factory-mounted-routes.js?v=24bca07f4c946cf4';
const loaders=Object.freeze({
 overview:()=>import('./factory-views/overview.js?v=d4f04076f73aba01'),
 executive:()=>import('./factory-views/executive.js?v=94e2cb9a6e07c8c3'),
 purchasing:()=>import('./factory-views/purchasing.js?v=321f186036d7594e'),
 ladder:()=>import('./factory-views/ladder.js?v=87ca9e34d12abe70'),
 stock:()=>import('./factory-views/stock.js?v=f4c15b80abc2c494'),
 hall:()=>import('./factory-views/hall.js?v=46fd0ff353679fdf'),
 machine:()=>import('./factory-views/machine.js?v=f34426b940fe2728'),
 report:()=>import('./factory-views/report.js?v=a9aaef3800697a55'),
 work:()=>import('./factory-views/work.js?v=a3985e7791542d59'),
 inbox:()=>import('./factory-views/inbox.js?v=c8093ac0414f38db'),
 batch:()=>import('./factory-views/batch.js?v=00f6f499383b6af1'),
 management:()=>import('./factory-views/management.js?v=1d779c3d1b918a6e'),
 finance:()=>import('./factory-views/finance.js?v=64cf6d56365b2157'),
 methods:()=>import('./factory-views/methods.js?v=f95edaeeac47c82b'),
 showcase:()=>import('./factory-views/showcase.js?v=b1f1b369c39daf59')
});
const root=document.getElementById('main'),doc=document,win=window;
const resolve=(href,from=location.href)=>resolveFactoryTarget(href,from,projectBase);
const absolute=ref=>new URL(ref,projectBase).href;
const key='portfolio-phase2-connected-v1';
const events=new AbortController();
const classic=new Map([...doc.querySelectorAll('script[src]:not([type="module"])')].map(el=>[el.src,Promise.resolve()]));
const styles=new Map([...doc.querySelectorAll('link[rel="stylesheet"]')].map(el=>[el.href,{el,ready:Promise.resolve()}]));
const ownedStyles=new Set([...styles.keys()].filter(href=>href!==absolute('scripts/factory-session.css')));
let active=null,session=null,sessionFactory=null,nativeReady=null,serial=0,focusVersion=0,suspended=false,disposed=false;
doc.addEventListener('focusin',()=>{focusVersion++;},{signal:events.signal});
const initial=resolve(location.href);
// D12: only the explicit management guide may reclaim native initial-fragment focus
// lost when its original static node is replaced. Genuine input/focus revokes this work.
const managementGuide=target=>target.route==='management'&&target.fragment==='management-review-guide';
let guideLanding=null;
function cancelGuideLanding(){guideLanding?.abort();guideLanding=null;}
function beginGuideLanding(target,mode,focusAtStart){
 if(!managementGuide(target))return null;
 const controller=new AbortController(),{signal}=controller;guideLanding=controller;
 const original=mode==='initial'||mode==='history'&&active?.target.route==='management'?root.querySelector('#management-review-guide'):null;
 let nativeFocus=0;
 const interrupt=event=>{if(event.isTrusted)controller.abort();};
 for(const name of ['pointerdown','keydown','wheel','touchstart'])doc.addEventListener(name,interrupt,{capture:true,passive:true,signal});
 doc.addEventListener('focusin',event=>{
  if(original&&event.target===original&&original.isConnected){nativeFocus++;return;}
  controller.abort();
 },{capture:true,signal});
 if(mode==='initial'&&doc.activeElement!==doc.body&&doc.activeElement!==doc.documentElement&&doc.activeElement!==original)controller.abort();
 const aborted=new Promise(resolve=>{if(signal.aborted)resolve();else signal.addEventListener('abort',resolve,{once:true});});
 const wait=promise=>Promise.race([promise,aborted]);
 return {controller,allowed:()=>!signal.aborted&&focusVersion===focusAtStart+nativeFocus,
  async layoutReady(){
   if(signal.aborted)return;
   if(doc.readyState!=='complete')await wait(new Promise(resolve=>win.addEventListener('load',resolve,{once:true,signal})));
   if(signal.aborted)return;
   if(doc.fonts)await wait(doc.fonts.ready);
   if(signal.aborted)return;
   await wait(new Promise(resolve=>win.requestAnimationFrame(()=>win.requestAnimationFrame(resolve))));
  }};
}
const admitted=target=>target.kind==='route'&&Object.hasOwn(loaders,target.route);
const notice=doc.createElement('section');notice.className='factory-session-notice';notice.setAttribute('aria-label','Temporary demonstration session');
const status=doc.createElement('p');status.setAttribute('role','status');notice.append(status);
const home=doc.createElement('a');home.href=routeURL('overview');home.textContent='Factory overview';notice.append(home);
const retry=doc.createElement('a');retry.hidden=true;retry.textContent='Open destination in a new session';notice.append(retry);
const explanation='Temporary fictional simulation. Reload, exit or a new tab starts fresh.';
function say(message=explanation){status.textContent=message;}
function failed(error,target){say('Navigation unavailable: '+String(error.message||error).slice(0,220)+'. No further operation was performed. Open the native destination to start a new session; current temporary records will be lost.');retry.href=target?.historyURL||location.href;retry.hidden=false;}
function loadScript(ref){
 const href=absolute(ref);if(classic.has(href))return classic.get(href);
 const el=doc.createElement('script');el.src=href;el.async=false;
 const ready=new Promise((yes,no)=>{el.onload=yes;el.onerror=()=>{classic.delete(href);el.remove();no(Error('Native dependency failed to load.'));};});
 classic.set(href,ready);doc.head.append(el);return ready;
}
function loadStyle(ref){
 const href=absolute(ref);if(styles.has(href))return styles.get(href).ready;
 const el=doc.createElement('link');el.rel='stylesheet';el.href=href;el.media='not all';
 const ready=new Promise((yes,no)=>{el.onload=yes;el.onerror=()=>{styles.delete(href);el.remove();no(Error('View stylesheet failed to load.'));};});
 styles.set(href,{el,ready});ownedStyles.add(href);doc.head.append(el);return ready;
}
function activateStyles(view){
 const required=new Set(view.styles.map(absolute).filter(href=>href!==absolute('scripts/factory-session.css')));
 for(const href of ownedStyles){const entry=styles.get(href);if(entry)entry.el.media=required.has(href)?'all':'not all';}
}
async function nativeSession(){
 if(!nativeReady)nativeReady=(async()=>{
  const executive=(await loaders.executive()).default;
  for(const ref of executive.scripts)await loadScript(ref);
  const [Ladder,Stock]=await Promise.all([import('../enterprise/ladder/ladder-case.js'),import('../enterprise/replenishment/stock-case.js')]);
  const g=globalThis,stock=Stock.createStockCase(g.AsterStockPolicy,g.Journey,g.BusinessReport);
  const definitions=[
   [key,g.Journey.restore],['portfolio-phase2-machines-v1',g.Machines.restore],['portfolio-phase2-work-v1',g.WorkExecution.restore],
   [g.AsterHallService.storageKey,g.AsterHallService.restore],[Ladder.key,Ladder.journal.restore],[Stock.key,stock.journal.restore]
  ].map(([key,validate])=>({key,validate}));
  sessionFactory=()=>createFactorySession(definitions);
 })().catch(error=>{nativeReady=null;throw error;});
 await nativeReady;
}
function rewrite(container,canonical){
 for(const el of container.querySelectorAll('[href],[src],[poster]'))for(const name of ['href','src','poster']){
  if(!el.hasAttribute(name))continue;const raw=el.getAttribute(name);
  if(name==='href'&&raw.startsWith('#'))continue;
  const target=new URL(raw,canonical);
  if(!['http:','https:','mailto:','tel:'].includes(target.protocol))throw Error('Unsupported canonical link.');
  el.setAttribute(name,target.href);
 }
 if(container.querySelector('[srcset]'))throw Error('Unmapped responsive asset source.');
}
async function prepare(target){
 const view=(await loaders[target.route]()).default;
 if(view.route!==target.route||view.canonical!==factoryRoutes[target.route].path)throw Error('View identity mismatch.');
 if(target.fragment&&!view.fragments.includes(target.fragment))throw Error('Unknown section in destination.');
 const canonical=routeURL(target.route),template=doc.createElement('template');template.innerHTML=view.markup;
 rewrite(template.content,canonical);
 await Promise.all(view.styles.map(loadStyle));
 let mount=null;
 if(target.route!=='overview'){
  await nativeSession();
  for(const ref of view.scripts)await loadScript(ref);
  if(target.route==='executive'){
   const {mountExecutive}=await import('../enterprise/executive/executive-controller.js');
   mount=(lease,entrySearch)=>mountExecutive(root,{native:globalThis,read:lease.read,assertSnapshot:expected=>lease.batch(expected,{}),entrySearch,reportBase:'https://hfabro.github.io/operations-automation-portfolio/enterprise/executive/',resolveLink:href=>new URL(href,canonical).href});
  }else if(target.route==='purchasing'){
   const [{mountJourney},{mountDocuments},{mountInvoiceTrail}]=await Promise.all([import('../business-intelligence/connected-journey-controller.js?v=9c35aa3dc1c19fef'),import('../business-intelligence/connected-documents.js'),import('../business-intelligence/invoice-trail.js')]);
   mount=(lease,entrySearch,context)=>{
    const confirmChange=message=>win.confirm(message),native=globalThis,storage=lease.storage;
    const journey=mountJourney(root,{native,storage,batch:lease.batch,confirmChange,entrySearch,reload:()=>{throw Error('Refresh the temporary context explicitly.');},resetCase:raw=>context.reset(raw)});
    let editor,trail;
    try{editor=mountDocuments(root,{native,ui:journey.ui,confirmChange,volatile:true});trail=mountInvoiceTrail(root,{native,ui:journey.ui,storage,entrySearch,resolveLink:href=>href.startsWith('#')?href:new URL(href,canonical).href,openReport(href,verify){const next=resolve(href,canonical);if(next.kind!=='route'||next.route!=='report')throw Error('Invalid invoice report destination.');context.navigate(next,verify);}});}
    catch(error){trail?.dispose();editor?.dispose();journey.dispose();throw error;}
    return {dispose(){trail.dispose();editor.dispose();journey.dispose();}};
   };
  }else{
   const mountNative=await prepareFactoryMount(target.route);
   mount=(lease,entrySearch,context)=>mountNative(root,{lease,entrySearch,navigate:context.navigate,reset:context.resetSource});
  }
 }
 return {view,template,mount};
}
function unmount(){const prior=active;active=null;if(prior){try{prior.controller?.dispose();}finally{prior.lease?.close();}}}
const resetContract=route=>route==='purchasing'?{key,focus:'#journey-reset',status:'#journey-status',message:'Only this unlinked purchasing journey was restarted.'}:factoryResetContract(route);
function focus(target,reset=false){
 const el=reset?root.querySelector(resetContract(target.route).focus):target.fragment?doc.getElementById(target.fragment):root.querySelector('h1');
 if(!el||!root.contains(el)&&el!==root)return;
 // Same-route navigation must preserve the native summary in the sequential focus order.
  if(!reset&&managementGuide(target)){
   const summary=el.querySelector('summary');
   if(summary){summary.focus({preventScroll:true});el.scrollIntoView({block:'start'});}
   return;
  }
  if(!el.matches('a,button,input,select,textarea,[tabindex]'))el.tabIndex=-1;
 el.focus({preventScroll:true});if(target.fragment)el.scrollIntoView({block:'start'});else if(!reset)win.scrollTo(0,0);
}
function apply(target,prepared,mode,ticket=serial,focusAtStart=focusVersion,landing=null){
 const {view,template,mount}=prepared;
 if(target.route!=='overview'&&!session)session=sessionFactory();
 if(target.route==='purchasing'&&target.entrySearch){
  const params=new URLSearchParams(target.entrySearch),lease=session.open();
  try{const raw=lease.read(key),state=raw===null?null:globalThis.Journey.restore(raw);
   if(params.has('request')&&!state?.requests.some(row=>row.id===params.get('request'))||params.has('invoice')&&!state?.documents.some(row=>row.id===params.get('invoice')))throw Error('The selected record is not present in this temporary session.');
  }finally{lease.close();}
 }
 // Verify history first; denied history leaves the current mounted view untouched.
 if(mode==='push')history.pushState({factoryRoute:target.route},'',target.historyURL);
 else if(mode==='initial')history.replaceState({factoryRoute:target.route},'',target.historyURL);
 unmount();
 activateStyles(view);root.className=view.mainClass;doc.body.className=view.bodyClass;
 if(view.biPage)doc.body.dataset.biPage=view.biPage;else delete doc.body.dataset.biPage;
 root.replaceChildren(template.content.cloneNode(true));doc.title=view.title;
 const lease=mount?session.open():null,context={target,prepared,lease,controller:null,pending:false};active=context;
 try{
  const assertCurrent=()=>{if(active!==context||disposed||suspended)throw Error('Factory view revoked.');lease.assertActive();};
  const resetSource=(source,raw)=>{
   assertCurrent();const contract=resetContract(target.route);
   if(!contract||contract.key!==source)throw Error('Reset outside mounted source.');
   session.reset({[source]:raw},true);
   const next={...target,entrySearch:'',fragment:''};
   const resetTicket=++serial;apply(next,prepared,'reset',resetTicket,focusVersion);
   const text=root.querySelector(contract.status);if(text)text.textContent=contract.message;
  };
  if(mount)context.controller=mount(lease,target.entrySearch,{reset:raw=>resetSource(key,raw),resetSource,navigate(next,verify){
   assertCurrent();if(!admitted(next))throw Error('Unregistered factory handoff.');const guard=()=>{assertCurrent();verify?.();};guard();void go(next,'push',guard);
  }});
 }catch(error){unmount();throw error;}
 const current=()=>active===context&&context.target===target&&ticket===serial&&!disposed&&!suspended;
 const finish=()=>{
  if(!current())return;
  lease?.assertActive();
  const complete=()=>{if(!current())return;context.pending=false;retry.hidden=true;say();};
  if(landing){
   context.pending=true;
   return landing.layoutReady().then(()=>{
    if(!current())return;
    lease?.assertActive();
    // Resolve the actual mounted node, not the discarded native fragment target.
    const guide=root.querySelector('#management-review-guide'),summary=guide?.querySelector('summary');
    // The native summary is the guide's sequential keyboard entry. Focusing the
    // containing DETAILS instead skips its children in WebKit.
    if(landing.allowed()&&summary){
     summary.focus({preventScroll:true});
     guide.scrollIntoView({block:'start'});
    }
    complete();
   });
  }
  if(focusVersion===focusAtStart)focus(target,mode==='reset');
  complete();
 };
 if(context.controller?.ready){
  context.pending=true;
  return context.controller.ready.then(rendered=>{
   if(active!==context||context.target!==target||ticket!==serial||disposed||suspended)return;
   lease?.assertActive();context.pending=false;
   if(rendered!==true)throw Error('Initial evidence could not be rendered. '+(root.querySelector('#status')?.textContent||''));
   return finish();
  });
 }
 return finish();
}
async function go(target,mode='push',guard=null){
 const ticket=++serial,focusAtStart=focusVersion;
 cancelGuideLanding();
 if(disposed||suspended)return;
 const landing=beginGuideLanding(target,mode,focusAtStart);
 retry.hidden=true;say('Preparing temporary fictional simulation…');
 try{
  const prepared=await prepare(target);
  if(ticket!==serial||disposed||suspended)return;
  if(guard){try{guard();}catch(error){say('Handoff held: '+String(error.message||error).slice(0,200)+'. Refresh the current evidence and try again. No records changed by navigation.');return;}}
  await apply(target,prepared,mode,ticket,focusAtStart,landing);
 }catch(error){if(ticket===serial&&!disposed&&!suspended)failed(error,target);}
 finally{if(landing){landing.controller.abort();if(guideLanding===landing.controller)guideLanding=null;}}
}
function click(event){
 const link=event.target.closest?.('a[href]');
 if(!link||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||link.hasAttribute('download')||(link.target&&link.target!=='_self')||link===retry)return;
 const target=resolve(link.href);
 if(target.kind==='invalid'&&Object.hasOwn(loaders,target.route)){event.preventDefault();say(target.reason+' No records changed.');return;}
 if(!admitted(target))return;
 event.preventDefault();
 if(active?.target.route===target.route&&!active.pending&&!target.entrySearch){
  serial++;cancelGuideLanding();
  if(target.fragment&&!active.prepared.view.fragments.includes(target.fragment)){say('Unknown section. No records changed.');return;}
  try{history.pushState({factoryRoute:target.route},'',target.historyURL);active.target=target;focus(target);say();}
  catch(error){failed(error,target);}
 }else void go(target);
}
if(root&&initial.kind==='invalid'&&Object.hasOwn(loaders,initial.route)){
 root.before(notice);failed(Error(initial.reason),{historyURL:routeURL(initial.route)});
}else if(root&&admitted(initial)){
 // Pin the existing trusted project tab icon before any same-document history change.
 const icon=doc.querySelector('link[rel="icon"]');
 if(icon?.href===absolute('assets/favicon.svg'))icon.href=absolute('assets/favicon.svg');
 // Preserve the one existing shell; resolve its relative links before changing history.
 for(const el of doc.querySelectorAll('body > header,body > footer'))rewrite(el,location.href);
 root.before(notice);say('Preparing temporary fictional simulation…');
 doc.addEventListener('click',click,{signal:events.signal});
 win.addEventListener('popstate',()=>{
  if(disposed||suspended)return;const target=resolve(location.href);
  if(admitted(target))void go(target,'history');else failed(Error('History destination outside factory.'),target);
 },{signal:events.signal});
 win.addEventListener('pagehide',()=>{if(disposed||suspended)return;suspended=true;serial++;cancelGuideLanding();try{unmount();}finally{session?.dispose();session=null;}},{signal:events.signal});
 win.addEventListener('pageshow',event=>{if(disposed||!suspended||!event.persisted)return;suspended=false;const target=resolve(location.href);if(admitted(target))void go(target,'restore');},{signal:events.signal});
 void go(initial,'initial');
}
