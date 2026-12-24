'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{randomInt}=require('node:crypto'),{join}=require('node:path'),{readFile,mkdir}=require('node:fs/promises'),{pathToFileURL}=require('node:url');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright'),port=randomInt(9801,9998),base='http://127.0.0.1:'+port+'/operations-automation-portfolio',route='/demos/contractor-intake/';
(async()=>{const {initialState,reports,visits,suggest,decide,summary}=await import('../../demos/contractor-intake/dispatch-model.mjs');
let s=initialState();const actions=['link','duplicate','review','create'];
for(const [i,expected] of actions.entries()){assert.equal(suggest(s,reports[i]).action,expected);for(const wrong of actions.filter(x=>x!==expected)){const bad=decide(s,wrong);assert.equal(bad.ok,false);assert.equal(bad.state,s)}const prev=s;s=decide(s,expected).state;assert.equal(prev.history.length,i);assert.equal(s.history.length,i+1);assert.equal(visits.length,1);assert.equal(s.drafts.length,i===3?1:0)}
assert.deepEqual(summary(s),{pending:0,visits:1,drafts:1,linked:1,duplicates:1,held:1});assert.equal(s.history[1].target,'VIS-014');assert.equal(s.history[2].target,null);assert.equal(s.history[3].target,'INT-001');assert.equal(decide(s,'create').ok,false);
assert.equal(suggest(s,{...reports[0],note:'changed'}).action,'review');
assert.equal(suggest(initialState(),{...reports[0],asset:'other'}).action,'review');
assert.equal(suggest(initialState(),{...reports[0],source:'different',visit:'different'}).action,'review');
console.log('DISPATCH_MODEL_PASS');
const server=spawn(process.execPath,[join(__dirname,'../serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','inherit']});let browser;
try{await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',c=>no(Error('server '+c)))});
const out=process.env.DISPATCH_CAPTURE;if(out)await mkdir(out,{recursive:true});
for(const engine of ['chromium','firefox','webkit']){
browser=await pw[engine].launch(engine==='chromium'&&process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{});
for(const width of [320,390,768,1440])for(const colorScheme of ['light','dark']){
const c=await browser.newContext({viewport:{width,height:900},colorScheme,reducedMotion:'reduce'}),p=await c.newPage(),errors=[],req=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>req.push(r.url()));
await p.goto(base+route);await p.locator('#dispatch').waitFor();
const action=k=>p.locator('[data-action="'+k+'"]'),text=id=>p.locator(id).textContent();
assert.equal(await text('#pending'),'4');assert.equal(await text('#visits'),'1');assert.equal(await text('#drafts'),'0');
if(out&&engine==='chromium'&&colorScheme==='light'&&[390,1440].includes(width))await p.screenshot({path:join(out,'dispatch-opening-'+width+'.png')});
for(const [i,k] of actions.entries()){await action(k==='review'?'link':'review').click();assert.match(await text('#notification'),/Not recorded/);assert.equal(await text('#pending'),String(4-i));await action(k).press('Enter');assert.equal(await text('#pending'),String(3-i));assert.equal(await text('#visits'),'1');assert.equal(await text('#drafts'),i===3?'1':'0');assert.equal(await p.locator('#history li').count(),i+1);
if(i===1&&out&&engine==='chromium'&&colorScheme==='light'&&width===1440)await p.locator('.dispatch-layout').screenshot({path:join(out,'dispatch-repeat-1440.png')});
if(i<3){assert.ok(await p.locator('#next').evaluate(e=>document.activeElement===e));await p.locator('#next').press('Enter');assert.ok(await p.locator('#review-heading').evaluate(e=>document.activeElement===e));}}
assert.match(await text('#history'),/IN-103 · Held for review/);assert.match(await text('#history'),/SR-791 → unlinked/);assert.match(await text('#debrief'),/1 linked · 1 exact repeat · 1 held · 1 new draft/);
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.ok(req.every(url=>url.startsWith(base+'/')));
if(out&&engine==='chromium'&&colorScheme==='light'&&[390,1440].includes(width))await p.locator('.dispatch-ledger').screenshot({path:join(out,'dispatch-debrief-'+width+'.png')});
if(process.env.AXE_CORE_PATH){await p.evaluate(await readFile(process.env.AXE_CORE_PATH,'utf8'));const findings=await p.evaluate(async()=> (await axe.run(document.querySelector('#dispatch'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));assert.deepEqual(findings,[])}
await p.locator('#reset').click();assert.equal(await text('#pending'),'4');assert.equal(await text('#drafts'),'0');await action('link').click();await p.reload();await p.locator('#dispatch').waitFor();assert.equal(await text('#pending'),'4');assert.deepEqual(errors,[]);console.log('DISPATCH_PASS '+engine+' '+width+' '+colorScheme);await c.close();
}
const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base+route);assert.ok(await plain.locator('noscript p').isVisible());await plain.close();
if(engine==='chromium'&&process.env.DISPATCH_PORTABLE){const p=await browser.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(process.env.DISPATCH_PORTABLE).href);await p.locator('#dispatch').waitFor();for(const [i,k] of actions.entries()){await p.locator('[data-action="'+k+'"]').click();if(i<3)await p.locator('#next').click()}assert.match(await p.locator('#debrief').textContent(),/1 linked · 1 exact repeat · 1 held · 1 new draft/);assert.deepEqual(errors,[]);await p.close();console.log('DISPATCH_OFFLINE_PASS');}
await browser.close();browser=null;
}
}finally{await browser?.close();server.kill()}})().catch(e=>{console.error(e);process.exitCode=1});
