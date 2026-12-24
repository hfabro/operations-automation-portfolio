'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{randomInt}=require('node:crypto'),{join}=require('node:path'),{readFile,mkdir}=require('node:fs/promises'),{pathToFileURL}=require('node:url');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright'),port=randomInt(9401,9599),base='http://127.0.0.1:'+port+'/operations-automation-portfolio',route='/demos/facility-leaks/';
(async()=>{const server=spawn(process.execPath,[join(__dirname,'../serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','inherit']});let browser;
const desk=p=>p.locator('[data-fd-queue]'),card=(p,id)=>desk(p).locator('[data-fd-record="'+id+'"]'),counts=p=>desk(p).locator('[data-fd-counts] dd').allTextContents(),click=(p,k)=>p.locator('[data-annex-'+k+']').click(),choose=async(p,e)=>p.locator('[data-annex-field=evidence][value="'+e+'"]').check();
const action=async(p,e)=>{await choose(p,e);await click(p,'prepare');assert.equal(await desk(p).locator('[data-fd-case]:disabled').count(),2);await click(p,'confirm')};
const audit=async p=>{assert.ok(process.env.AXE_CORE_PATH);await p.evaluate(await readFile(process.env.AXE_CORE_PATH,'utf8'));const v=await p.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));assert.deepEqual(v,[])};
const journey=async(p,width,out=null,portable=false)=>{
 await desk(p).waitFor();assert.deepEqual(await counts(p),['1','1','0','0']);assert.equal(await card(p,'CR-FX-01').getAttribute('data-fd-state'),'open');assert.equal(await card(p,'CR-FX-02').getAttribute('data-fd-state'),'owned');
 const photo=p.locator('.fd-art img');await photo.evaluate(e=>e.decode());assert.ok(await photo.evaluate(e=>e.naturalWidth>0));assert.match(await photo.evaluate(e=>e.currentSrc),portable?/^data:image\/webp;base64,/:width<=650?/facilities-desk-phone\.webp$/:/facilities-desk-desktop\.webp$/);
 if(out)await desk(p).screenshot({path:join(out,'facilities-opening-'+width+'.png')});if(!portable)await audit(p);
 await p.locator('[data-fd-case="CR-FX-02"]').press('Enter');assert.ok(await p.locator('#annex-stage').evaluate(e=>e===document.activeElement));assert.equal(await p.locator('#annex-case-title').innerText(),'Response required');assert.deepEqual(await counts(p),['1','1','0','0']);await action(p,'temporary-response-recorded');assert.deepEqual(await counts(p),['1','0','1','0']);await action(p,'independent-check-clear');assert.deepEqual(await counts(p),['1','0','0','1']);assert.equal(await card(p,'CR-FX-01').getAttribute('data-fd-state'),'open');
 await p.locator('[data-fd-case="CR-FX-01"]').press('Enter');assert.equal(await p.locator('#annex-case-title').innerText(),'Awaiting owner');await choose(p,'accept-review');await click(p,'prepare');assert.equal(await desk(p).locator('[data-fd-case]:disabled').count(),2);assert.deepEqual(await counts(p),['1','0','0','1']);await click(p,'cancel');assert.deepEqual(await counts(p),['1','0','0','1']);await action(p,'accept-review');assert.deepEqual(await counts(p),['0','1','0','1']);
 await action(p,'temporary-response-recorded');assert.deepEqual(await counts(p),['0','0','1','1']);await action(p,'independent-check-not-clear');assert.equal(await card(p,'CR-FX-01').getAttribute('data-fd-state'),'needs-follow-up');assert.deepEqual(await counts(p),['0','1','0','1']);
 if(out)await desk(p).screenshot({path:join(out,'facilities-followup-'+width+'.png')});
 await p.locator('[data-am-mode=workspace]').click();assert.equal(await p.locator('[data-annex-root]').getAttribute('data-am-device'),'workspace');
 await p.locator('[data-fd-case="CR-FX-01"]').click();assert.equal(await p.locator('[data-annex-root]').getAttribute('data-am-device'),'workspace');await action(p,'follow-up-response-recorded');await action(p,'independent-check-clear');assert.deepEqual(await counts(p),['0','0','0','2']);assert.equal(await card(p,'CR-FX-01').getAttribute('data-fd-state'),'verified-closed');
 await p.locator('[data-fd-history]').press('Enter');assert.ok(await p.locator('[data-annex-history]').evaluate(e=>e.open));assert.equal(await p.locator('[data-annex-history] li').count(),5);assert.ok(await p.locator('[data-annex-history] summary').evaluate(e=>e===document.activeElement));
 if(out)await desk(p).screenshot({path:join(out,'facilities-closed-'+width+'.png')});
 if(!portable)await audit(p);
 await click(p,'restart');await click(p,'confirm');assert.deepEqual(await counts(p),['1','0','0','1']);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
};
try{await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',c=>no(Error('server '+c)))});
const out=process.env.FACILITIES_CAPTURE;if(out)await mkdir(out,{recursive:true});
for(const e of ['chromium','firefox','webkit']){
browser=await pw[e].launch(e==='chromium'&&process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{});
for(const width of [320,390,768,1440])for(const colorScheme of ['light','dark']){
const c=await browser.newContext({viewport:{width,height:900},colorScheme,reducedMotion:'reduce',hasTouch:width<768}),p=await c.newPage(),errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));await p.goto(base+route);await journey(p,width,out&&e==='chromium'&&colorScheme==='light'&&[390,1440].includes(width)?out:null);assert.deepEqual(errors,[]);assert.ok(requests.every(u=>u.startsWith(base+'/')));await p.reload();await desk(p).waitFor();assert.deepEqual(await counts(p),['1','1','0','0']);console.log('FACILITIES_DESK_PASS '+e+' '+width+' '+colorScheme);await c.close();
}
const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base+route+'#admin');assert.match(await plain.locator(':target').innerText(),/No record has been created/);assert.equal(await desk(plain).isVisible(),false);await plain.close();
if(e==='chromium'&&process.env.FACILITIES_PORTABLE){const c=await browser.newContext({offline:true,viewport:{width:390,height:844}}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(process.env.FACILITIES_PORTABLE).href);await journey(p,390,null,true);assert.deepEqual(errors,[]);await c.close();console.log('FACILITIES_DESK_OFFLINE_PASS')}
await browser.close();browser=null;
}
}finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});

