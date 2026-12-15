// Bounded same-document host. Caller owns templates, native mounts and session creation.
// No network, persistence, record-bearing history or automatic document interception.
export function mountFactoryHost({root, templates, nativeLinks, createSession, mounts}) {
  const doc=root.ownerDocument, win=doc.defaultView;
  const base=win.location.pathname;
  const routes=new Set(['overview','ladder']);
  const events=new AbortController();
  let session=createSession(), active=null, disposed=false, suspended=false;
  const requireLive=()=>{if(disposed||suspended)throw Error('Factory host inactive.');};
  function routeFromURL(){
    const url=new URL(win.location.href);
    if(url.pathname!==base)throw Error('Factory route outside host.');
    if(!url.search)return 'overview';
    if(url.search==='?view=ladder')return 'ladder';
    throw Error('Unregistered factory route.');
  }
  const routeURL=route=>base+(route==='ladder'?'?view=ladder':'');
  function unmount(){
    const prior=active;active=null;
    if(!prior)return;
    try{prior.controller?.dispose();}finally{prior.lease.close();}
  }
  function focus(route,reason){
    const target=reason==='reset'?root.querySelector('#reset-case'):
      route==='overview'&&reason!=='initial'?root.querySelector('[data-factory-route="ladder"]'):root.querySelector('h1,h2');
    if(target){if(!target.matches('a,button,input,select,textarea,[tabindex]'))target.tabIndex=-1;target.focus();}
  }
  function render(route,reason){
    requireLive();
    if(!routes.has(route)||!templates[route]?.content)throw Error('Unregistered factory route.');
    unmount();root.replaceChildren(templates[route].content.cloneNode(true));
    const lease=session.open(), context={route,lease,controller:null};
    active=context;
    try{
      context.controller=mounts[route]?.(root,{
        lease,
        reset(expected){
          if(active!==context)throw Error('Factory view revoked.');
          lease.assertActive();
          session.reset(expected,true);
          render(route,'reset');
          const status=root.querySelector('#recovery-status');
          if(status)status.textContent='Only this case was reset.';
        }
      });
    }catch(error){unmount();throw error;}
    focus(route,reason);
  }
  function navigate(route){
    requireLive();
    if(!routes.has(route))throw Error('Unregistered factory route.');
    if(active?.route===route)return;
    win.history.pushState({factoryRoute:route},'',routeURL(route));
    render(route,'navigate');
  }
  // Only explicitly admitted, unmodified same-origin link activations are handled.
  root.addEventListener('click',event=>{
    const link=event.target.closest?.('a[data-factory-route]');
    if(!link||!root.contains(link)||event.defaultPrevented||event.button!==0||
      event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||link.hasAttribute('download')||
      (link.target&&link.target!=='_self'))return;
    const route=link.dataset.factoryRoute;
    if(!routes.has(route)||link.href!==nativeLinks[route])return;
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
