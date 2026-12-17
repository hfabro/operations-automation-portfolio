// Isolated browser-only native controller fixture. No public bootstrap changes,
// storage interception, or production test API. Canonical route proof is separate.
import factoryBootstrapPath from '../factory-bootstrap-path.cjs';
import assert from 'node:assert/strict';
export async function openInboxFixture(page,url,{raw,readOnly=false,others=[]}){
 const project=new URL('../',url).href,script=project+factoryBootstrapPath;
 const body=`
 const key='portfolio-phase2-connected-v1',root=document.getElementById('main');
 const initial=JSON.parse(${JSON.stringify(JSON.stringify(raw))}),otherKeys=${JSON.stringify(others)},readOnly=${JSON.stringify(readOnly)};
 const values=new Map([[key,initial],...otherKeys.map(k=>[k,'preserve-'+k])]);
 const views={inbox:(await import('./factory-views/inbox.js')).default,purchasing:(await import('./factory-views/purchasing.js')).default};
 const foundation=(await import('./factory-views/executive.js')).default;
 for(const ref of new Set([...foundation.scripts,...views.inbox.scripts,...views.purchasing.scripts])){
  const el=document.createElement('script');el.src=new URL('../'+ref,import.meta.url).href;el.async=false;
  await new Promise((yes,no)=>{el.onload=yes;el.onerror=no;document.head.append(el);});
 }
 const {mountInbox}=await import('../business-intelligence/document-inbox-controller.js');
 const {mountJourney}=await import('../business-intelligence/connected-journey-controller.js');
 const {mountDocuments}=await import('../business-intelligence/connected-documents.js');
 const {mountInvoiceTrail}=await import('../business-intelligence/invoice-trail.js');
 const storage=Object.freeze({getItem(k){if(k===key&&window.blockRead)throw Error(window.readFailure||'Simulated read failure');return values.get(k)??null;},setItem(k,v){window.testWrites.push(k);if(readOnly||k!==key||window.blockWrite)throw Error(readOnly?'Unexpected shared-journal write.':'Simulated quota failure');values.set(k,v);if(window.failVerification)window.blockRead=true;},removeItem(k){window.testWrites.push(k);if(readOnly||k!==key)throw Error('Unexpected shared-journal removal.');values.delete(k);}});
 let current,controllers=[];
 const project=new URL('../',import.meta.url);
 const styles=new Set([...document.querySelectorAll('link[rel=stylesheet]')].map(el=>el.href));
 async function loadStyles(view){for(const ref of view.styles){const href=new URL(ref,project).href;if(styles.has(href))continue;const el=document.createElement('link');el.rel='stylesheet';el.href=href;await new Promise((yes,no)=>{el.onload=yes;el.onerror=no;document.head.append(el);});styles.add(href);}}
 async function show(id,search='',push=false){
  for(const c of controllers.reverse())c.dispose();controllers=[];
  const view=views[id];await loadStyles(view);
  if(push)history.pushState({fixtureRoute:id},'',new URL(view.canonical,project));
  root.innerHTML=view.markup;root.className=view.mainClass;document.body.dataset.biPage=view.biPage;
  current=id;window.testWrites=[];
  if(id==='inbox')controllers=[mountInbox(root,{native:globalThis,storage})];
  else{const journey=mountJourney(root,{native:globalThis,storage,confirmChange:()=>true,reload:()=>show('purchasing'),entrySearch:search});
   controllers=[journey,mountDocuments(root,{native:globalThis,ui:journey.ui,confirmChange:()=>true}),mountInvoiceTrail(root,{native:globalThis,ui:journey.ui,storage,entrySearch:search})];}
 }
 document.addEventListener('click',event=>{const anchor=event.target.closest('a[href]');if(!anchor||!root.contains(anchor)||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 const next=new URL(anchor.href);if(next.origin!==location.origin)return;
 const id=Object.keys(views).find(id=>next.pathname===new URL(views[id].canonical,project).pathname);
 if(id&&id!==current){event.preventDefault();void show(id,next.search,true);}});
 await show('inbox');
 window.__cf02InboxFixture=Object.freeze({read:k=>values.get(k)??null,replace(value){values.set(key,value);},remount:()=>show(current),navigate:id=>show(id,'',true)});
 `;
 let served=0;
 await page.route(script,route=>{if(route.request().frame().url()!==url)return route.abort();served++;return route.fulfill({status:200,contentType:'text/javascript',body});});
 await page.goto(url);await page.waitForFunction(()=>!!window.__cf02InboxFixture);assert.equal(served,1);await page.unroute(script);
}
