'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{randomInt}=require('node:crypto'),{join}=require('node:path'),{readFile,mkdir}=require('node:fs/promises'),{pathToFileURL}=require('node:url');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright'),port=randomInt(9801,9998),base='http://127.0.0.1:'+port+'/operations-automation-portfolio',route='/work/repair-or-replace/';
(async()=>{const {compare,costComponents}=await import('../../work/repair-or-replace/capital-model.js');
for(const [rate,tie] of [[100,96],[250,42],[500,24]]){assert.equal(compare(tie,rate).delta,0);for(let h=1;h<=120;h++)assert.equal(compare(h,rate).delta-compare(h-1,rate).delta,5*rate);}
assert.deepEqual(costComponents(42,250),{repair:[15000,30000,52500],replacement:[80000,10000,7500]});assert.throws(()=>compare(Infinity,250),RangeError);assert.throws(()=>compare(42,251),RangeError);console.log('CAPITAL_MODEL_PASS');
const server=spawn(process.execPath,[join(__dirname,'../serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','inherit']});let browser;
try{await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',c=>no(Error('server '+c)))});
const out=process.env.CAPITAL_CAPTURE;if(out)await mkdir(out,{recursive:true});
for(const engine of ['chromium','firefox','webkit']){
browser=await pw[engine].launch(engine==='chromium'&&process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{});
for(const width of [320,390,768,1440])for(const colorScheme of ['light','dark']){
const c=await browser.newContext({viewport:{width,height:900},colorScheme,reducedMotion:'reduce'}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto(base+route);await p.locator('#decision-controls').waitFor();
if(process.env.CAPITAL_EXPECT_ART){const art=p.locator('.capital-review-art img');await art.evaluate(e=>e.decode());assert.ok(await art.evaluate(e=>e.complete&&e.naturalWidth>0));assert.match(await art.evaluate(e=>e.currentSrc),width<=750?/capital-review-phone\.webp$/:/capital-review-desktop\.webp$/);}
const review=p.locator('.capital-review'),status=p.locator('#capital-record-status'),detail=p.locator('#capital-record-detail');
assert.equal(await review.getAttribute('data-outcome'),'tie');assert.equal(await p.locator('#repair').textContent(),'$97,500');assert.equal(await p.locator('#replace').textContent(),'$97,500');
if(out&&engine==='chromium'&&colorScheme==='light'&&[390,1440].includes(width)){await p.locator('#decision-controls').scrollIntoViewIfNeeded(); await p.locator('#decision-controls').evaluate(e=>e.scrollIntoView({block:'start'})); await p.screenshot({path:join(out,'capital-opening-'+width+'.png')});}
await p.locator('[data-review-hours="30"]').click();assert.equal(await p.locator('#hours').inputValue(),'30');assert.equal(await p.locator('[data-review-hours="30"]').getAttribute('aria-pressed'),'true');assert.match(await p.locator('#decision').textContent(),/Repair costs \$15,000 less/);
assert.equal(await review.getAttribute('data-outcome'),'repair');await p.locator('#capital-record').press('Enter');assert.match(await detail.textContent(),/30 h\/yr at \$250\/h \| Repair \$82,500 \/ Replace \$97,500/);
await p.locator('[data-review-hours="60"]').click();assert.match(await status.textContent(),/Assumptions changed/);assert.match(await detail.textContent(),/30 h\/yr/);assert.match(await p.locator('#decision').textContent(),/Replacement costs \$22,500 less/);
await p.locator('#capital-record').click();assert.match(await detail.textContent(),/60 h\/yr at \$250\/h \| Repair \$120,000 \/ Replace \$97,500/);
if(out&&engine==='chromium'&&colorScheme==='light'&&[390,1440].includes(width)){await review.screenshot({path:join(out,'capital-recorded-'+width+'.png')});}
await p.locator('#rate').selectOption('500');assert.match(await status.textContent(),/Assumptions changed/);assert.equal(await p.locator('#capital-break-even').textContent(),'24 h/yr');assert.equal(await p.locator('#cost-components tr').count(),3);
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
if(process.env.AXE_CORE_PATH){await p.evaluate(await readFile(process.env.AXE_CORE_PATH,'utf8'));const findings=await p.evaluate(async()=> (await axe.run(document.querySelector('#decision-controls'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));assert.deepEqual(findings,[])}
await p.reload();await review.waitFor();assert.equal(await status.textContent(),'No recommendation recorded.');assert.equal(await detail.isVisible(),false);assert.deepEqual(errors,[]);console.log('CAPITAL_REVIEW_PASS '+engine+' '+width+' '+colorScheme);await c.close();
}
const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base+route);assert.ok(await plain.locator('noscript p').isVisible());await plain.close();
if(engine==='chromium'&&process.env.CAPITAL_PORTABLE){const p=await browser.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(process.env.CAPITAL_PORTABLE).href);await p.locator('#decision-controls').waitFor();if(process.env.CAPITAL_EXPECT_ART){const art=p.locator('.capital-review-art img');await art.evaluate(e=>e.decode());assert.match(await art.evaluate(e=>e.currentSrc),/^data:image\/webp;base64,/);await p.setViewportSize({width:390,height:844});await art.evaluate(e=>e.decode());assert.match(await art.evaluate(e=>e.currentSrc),/^data:image\/webp;base64,/);assert.ok(await art.evaluate(e=>e.naturalWidth>0));}await p.locator('[data-review-hours="60"]').click();await p.locator('#capital-record').click();assert.match(await p.locator('#capital-record-detail').textContent(),/Replacement has lower modeled cost/);assert.deepEqual(errors,[]);await p.close();console.log('CAPITAL_OFFLINE_PASS');}
await browser.close();browser=null;
}
}finally{await browser?.close();server.kill()}})().catch(e=>{console.error(e);process.exitCode=1});

