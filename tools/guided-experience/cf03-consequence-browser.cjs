'use strict';
// Native public routes, no injected journals or application-side test hooks.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events'),{randomInt}=require('node:crypto');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright'),engine=process.env.BROWSER_ENGINE||'chromium',root=path.resolve(__dirname,'../..'),port=randomInt(8200,8400),base='http://127.0.0.1:'+port+'/operations-automation-portfolio/';
const {exercise}=require('./cf02-memory.test.cjs');
const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','inherit']});
let browser;
const ready=(page,id)=>page.waitForFunction(id=>history.state?.factoryRoute===id&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'),id);
const execReady=(page,mode)=>page.waitForFunction(mode=>document.querySelector('#mode-label')?.textContent===mode&&!document.querySelector('#exec-app')?.hasAttribute('aria-busy'),mode);
const rows=page=>page.locator('#exec-ca01-values').evaluate(el=>Object.fromEntries([...el.children].map(d=>[d.querySelector('dt').textContent,d.querySelector('dd').textContent])));
async function audit(page){if(!process.env.AXE_CORE_PATH)return;await page.evaluate(fs.readFileSync(process.env.AXE_CORE_PATH,'utf8'));assert.deepEqual(await page.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary,checks:n.any.map(c=>({id:c.id,data:c.data}))}))}))),[]);}

const {monitor}=require('./cf02-browser.cjs');
const iconRoutes={hall:'business-intelligence/aster-hall-service.html',overview:'enterprise/',executive:'enterprise/executive/'};
const expectedIcon=base+'assets/favicon.svg';
async function verifyIconJourney(negative=false){
 const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',acceptDownloads:false});
 await context.addInitScript(monitor,[]);
 const page=await context.newPage(),issues=[],trace=[];
 page.on('pageerror',e=>issues.push({kind:'pageerror',message:e.message}));
 page.on('requestfailed',r=>issues.push({kind:'requestfailed',url:r.url(),error:r.failure()?.errorText}));
 page.on('response',r=>{if(r.status()>=400)issues.push({kind:'http',url:r.url(),status:r.status()});});
 page.on('download',()=>issues.push({kind:'download'}));page.on('filechooser',()=>issues.push({kind:'filechooser'}));
 const styleSets={};
 for(const id of Object.keys(iconRoutes)){
  const view=(await import('../../scripts/factory-views/'+id+'.js')).default;
  styleSets[id]=view.styles.map(s=>new URL(s,base).href).sort();
 }
 const inspect=async(id,label,expected=expectedIcon,status=200)=>{
  await ready(page,id);
  assert.equal(page.url(),base+iconRoutes[id]);
  const icon=page.locator('head link[rel="icon"]');assert.equal(await icon.count(),1);
  const href=await icon.evaluate(e=>e.href);
  const response=await context.request.get(href);
  trace.push({label,id,href,status:response.status()});
  assert.equal(href,expected,label+' exact favicon URL');
  assert.equal(response.status(),status,label+' favicon HTTP status');
  if(!negative){
   assert.equal(await icon.getAttribute('href'),expectedIcon,'existing icon pinned before navigation');
   assert.deepEqual(await page.locator('head link[rel="stylesheet"]').evaluateAll(els=>els.filter(e=>e.media!=='not all').map(e=>e.sheet?.href).sort()),styleSets[id],label+' active stylesheet URLs');
   assert.equal(await page.locator('body > header').count(),1);assert.ok(await page.locator('body > header').isVisible());assert.equal(await page.locator('body > footer').count(),1);assert.ok(await page.locator('body > footer').isVisible());
   assert.ok(await page.locator('.factory-session-notice a').first().isVisible());
   assert.equal(await page.locator('.factory-session-notice a').first().evaluate(e=>e.href),base+iconRoutes.overview);
   assert.deepEqual(await page.evaluate(()=>window.__cf02Audit.inspect().events),[],label+' persistence');
  }
 };
 const overview=()=>page.locator('.factory-session-notice a').first().click();
 const executive=()=>page.locator('.enterprise-opening-actions a').nth(1).click();
 const hall=()=>page.locator('.enterprise-opening-actions a').first().click();
 try{
  await page.goto(base+iconRoutes.hall);await inspect('hall','direct Hall');
  await overview();await inspect('overview','Hall to overview');
  await executive();
  if(negative){
   await inspect('executive','released Hall to executive',base+'enterprise/assets/favicon.svg',404);
   await page.goto(base+iconRoutes.executive);await inspect('executive','direct nested executive');
   await overview();await inspect('overview','released executive to overview',new URL('/assets/favicon.svg',base).href,404);
  }else{
   await inspect('executive','overview to executive');
   await overview();await inspect('overview','executive to overview');
   await hall();await inspect('hall','overview to Hall');
   await page.goBack();await inspect('overview','Back to overview');
   await page.goBack();await inspect('executive','Back to executive');
   await page.goForward();await inspect('overview','Forward to overview');
   await page.goForward();await inspect('hall','Forward to Hall');
   await page.reload();await inspect('hall','Hall reload');
   await page.goto(base+iconRoutes.executive);await inspect('executive','direct nested executive');
   await overview();await inspect('overview','nested executive to overview');
   await hall();await inspect('hall','nested executive to Hall');
   await page.goBack();await inspect('overview','nested Back to overview');
   await page.goBack();await inspect('executive','nested Back to executive');
   await page.goForward();await inspect('overview','nested Forward to overview');
   await page.reload();await inspect('overview','overview reload');
   await executive();await inspect('executive','executive after reload');
   await page.reload();await inspect('executive','nested executive reload');
   assert.deepEqual(issues,[]);
  }
 }finally{console.log('D7_ICON_TRACE '+JSON.stringify({engine,negative,trace,issues}));await context.close();}
}
(async()=>{try{
 await once(server.stdout,'data');browser=await pw[engine].launch();
 await verifyIconJourney(process.env.D7_ICON_NEGATIVE==='1');
 if(process.env.D7_ICON_NEGATIVE==='1')return;
 const oracle=await exercise();
 for(const [width,theme,mode,outcome] of [[320,'dark','keyboard','monitor'],[390,'light','touch','release'],[720,'light','keyboard','monitor'],[768,'dark','keyboard','release'],[1440,'light','keyboard','release'],[390,'dark','forced','monitor'],[390,'light','forced','release']]){
  const page=await browser.newPage({viewport:{width,height:width<=390?844:900},colorScheme:theme,reducedMotion:mode==='forced'?'no-preference':'reduce',forcedColors:mode==='forced'?'active':'none',hasTouch:mode==='touch',acceptDownloads:false});const errors=[],transfers=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('download',()=>transfers.push('download'));page.on('filechooser',()=>transfers.push('filechooser'));page.on('request',r=>requests.push(r.url()));page.on('requestfailed',r=>errors.push('requestfailed '+r.url()+' '+r.failure()?.errorText));page.on('response',r=>{if(r.status()>=400)errors.push('HTTP '+r.status()+' '+r.url());});
  const $=s=>page.locator(s),activate=async l=>mode==='touch'?l.tap():l.press('Enter'),fit=async()=>{await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'settled document overflow');};
  await page.goto(base+'enterprise/');await ready(page,'overview');await fit();
  const entry=$('.enterprise-opening-actions a').first();assert.match(await entry.innerText(),/CA-01/);assert.equal(await entry.evaluate(e=>e.href),base+'business-intelligence/aster-hall-service.html');
  const first=await entry.boundingBox();assert.ok(first&&first.y>=0&&first.y+first.height<=(width<=390?844:900),'first Hall action in opening viewport');
  await activate($('.enterprise-opening-actions a').nth(1));await ready(page,'executive');await execReady(page,'Guided evidence');assert.match(await $('#exec-ca01-basis').innerText(),/^Guided fictional replay/);await fit();
  await activate($('#capture'));await execReady(page,'Captured session evidence');assert.match(await $('#exec-ca01-basis').innerText(),/Source absent/);assert.deepEqual(await rows(page),{'Simulated paid':'Unavailable','Latest independently verified':'Unavailable'});assert.match(await $('.exec-capture-boundary').innerText(),/Native records may change after capture; refresh/);
  await activate(page.getByRole('link',{name:'Inspect native CA-01 evidence',exact:true}));await ready(page,'hall');await fit();
  assert.match(await $('#hall-step-heading').innerText(),/Monitor or release/);assert.equal(await $('#hall-next-links').isVisible(),false);
  // Observe native modal lifecycle without modifying it, including asynchronous
  // close notifications that may arrive after a rapid cancel/reopen.
  await page.evaluate(()=>{
   window.__cf03DialogTrace=[];
   const log=(event,target)=>{const dialog=document.querySelector('#hall-preview');window.__cf03DialogTrace.push({event,target:target?.id||target?.dataset?.action||'',at:performance.now(),open:dialog?.open,focus:document.activeElement?.id||document.activeElement?.dataset?.action||'',status:document.querySelector('#hall-status')?.textContent,preview:document.querySelector('#hall-preview-status')?.textContent});};
   for(const event of ['click','close','cancel','keydown','keyup'])document.addEventListener(event,e=>{if(e.target.closest?.('#hall-preview,#hall-step-actions'))log(event,e.target);},true);
  });
  const firstAction=outcome==='monitor'?'monitor':'release';await activate($('[data-action="'+firstAction+'"]'));await page.getByRole('dialog').waitFor();await activate($('#hall-cancel'));await page.getByRole('dialog').waitFor({state:'hidden'});assert.equal(await $('[data-action="'+firstAction+'"]').count(),1);
  const decide=async action=>{await activate($('[data-action="'+action+'"]'));await page.getByRole('dialog').waitFor();await activate($('#hall-confirm'));try{await page.getByRole('dialog').waitFor({state:'hidden'});}catch(e){console.error('CF03_MODAL_DIAGNOSTIC '+JSON.stringify({engine,width,theme,mode,action,trace:await page.evaluate(()=>window.__cf03DialogTrace),status:await $('#hall-status').textContent(),preview:await $('#hall-preview-status').textContent(),open:await $('#hall-preview').evaluate(e=>e.open),confirmDisabled:await $('#hall-confirm').isDisabled()}));throw e;}};

  if(outcome==='monitor')await decide('monitor');else for(const step of oracle.release)await decide(step.action);
  await fit();await audit(page);
  await activate(page.getByRole('link',{name:'Review executive evidence',exact:true}));await ready(page,'executive');await execReady(page,'Guided evidence');
  await activate($('#capture'));await execReady(page,'Captured session evidence');
  assert.match(await $('#exec-ca01-basis').innerText(),/^Captured session evidence · Validated native source/);
  assert.deepEqual(await rows(page),{'Simulated paid':outcome==='monitor'?'$0.00':'$480.00','Latest independently verified':outcome==='monitor'?'No':'Yes','Invoice status':outcome==='monitor'?'None':'Paid'});
  await fit();await audit(page);
  if(mode==='forced'){
   for(const id of ['capture','guided']){
    const b=$('#'+id);await b.focus();assert.equal(await b.evaluate(e=>document.activeElement===e),true);
    const style=await b.evaluate(e=>{const s=getComputedStyle(e);return {color:s.color,background:s.backgroundColor,outline:s.outlineStyle,outlineColor:s.outlineColor,outlineWidth:s.outlineWidth,forced:s.getPropertyValue('forced-color-adjust'),forcedPropertySupported:CSS.supports('forced-color-adjust','none'),forcedMedia:matchMedia('(forced-colors: active)').matches};});
    assert.equal(style.forcedMedia,true,'forced palette must actually be active');if(style.forcedPropertySupported)assert.equal(style.forced,'none');else assert.equal(style.forced,'','unsupported CSSOM property must be reported, not assumed');assert.notEqual(style.color,style.background);assert.notEqual(style.outline,'none');assert.ok(parseFloat(style.outlineWidth)>=2);
    console.log('CF03_FORCED_CONTROL '+JSON.stringify({engine,width,theme,id,...style}));
    await b.hover();await audit(page);
    const hover=await b.evaluate(e=>{const s=getComputedStyle(e);return {color:s.color,background:s.backgroundColor};});
    assert.notEqual(hover.color,hover.background);
    console.log('CF03_FORCED_HOVER '+JSON.stringify({engine,width,theme,id,...hover}));
    await page.mouse.move(0,0);
   }
   await audit(page);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(transfers,[]);assert.ok(requests.every(u=>u.startsWith(base)&&!/scene\.bundle\.js/.test(u)));
  const observed=await page.evaluate(()=>({forcedColors:matchMedia('(forced-colors: active)').matches,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches}));console.log('CF03_CONSEQUENCE '+JSON.stringify({engine,width,theme,mode,outcome,firstActionBottom:Math.round(first.y+first.height),values:await rows(page),observed}));await page.close();
 }
 const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});await plain.goto(base+'enterprise/');await plain.locator('.enterprise-opening-actions a').first().click();await plain.waitForURL(base+'business-intelligence/aster-hall-service.html');await plain.locator('#hall-case-record > summary').click();await plain.locator('.hall-record-stage > summary').first().click();assert.match(await plain.locator('#condition-heading').locator('..').innerText(),/94 °C/);await plain.close();
 }finally{if(browser)await browser.close();server.kill();}})().catch(e=>{console.error(e);process.exitCode=1;});
