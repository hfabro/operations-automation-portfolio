'use strict';
// Public route audit. Test seeds are created on an isolated setup document, not on application pages.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn,execFileSync}=require('node:child_process'),{once}=require('node:events'),{randomInt}=require('node:crypto');
const {installZeroAudit}=require('./cf02-zero-audit.cjs'),{scanDocument}=require('./cf01-transfer-guard.cjs');
const root=path.resolve(__dirname,'../..'),port=randomInt(8700,9000),mount='/operations-automation-portfolio',origin='http://127.0.0.1:'+port,base=origin+mount+'/',setup=base+'__cf02_public_setup';
const engine=process.env.BROWSER_ENGINE||'chromium',pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const keys=['portfolio-theme','portfolio-phase2-connected-v1','portfolio-phase2-machines-v1','portfolio-phase2-work-v1','portfolio-aster-hall-service-v1','portfolio-aster-ladder-v1','portfolio-aster-stock-v1','cf02-unrelated-sentinel'];
const seeds=Object.fromEntries(keys.map(k=>[k,k==='portfolio-theme'?'dark':'legacy:'+k]));
const args=['ls-files','-z'];
if(process.env.GITHUB_ACTIONS==='true'){
 assert.equal(fs.realpathSync(root),fs.realpathSync(process.env.GITHUB_WORKSPACE),'verified checkout');
 args.unshift('-c','safe.directory='+fs.realpathSync(root));
}
const pages=execFileSync('git',args,{cwd:root,encoding:'utf8'}).split('\0').filter(p=>p.endsWith('.html')&&!p.startsWith('.')&&!/^(tools|tmp|references-private)\//.test(p)).sort();
const normal=p=>p==='index.html'?'':p.replace(/\/index\.html$/,'/');
const anchors={overview:'sites',ladder:'workspace',stock:'stock-workspace',hall:'condition-heading',machine:'replay-heading',purchasing:'journey-heading',report:'financial-heading',work:'history-heading',inbox:'context-heading',batch:'batch-source-heading',executive:'review-evidence',management:'source-heading',finance:'resolution-source-heading',methods:'inspect-heading',showcase:'showcase-heading'};
(async()=>{
 const {factoryRoutes}=await import('../../scripts/factory-routes.js');
 assert.equal(pages.length,58,'Retain accepted public route inventory');assert.equal(Object.keys(factoryRoutes).length,15);
 assert.ok(['chromium','firefox','webkit'].includes(engine));
 const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
 let browser;
 try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('Preview exited '+code)})]);
  browser=await pw[engine].launch(engine==='chromium'?{args:['--no-sandbox']}:{});
  const rows=[],faults=[],lifecycle=[];
  for(const denied of [false,true]){
   const context=await browser.newContext({colorScheme:'light',reducedMotion:'reduce',viewport:{width:390,height:900},acceptDownloads:false});
   await context.route(setup,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Isolated audit setup</title>'}));
   const events=[],violations=[],network=[];
   await context.exposeBinding('cf02ZeroLifecycle',(_,value)=>lifecycle.push({denied,...value}));
   await context.exposeBinding('cf02ZeroCSP',(_,value)=>violations.push(value));
   context.on('request',r=>{if(!['GET','HEAD'].includes(r.method())||(/^https?:/.test(r.url())&&new URL(r.url()).origin!==origin))network.push({method:r.method(),url:new URL(r.url()).origin});});
   function watch(page){
    page.on('pageerror',e=>events.push({kind:'pageerror',message:e.message}));
    page.on('download',()=>events.push({kind:'download'}));page.on('filechooser',()=>events.push({kind:'filechooser'}));
    page.on('websocket',()=>events.push({kind:'websocket'}));
   }
   async function fresh(){
    const page=await context.newPage();
    await page.goto(setup);
    await page.evaluate(values=>{for(const store of [localStorage,sessionStorage])for(const [key,value] of Object.entries(values))store.setItem(key,value);},seeds);
    await page.addInitScript(installZeroAudit,{keys,denied});
    await page.addInitScript(()=>{
     window.__cf02ZeroDocument=Math.random();
     for(const name of ['pagehide','pageshow'])window.addEventListener(name,e=>{void window.cf02ZeroLifecycle({type:name,persisted:e.persisted,trusted:e.isTrusted,route:location.pathname}).catch(()=>{});});
     document.addEventListener('securitypolicyviolation',e=>window.cf02ZeroCSP({directive:e.violatedDirective,blocked:e.blockedURI}));
    });
    watch(page);return page;
   }
   const page=await fresh();
   const ready=async(p,id)=>{await p.waitForFunction(id=>history.state?.factoryRoute===id&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'),id);};
   const readyIfFactory=async(p,file)=>{const entry=Object.values(factoryRoutes).find(r=>r.file===file);if(entry)await ready(p,entry.id);};
   async function inspect(p,label){
    const result=await p.evaluate(()=>window.__cf02ZeroAudit.inspect());
    const findings=await p.evaluate(scanDocument);
    assert.deepEqual(result.events,[],label+' persistence/transfer calls');
    assert.deepEqual(result.sentinels,{localStorage:seeds,sessionStorage:seeds},label+' legacy bytes');
    assert.deepEqual(findings,[],label+' transfer affordances');
    assert.deepEqual(events,[],label+' browser events');assert.deepEqual(violations,[],label+' CSP');assert.deepEqual(network,[],label+' outbound requests');
   }
   async function visit(file,alias=false){
    const target=alias?file:normal(file);
    const response=await page.goto(base+target,{waitUntil:'load'});assert.equal(response.status(),200,target);
    await readyIfFactory(page,file);await inspect(page,target||'/');
    rows.push({denied,kind:alias?'direct-index':'direct',file});
   }
   for(const file of pages){try{await visit(file);}catch(e){faults.push({denied,file,error:String(e.message).slice(0,1200)});break;}}
   if(faults.length){await context.close();break;}
   for(const file of pages.filter(p=>p==='index.html'||p.endsWith('/index.html'))){await visit(file,true);}
   // Every real route can navigate to overview; the overview links only to its admitted subset.
   // Start a separate canonical document per target and exercise a real mounted history return.
   // Do not fabricate links or assume that overview links to inbox, batch or Finance.
   for(const [id,route] of Object.entries(factoryRoutes)){
    const query=id==='executive'?'?role=finance':id==='report'?'?source=current&measure=paid':id==='management'||id==='methods'?'?source=current':'';
    await page.goto(base+route.file+query+'#'+anchors[id]);await ready(page,id);
    const identity=await page.evaluate(()=>window.__cf02ZeroDocument);
    await inspect(page,'canonical direct '+id);
    await page.locator('.factory-session-notice a').first().click();await ready(page,'overview');
    assert.equal(await page.evaluate(()=>window.__cf02ZeroDocument),identity);
    await inspect(page,'mounted overview from '+id);
    if(id!=='overview'){
     await page.goBack();await ready(page,id);await inspect(page,'mounted history back '+id);
     assert.equal(await page.evaluate(()=>window.__cf02ZeroDocument),identity);
     await page.goForward();await ready(page,'overview');await inspect(page,'mounted history forward '+id);
    }
    rows.push({denied,kind:'mounted',id});
   }
   await page.goto(base+'enterprise/');await ready(page,'overview');
   const go=async id=>{
    if(await page.evaluate(()=>history.state?.factoryRoute)!=='overview'){await page.locator('.factory-session-notice a').first().click();await ready(page,'overview');}
    if(id==='overview')return;
    const target=page.locator('main a[href]').filter({visible:true}),href=base+factoryRoutes[id].path;
    const index=await target.evaluateAll((nodes,href)=>nodes.findIndex(a=>a.href.split(/[?#]/)[0]===href),href);
    assert.ok(index>=0,id);await target.nth(index).click();await ready(page,id);
   };
   await go('purchasing');await page.locator('#journey-coding dl').waitFor();
   await page.locator('#journey-request-id').fill('ZERO-REQUEST');await page.selectOption('#journey-item','ITEM-FILTER');await page.selectOption('#journey-purpose','WORK-FILTER');await page.fill('#journey-quantity','1');
   page.once('dialog',d=>d.dismiss());await page.locator('#journey-stage').click();assert.equal(await page.locator('#journey-request-select option').count(),0);
   page.once('dialog',d=>d.accept());await page.locator('#journey-stage').click();await page.waitForFunction(()=>[...document.querySelectorAll('#journey-request-select option')].some(n=>n.value==='ZERO-REQUEST'));
   const record=await page.locator('#journey-audit').textContent();
   await go('executive');await page.locator('#capture').click();await page.waitForFunction(()=>document.getElementById('coverage').textContent.startsWith('1 / 6'));await inspect(page,'executive current evidence');
   const tab=await fresh();await tab.goto(base+'enterprise/executive/');await ready(tab,'executive');await tab.locator('#capture').click();await tab.waitForFunction(()=>document.getElementById('coverage').textContent.startsWith('0 / 6'));await inspect(tab,'independent second tab');await tab.close();
   await go('purchasing');assert.equal(await page.locator('#journey-audit').textContent(),record);
   await inspect(page,'confirmed record before true exit');
   await page.goto(base+'about/');await inspect(page,'true exit');
   await page.goBack();await ready(page,'purchasing');assert.equal(await page.locator('#journey-request-select option').count(),0);await inspect(page,'true history return starts fresh');
   await page.reload();await ready(page,'purchasing');assert.equal(await page.locator('#journey-request-select option').count(),0);await inspect(page,'reload starts fresh');
   await context.close();
  }
  assert.deepEqual(faults,[]);
  console.log('CF02_ZERO_PUBLIC_PASS '+JSON.stringify({engine,version:browser.version(),publicPages:pages.length,direct:rows.filter(x=>x.kind==='direct').length,aliases:rows.filter(x=>x.kind==='direct-index').length,mounted:rows.filter(x=>x.kind==='mounted').length,rows,prohibitedEvents:0,unchangedSentinels:true,history:true,twoTabs:true,reload:true,trustedPersisted:lifecycle.filter(e=>e.type==='pageshow'&&e.persisted&&e.trusted),lifecycleObservations:lifecycle.length,limitations:'Document-context hooks and browser requests only; no exhaustive worker or browser-internal cache observation; scoped cross-case reset covered by separate native lifecycle suite.'}));
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
