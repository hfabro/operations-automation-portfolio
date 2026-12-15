// Bounded same-document pilot. Caller supplies fixed templates and explicit route metadata.
// No network, persistent state, records in history or document-wide link interception.
export function mountFactoryHost({root, routes, createSession}) {
  const doc=root.ownerDocument, win=doc.defaultView, base=win.location.pathname;
  const allowed=new Set(['overview','ladder','stock','hall','machine','report','work','purchasing','inbox','batch','executive','management','finance','methods','showcase']);
  const definitions=new Map(Object.entries(routes));
  if(!definitions.has('overview')||[...definitions].some(([id,r])=>!allowed.has(id)||!r.template?.content||
    new URL(r.nativeURL,win.location.href).origin!==win.location.origin))throw Error('Invalid factory route map.');
  for(const [id,r] of definitions){
    if(r.sharedSourceKey!==undefined){
      if(!['inbox','batch','finance'].includes(id)||r.sourceKey!==undefined||r.readOnly===true||typeof r.mount!=='function'||r.sharedSourceKey!==definitions.get('purchasing')?.sourceKey||typeof r.sharedSourceKey!=='string')throw Error('Invalid shared purchasing route authority.');
    }else if(id==='overview'?r.sourceKey!==undefined:r.readOnly===true?(r.sourceKey!==undefined||typeof r.mount!=='function'):(typeof r.sourceKey!=='string'||!r.sourceKey||typeof r.mount!=='function'))throw Error('Invalid route authority.');
  }
  const keys=[...definitions.values()].map(r=>r.sourceKey).filter(Boolean);
  if(new Set(keys).size!==keys.length)throw Error('Duplicate route authority.');
  const events=new AbortController();
  let session=createSession(), active=null, disposed=false, suspended=false;
  const requireLive=()=>{if(disposed||suspended)throw Error('Factory host inactive.');};
  function routeFromURL(){
    const url=new URL(win.location.href);
    if(url.pathname!==base)throw Error('Factory route outside host.');
    if(!url.search)return 'overview';
    for(const id of definitions.keys())if(id!=='overview'&&url.search==='?view='+id)return id;
    throw Error('Unregistered factory route.');
  }
  const routeURL=route=>base+(route==='overview'?'':'?view='+route);
  function unmount(){
    const prior=active;active=null;
    if(!prior)return;
    try{prior.controller?.dispose();}finally{prior.lease.close();}
  }
  function focus(route,reason,origin){
    const config=definitions.get(route);
    const selector=reason==='reset'?config.resetFocus:
      route==='overview'&&origin&&definitions.has(origin)?'[data-factory-route="'+origin+'"]':config.heading;
    const target=(selector&&root.querySelector(selector))||root.querySelector('h1,h2');
    if(target){if(!target.matches('a,button,input,select,textarea,[tabindex]'))target.tabIndex=-1;target.focus();}
  }
  function render(route,reason){
    requireLive();
    const config=definitions.get(route);
    if(!config)throw Error('Unregistered factory route.');
    const origin=active?.route;
    unmount();
    root.className=config.rootClass;
    root.replaceChildren(config.template.content.cloneNode(true));
    const lease=session.open(),context={route,lease,controller:null};
    active=context;
    try{
      context.controller=config.mount?.(root,{
        lease,
        navigate(target){if(active!==context)throw Error('Factory view revoked.');lease.assertActive();navigate(target);},
        reset(expected){
          if(active!==context)throw Error('Factory view revoked.');
          lease.assertActive();
          // No foreign or multi-source reset, even with correct bytes.
          const fields=expected&&Reflect.ownKeys(expected);
          if(!config.sourceKey||!fields||fields.length!==1||fields[0]!==config.sourceKey)
            throw Error('Reset outside mounted source.');
          session.reset(expected,true);
          render(route,'reset');
          const status=root.querySelector(config.resetStatus);
          if(status)status.textContent=config.resetMessage;
        }
      });
    }catch(error){unmount();throw error;}
    focus(route,reason,origin);
  }
  function navigate(route){
    requireLive();
    if(!definitions.has(route))throw Error('Unregistered factory route.');
    if(active?.route===route)return;
    win.history.pushState({factoryRoute:route},'',routeURL(route));
    render(route,'navigate');
  }
  root.addEventListener('click',event=>{
    const link=event.target.closest?.('a[data-factory-route]');
    if(!link||!root.contains(link)||event.defaultPrevented||event.button!==0||
      event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||link.hasAttribute('download')||
      (link.target&&link.target!=='_self'))return;
    const route=link.dataset.factoryRoute,config=definitions.get(route);
    if(!config||link.href!==config.nativeURL)return;
    event.preventDefault();navigate(route);
  },{signal:events.signal});
  win.addEventListener('popstate',()=>{
    if(disposed||suspended)return;
    const route=routeFromURL();
    if(active?.route!==route)render(route,'history');
  },{signal:events.signal});
  win.addEventListener('pagehide',()=>{
    if(disposed||suspended)return;
    suspended=true;
    try{unmount();}finally{session.dispose();}
  },{signal:events.signal});
  win.addEventListener('pageshow',event=>{
    if(disposed||!suspended||!event.persisted)return;
    session=createSession();suspended=false;
    render(routeFromURL(),'restore');
  },{signal:events.signal});
  try{render(routeFromURL(),'initial');}catch(error){events.abort();session.dispose();throw error;}
  return Object.freeze({dispose(){if(disposed)return;disposed=true;events.abort();try{unmount();}finally{session.dispose();}}});
}
