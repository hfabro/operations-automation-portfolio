// Test-only native read-only management and downstream evidence fixture.
import factoryBootstrapPath from '../factory-bootstrap-path.cjs';
import assert from 'node:assert/strict';
export async function openManagementFixture(page,url,{initial={},writable=false,entry='management'}={}){
 const project=new URL('../',url).href,script=project+factoryBootstrapPath;
 const body=`
 const root=document.getElementById('main'),project=new URL('../',import.meta.url);
 const writable=${JSON.stringify(writable)};
 const values=new Map(Object.entries(JSON.parse(${JSON.stringify(JSON.stringify(initial))})));
 const key='portfolio-phase2-connected-v1';
 const views={management:(await import('./factory-views/management.js?v=11b5fa9b678ebab2')).default,purchasing:(await import('./factory-views/purchasing.js')).default,report:(await import('./factory-views/report.js')).default,finance:(await import('./factory-views/finance.js')).default};
 const foundation=(await import('./factory-views/executive.js')).default;
 for(const ref of new Set([...foundation.scripts,...Object.values(views).flatMap(v=>v.scripts)])){
  const el=document.createElement('script');el.src=new URL('../'+ref,import.meta.url).href;el.async=false;
  await new Promise((yes,no)=>{el.onload=yes;el.onerror=no;document.head.append(el);});
 }
 const {mountManagement}=await import('../business-intelligence/management-overview-controller.js');
 const {mountJourney}=await import('../business-intelligence/connected-journey-controller.js');
 const {mountDocuments}=await import('../business-intelligence/connected-documents.js');
 const {mountInvoiceTrail}=await import('../business-intelligence/invoice-trail.js');
 const {mountReport}=await import('../business-intelligence/business-report-controller.js');
 const {mountFinance}=await import('../business-intelligence/finance-resolution-controller.js');
 const read=k=>{if(k===key&&window.blockPurchasingRead)throw Error('Purchasing read denied');return values.get(k)??null;};
 window.sessionWrites=[];
 const storage=Object.freeze({getItem:read,setItem(k,v){window.sessionWrites.push(k);if(!writable||k!==key)throw Error('Unexpected management journal write');values.set(k,v);},removeItem(k){window.sessionWrites.push(k);throw Error('Unexpected management journal removal');}});
 const styles=new Map([...document.querySelectorAll('link[rel=stylesheet]')].map(el=>[el.href,el]));
 async function loadStyles(view){const needed=new Set(view.styles.map(ref=>new URL(ref,project).href));for(const href of needed){if(styles.has(href))continue;const el=document.createElement('link');el.rel='stylesheet';el.href=href;await new Promise((yes,no)=>{el.onload=yes;el.onerror=no;document.head.append(el);});styles.set(href,el);}for(const [href,el]of styles)el.media=needed.has(href)?'all':'not all';}
 const originalConfirm=window.confirm.bind(window);
 let controllers=[];window.__cf02FixtureNavigation={};
 async function show(id,search='',push=false){
  window.__cf02FixtureNavigation={id,search,phase:'dispose'};
  for(const c of controllers.reverse())c.dispose();controllers=[];
  const view=views[id];window.__cf02FixtureNavigation.phase='styles';await loadStyles(view);window.__cf02FixtureNavigation.phase='history';const dest=new URL(view.canonical,project);dest.search=search;
  if(push)history.pushState({fixtureRoute:id},'',dest);window.__cf02FixtureNavigation.phase='mount';
  root.innerHTML=view.markup;root.className=view.mainClass;document.body.className=view.bodyClass;document.body.dataset.biPage=view.biPage;
  if(id==='management')controllers=[mountManagement(root,{native:globalThis,read,entrySearch:search,resolveLink:href=>href,observeDirect:true,openLink(href,expected){const target=new URL(href,dest),next=Object.keys(views).find(k=>target.pathname===new URL(views[k].canonical,project).pathname);if(!next)return false;if(read(key)!==expected)throw Error('Saved purchasing changed.');void show(next,target.search,true);return true;}})];
  else if(id==='purchasing'){const journey=mountJourney(root,{native:globalThis,storage,confirmChange:message=>writable&&window.confirm(message),reload:()=>show('purchasing',search),entrySearch:search});controllers=[journey,mountDocuments(root,{native:globalThis,ui:journey.ui,confirmChange:message=>writable&&window.confirm(message)}),mountInvoiceTrail(root,{native:globalThis,ui:journey.ui,storage,entrySearch:search})];}
  else if(id==='finance')controllers=[mountFinance(root,{native:globalThis,storage,entrySearch:search,confirmChange:message=>window.confirm(message),openRequest(id,raw){if(read(key)!==raw)throw Error('Fixture request source changed');void show('purchasing','?'+new URLSearchParams({request:id}),true).catch(error=>{window.__cf02FixtureNavigation.error=String(error);console.error(error);});}})];
  else controllers=[mountReport(root,{native:globalThis,storage,entrySearch:search,openWorkflow(){throw Error('Read-only fixture');}})];
  window.__cf02FixtureNavigation.phase='ready';
 }
 await show(${JSON.stringify(entry)},location.search);
 window.__cf02ManagementFixture=Object.freeze({read:k=>values.get(k)??null,replace(k,v){values.set(k,v);},navigate:(id,search)=>{window.confirm=originalConfirm;return show(id,search,true);}});
 `;
 let served=0;
 await page.route(script,route=>{if(route.request().frame().url()!==url)return route.abort();served++;return route.fulfill({status:200,contentType:'text/javascript',body});});
 await page.goto(url);await page.waitForFunction(()=>!!window.__cf02ManagementFixture);assert.equal(served,1);await page.unroute(script);
}
