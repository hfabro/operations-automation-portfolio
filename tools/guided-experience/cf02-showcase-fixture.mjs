// Test-only exact-source and transport fault fixture for native showcase review.
import factoryBootstrapPath from '../factory-bootstrap-path.cjs';
import assert from 'node:assert/strict';
export async function openShowcaseFixture(page,url,{initial={},entry='showcase'}={}){
 const project=new URL('../',url).href,script=project+factoryBootstrapPath;
 const body=`
 const root=document.getElementById('main'),project=new URL('../',import.meta.url);
 const keys=['portfolio-phase2-connected-v1','portfolio-phase2-machines-v1','portfolio-phase2-work-v1'],values=new Map(keys.map(k=>[k,null]));for(const [k,v]of Object.entries(JSON.parse(${JSON.stringify(JSON.stringify(initial))})))values.set(k,v);
 const views={showcase:(await import('./factory-views/showcase.js')).default,machine:(await import('./factory-views/machine.js')).default,management:(await import('./factory-views/management.js?v=11b5fa9b678ebab2')).default,methods:(await import('./factory-views/methods.js')).default,report:(await import('./factory-views/report.js')).default,batch:(await import('./factory-views/batch.js')).default,work:(await import('./factory-views/work.js')).default},foundation=(await import('./factory-views/executive.js')).default;
 const loaded=new Set([...document.querySelectorAll('script[src]:not([type=module])')].map(el=>el.src));
 for(const ref of new Set([...foundation.scripts,...Object.values(views).flatMap(v=>v.scripts)])){
  const href=new URL(ref,project).href;if(loaded.has(href))continue;const el=document.createElement('script');el.src=href;el.async=false;await new Promise((yes,no)=>{el.onload=yes;el.onerror=no;document.head.append(el);});loaded.add(href);
 }
 const {mountShowcase}=await import('../business-intelligence/showcase-controller.js'),{mountMachine}=await import('../business-intelligence/machine-intelligence-controller.js');
 const {mountManagement}=await import('../business-intelligence/management-overview-controller.js'),{mountMethods}=await import('../business-intelligence/data-and-methods-controller.js'),{mountReport}=await import('../business-intelligence/business-report-controller.js'),{mountBatch}=await import('../business-intelligence/invoice-batch-controller.js'),{mountWork}=await import('../business-intelligence/work-execution-controller.js');
 let denied=new Set(),controller=null;
 const read=k=>{if(!values.has(k))throw Error('Unknown fixture source');if(denied.has(k))throw Error('Simulated source read unavailable');return values.get(k);};
 const storage=Object.freeze({getItem:read,setItem(k,v){if(!values.has(k))throw Error('Unknown fixture source');values.set(k,v);},removeItem(k){if(!values.has(k))throw Error('Unknown fixture source');values.set(k,null);}});
 const styles=new Map([...document.querySelectorAll('link[rel=stylesheet]')].map(el=>[el.href,el]));
 async function show(id,push=false,search=''){
  controller?.dispose();const view=views[id],dest=new URL(view.canonical,project),required=new Set(view.styles.map(ref=>new URL(ref,project).href));
  for(const href of required){if(styles.has(href))continue;const el=document.createElement('link');el.rel='stylesheet';el.href=href;await new Promise((yes,no)=>{el.onload=yes;el.onerror=no;document.head.append(el);});styles.set(href,el);}
  for(const [href,el]of styles)el.media=required.has(href)?'all':'not all';
  dest.search=search;if(push)history.pushState({fixtureRoute:id},'',dest);root.innerHTML=view.markup;root.className=view.mainClass;document.body.className=view.bodyClass;document.body.dataset.biPage=view.biPage;
  const native=globalThis,confirmChange=message=>window.confirm(message);switch(id){case 'showcase':controller=mountShowcase(root,{native,read});break;case 'machine':controller=mountMachine(root,{native,storage});break;case 'management':controller=mountManagement(root,{native,read,entrySearch:search,observeDirect:true});break;case 'methods':controller=mountMethods(root,{native,read,entrySearch:search});break;case 'report':controller=mountReport(root,{native,storage,entrySearch:search,openWorkflow(){throw Error('Read-only evidence fixture');}});break;case 'batch':controller=mountBatch(root,{native,storage,confirmChange});break;case 'work':controller=mountWork(root,{native,storage,confirmChange});break;default:throw Error('Unknown fixture route');}
 }
 await show(${JSON.stringify(entry)},false,location.search);
 window.__cf02ShowcaseFixture=Object.freeze({read:k=>values.get(k)??null,replace(k,v){if(!values.has(k))throw Error('Unknown fixture source');values.set(k,v);},deny:ks=>{denied=new Set(ks);},navigate:(id,search='')=>show(id,true,search)});
 `;
 let served=0;await page.route(script,route=>{if(route.request().frame().url()!==url)return route.abort();served++;return route.fulfill({status:200,contentType:'text/javascript',body});});
 await page.goto(url);await page.waitForFunction(()=>!!window.__cf02ShowcaseFixture);assert.equal(served,1);await page.unroute(script);
}
