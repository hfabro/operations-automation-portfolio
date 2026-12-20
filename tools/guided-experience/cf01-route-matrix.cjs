'use strict';
const factoryBootstrapPath=require('../factory-bootstrap-path.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn,execFileSync}=require('node:child_process'),{once}=require('node:events');
const {attach,sensitivity,scanDocument}=require('./cf01-transfer-guard.cjs');
const living=require('./living-plant-transfer-validation.cjs');
const root=path.resolve(__dirname,'../..'),out=path.resolve(process.env.CF01_GUARD_OUTPUT||path.join(root,'tmp/cf01-guard')),port=Number(process.env.TEST_PORT||4781),mount='/operations-automation-portfolio',base='http://127.0.0.1:'+port+mount+'/',engine=process.env.BROWSER_ENGINE||'chromium';
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright'),catalog=JSON.parse(fs.readFileSync(path.join(root,'enterprise/catalog-v1.json'))),manifest=JSON.parse(fs.readFileSync(path.join(root,'tools/bi-public-manifest.json')));
const mapped=new Map(manifest.files.map(f=>[f.output,f.source])),family=new Map(catalog.routes.map(r=>[r.url,r.family])),families=new Map(catalog.families.map(f=>[f.id,f]));
const inventoryArgs=['ls-files','-z'];
if(process.env.GITHUB_ACTIONS==='true'){
 assert.ok(process.env.GITHUB_WORKSPACE,'Actions workspace is required');
 const canonicalRoot=fs.realpathSync(root),workspace=fs.realpathSync(process.env.GITHUB_WORKSPACE);
 assert.equal(canonicalRoot,workspace,'Route inventory must use the verified Actions checkout root');
 // Trust only this canonical checkout for this read-only inventory invocation.
 inventoryArgs.unshift('-c','safe.directory='+canonicalRoot);
}
const publicFiles=execFileSync('git',inventoryArgs,{cwd:root,encoding:'utf8'}).split('\0').filter(p=>p&&!p.startsWith('.')&&!/^(tools|tmp|references-private)\//.test(p));
const pages=publicFiles.filter(p=>p.endsWith('.html')).sort();
const generatedSystems=new Set([...fs.readFileSync(path.join(root,'tools/build-system-pages.mjs'),'utf8').matchAll(/^\s*\['([a-z0-9-]+)',/gm)].map(m=>'demos/'+m[1]+'/index.html'));
const owner=p=>mapped.get(p)||(p==='enterprise/index.html'?'tools/aster-enterprise/build.mjs':generatedSystems.has(p)?'tools/build-system-pages.mjs':p);
const route=p=>p==='index.html'?'':p.replace(/\/index\.html$/,'/');
const livingPage='enterprise/living-plant/index.html';
const report={engine,livingPlantControls:null,scope:'Public tracked HTML direct entry, generated aliases, dynamic example checkpoints and no-script. Does not establish full journey or physical-device acceptance.',positive:null,routes:[],staticStorage:[],faults:[]};
const record=(where,error)=>report.faults.push({where,error:String(error.message||error).slice(0,400)});
async function inspectRoute(browser,p,alias,nojs,search=''){
 const context=await browser.newContext({javaScriptEnabled:!nojs,acceptDownloads:false,viewport:{width:390,height:900},reducedMotion:'reduce'});
 const monitor=await attach(context),page=await context.newPage(),requests=new Set(),errors=[];
 page.on('request',q=>{const u=new URL(q.url());if(u.origin===new URL(base).origin&&/\.(m?js)$/.test(u.pathname))requests.add(u.pathname.slice(mount.length+1));});
 page.on('pageerror',e=>errors.push(e.message));
 const target=(alias?p:route(p))+search;
 const activity=!nojs&&living.recognizedTarget(target)?living.beforeScripts(page,base):null;
 try{
  const response=await page.goto(base+target,{waitUntil:'domcontentloaded',timeout:15000});assert.equal(response.status(),200,target);
  if(!nojs)await page.waitForLoadState('load',{timeout:15000});
  const result=await monitor.inspect(page),controls=await page.evaluate(()=>[...document.querySelectorAll('input,select,textarea,button,[contenteditable]')].map(n=>({id:n.id||null,kind:n.tagName.toLowerCase(),type:n.getAttribute('type'),readOnly:!!n.readOnly})).filter(n=>n.id||n.kind==='textarea'));
  const row={route:target||'/',page:p,owner:owner(p),family:family.get(route(p))||null,authorities:families.get(family.get(route(p)))?.authority||[],variant:nojs?'no-script':search?'guided':alias?'direct-index':'normal',loadedScripts:[...requests].sort().map(s=>({path:s,owner:owner(s)})),controls,storage:result.storage,findings:result.findings,registrations:result.registrations,capabilities:result.capabilities,instrumented:result.instrumented,errors};
  report.routes.push(row);
  if(activity){
   // Never discard the raw findings. Attribute only a fully checked, exact build.
   const verified=await living.exercise(page,monitor,activity,base,target,engine);
   row.findings=verified.report.findings;
   row.registrations=verified.report.registrations;
   row.attribution=verified.attribution;
   row.transferBehavior=verified.behavior;
  }else if(row.findings.length)record(target||'/',JSON.stringify(row.findings));
  if(errors.length)record(target||'/',errors.join('; '));if(!nojs&&!result.instrumented)record(target||'/', 'Missing init instrumentation');
 }catch(e){record(p,e)}finally{await context.close()}
}
async function dynamic(browser,file,steps){
 const context=await browser.newContext({acceptDownloads:false,viewport:{width:390,height:900},hasTouch:true,reducedMotion:'reduce'}),monitor=await attach(context),page=await context.newPage();
 try{
  await page.goto(base+file);for(const [label,action] of steps){await action(page);const result=await monitor.inspect(page);report.routes.push({route:file,owner:owner(file),variant:'dynamic '+label,...result});if(result.findings.length)record(file+' '+label,JSON.stringify(result.findings));}
 }catch(e){record(file,e)}finally{await context.close()}
}
const ready=p=>p.waitForFunction(()=>!document.getElementById('inbox-results').hidden&&document.getElementById('inbox-results').getAttribute('aria-busy')==='false');
(async()=>{
 fs.mkdirSync(out,{recursive:true});const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});let browser;
 try{
  await once(server.stdout,'data');
  const options={headless:true};
  if(engine==='chromium'&&process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE)
    options.executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  browser=await playwright[engine].launch(options);
  report.positive=await sensitivity(browser,base+'__cf01_guard_fixture');
  assert.ok(pages.includes(livingPage),'Missing admitted Living Plant route from tracked inventory');
  const exactLivingFiles=living.verifyBytes(root);
  report.livingPlantControls=await living.positiveControls(browser,base,exactLivingFiles,engine);
  for(const p of pages){await inspectRoute(browser,p,false,false);await inspectRoute(browser,p,false,true);}
  for(const p of pages.filter(p=>p.endsWith('/index.html')||p==='index.html'))await inspectRoute(browser,p,true,false);
  for(const alias of [false,true])await inspectRoute(browser,livingPage,alias,false,'?start=guided');
  for(const target of ['enterprise/living-plant/',livingPage,'enterprise/living-plant/?start=guided',livingPage+'?start=guided'])
    assert.equal(report.routes.filter(row=>row.route===target&&row.attribution?.route===target).length,1,
      'Missing successful exact Living Plant behavior proof: '+target);
  await dynamic(browser,'business-intelligence/document-inbox.html',[
   ['guided text',async p=>{await ready(p);await p.getByRole('button',{name:'fictional-multi-line-invoice.txt',exact:true}).click()}],
   ['UBL source',async p=>{await p.locator('#inbox-ubl-example').click();await ready(p);await p.getByRole('button',{name:'ubl-ready.xml',exact:true}).click()}],
   ['missing purchasing',async p=>{await p.locator('#inbox-capture').click();await p.locator('#inbox-error').waitFor({state:'visible'})}]
  ]);
  const batchSnapshot=async p=>({selection:await p.locator('#batch-example').getAttribute('aria-pressed'),current:await p.locator('#batch-current').getAttribute('aria-pressed'),context:await p.locator('#batch-context').textContent(),counts:await p.locator('#batch-counts').textContent(),rows:await p.locator('#batch-documents').textContent(),queues:await p.locator('#batch-queues').textContent(),effects:await p.locator('#batch-existing-effects').textContent(),csv:await p.locator('#batch-csv').inputValue(),reference:await p.locator('#batch-reference').inputValue()});
  // Two independent browser contexts. Seed only the explicit malformed fixture, never the missing-state case.
  await dynamic(browser,'business-intelligence/invoice-batch.html',[['read-only source',async p=>{await p.getByText('Inspect the built-in structured invoice rows',{exact:true}).click();assert.equal(await p.locator('#batch-csv').getAttribute('readonly'),'')}],['missing current source',async p=>{
   assert.equal(await p.evaluate(()=>sessionStorage.getItem('portfolio-phase2-connected-v1')),null);
   // The initial HTML button can be clicked before the mounted controller binds it.
   await p.waitForFunction(()=>history.state?.factoryRoute==='batch'&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
   await p.locator('#batch-current').click();
   await p.waitForFunction(()=>document.getElementById('batch-status').textContent.includes('previewed against revision 0'));
   assert.match(await p.locator('#batch-status').innerText(),/previewed against revision 0.*No documents posted or payments created/);
   assert.equal(await p.locator('#batch-current').getAttribute('aria-pressed'),'true');
   assert.match(await p.locator('#batch-context').innerText(),/preview revision 0/);
   assert.equal(await p.evaluate(()=>sessionStorage.getItem('portfolio-phase2-connected-v1')),null);
  }]]);
  await dynamic(browser,'business-intelligence/invoice-batch.html',[['malformed legacy source ignored',async p=>{const malformed='{damaged';await p.evaluate(value=>sessionStorage.setItem('portfolio-phase2-connected-v1',value),malformed);await p.reload();await p.waitForFunction(()=>history.state?.factoryRoute==='batch'&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));await p.locator('#batch-current').click();await p.waitForFunction(()=>document.getElementById('batch-status').textContent.includes('previewed against revision 0'));assert.match(await p.locator('#batch-status').innerText(),/previewed against revision 0.*No documents posted or payments created/);assert.equal(await p.locator('#batch-current').getAttribute('aria-pressed'),'true');assert.match(await p.locator('#batch-context').innerText(),/preview revision 0/);assert.equal(await p.evaluate(()=>sessionStorage.getItem('portfolio-phase2-connected-v1')),malformed)}]]);
  // Damaged current-state refusal is separately tested with an isolated native controller.
  // The public application receives no test hook or altered storage implementation.
  {
   const context=await browser.newContext({acceptDownloads:false,viewport:{width:390,height:900},reducedMotion:'reduce'}),monitor=await attach(context),p=await context.newPage();
   try{
    const url=base+'business-intelligence/invoice-batch.html',script=base+factoryBootstrapPath,malformed='{damaged';
    let served=0;
    const body=`import {mountBatch} from '../business-intelligence/invoice-batch-controller.js';
      const view=(await import('./factory-views/batch.js')).default;
      for(const ref of view.scripts){const el=document.createElement('script');el.src=new URL('../'+ref,import.meta.url).href;el.async=false;await new Promise((yes,no)=>{el.onload=yes;el.onerror=no;document.head.append(el)});}
      const root=document.getElementById('main'),key='portfolio-phase2-connected-v1',values=new Map([[key,'{damaged']]),writes=[];
      root.innerHTML=view.markup;
      const storage={getItem:k=>values.get(k)??null,setItem(k,v){writes.push(k);values.set(k,v);}};
      mountBatch(root,{native:globalThis,storage,batch(){throw Error('Unexpected batch write')},confirmChange(){throw Error('Unexpected confirmation')}});
      window.__cf02BatchNegative=()=>({raw:values.get(key),writes:[...writes]});`;
    await p.route(script,r=>{assert.equal(r.request().frame().url(),url);served++;return r.fulfill({status:200,contentType:'text/javascript',body});});
    await p.goto(url);await p.waitForFunction(()=>typeof window.__cf02BatchNegative==='function');await p.unroute(script);assert.equal(served,1);
    const before=await batchSnapshot(p);assert.equal(before.selection,'true');assert.equal(before.current,'false');await p.locator('#batch-current').click();
    assert.match(await p.locator('#batch-status').innerText(),/Action held; prior valid preview and saved journal preserved.*Saved purchasing journal unavailable/);
    assert.deepEqual(await batchSnapshot(p),before);assert.deepEqual(await p.evaluate(()=>window.__cf02BatchNegative()),{raw:malformed,writes:[]});
    const result=await monitor.inspect(p);assert.deepEqual(result.findings,[]);report.routes.push({route:'business-intelligence/invoice-batch.html',variant:'isolated damaged native source refusal',...result});
   }catch(e){record('isolated damaged batch',e)}finally{await context.close()}
  }
  await dynamic(browser,'work/workplace-planning/studio.html',[['built-in six desks',async p=>{await p.getByText('Try six additional shared desks',{exact:true}).click();await p.locator('#example-layout').click();assert.match(await p.locator('#draft-metrics').innerText(),/136 → 142/)}],['sealed proposal',async p=>{await p.locator('#renovation-review').click();await p.locator('#renovation-results').waitFor()}],['read-only brief',async p=>{await p.getByText('Read decision brief',{exact:true}).click();assert.ok(await p.locator('#brief-preview').isVisible())}]]);
  for(const p of publicFiles.filter(p=>/\.(m?js|html)$/.test(p))){const s=fs.readFileSync(path.join(root,p),'utf8');const types=[...new Set([...s.matchAll(/\b(localStorage|sessionStorage|indexedDB|document\.cookie|caches)\b/g)].map(m=>m[1]))];if(types.length)report.staticStorage.push({path:p,owner:owner(p),types});}
 }catch(e){record('audit',e)}finally{await browser?.close();server.kill();fs.writeFileSync(path.join(out,'route-matrix.json'),JSON.stringify({...report,catalogJournals:catalog.journals,remainingStorage:'CF02 pending; static token matches include nonexecuted source references and require owner review.'},null,2)+'\n');console.log(JSON.stringify({engine,publicPages:pages.length,routeStates:report.routes.length,positive:report.positive,staticStorageFiles:report.staticStorage.length,faults:report.faults}));if(report.faults.length)process.exitCode=1;}
})().catch(e=>{console.error(e);process.exitCode=1});
