const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const dir=process.argv[2];if(!dir)throw Error('Review directory required');
const checks={
'01':'[data-kb-mounted=true]','02':'[data-lq-mounted=true]','03':'#decision-controls','04':'#dispatch','05':'#condition','06':'#cm-planner','07':'[data-cycle]','08':'[data-la-launch]','09':'.fa-dispatch','10':'#co-shift-review','11':'[data-fd-queue]','12':'[data-ledger]','13':'.roadmap-decision','14':'.bo-oversight','15':'#submit','17':'#study-app'};
(async()=>{const browser=await pw.chromium.launch(process.platform==='win32'?{channel:process.env.BROWSER_CHANNEL||'msedge'}:{}),results=[];
try{for(const file of fs.readdirSync(dir).filter(f=>/^\d\d-.*\.html$/.test(f)).sort()){
const id=file.slice(0,2),context=await browser.newContext({offline:true,viewport:{width:390,height:844},reducedMotion:'reduce'}),p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000);
try{await p.goto(pathToFileURL(path.join(dir,file)).href,{waitUntil:'domcontentloaded',timeout:60000});await p.locator(checks[id]).first().waitFor({state:'attached'});let action='mounted';
if(id==='13'){await p.locator('#roadmap-initiative option').first().waitFor({state:'attached'});await p.locator('[data-decision-preview]').click();await p.locator('[data-decision-confirm]').click();assert.match(await p.locator('[data-decision-record-title]').textContent(),/recorded/);action='recommendation recorded';}
if(id==='14'){await p.locator('[data-step-actions] button').first().click();await p.locator('[data-action=acknowledge]').click();await p.locator('[data-confirm]').click();assert.equal(await p.locator('[data-board-state]').innerText(),'Acknowledged');action='acknowledgement recorded';}
if(id==='15'){await p.locator('input[value=record]').check();await p.locator('#submit').click();assert.match(await p.locator('#feedback').innerText(),/Not recorded/);await p.locator('#scenario').selectOption('updated');await p.locator('#submit').click();assert.match(await p.locator('#journal').innerText(),/Reviewed status recorded/);action='evidence gate and reviewed record verified';}
if(id==='17'){await p.locator('[data-pilot-option=S01]').click();assert.match(await p.locator('#pilot-verdict').innerText(),/Investigate/);await p.locator('#pilot-open-brief').click();assert.equal(await p.locator('#decision-brief').evaluate(el=>el.open),true);action='option reviewed and brief opened';}
assert.deepEqual(errors,[]);results.push({file,passed:true,action});console.log('PASS',file,action);}
catch(e){results.push({file,passed:false,error:String(e.message),pageErrors:errors});console.log('FAIL',file,e.message,errors);}finally{await context.close();}
}}finally{await browser.close();fs.writeFileSync(path.join(dir,'smoke-results.json'),JSON.stringify({browser:'Edge Chromium',offline:true,viewport:[390,844],results},null,2));}if(results.length!==16||results.some(r=>!r.passed))process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1});
