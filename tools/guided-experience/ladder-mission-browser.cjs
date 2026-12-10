'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{randomInt}=require('node:crypto'),{join}=require('node:path'),{readFile}=require('node:fs/promises');
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright'),engine=process.env.BROWSER_ENGINE||'chromium',port=randomInt(9801,9998),base='http://127.0.0.1:'+port+'/operations-automation-portfolio',route=base+'/demos/ladder-inspection/';
(async()=>{
 const server=spawn(process.execPath,[join(__dirname,'../serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','inherit']});let browser;
 try{
  await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',c=>no(Error('server '+c)))});
  const moduleResponse=await fetch(base+'/scripts/ladder-mission.mjs?v=20261209.df1');assert.equal(moduleResponse.status,200);assert.match(moduleResponse.headers.get('content-type'),/javascript/);
  const shared=await fetch(base+'/scripts/mission-outcome.mjs?v=20261209.vr2');assert.equal(shared.status,200);assert.match(shared.headers.get('content-type'),/javascript/);assert.match(await shared.text(),/export function mountOutcome/);
  for(const path of ['/tools/serve.mjs','/scripts/not-a-public-module.mjs','/.git/config','/references-private/','/tmp/'])assert.equal((await fetch(base+path)).status,404,path);
  browser=await playwright[engine].launch();
  for(const width of [320,390,768,1440]){
   const c=await browser.newContext({viewport:{width,height:900},colorScheme:width===320||width===768?'dark':'light',reducedMotion:'reduce',acceptDownloads:true}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(route);try{await p.locator('[data-lq-mounted=true]').waitFor({timeout:10000})}catch(e){throw Error('Native guide did not mount; page errors: '+JSON.stringify(errors),{cause:e})}
   const root=p.locator('[data-lq-root]'),feedback=p.locator('[data-lq-mission-feedback]'),storage=()=>p.evaluate(()=>JSON.stringify([Object.entries(localStorage),Object.entries(sessionStorage)]));
   const before=await storage();assert.equal(await root.getAttribute('data-lq-device'),'phone');
   const shell=p.locator('.sim-device-shell'),measure=()=>shell.evaluate(e=>{const r=e.getBoundingClientRect(),s=e.querySelector('.sim-device-screen');return {w:r.width,h:r.height,top:r.top,bottom:r.bottom,scroll:s.scrollTop,extent:s.scrollHeight,client:s.clientHeight,y:scrollY,overflow:getComputedStyle(s).overflowY,contain:getComputedStyle(s).overscrollBehaviorY}});
   await shell.evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));const initial=await measure();
   assert.ok(initial.h<=900&&initial.h>400&&initial.w<=Math.min(width,430)+1);assert.equal(initial.overflow,'auto');assert.equal(initial.contain,'contain');assert.ok(initial.extent>initial.client);
   assert.equal(await root.getAttribute('tabindex'),'0');assert.match(await root.getAttribute('aria-label'),/scrollable phone screen/);
   const box=await root.boundingBox();await p.mouse.move(box.x+box.width/2,Math.min(850,box.y+box.height/2));await p.mouse.wheel(0,260);
   await p.waitForFunction(()=>document.querySelector('.sim-device-screen').scrollTop>20);
   const scrolled=await measure();assert.ok(Math.abs(scrolled.y-initial.y)<=1,'outer page moved on device wheel');assert.equal(scrolled.h,initial.h);
   await root.evaluate(e=>{e.scrollTop=e.scrollHeight});await p.mouse.wheel(0,300);await p.waitForTimeout(200);
   assert.ok(Math.abs((await measure()).y-initial.y)<=1,'wheel chained to outer page at bottom');
   await root.evaluate(e=>{e.scrollTop=0;e.focus({preventScroll:true})});await p.keyboard.press('PageDown');await p.waitForFunction(()=>document.querySelector('.sim-device-screen').scrollTop>20);
   assert.ok(Math.abs((await measure()).y-initial.y)<=1,'keyboard scroll moved outer page');
   await root.evaluate(e=>{e.scrollTop=0;e.focus({preventScroll:true})});await p.keyboard.press('Shift+Tab');assert.equal(await p.locator('[data-lq-mode=workspace]').evaluate(e=>document.activeElement===e),true,'keyboard can leave device');
   // No records were created in the wheel/keyboard case. Reload to separate
   // browser-native scroll animations from the independent pointer journey.
   assert.equal(await storage(),before);assert.equal(await p.locator('[aria-label="Confirmed occurrence"]').count(),0);
   await p.reload();await p.locator('[data-lq-mounted=true]').waitFor();
   await shell.evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));
   await p.waitForFunction(()=>{const e=document.querySelector('.sim-device-shell'),r=e.getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight+1&&e.querySelector('.sim-device-screen').scrollTop===0});
   // Sample stable geometry over consecutive frames, with a bounded deadline.
   await p.waitForFunction(()=>new Promise(resolve=>{let count=0,last=null;function sample(){const s=document.querySelector('.sim-device-screen'),b=s.getBoundingClientRect(),k=[scrollY,s.scrollTop,b.x,b.y,b.width,b.height].join(':');if(k===last)count++;else count=0;last=k;if(count>=5)resolve(true);else if(count===0&&s.scrollTop!==0)resolve(false);else requestAnimationFrame(sample)}requestAnimationFrame(sample)}),null,{timeout:5000});
   console.log('LOCKED_DEVICE '+engine+' '+width+' '+JSON.stringify(initial));
   assert.equal(await p.locator('[data-lq-mode=phone]').getAttribute('aria-pressed'),'true');
   const launch=p.locator('[data-lq-mission-launch]');
   const target=await launch.boundingBox();assert.ok(target&&await launch.evaluate(e=>{const r=e.getBoundingClientRect(),s=e.closest('.sim-device-screen').getBoundingClientRect();return r.top>=Math.max(0,s.top)&&r.bottom<=Math.min(innerHeight,s.bottom)+1}),'mission launch must be visible within the device');
   // Real coordinate click avoids Playwright's ancestor auto-scroll between measurement and click.
   const beforeLaunch=await measure();assert.equal(beforeLaunch.scroll,0,'fresh pointer case must start at screen origin');assert.ok(await launch.evaluate((e,pt)=>e.contains(document.elementFromPoint(pt.x,pt.y)),{x:target.x+target.width/2,y:target.y+target.height/2}),'real pointer target is the launch control');
   await p.mouse.click(target.x+target.width/2,target.y+target.height/2);
   await p.waitForFunction(()=>document.activeElement?.matches('[data-lq-qr]'),null,{timeout:5000});const afterLaunch=await measure();console.log('LAUNCH_SCROLL '+engine+' '+width+' '+JSON.stringify({before:beforeLaunch,after:afterLaunch}));assert.ok(afterLaunch.scroll>beforeLaunch.scroll);assert.ok(Math.abs(afterLaunch.y-beforeLaunch.y)<=1,'launch scrolled outer page');assert.equal(afterLaunch.h,initial.h);assert.equal(await p.locator('[data-lq-qr]').evaluate(e=>document.activeElement===e),true);assert.equal(await storage(),before);assert.equal(await p.locator('[aria-label="Confirmed occurrence"]').count(),0);
   await p.getByText('Open field observation card',{exact:true}).click();
   assert.ok(await p.getByText('Frame: defect reported.',{exact:false}).isVisible());
   await p.locator('[data-lq-qr]').click();assert.match(await feedback.innerText(),/Expected identity matched.*right equipment/);assert.match(await root.locator('.annex-decision').first().innerText(),/not a blanket assurance of fitness/);
   for(const [field,value] of Object.entries({frame:'defect',standing:'clear',contact:'clear',marking:'clear',connection:'clear',hold:'no'}))await p.locator('[data-lq-answer="'+field+'"][value="'+value+'"]').check();
   await p.locator('[data-lq-ack]').check();await p.locator('[data-lq-evidence]').check();
   await p.locator('[data-lq-prepare=inspect]').click();assert.match(await p.locator('#lq-stage').innerText(),/Review inspection evidence/);
   for(const mode of ['tablet','workspace','phone']){
    await p.locator('[data-lq-mode='+mode+']').click();assert.equal(await root.getAttribute('data-lq-device'),mode);assert.match(await p.locator('#lq-stage').innerText(),/Review inspection evidence/);
    assert.equal(await p.locator('[data-lq-mode='+mode+']').getAttribute('aria-pressed'),'true');
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page overflow '+mode+' '+width);
    assert.ok(await root.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'app overflow '+mode+' '+width);
    const m=await measure();
    if(mode==='workspace'){assert.equal(await root.getAttribute('tabindex'),null);assert.notEqual(m.overflow,'auto');}
    else {assert.equal(m.overflow,'auto');assert.ok(m.h<=900&&m.h>400);assert.ok(m.w<=Math.min(width,mode==='phone'?430:920)+1);assert.equal(await root.getAttribute('tabindex'),'0');if(mode==='phone')assert.equal(m.h,initial.h);}
    console.log('DEVICE_MODE '+engine+' '+width+' '+mode+' '+JSON.stringify(m));
   }
   await p.locator('[data-lq-cancel]').click();assert.equal(await p.locator('[data-lq-answer=frame][value=defect]').isChecked(),true);
   await p.locator('[data-lq-prepare=inspect]').click();await p.locator('[data-lq-confirm]').click();assert.match(await feedback.innerText(),/native rule issued a hold.*separate reviewer/);assert.match(await root.locator('.annex-decision').first().innerText(),/no return-to-service decision/);assert.ok(await p.locator('#lq-stage').evaluate(e=>{const s=e.closest('.sim-device-screen').getBoundingClientRect(),r=e.getBoundingClientRect(),c=e.parentElement.querySelector('p')?.getBoundingClientRect();return document.activeElement===e&&r.top>=Math.max(0,s.top)-1&&r.bottom<=Math.min(innerHeight,s.bottom)+1&&(!c||(c.top>=Math.max(0,s.top)-1&&c.bottom<=Math.min(innerHeight,s.bottom)+1))}),'Decision heading and explanation must be visible without manual scrolling');console.log('INTERMEDIATE_ALIGNMENT_PASS '+engine+' '+width+' ladder');console.log('DECISION_FEEDBACK_PASS '+engine+' '+width+' ladder');assert.equal((await measure()).h,initial.h);
   assert.equal(await p.locator('[data-lq-milestone][data-done=true]').count(),2);
   await p.locator('[data-lq-decision][value=retire]').check();await p.locator('[data-lq-prepare=review]').click();assert.match(await p.locator('[data-lq-tradeoff]').innerText(),/blocks future inspections.*replacement is not provided/);assert.equal(await p.locator('.mission-outcome').isVisible(),false);await p.locator('[data-lq-cancel]').click();await p.locator('[data-lq-decision][value=retain-hold]').check();await p.locator('[data-lq-prepare=review]').click();assert.match(await p.locator('[data-lq-tradeoff]').innerText(),/out of service.*hold remain/);console.log('TRADEOFF_PASS '+engine+' '+width+' ladder');await p.locator('[data-lq-confirm]').click();assert.match(await feedback.innerText(),/Mission complete/);assert.equal(await p.locator('.mission-outcome').isVisible(),true);assert.equal(await p.locator('.mission-outcome h3').evaluate(e=>document.activeElement===e),true,'Final confirmation must focus the outcome heading');const visible=await p.locator('.mission-outcome').evaluate(e=>{const r=e.getBoundingClientRect(),s=e.closest('.sim-device-screen').getBoundingClientRect(),h=e.querySelector('h3').getBoundingClientRect();return {top:r.top,bottom:r.bottom,screenTop:s.top,screenBottom:s.bottom,headingVisible:h.top>=Math.max(0,s.top)-1&&h.bottom<=Math.min(innerHeight,s.bottom)+1,fullyVisible:r.top>=Math.max(0,s.top)-1&&r.bottom<=Math.min(innerHeight,s.bottom)+1}});assert.ok(visible.headingVisible,JSON.stringify(visible));if(width>=390)assert.ok(visible.fullyVisible,JSON.stringify(visible));console.log('OUTCOME_REVEAL_PASS '+engine+' '+width+' '+JSON.stringify(visible));assert.deepEqual(await p.locator('.mission-outcome dd').allTextContents(),['6','Held','Retain hold']);
   assert.equal(await p.locator('[data-lq-milestone][data-done=true]').count(),3);
   await p.locator('#register').click();assert.equal(await p.locator('.lq-mission').isVisible(),false);
   const json=await p.locator('[data-lq-json]').textContent();await p.locator('[data-lq-mode=workspace]').click();assert.equal(await p.locator('[data-lq-json]').textContent(),json);
   assert.match(json,/retain-hold/);assert.equal(await storage(),before);
   await p.locator('[data-lq-view=execute]').click();assert.match(await feedback.innerText(),/Mission complete/);assert.notEqual(await p.locator('.mission-outcome h3').evaluate(e=>document.activeElement===e),true,'Returning to a record must not refocus the result');
   await p.locator('#lq-period').selectOption('2027-06');assert.equal(await p.locator('[data-lq-explore]').isVisible(),true);
   await p.locator('#lq-period').selectOption('2027-05');assert.match(await feedback.innerText(),/Mission complete/);
   assert.ok(process.env.AXE_CORE_PATH);await p.evaluate(await readFile(process.env.AXE_CORE_PATH,'utf8'));const axe=await p.evaluate(async()=>await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}}));assert.deepEqual(axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[]);
   assert.deepEqual(errors,[]);console.log('MISSION_PASS '+engine+' '+width+' device modes, pending confirmation, exact evidence, native completion, register, no storage writes and axe');await c.close();
  }
 }finally{if(browser)await browser.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
