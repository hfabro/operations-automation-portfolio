import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {selectBrowser} from './browser-engine.mjs';
const require=createRequire(import.meta.url),root=fileURLToPath(new URL('../',import.meta.url));
const selection=selectBrowser(require(process.env.PLAYWRIGHT_MODULE||'playwright')),E=require('./bi-prototype/preview/data-methods-export.js'),D=require('./bi-prototype/preview/data-methods-model.js'),J=require('./bi-prototype/preview/journey-rules.js'),S=require('./bi-prototype/preview/report-scenarios.js');
const axe=await readFile(process.env.AXE_CORE_PATH||require.resolve('axe-core/axe.min.js'),'utf8'),port=process.env.TEST_PORT||'4481',url=`http://127.0.0.1:${port}/operations-automation-portfolio/business-intelligence/data-and-methods.html`;
const output=resolve(root,'tmp/bi-table-export',selection.name),keys=['portfolio-phase2-connected-v1','portfolio-phase2-machines-v1','portfolio-phase2-work-v1'];
const report={passed:false,engine:selection.name,checks:[],layouts:[],errors:[],transfers:[],policyViolations:[],toolPolicyViolations:[]},check=name=>report.checks.push(name);
const ready=page=>page.waitForFunction(()=>document.getElementById('handoff-controls').getAttribute('aria-busy')==='false'&&document.getElementById('handoff-status').textContent.startsWith('Six validated tables'));
const noTransfer=async page=>assert.equal(await page.locator('#methods-download,#methods-csv,#methods-manifest,#methods-tables,input[type=file],a[download]').count(),0);
const cell=value=>value===null||value===undefined?'—':typeof value==='object'?JSON.stringify(value):String(value);
async function observe(page){
 page.on('pageerror',error=>report.errors.push(error.message));for(const event of ['filechooser','download'])page.on(event,()=>report.transfers.push(event));
 await page.exposeFunction('recordMethodsPolicy',item=>{if(selection.name==='webkit'&&item.phase==='screenshot'&&item.directive==='style-src-elem'&&item.blocked==='inline'&&!item.source)report.toolPolicyViolations.push(item);else report.policyViolations.push(item);});
 await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',event=>window.recordMethodsPolicy({directive:event.violatedDirective,blocked:event.blockedURI,source:event.sourceFile,phase:window.__methodsPhase||'runtime'})));
}
async function compareTable(page,state,choice,id){
 const model=D.inspect(state),contract=model.contracts.find(row=>row.id===id),fields=Object.keys(contract.fields),expected=model.tables[id],projection=await E.prepare(state,choice);
 await page.selectOption('#methods-table',id);assert.deepEqual(await page.locator('#model-records th').allTextContents(),fields);assert.deepEqual(await page.locator('#table-fields dt').allTextContents(),fields);assert.deepEqual(await page.locator('#table-fields dd').allTextContents(),Object.values(contract.fields));
 assert.match(await page.locator('#table-grain').innerText(),new RegExp('Key: '+contract.key));assert.ok((await page.locator('#table-owner').innerText()).includes(contract.owner));
 const rows=[];for(;;){rows.push(...await page.locator('#model-records tbody tr').evaluateAll(trs=>trs.map(tr=>[...tr.cells].map(td=>td.textContent))));if(await page.locator('#methods-next').isDisabled())break;await page.locator('#methods-next').press('Enter');}
 assert.deepEqual(rows,expected.map(row=>fields.map(field=>cell(row[field]))));assert.match(await page.locator('#handoff-table-summary').innerText(),new RegExp('all '+expected.length+' rows'));assert.match(await page.locator('#handoff-table-summary').innerText(),new RegExp('revision '+state.revision));assert.ok((await page.locator('#handoff-table-summary').innerText()).includes(projection.manifest.source.checkpointSha256.slice(0,12)));
 while(!await page.locator('#methods-previous').isDisabled())await page.locator('#methods-previous').press('Enter');await noTransfer(page);
}
let browser,server;await mkdir(output,{recursive:true});
try{
 server=spawn(process.execPath,[resolve(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:port,BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','pipe']});
 await new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',code=>no(Error('Preview exited '+code)));});
 browser=await selection.type.launch(selection.options);report.browser=browser.version();
 for(const theme of ['light','dark']){
  const context=await browser.newContext({acceptDownloads:false,reducedMotion:'reduce',colorScheme:theme});
  await context.addInitScript(({theme,keys})=>{localStorage.setItem('portfolio-theme',theme);for(const key of keys)sessionStorage.setItem(key,'preserve-handoff-'+key);},{theme,keys});
  const page=await context.newPage();await observe(page);assert.equal((await page.goto(url)).status(),200);await ready(page);
  const held=S.checkpoints().held;assert.equal(await page.locator('#methods-table option').count(),6);
  for(const contract of D.contracts)await compareTable(page,held,'held',contract.id);
  check(theme+': six native tables, exact rows, keys, dictionary, owner, and source identity reconcile to pure projection');
  await page.getByText('Inspect without changing what the records mean',{exact:true}).click();
  for(const width of [320,375,390,768,1024,1440]){
   await page.setViewportSize({width,height:1000});await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,theme+' '+width);
   if([390,1440].includes(width)){await page.evaluate(axe);assert.deepEqual(await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(row=>({id:row.id,targets:row.nodes.map(node=>node.target)}))),[]);
    await page.evaluate(()=>window.__methodsPhase='screenshot');await page.screenshot({path:resolve(output,theme+'-'+width+'.png'),fullPage:true});await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{window.__methodsPhase='runtime';resolve();}))));}
   report.layouts.push({theme,width});
  }
  check(theme+': six responsive layouts, accessible guidance and native controls');
  await page.selectOption('#methods-source','settled');await ready(page);const settled=S.checkpoints().settled;
  await page.selectOption('#methods-measure','paid');assert.match(await page.locator('#measure-value').innerText(),/\$3,750\.00/);assert.equal(D.inspect(settled).totals.paid,375000);await compareTable(page,settled,'settled','costRows');await compareTable(page,settled,'settled','documents');
  assert.deepEqual(await page.evaluate(keys=>keys.map(key=>sessionStorage.getItem(key)),keys),keys.map(key=>'preserve-handoff-'+key));
  check(theme+': settled source changes identity and totals, financial stage does not filter table rows, journals unchanged');await context.close();
 }
 const context=await browser.newContext({acceptDownloads:false,reducedMotion:'reduce'}),page=await context.newPage();await observe(page);
 let state=J.create();for(let index=0;index<15;index++)state=J.dispatch(state,{id:'EXPORT-CMD-'+index,type:'importDocument',actor:J.roles.importDocument,payload:{documentId:'EXPORT-DOC-'+index,supplierId:'SYN-SUP-01',number:'EXPORT-REF-'+index,currency:'USD',declaredNetCents:100,sourceLabel:'Fictional full-table coverage',lines:[{poLineId:'UNKNOWN-PO',quantity:1,priceCents:100}]}});
 const raw=J.serialize(state);
 // Exact source fixture is admitted only inside this intercepted native-controller test.
 const fixtureURL=url+'?source=current',project=new URL('../',url).href,script=project+'scripts/factory-bootstrap.js';
 const fixtureModule=`
 const view=(await import('./factory-views/methods.js')).default;
 const foundation=(await import('./factory-views/executive.js')).default;
 for(const ref of new Set([...foundation.scripts,...view.scripts])){
  const node=document.createElement('script');node.src=new URL('../'+ref,import.meta.url).href;node.async=false;
  await new Promise((resolve,reject)=>{node.onload=resolve;node.onerror=reject;document.head.append(node);});
 }
 const {mountMethods}=await import('../business-intelligence/data-and-methods-controller.js');
 const key='portfolio-phase2-connected-v1';let raw=JSON.parse(${JSON.stringify(JSON.stringify(raw))});
 const read=k=>{if(k!==key)throw Error('Fixture source outside scope');return raw;};
 window.__cf02MethodsFixture=Object.freeze({read:()=>raw,replace:value=>{raw=value;}});
 mountMethods(document.getElementById('main'),{native:globalThis,read,entrySearch:location.search,assertSnapshot(expected){for(const [k,value] of Object.entries(expected))if(read(k)!==value)throw Error('Fixture source changed');}});
 `;
 let intercepted=0;
 await page.route(script,route=>{if(route.request().frame().url()!==fixtureURL)return route.abort();intercepted++;return route.fulfill({status:200,contentType:'text/javascript',body:fixtureModule});});
 await page.goto(fixtureURL);await page.waitForFunction(()=>!!window.__cf02MethodsFixture);assert.equal(intercepted,1);await page.unroute(script);await ready(page);await page.selectOption('#methods-table','documents');assert.equal(await page.locator('#model-records tbody tr').count(),12);await compareTable(page,state,'current','documents');assert.equal(D.inspect(state).tables.documents.length,15);assert.equal(await page.evaluate(()=>window.__cf02MethodsFixture.read()),raw);
 check('All fifteen current documents are keyboard-inspectable beyond the first twelve rows, saved evidence unchanged');
 await page.evaluate(()=>{window.originalTableProjection=window.DataMethodsExport.prepare;window.DataMethodsExport.prepare=(state,choice)=>choice==='held'?new Promise((resolve,reject)=>{window.releaseHeldProjection=()=>window.originalTableProjection(state,choice).then(value=>{resolve(value);return value;},reject);}):window.originalTableProjection(state,choice);});
 await page.selectOption('#methods-source','held');await page.waitForFunction(()=>typeof window.releaseHeldProjection==='function');assert.equal(await page.locator('#handoff-controls').getAttribute('aria-busy'),'true');assert.equal(await page.locator('#handoff-table-summary').innerText(),'');
 await page.selectOption('#methods-source','settled');await ready(page);await page.evaluate(()=>window.releaseHeldProjection());await compareTable(page,S.checkpoints().settled,'settled','documents');
 check('A delayed older source identity cannot replace a newer selected checkpoint');
 await page.selectOption('#methods-source','held');await page.waitForFunction(()=>document.getElementById('handoff-controls').getAttribute('aria-busy')==='true');
 await page.evaluate(()=>window.__cf02MethodsFixture.replace('{invalid checkpoint'));await page.selectOption('#methods-source','current');await page.evaluate(()=>window.releaseHeldProjection());
 assert.equal(await page.locator('#methods-content').isVisible(),false);assert.equal(await page.locator('#handoff-table-summary').textContent(),'');assert.equal(await page.locator('#model-records tbody tr').count(),0);await noTransfer(page);assert.equal(await page.evaluate(()=>window.__cf02MethodsFixture.read()),'{invalid checkpoint');check('Corrupt source clears visible rows/identity; delayed prior completion cannot revive evidence or overwrite storage');
 await page.evaluate(()=>window.__cf02MethodsFixture.replace(''));await page.locator('#methods-refresh').click();assert.match(await page.locator('#methods-status').innerText(),/Source unavailable:/);assert.equal(await page.locator('#methods-content').isVisible(),false);await noTransfer(page);assert.equal(await page.evaluate(()=>window.__cf02MethodsFixture.read()),'');check('Empty string is damaged evidence, not an absent or valid empty journal');
 await page.evaluate(()=>{window.DataMethodsExport.prepare=window.originalTableProjection;window.__cf02MethodsFixture.replace(null);});await page.locator('#methods-refresh').click();await ready(page);assert.match(await page.locator('#methods-status').innerText(),/empty journal/);assert.equal(await page.locator('#methods-checks [data-result=empty]').count(),14);for(const contract of D.contracts)await compareTable(page,J.create(),'current',contract.id);
 assert.equal(await page.evaluate(()=>window.__cf02MethodsFixture.read()),null);check('Absent current journal has explicit empty tables and checks without example substitution');
 const original=S.checkpoints().held,changed=JSON.parse(J.serialize(original));changed.commands.find(row=>row.type==='receive').payload.receiptReference='SAME-REVISION-OTHER-RECEIPT';const changedState=J.restore(JSON.stringify(changed));assert.equal(changedState.revision,original.revision);
 const originalRaw=J.serialize(original),changedRaw=J.serialize(changedState);await page.evaluate(raw=>window.__cf02MethodsFixture.replace(raw),originalRaw);await page.locator('#methods-refresh').click();await ready(page);await compareTable(page,original,'current','documents');const previous=await page.locator('#handoff-table-summary').innerText();
 await page.evaluate(raw=>window.__cf02MethodsFixture.replace(raw),changedRaw);await page.locator('#methods-refresh').click();await ready(page);await compareTable(page,changedState,'current','documents');assert.notEqual(await page.locator('#handoff-table-summary').innerText(),previous);assert.equal(await page.evaluate(()=>window.__cf02MethodsFixture.read()),changedRaw);check('Same-revision changed content changes validated source identity without writing journals');await context.close();
 const failure=await browser.newContext({acceptDownloads:false});await failure.route('**/data-methods-export.js',route=>route.fulfill({contentType:'text/javascript',body:'window.DataMethodsExport={prepare:async()=>{throw Error("Projection dependency unavailable for this explicit test");}};'}));const failed=await failure.newPage();await observe(failed);await failed.goto(url);await failed.waitForFunction(()=>document.getElementById('handoff-status').textContent.includes('Inspection identity unavailable:'));
 assert.equal(await failed.locator('#methods-content').isVisible(),true);assert.equal(await failed.locator('#handoff-table-summary').innerText(),'');assert.ok(await failed.locator('#model-records tbody tr').count()>0);await noTransfer(failed);await failure.close();check('Unavailable identity projection retains native inspection without stale or substituted identity');
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.policyViolations,[]);assert.deepEqual(report.transfers,[]);report.passed=true;
}catch(error){report.failure=error.stack;process.exitCode=1;console.error(error.message.slice(0,1800));}
finally{await browser?.close();server?.kill();await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2)+'\n');if(report.passed)console.log('PASS '+selection.name+': '+report.layouts.length+' model inspection layouts and '+report.checks.length+' source/row/race/recovery groups.');}
