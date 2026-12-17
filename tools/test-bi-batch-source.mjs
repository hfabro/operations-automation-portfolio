import factoryBootstrapPath from './factory-bootstrap-path.cjs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {selectBrowser} from './browser-engine.mjs';
const require=createRequire(import.meta.url),selection=selectBrowser(require(process.env.PLAYWRIGHT_MODULE||'playwright'));
const J=require('./bi-prototype/preview/journey-rules.js'),X=require('./bi-prototype/preview/batch-scenarios.js'),M=require('./bi-prototype/preview/machine-rules.js'),W=require('./bi-prototype/preview/work-rules.js');
const root=fileURLToPath(new URL('../',import.meta.url)),port=process.env.TEST_PORT||'4697',base=`http://127.0.0.1:${port}/operations-automation-portfolio/business-intelligence/`,output=resolve(root,'tmp/bi-batch-source',selection.name),keys=['portfolio-phase2-connected-v1','portfolio-phase2-machines-v1','portfolio-phase2-work-v1'];
const seed=J.serialize(X.example().journey),other=J.serialize(J.dispatch(J.create(),{id:'OTHER',type:'stage',actor:'Requester',payload:{requestId:'OTHER',itemId:'ITEM-FILTER',purposeId:'WORK-FILTER',quantity:1}})),retained=[M.serialize(M.create()),W.serialize(W.create())];
const report={passed:false,engine:selection.name,checks:[],layouts:[],errors:[]},check=name=>report.checks.push(name);let browser,server,context,page;
const axe=await readFile(process.env.AXE_CORE_PATH||require.resolve('axe-core/axe.min.js'),'utf8');
// Exact and damaged checkpoints are admitted only inside an intercepted native controller fixture.
async function open(raw=null,init){
 await context?.close();context=await browser.newContext({acceptDownloads:false});if(init)await context.addInitScript(init);
 page=await context.newPage();page.on('pageerror',error=>report.errors.push(error.message));
 const url=base+'invoice-batch.html',project=new URL('../',url).href,script=project+factoryBootstrapPath;
 const body=`
 const foundation=(await import('./factory-views/executive.js')).default,view=(await import('./factory-views/batch.js')).default;
 for(const ref of new Set([...foundation.scripts,...view.scripts])){
  const el=document.createElement('script');el.src=new URL('../'+ref,import.meta.url).href;el.async=false;
  await new Promise((yes,no)=>{el.onload=yes;el.onerror=no;document.head.append(el);});
 }
 const keys=${JSON.stringify(keys)},values=new Map(keys.map((k,i)=>[k,JSON.parse(${JSON.stringify(JSON.stringify([raw,...retained]))})[i]]));
 const {mountBatch}=await import('../business-intelligence/invoice-batch-controller.js');
 let readDenied=false,writeDenied=false;
 const storage=Object.freeze({getItem(k){if(readDenied)throw new DOMException('Unavailable','SecurityError');return values.get(k)??null;},setItem(k,v){if(k!==keys[0])throw Error('Fixture write outside scope');if(writeDenied)throw new DOMException('Full','QuotaExceededError');values.set(k,v);}});
 window.__cf02BatchFixture=Object.freeze({read:k=>values.get(k)??null,replace:v=>values.set(keys[0],v),denyRead:()=>{readDenied=true;},denyWrite:()=>{writeDenied=true;}});
 mountBatch(document.getElementById('main'),{native:globalThis,storage,confirmChange:message=>window.confirm(message)});
 `;
 let intercepted=0;
 await page.route(script,route=>{if(route.request().frame().url()!==url)return route.abort();intercepted++;return route.fulfill({status:200,contentType:'text/javascript',body});});
 await page.goto(url);await page.waitForFunction(()=>!!window.__cf02BatchFixture);assert.equal(intercepted,1);await page.unroute(script);
}
const snapshot=()=>page.evaluate(keys=>keys.map(key=>window.__cf02BatchFixture.read(key)),keys);
const status=()=>page.locator('#batch-status').innerText();
async function previewEvidence(){assert.equal(await page.locator('input[type=file],a[download],#download-batch-preview').count(),0);return JSON.stringify({csv:await page.locator('#batch-csv').inputValue(),reference:await page.locator('#batch-reference').inputValue(),context:await page.locator('#batch-context').textContent(),counts:await page.locator('#batch-counts').textContent(),queue:await page.locator('#batch-queues').textContent(),rows:await page.locator('#batch-documents').textContent(),effects:await page.locator('#batch-existing-effects').textContent()});}
try{
 await mkdir(output,{recursive:true});server=spawn(process.execPath,[resolve(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:port,BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','pipe']});await new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',code=>no(Error('Preview exited '+code)));});browser=await selection.type.launch(selection.options);
 // Exercise the actual volatile batch gate before switching to isolated faults.
 const real=await browser.newContext({acceptDownloads:false});
 const realPage=await real.newPage();await realPage.goto(base+'invoice-batch.html');
 await realPage.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
 assert.equal(await realPage.locator('#stage-batch').isDisabled(),true);
 await realPage.locator('#preview-batch').click();assert.equal(await realPage.locator('#stage-batch').isEnabled(),true);
 realPage.once('dialog',d=>d.dismiss());await realPage.locator('#stage-batch').click();
 assert.match(await realPage.locator('#batch-context').innerText(),/Guided purchasing seed/);
 realPage.once('dialog',d=>d.accept());await realPage.locator('#stage-batch').click();
 assert.match(await realPage.locator('#batch-status').innerText(),/staged atomically/);
 await realPage.locator('#stage-batch').click();assert.match(await realPage.locator('#batch-status').innerText(),/already staged/);
 assert.deepEqual(await realPage.evaluate(keys=>keys.map(k=>sessionStorage.getItem(k)),keys),[null,null,null]);
 await real.close();check('Canonical volatile batch requires preview, cancellation, confirmation and idempotency without persistent journals');
 await open();assert.deepEqual(await snapshot(),[null,...retained]);await page.locator('#stage-batch').click();assert.match(await status(),/staged atomically/);const staged=(await snapshot())[0],stagedState=J.restore(staged);assert.equal(stagedState.documents.length,8);assert.equal(stagedState.documents.reduce((n,d)=>n+d.lines.length,0),9);assert.equal(stagedState.erp.lines.flatMap(line=>line.invoices||[]).length,0);assert.deepEqual((await snapshot()).slice(1),retained);check('Missing source permits explicit guided staging of eight headers/nine lines without touching maintenance/work or posting');
 await page.locator('#stage-batch').click();assert.match(await status(),/already staged/);assert.equal((await snapshot())[0],staged);check('Retry remains idempotent');
 const newer=J.serialize(J.dispatch(stagedState,{id:'AFTER-BATCH',type:'stage',actor:'Requester',payload:{requestId:'AFTER-BATCH',itemId:'ITEM-FILTER',purposeId:'WORK-FILTER',quantity:1}}));await page.evaluate(raw=>window.__cf02BatchFixture.replace(raw),newer);await page.locator('#stage-batch').click();assert.match(await status(),/already staged/);assert.deepEqual(await snapshot(),[newer,...retained]);check('Idempotent retry preserves unrelated newer purchasing actions');
 for(const damaged of ['', '{invalid']){await open(damaged);const before=await previewEvidence();await page.locator('#stage-batch').click();assert.match(await status(),/Saved purchasing journal unavailable/);await page.locator('#batch-current').click();assert.match(await status(),/Saved purchasing journal unavailable/);assert.equal(await page.locator('#batch-example').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('#batch-current').getAttribute('aria-pressed'),'false');assert.equal(await previewEvidence(),before);assert.deepEqual(await snapshot(),[damaged,...retained]);check((damaged===''?'Empty':'Malformed')+' saved source blocks guided/current staging and retains the explicitly labelled guided preview');}
 await open(seed);await page.locator('#batch-current').click();const changed=JSON.parse(seed);changed.commands.find(command=>command.type==='receive').payload.receiptReference='SAME-REVISION-DIFFERENT-RECEIPT';const changedRaw=JSON.stringify(changed);assert.equal(J.restore(changedRaw).revision,J.restore(seed).revision);await page.evaluate(raw=>window.__cf02BatchFixture.replace(raw),changedRaw);await page.locator('#stage-batch').click();assert.match(await status(),/Preview this batch again/);assert.deepEqual(await snapshot(),[changedRaw,...retained]);await page.locator('#preview-batch').click();await page.locator('#stage-batch').click();assert.match(await status(),/staged atomically/);assert(J.restore((await snapshot())[0]).receipts.some(receipt=>receipt.reference==='SAME-REVISION-DIFFERENT-RECEIPT'));check('Same-revision command drift requires a fresh current preview and retains the changed receipt');
 await open(other);page.once('dialog',dialog=>dialog.dismiss());await page.locator('#stage-batch').click();assert.deepEqual(await snapshot(),[other,...retained]);page.once('dialog',dialog=>dialog.accept());await page.locator('#stage-batch').click();assert.match(await status(),/staged atomically/);assert.deepEqual(await snapshot(),[staged,...retained]);check('Guided replacement cancellation preserves all journals; confirmed unchanged replacement affects only purchasing');
 for(const [label,raw]of [['valid same-revision',other+'\n'],['missing',null],['empty',''],['malformed','{changed']]){await open(other);const before=await previewEvidence();await page.evaluate(({key,raw})=>{window.confirmInvoked=false;window.confirm=()=>{window.confirmInvoked=true;window.__cf02BatchFixture.replace(raw);return true;};},{key:keys[0],raw});await page.locator('#stage-batch').click();assert.equal(await page.evaluate(()=>window.confirmInvoked),true);assert.match(await status(),/changed during staging/);assert.deepEqual(await snapshot(),[raw,...retained]);assert.equal(await previewEvidence(),before);assert.equal(await page.locator('#batch-example').getAttribute('aria-pressed'),'true');check(label+' source change during confirmation blocks replacement and preserves preview and all saved values');}
 await open(seed);const before=await previewEvidence();await page.evaluate(()=>{window.__cf02BatchFixture.denyWrite();});await page.locator('#stage-batch').click();assert.match(await status(),/prior valid preview and saved journal preserved/);assert.deepEqual(await snapshot(),[seed,...retained]);assert.equal(await previewEvidence(),before);check('Failed save leaves the prior preview and all journals unchanged');
 await open();await page.evaluate(()=>{window.__cf02BatchFixture.denyRead();});await page.locator('#stage-batch').click();assert.match(await status(),/Action held/);assert.equal(await page.locator('#batch-example').getAttribute('aria-pressed'),'true');check('Unreadable storage blocks staging without pretending the guided preview is current progress');
 for(const theme of ['light','dark'])for(const width of [320,1440]){await open('');await page.emulateMedia({colorScheme:theme});await page.setViewportSize({width,height:1000});await page.locator('#stage-batch').click();await page.evaluate(axe);assert.deepEqual(await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>v.id)),[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);report.layouts.push({theme,width,passed:true});}check('Held-source state passes four responsive automated accessibility screens');
 assert.deepEqual(report.errors,[]);report.passed=true;console.log(JSON.stringify(report));
}catch(error){report.failure=error.stack;process.exitCode=1;console.error(error);}finally{await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();server?.kill();}
