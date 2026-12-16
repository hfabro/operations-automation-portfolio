// Test-only exact-source and transport fault fixture for native showcase review.
import assert from 'node:assert/strict';
export async function openShowcaseFixture(page,url){
 const project=new URL('../',url).href,script=project+'scripts/factory-bootstrap.js';
 const body=`
 const root=document.getElementById('main'),project=new URL('../',import.meta.url);
 const keys=['portfolio-phase2-connected-v1','portfolio-phase2-machines-v1','portfolio-phase2-work-v1'],values=new Map(keys.map(k=>[k,null]));
 const views={showcase:(await import('./factory-views/showcase.js')).default,machine:(await import('./factory-views/machine.js')).default},foundation=(await import('./factory-views/executive.js')).default;
 const loaded=new Set([...document.querySelectorAll('script[src]:not([type=module])')].map(el=>el.src));
 for(const ref of new Set([...foundation.scripts,...Object.values(views).flatMap(v=>v.scripts)])){
  const href=new URL(ref,project).href;if(loaded.has(href))continue;const el=document.createElement('script');el.src=href;el.async=false;await new Promise((yes,no)=>{el.onload=yes;el.onerror=no;document.head.append(el);});loaded.add(href);
 }
 const {mountShowcase}=await import('../business-intelligence/showcase-controller.js'),{mountMachine}=await import('../business-intelligence/machine-intelligence-controller.js');
 let denied=new Set(),controller=null;
 const read=k=>{if(!values.has(k))throw Error('Unknown fixture source');if(denied.has(k))throw Error('Simulated source read unavailable');return values.get(k);};
 const storage=Object.freeze({getItem:read,setItem(k,v){if(!values.has(k))throw Error('Unknown fixture source');values.set(k,v);},removeItem(k){if(!values.has(k))throw Error('Unknown fixture source');values.set(k,null);}});
 const styles=new Map([...document.querySelectorAll('link[rel=stylesheet]')].map(el=>[el.href,el]));
 async function show(id,push=false){
  controller?.dispose();const view=views[id],dest=new URL(view.canonical,project),required=new Set(view.styles.map(ref=>new URL(ref,project).href));
  for(const href of required){if(styles.has(href))continue;const el=document.createElement('link');el.rel='stylesheet';el.href=href;await new Promise((yes,no)=>{el.onload=yes;el.onerror=no;document.head.append(el);});styles.set(href,el);}
  for(const [href,el]of styles)el.media=required.has(href)?'all':'not all';
  if(push)history.pushState({fixtureRoute:id},'',dest);root.innerHTML=view.markup;root.className=view.mainClass;document.body.className=view.bodyClass;document.body.dataset.biPage=view.biPage;
  controller=id==='showcase'?mountShowcase(root,{native:globalThis,read}):mountMachine(root,{native:globalThis,storage});
 }
 await show('showcase');
 window.__cf02ShowcaseFixture=Object.freeze({read:k=>values.get(k)??null,replace(k,v){if(!values.has(k))throw Error('Unknown fixture source');values.set(k,v);},deny:ks=>{denied=new Set(ks);},navigate:id=>show(id,true)});
 `;
 let served=0;await page.route(script,route=>{if(route.request().frame().url()!==url)return route.abort();served++;return route.fulfill({status:200,contentType:'text/javascript',body});});
 await page.goto(url);await page.waitForFunction(()=>!!window.__cf02ShowcaseFixture);assert.equal(served,1);await page.unroute(script);
}
