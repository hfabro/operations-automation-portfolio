import factoryBootstrapPath from './factory-bootstrap-path.cjs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {selectBrowser} from './browser-engine.mjs';
const require=createRequire(import.meta.url),selection=selectBrowser(require(process.env.PLAYWRIGHT_MODULE||'playwright'));
const p='./bi-prototype/preview/',J=require(p+'journey-rules.js'),S=require(p+'report-scenarios.js'),M=require(p+'machine-rules.js'),W=require(p+'work-rules.js'),story=S.checkpoints(),held=J.serialize(story.held),settled=J.serialize(story.settled);
const newer=J.serialize(J.dispatch(story.settled,{id:'AFTER-REPORT',type:'stage',actor:'Requester',payload:{requestId:'AFTER-REPORT',itemId:'ITEM-FILTER',purposeId:'WORK-FILTER',quantity:1}})),changed=JSON.parse(settled);changed.commands.find(c=>c.type==='receive').payload.receiptReference='DIFFERENT-SAME-REVISION-RECEIPT';const sameRevision=JSON.stringify(changed);assert.equal(J.restore(sameRevision).revision,story.settled.revision);
const root=fileURLToPath(new URL('../',import.meta.url)),port=process.env.TEST_PORT||'4699',url=`http://127.0.0.1:${port}/operations-automation-portfolio/business-intelligence/business-report.html`,output=resolve(root,'tmp/bi-report-handoff',selection.name),keys=['portfolio-phase2-connected-v1','portfolio-phase2-machines-v1','portfolio-phase2-work-v1'],retained=[M.serialize(M.create()),W.serialize(W.create())];
const report={passed:false,engine:selection.name,checks:[],layouts:[],errors:[]},check=name=>report.checks.push(name);let browser,server,context,page;
const axe=await readFile(process.env.AXE_CORE_PATH||require.resolve('axe-core/axe.min.js'),'utf8');
async function createPage(){
 await context?.close();context=await browser.newContext({acceptDownloads:false});page=await context.newPage();page.on('pageerror',error=>report.errors.push(error.message));page.on('download',()=>report.errors.push('Unexpected report download'));page.on('filechooser',()=>report.errors.push('Unexpected report file chooser'));
}
const noTransfer=async()=>assert.equal(await page.locator('input[type=file],a[download],#report-checkpoint,#download-bi-model,#download-bi-evidence').count(),0);
const status=()=>page.locator('#report-source').innerText();
async function selected(){return page.evaluate(()=>({measure:document.querySelector('#selected-measure').textContent,center:document.querySelector('#report-cost-center').value,account:document.querySelector('#report-account').value,project:document.querySelector('#report-project').value,evidence:document.querySelector('#report-evidence').textContent,lineage:document.querySelector('#report-lineage').textContent}));}
async function inspect(){await page.selectOption('#report-cost-center','PROD-200');await page.locator('#report-evidence button').first().click();}
async function ready(id,target=page){await target.waitForFunction(id=>history.state?.factoryRoute===id&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'),id);}
async function confirm(selector,pattern,accept=true){let actual;await Promise.all([page.waitForEvent('dialog').then(async d=>{actual={type:d.type(),message:d.message()};if(accept&&actual.type==='confirm'&&pattern.test(actual.message))await d.accept();else await d.dismiss();}),page.locator(selector).click()]);assert.equal(actual.type,'confirm');assert.match(actual.message,pattern);}
const sentinel=keys.map(k=>'legacy:'+k);
const unchanged=async()=>assert.deepEqual(await page.evaluate(keys=>[localStorage,sessionStorage].map(store=>keys.map(k=>store.getItem(k))),keys),[sentinel,sentinel]);
// Run the actual mounted report adapter against an injected lease, not a recreated
// historical save-and-navigate callback. Faults can alter only the fixture's bytes.
// The navigation callback retains the exact target and invokes the real mount guard.
async function open(raw=null,current=false){
 await createPage();
 const address=url+(current?'?source=current&measure=paid':''),project=new URL('../',url).href,script=project+factoryBootstrapPath;
 const body=[
 "const view=(await import('./factory-views/report.js')).default;",
 "for(const ref of view.scripts){const el=document.createElement('script');el.src=new URL('../'+ref,import.meta.url).href;el.async=false;await new Promise((yes,no)=>{el.onload=yes;el.onerror=no;document.head.append(el);});}",
 "const {prepareFactoryMount}=await import('./factory-mounted-routes.js');",
 "const keys="+JSON.stringify(keys)+",values=new Map(keys.map((k,i)=>[k,"+JSON.stringify([raw,...retained])+"[i]]));",
 "let denied=false,forbid=false,drift,guardFailure=null,attempts=0,writes=0;const targets=[];",
 "const read=k=>{if(!values.has(k))throw Error('Unknown source');if(denied)throw new DOMException('Unavailable','SecurityError');return values.get(k);};",
 "const batch=(expected,next)=>{for(const [k,v] of Object.entries(expected))if(read(k)!==v)throw Error('Stale memory source: '+k);if(Object.keys(next).length){writes++;if(forbid)throw new DOMException('Full','QuotaExceededError');throw Error('Report has no write authority');}};",
 "const lease=Object.freeze({read,batch,assertActive(){},storage:Object.freeze({getItem:read})});",
 "const mount=await prepareFactoryMount('report');mount(document.getElementById('main'),{lease,entrySearch:"+JSON.stringify(current?'?source=current&measure=paid':'?source=current')+",navigate(target,guard){attempts++;if(drift!==undefined){values.set(keys[0],drift);drift=undefined;}try{guard?.();}catch(e){guardFailure=e.message;throw e;}targets.push(target);}});",
 "window.__cf02ReportFixture=Object.freeze({snapshot:()=>keys.map(k=>values.get(k)),replace:v=>values.set(keys[0],v),deny:v=>{denied=v;},forbid:()=>{forbid=true;},drift:v=>{drift=v;},trace:()=>({targets,attempts,writes,guardFailure})});"
 ].join('\n');
 let intercepted=0;await page.route(script,route=>{assert.equal(route.request().frame().url(),address);intercepted++;return route.fulfill({status:200,contentType:'text/javascript',body});});
 await page.goto(address);await page.waitForFunction(()=>!!window.__cf02ReportFixture);assert.equal(intercepted,1);await page.unroute(script);
 if(!current)await page.locator('#report-example').click();
 await noTransfer();
}
const snapshot=()=>page.evaluate(()=>window.__cf02ReportFixture.snapshot());
const set=raw=>page.evaluate(raw=>window.__cf02ReportFixture.replace(raw),raw);
const trace=()=>page.evaluate(()=>window.__cf02ReportFixture.trace());
const forbidWrites=()=>page.evaluate(()=>window.__cf02ReportFixture.forbid());
async function go(){
 await page.locator('#report-workflow').click();const result=await trace();
 assert.equal(result.targets.length,1);assert.equal(result.targets[0].route,'purchasing');
 assert.equal(result.targets[0].historyURL,new URL('connected-journey.html',url).href);assert.equal(result.writes,0);
}
async function guidedHeld(){
 const before=await selected(),bytes=await snapshot(),prior=await trace();
 await page.locator('#report-workflow').click();assert.match(await status(),/Guided example replacement is not admitted from reporting/);
 assert.deepEqual(await snapshot(),bytes);assert.deepEqual(await selected(),before);assert.deepEqual(await trace(),prior);
}
try{
 await mkdir(output,{recursive:true});server=spawn(process.execPath,[resolve(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:port,BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','pipe']});await new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',code=>no(Error('Preview exited '+code)));});browser=await selection.type.launch(selection.options);
 // Canonical public report: an absent current source remains absent. Guided
 // replacement cannot mutate it; the real explicit work example is cancellable.
 await createPage();await page.goto(url+'?source=current&measure=paid');await ready('report');await noTransfer();
 await page.evaluate(({keys,sentinel})=>{for(const store of [localStorage,sessionStorage])keys.forEach((k,i)=>store.setItem(k,sentinel[i]));window.__reportDocIdentity='one-document';},{keys,sentinel});
 assert.match(await status(),/journal revision 0/);await page.locator('#report-workflow').click();await ready('purchasing');assert.match(await page.locator('#journal-revision').innerText(),/Journal revision 0/);
 await page.locator('.bi-story-start').click();await ready('report');await page.locator('#report-example').click();await page.locator('[data-checkpoint=settled]').click();await inspect();let evidence=await selected();await page.locator('#report-workflow').click();assert.match(await status(),/Guided example replacement is not admitted/);assert.deepEqual(await selected(),evidence);await unchanged();
 await page.locator('.bi-story-continue').click();await ready('work');await confirm('#load-work-example',/^Replace all three fictional purchasing, maintenance and work journals/,false);assert.equal(await page.locator('#record-work').isDisabled(),true);
 await confirm('#load-work-example',/^Replace all three fictional purchasing, maintenance and work journals/);assert.equal(await page.locator('#record-work').isEnabled(),true);
 await page.getByRole('link',{name:/Inspect purchasing and acceptance/}).click();await ready('purchasing');
 const original=await page.locator('#journey-audit').textContent(),revision=await page.locator('#journal-revision').innerText();assert.match(revision,/Journal revision 3/);
 await page.locator('.bi-story-start').click();await ready('report');assert.match(await status(),/journal revision 3/);
 await page.locator('#report-workflow').click();await ready('purchasing');assert.equal(await page.locator('#journey-audit').textContent(),original);assert.equal(await page.evaluate(()=>window.__reportDocIdentity),'one-document');await unchanged();
 const tab=await context.newPage();await tab.goto(url+'?source=current&measure=paid');await ready('report',tab);assert.match(await tab.locator('#report-source').innerText(),/journal revision 0/);await tab.close();
 await page.reload();await ready('purchasing');assert.match(await page.locator('#journal-revision').innerText(),/Journal revision 0/);await noTransfer();
 check('Actual canonical current report handoff is read-only, guided mutation refused, explicit linked example cancel/confirm, temporary same-document round trip and fresh tab/reload');
 await open(settled+'\n',true);await inspect();await forbidWrites();await go();assert.deepEqual(await snapshot(),[settled+'\n',...retained]);check('Current-source resume navigates without writing or normalizing exact checkpoint bytes even when writes are denied');
 await open(null,true);await forbidWrites();await go();assert.deepEqual(await snapshot(),[null,...retained]);check('Resuming an absent current journal does not manufacture a saved empty checkpoint');
 for(const raw of [newer,sameRevision,null,'','{invalid',settled+'\n']){await open(settled,true);await inspect();const before=await selected();await set(raw);await page.locator('#report-workflow').click();assert.match(await status(),/changed since this report was loaded/);assert.deepEqual(await snapshot(),[raw,...retained]);assert.deepEqual(await selected(),before);assert.deepEqual(await trace(),{targets:[],attempts:0,writes:0,guardFailure:null});}
 check('Newer/same-revision commands, deletion, damage and exact-text drift block stale current resume while preserving selected evidence');
 await open(settled,true);await set(newer);await page.locator('#report-workflow').click();await page.locator('#report-refresh').click();assert.match(await status(),new RegExp('journal revision '+J.restore(newer).revision));await forbidWrites();await go();assert.deepEqual(await snapshot(),[newer,...retained]);check('Explicit refresh adopts newer progress and resumes it without writing');
 // D3h admitted no guided writes from report. Preserve the original scenario
 // selection, all raw values and rejection invariants rather than resurrecting
 // the legacy confirmation/save path in a mock controller.
 for(const raw of [null,held,'','{invalid',newer,settled]){await open(raw);await page.locator('[data-checkpoint=settled]').click();await inspect();await forbidWrites();await guidedHeld();}
 check('Guided handoff cannot create, rewrite or normalize absent, matching, damaged or newer purchasing bytes; selected unfiltered source remains distinct');
 for(const raw of ['', '{invalid']){await open(raw,true);assert.equal(await page.locator('#report-workflow').isDisabled(),true);assert.equal(await page.locator('#financial-heading').isVisible(),false);assert.match(await status(),/No financial figures or guided examples are substituted/);assert.deepEqual(await snapshot(),[raw,...retained]);await page.locator('#report-example').click();assert.equal(await page.locator('#financial-heading').isVisible(),true);assert.match(await status(),/Guided example/);await page.locator('[data-checkpoint=settled]').click();await inspect();await guidedHeld();}
 check('Unavailable current sources remain held until explicit example selection; guided inspection cannot replace damaged source');
 await open(held,true);await page.locator('#report-example').click();await page.locator('[data-checkpoint=settled]').click();await guidedHeld();await page.locator('#report-current').click();assert.match(await status(),new RegExp('journal revision '+story.held.revision));await go();assert.deepEqual(await snapshot(),[held,...retained]);check('Explicit example selection preserves native current-source identity and maintenance/work isolation');
 // The public adapter checks the captured source again at actual navigation
 // commitment. Inject a change between initial snapshot and that guard.
 for(const raw of [newer,sameRevision,null,'','{changed',settled+'\n']){await open(settled,true);await inspect();const before=await selected();await page.evaluate(raw=>window.__cf02ReportFixture.drift(raw),raw);await page.locator('#report-workflow').click();assert.match(await status(),/Stale memory source/);const result=await trace();assert.equal(result.attempts,1);assert.equal(result.targets.length,0);assert.equal(result.writes,0);assert.match(result.guardFailure,/Stale memory source/);assert.deepEqual(await snapshot(),[raw,...retained]);assert.deepEqual(await selected(),before);}
 check('Changes between initial validation and navigation commitment refuse handoff without writes or partial evidence mutation');
 await open(settled,true);const beforeRead=await selected();await page.evaluate(()=>window.__cf02ReportFixture.deny(true));await page.locator('#report-workflow').click();assert.match(await status(),/Workflow handoff blocked/);assert.deepEqual(await selected(),beforeRead);await page.evaluate(()=>window.__cf02ReportFixture.deny(false));assert.deepEqual(await snapshot(),[settled,...retained]);await forbidWrites();await go();check('Unreadable source blocks handoff; readable retry navigates without write authority');
 await open(settled);await forbidWrites();await guidedHeld();await page.locator('#report-current').click();await go();assert.deepEqual(await snapshot(),[settled,...retained]);check('Former replacement write-failure path is now an unconditional guided refusal; current resume succeeds with writes prohibited');
 for(const theme of ['light','dark'])for(const width of [320,1440]){await open(settled,true);await page.emulateMedia({colorScheme:theme});await page.setViewportSize({width,height:1000});await set(newer);await page.locator('#report-workflow').click();await page.evaluate(axe);assert.deepEqual(await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>v.id)),[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);report.layouts.push({theme,width,passed:true});}check('Blocked-source report passes four responsive automated accessibility screens');
 assert.deepEqual(report.errors,[]);report.passed=true;console.log(JSON.stringify(report));
}catch(error){report.failure=error.stack;process.exitCode=1;console.error(error);}finally{await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();server?.kill();}
