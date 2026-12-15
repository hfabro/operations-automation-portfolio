import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {selectBrowser} from './browser-engine.mjs';
const require=createRequire(import.meta.url),root=fileURLToPath(new URL('../',import.meta.url));
const selection=selectBrowser(require(process.env.PLAYWRIGHT_MODULE||'playwright')),E=require('./bi-prototype/preview/data-methods-export.js'),J=require('./bi-prototype/preview/journey-rules.js'),S=require('./bi-prototype/preview/report-scenarios.js'),D=require('./bi-prototype/preview/data-methods-model.js');
const axe=await readFile(process.env.AXE_CORE_PATH||require.resolve('axe-core/axe.min.js'),'utf8'),port=process.env.TEST_PORT||'4481',url=`http://127.0.0.1:${port}/operations-automation-portfolio/business-intelligence/data-and-methods.html`;
const output=resolve(root,'tmp/bi-table-export',selection.name),keys=['portfolio-phase2-connected-v1','portfolio-phase2-machines-v1','portfolio-phase2-work-v1'];
const report={passed:false,engine:selection.name,checks:[],layouts:[],errors:[]},check=name=>report.checks.push(name);
const ready=page=>page.waitForFunction(()=>document.getElementById('handoff-controls').getAttribute('aria-busy')==='false'&&document.getElementById('handoff-status').textContent.includes('populations and their source identity are verified'));
const noTransfers=async page=>assert.equal(await page.locator('#methods-download,#methods-csv,#methods-manifest,#methods-tables,input[type=file],a[download]').count(),0);
const cell=value=>value===null||value===undefined?'—':typeof value==='object'?JSON.stringify(value):String(value);
async function inspectRows(page,inspection,id){
 await page.selectOption('#methods-table',id);const contract=inspection.contracts.find(c=>c.id===id),fields=Object.keys(contract.fields),expected=inspection.tables[id].map(row=>fields.map(key=>cell(row[key])));
 assert.deepEqual(await page.locator('#model-records th').allTextContents(),fields);assert.deepEqual(await page.locator('#table-fields dt').allTextContents(),fields);assert.deepEqual(await page.locator('#table-fields dd').allTextContents(),Object.values(contract.fields));
 const read=()=>page.locator('#model-records tbody tr').evaluateAll(rows=>rows.map(row=>Array.from(row.cells,td=>td.textContent)));let actual=await read();
 assert.equal(await page.locator('#methods-previous').isDisabled(),true);
 while(await page.locator('#methods-next').isEnabled()){await page.locator('#methods-next').press('Enter');assert.equal(await page.locator('#sample-summary').evaluate(el=>el===document.activeElement),true);actual.push(...await read());}
 assert.deepEqual(actual,expected);if(expected.length>12){await page.locator('#methods-previous').press('Enter');assert.equal(await page.locator('#sample-summary').evaluate(el=>el===document.activeElement),true);assert.deepEqual(await read(),expected.slice(0,12));}
}
function guard(page){const events=[];for(const event of ['filechooser','download'])page.on(event,()=>events.push(event));page.on('pageerror',error=>report.errors.push(error.message));return events;}
let browser,server;
await mkdir(output,{recursive:true});
try{
 server=spawn(process.execPath,[resolve(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:port,BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','pipe']});
 await new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',code=>no(Error('Preview exited '+code)));});
 browser=await selection.type.launch(selection.options);report.browser=browser.version();
 for(const theme of ['light','dark']){
  const context=await browser.newContext({acceptDownloads:false,reducedMotion:'reduce',colorScheme:theme});
  await context.addInitScript(({theme,keys})=>{localStorage.setItem('portfolio-theme',theme);for(const key of keys)sessionStorage.setItem(key,'preserve-handoff-'+key);},{theme,keys});
  const page=await context.newPage(),events=guard(page);
  assert.equal((await page.goto(url)).status(),200);await ready(page);
  const native=D.inspect(S.checkpoints().held),expected=await E.prepare(S.checkpoints().held,'held');await noTransfers(page);
  for(const table of expected.manifest.tables){
   await inspectRows(page,native,table.id);
   const summary=await page.locator('#handoff-table-summary').innerText();assert.match(summary,new RegExp('all '+table.rowCount+' rows'));assert.ok(summary.includes('revision '+expected.manifest.source.journalRevision));assert.ok(summary.includes(expected.manifest.source.checkpointSha256.slice(0,12)));assert.doesNotMatch(summary,/undefined/);
  }
  check(theme+': all six tables, exact native rows, field dictionary and source fingerprint reconcile on screen');
  await page.locator('#handoff-controls').scrollIntoViewIfNeeded();await page.getByText('Keep the meaning of the records intact',{exact:true}).click();
  for(const width of [320,375,390,768,1024,1440]){
   await page.setViewportSize({width,height:1000});await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,theme+' '+width);
   if([390,1440].includes(width)){
    await page.evaluate(axe);assert.deepEqual(await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(row=>({id:row.id,targets:row.nodes.map(node=>node.target)}))),[]);
    await page.screenshot({path:resolve(output,theme+'-'+width+'.png'),fullPage:true});
   }
   report.layouts.push({theme,width});
  }
  check(theme+': six responsive layouts, accessible expanded model guidance and native controls');
  await page.selectOption('#methods-source','settled');await ready(page);const settled=await E.prepare(S.checkpoints().settled,'settled');assert.equal(settled.manifest.totals.paid,375000);assert.match(await page.locator('#handoff-table-summary').innerText(),/Source settled/);assert.ok((await page.locator('#handoff-table-summary').innerText()).includes(settled.manifest.source.checkpointSha256.slice(0,12)));
  await page.selectOption('#methods-measure','paid');assert.match(await page.locator('#measure-value').innerText(),/Cash paid · \$3,750\.00/);await inspectRows(page,D.inspect(S.checkpoints().settled),'costRows');await noTransfers(page);
  assert.deepEqual(await page.evaluate(keys=>keys.map(key=>sessionStorage.getItem(key)),keys),keys.map(key=>'preserve-handoff-'+key));
  check(theme+': source changes replace identity/totals; displayed stage does not filter tables; journals remain untouched');
  assert.deepEqual(events,[]);await context.close();
 }
 const context=await browser.newContext({acceptDownloads:false,reducedMotion:'reduce'}),page=await context.newPage(),events=guard(page);
 let state=J.create();for(let index=0;index<15;index++)state=J.dispatch(state,{id:'EXPORT-CMD-'+index,type:'importDocument',actor:J.roles.importDocument,payload:{documentId:'EXPORT-DOC-'+index,supplierId:'SYN-SUP-01',number:'EXPORT-REF-'+index,currency:'USD',declaredNetCents:100,sourceLabel:'Fictional full-table coverage',lines:[{poLineId:'UNKNOWN-PO',quantity:1,priceCents:100}]}});
 const raw=J.serialize(state);await context.addInitScript(raw=>sessionStorage.setItem('portfolio-phase2-connected-v1',raw),raw);
 await page.goto(url+'?source=current');await ready(page);await page.selectOption('#methods-table','documents');assert.equal(await page.locator('#model-records tbody tr').count(),12);
 await inspectRows(page,D.inspect(state),'documents');assert.match(await page.locator('#handoff-table-summary').innerText(),/all 15 rows/);assert.equal(await page.evaluate(()=>sessionStorage.getItem('portfolio-phase2-connected-v1')),raw);await noTransfers(page);
 check('All fifteen current documents are inspectable through bounded row navigation with unchanged journal bytes');
 await page.evaluate(()=>{window.originalTableExport=window.DataMethodsExport.prepare;window.DataMethodsExport.prepare=(state,choice)=>choice==='held'?new Promise((resolve,reject)=>{window.releaseHeldExport=()=>window.originalTableExport(state,choice).then(value=>{resolve(value);return value;},reject);}):window.originalTableExport(state,choice);});
 await page.selectOption('#methods-source','held');await page.waitForFunction(()=>typeof window.releaseHeldExport==='function');
 assert.equal(await page.locator('#handoff-table-summary').innerText(),'');await page.selectOption('#methods-source','settled');await ready(page);await page.evaluate(()=>window.releaseHeldExport());
 assert.match(await page.locator('#handoff-table-summary').innerText(),/Source settled/);
 check('A delayed older source identity cannot replace a newer selected checkpoint');
 await page.selectOption('#methods-source','held');await page.waitForFunction(()=>document.getElementById('handoff-controls').getAttribute('aria-busy')==='true');
 await page.evaluate(()=>sessionStorage.setItem('portfolio-phase2-connected-v1','{invalid checkpoint'));await page.selectOption('#methods-source','current');await page.evaluate(()=>window.releaseHeldExport());
 assert.equal(await page.locator('#methods-content').isVisible(),false);await noTransfers(page);assert.equal(await page.locator('#handoff-table-summary').textContent(),'');
 assert.equal(await page.evaluate(()=>sessionStorage.getItem('portfolio-phase2-connected-v1')),'{invalid checkpoint');
 check('Corrupt source clears source identity; delayed prior completion cannot revive stale evidence or overwrite storage');
 await page.evaluate(()=>sessionStorage.setItem('portfolio-phase2-connected-v1',''));await page.locator('#methods-refresh').click();assert.match(await page.locator('#methods-status').innerText(),/Source unavailable:/);assert.equal(await page.locator('#methods-content').isVisible(),false);await noTransfers(page);assert.equal(await page.evaluate(()=>sessionStorage.getItem('portfolio-phase2-connected-v1')),'');
 check('A saved empty string is damaged data, not an absent or valid empty journal; inspection remains unavailable');
 await page.evaluate(()=>{window.DataMethodsExport.prepare=window.originalTableExport;sessionStorage.removeItem('portfolio-phase2-connected-v1');});await page.locator('#methods-refresh').click();await ready(page);
 const empty=D.inspect(J.create());assert(empty.checks.every(row=>row.status==='empty'));for(const contract of empty.contracts){await inspectRows(page,empty,contract.id);assert.match(await page.locator('#sample-summary').innerText(),/No rows at this checkpoint/);assert.match(await page.locator('#handoff-table-summary').innerText(),/all 0 rows/);}assert.equal(await page.locator('#methods-checks [data-result=empty]').count(),14);assert.equal(await page.evaluate(()=>sessionStorage.getItem('portfolio-phase2-connected-v1')),null);
 check('Explicit empty current journal shows empty table headers and zero populations without example substitution');assert.deepEqual(events,[]);await context.close();
 const failure=await browser.newContext();await failure.route('**/data-methods-export.js',route=>route.fulfill({contentType:'text/javascript',body:'window.DataMethodsExport={prepare:async()=>{throw Error("Export dependency unavailable for this explicit test");}};'}));
 const failed=await failure.newPage(),failureEvents=guard(failed);await failed.goto(url);await failed.waitForFunction(()=>document.getElementById('handoff-status').textContent.includes('Source identity unavailable:'));
 assert.equal(await failed.locator('#methods-content').isVisible(),true);await noTransfers(failed);await inspectRows(failed,D.inspect(S.checkpoints().held),'documents');assert.equal(await failed.locator('#handoff-table-summary').textContent(),'');assert.deepEqual(failureEvents,[]);await failure.close();
 check('Unavailable identity projection leaves native model inspection intact without substitute evidence');
 assert.deepEqual(report.errors,[]);report.passed=true;
}catch(error){report.failure=error.stack;process.exitCode=1;console.error(error.message.slice(0,1800));}
finally{await browser?.close();server?.kill();await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2)+'\n');if(report.passed)console.log('PASS '+selection.name+': '+report.layouts.length+' table-handoff layouts and '+report.checks.length+' source/inspection/race/recovery groups.');}
