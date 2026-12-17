'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{randomInt,createHash}=require('node:crypto');
const pw=require(process.env.PLAYWRIGHT_MODULE),engine=process.env.BROWSER_ENGINE,root=path.resolve(process.argv[2]),out=process.env.UX_OUTPUT;
const mount='/operations-automation-portfolio',port=randomInt(8300,8399),base='http://127.0.0.1:'+port+mount+'/';
const server=spawn(process.execPath,['tools/serve.mjs'],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
const report={source:process.env.SOURCE_SHA,tree:process.env.SOURCE_TREE,qa:process.env.GITHUB_SHA,engine,conditions:'cold isolated contexts, loopback, DPR1, reduced motion, unthrottled, automation not human timing',openings:[],tasks:[],failures:[]};
const candidate=process.env.UX_PHASE==='B';
const hall='business-intelligence/aster-hall-service.html',facility='work/industrial-facility/#workbench',executive='enterprise/executive/';
const routes=['','work/','demos/#demo-library','smart-factory/','business-intelligence/','enterprise/',facility,hall,executive,'resume/','about/#credentials','#contact'];
const save=()=>fs.writeFileSync(path.join(out,'matrix.json'),JSON.stringify(report,null,2)+'\n');
const noScript=new WeakSet();
const settle=async p=>{if(noScript.has(p))return;await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});};
const geom=async l=>l.evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {text:(e.innerText||e.getAttribute('aria-label')||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,180),href:e.href||null,top:Math.round(r.top),bottom:Math.round(r.bottom),width:Math.round(r.width),height:Math.round(r.height),focus:document.activeElement===e,outline:s.outlineStyle,opening:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth};});
const inventory=async p=>p.evaluate(()=>[...document.querySelectorAll('header a,header button,main a,main button,main summary,main label,main select')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&!e.closest('[inert]')}).map(e=>{const r=e.getBoundingClientRect();return {text:(e.innerText||e.getAttribute('aria-label')||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,140),href:e.href||null,top:Math.round(r.top),bottom:Math.round(r.bottom),opening:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth};}));
const audit=async p=>{await p.evaluate(fs.readFileSync(process.env.AXE_CORE_PATH,'utf8'));return p.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})));};
const waitHall=async p=>{await p.locator('[data-action="monitor"]').waitFor({state:'visible'});assert.match(await p.locator('#hall-step-heading').innerText(),/Monitor or release/);assert.equal(await p.locator('dialog[open]').count(),0);};
let browser;
async function profile(width,theme,task,fn,options={}){
 const height=width<500?844:900,context=await browser.newContext({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce',deviceScaleFactor:1,hasTouch:width<500,...options});
 const p=await context.newPage();p.setDefaultTimeout(10000);const item={width,height,theme,task,events:[],errors:[],transfers:[],requests:[],actions:0,confirmations:0};
 if(options.javaScriptEnabled===false)noScript.add(p);
 p.on('pageerror',e=>item.errors.push(e.message));p.on('response',r=>{if(r.status()>=400)item.errors.push('HTTP '+r.status()+' '+r.url());});p.on('download',()=>item.transfers.push('download'));p.on('filechooser',()=>item.transfers.push('filechooser'));p.on('request',r=>{if(/scene\.bundle\.js|favicon\.svg/.test(r.url()))item.requests.push(r.url())});
 try{await fn(p,item);assert.deepEqual(item.errors,[]);assert.deepEqual(item.transfers,[]);}
 catch(e){item.failure=String(e);report.failures.push({width,theme,task,error:String(e)});try{await p.screenshot({path:path.join(out,'exception-'+width+'-'+theme+'-'+task.replace(/[^a-z0-9-]/gi,'-')+'.png'),animations:'disabled'})}catch{}}
 finally{await context.close();(task==='opening'?report.openings:report.tasks).push(item);save();}
}
async function go(p,i,route){
 const t=Date.now();await p.goto(base+route,{waitUntil:'load'});await settle(p);i.events.push({type:'entry',route,url:p.url(),labLoadAndSettleMs:Date.now()-t,heading:await p.locator('h1').first().innerText(),focus:await p.evaluate(()=>document.activeElement?.tagName),scrollWidth:await p.evaluate(()=>document.documentElement.scrollWidth)});
}
async function act(p,i,l,label,expectedURL){
 await l.waitFor({state:'visible'});const before=await geom(l),t=Date.now(),from=p.url(),dest=expectedURL||before.href;i.actions++;i.pendingActivation={label,from,dest,before};if(dest&&dest!==from){await Promise.all([p.waitForURL(dest,{waitUntil:'load'}),l.click()]);assert.equal(p.url(),dest);}else await l.click();await settle(p);i.events.push({type:'activation',label,before,url:p.url(),labActionAndSettleMs:Date.now()-t,focus:await p.evaluate(()=>({id:document.activeElement?.id,text:document.activeElement?.textContent?.trim().slice(0,80)}))});delete i.pendingActivation;
}
async function header(p,i,href){
 const links=p.locator('header a[href="'+href+'"]');
 let target=links.first();
 if(!(await target.isVisible()))await act(p,i,p.locator('[data-nav-toggle]'),'open navigation menu');
 await act(p,i,target,href);
}
(async()=>{fs.mkdirSync(out,{recursive:true});try{
 for(let i=0;i<80;i++){try{if((await fetch(base)).ok)break}catch{};if(i===79)throw Error('preview startup failed');await new Promise(r=>setTimeout(r,100));}
 browser=await pw[engine].launch();report.browser=browser.version();
 if(process.env.UX_PHASE==='performance-pair'){
  const isB=process.env.SOURCE_SHA!=='7998e06d3ac5e7817c60055e8e5ec5eebbecf274';
  const primary=isB?'.home-decision-entry':'.home-factory-entry';
  const observe=()=>{window.__ux={lcp:null,cls:null};for(const [type,key] of [['largest-contentful-paint','lcp'],['layout-shift','cls']]){try{if(!PerformanceObserver.supportedEntryTypes.includes(type))continue;if(key==='cls')window.__ux.cls=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(key==='lcp')window.__ux.lcp=e.startTime;else if(!e.hadRecentInput)window.__ux.cls+=e.value}).observe({type,buffered:true})}catch{}}};
  for(const width of [320,375,390,720,768,1440])for(const theme of ['light','dark'])for(let repetition=0;repetition<3;repetition++)await profile(width,theme,'performance-'+repetition,async(p,i)=>{
   await p.addInitScript(observe);await go(p,i,'');await p.locator('#home-assets-panel img').first().evaluate(e=>e.decode());await settle(p);
   i.lab=await p.evaluate(()=>({ ...window.__ux,nav:performance.getEntriesByType('navigation')[0]?.duration,bytes:performance.getEntriesByType('resource').reduce((a,e)=>a+e.transferSize,0)}));
   i.repetition=repetition;i.target=await geom(p.locator(primary));assert.ok(i.target.opening);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.equal(i.requests.filter(u=>u.includes('scene.bundle.js')).length,0);
   console.log('UX01_PERF '+JSON.stringify({source:report.source,width,theme,repetition,lab:i.lab,target:i.target}));
  });
  for(const [width,theme,input,motion] of [[390,'light','touch','reduce'],[1440,'dark','keyboard','no-preference'],[320,'dark','keyboard','reduce']])await profile(width,theme,'input-'+input,async(p,i)=>{
   await go(p,i,'');const l=p.locator(primary),dest=await l.evaluate(e=>e.href);assert.ok((await geom(l)).opening);
   if(input==='keyboard'){await l.focus();assert.equal(await l.evaluate(e=>document.activeElement===e),true);await Promise.all([p.waitForURL(dest,{waitUntil:'load'}),p.keyboard.press('Enter')]);}
   else await Promise.all([p.waitForURL(dest,{waitUntil:'load'}),l.tap()]);
   i.actions=1;assert.equal(p.url(),dest);
   if(isB){await waitHall(p);i.target=await geom(p.locator('[data-action="monitor"]'));assert.ok(i.target.opening);}
   await p.goBack();await p.waitForURL(base);i.recovered=true;
   console.log('UX01_INPUT '+JSON.stringify({source:report.source,width,theme,input,motion,actions:i.actions,recovered:i.recovered,dest:new URL(dest).pathname+new URL(dest).hash}));
  },{hasTouch:input==='touch',reducedMotion:motion});
  assert.deepEqual(report.failures,[]);return;
 }
 if(process.env.UX_PHASE==='forced-pair'){
  for(const width of [320,390,1440])for(const theme of ['light','dark'])await profile(width,theme,'forced-pair',async(p,i)=>{
   await go(p,i,'');const l=p.locator('.home-intro .home-decision-entry, .home-intro .home-factory-entry').first();
   assert.equal(await l.count(),1);await l.focus();assert.equal(await l.evaluate(e=>document.activeElement===e),true);
   i.forced=await p.evaluate(()=>matchMedia('(forced-colors: active)').matches);assert.equal(i.forced,true);
   i.target=await geom(l);assert.ok(i.target.opening);i.focusStyle=await l.evaluate(e=>{const s=getComputedStyle(e);return {outline:s.outlineStyle,width:s.outlineWidth,outlineColor:s.outlineColor,color:s.color,background:s.backgroundColor};});
   assert.notEqual(i.focusStyle.color,i.focusStyle.background);assert.equal(i.focusStyle.outline,'solid');assert.ok(parseFloat(i.focusStyle.width)>=2);
   i.violations=await audit(p);i.heroViolations=await p.evaluate(async()=> (await axe.run(document.querySelector('.home-intro'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})));
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await p.screenshot({path:path.join(out,'forced-'+width+'-'+theme+'.png'),animations:'disabled'});
   console.log('UX01_FORCED '+JSON.stringify({source:report.source,width,theme,forced:i.forced,focus:i.focusStyle,target:i.target,violations:i.violations,heroViolations:i.heroViolations}));
  },{forcedColors:'active'});
  assert.deepEqual(report.failures,[]);return;
 }

 for(const width of [320,375,390,720,768,1440])for(const theme of ['light','dark'])await profile(width,theme,'opening',async(p,i)=>{
  await p.addInitScript(()=>{window.__ux={lcp:null,cls:null};for(const [type,key] of [['largest-contentful-paint','lcp'],['layout-shift','cls']]){try{if(!PerformanceObserver.supportedEntryTypes.includes(type))continue;if(key==='cls')window.__ux.cls=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(key==='lcp')window.__ux.lcp=e.startTime;else if(!e.hadRecentInput)window.__ux.cls+=e.value}).observe({type,buffered:true})}catch{}}});
  await go(p,i,'');await p.locator('#home-assets-panel img').first().evaluate(e=>e.decode());await settle(p);
  i.controls=await inventory(p);i.hero=await p.locator('.home-intro').innerText();i.lab=await p.evaluate(()=>window.__ux);
  i.directHall=await p.locator('.home-intro a[href="'+hall+'"]').count();
  i.directHallOpening=i.controls.filter(x=>x.opening&&x.href===base+hall).length;
  if(candidate){assert.equal(i.directHall,1);assert.equal(i.directHallOpening,1);for(const label of ['Explore the factory','Try a business challenge','Review business performance','View résumé']){const link=p.locator('.home-intro').getByRole('link',{name:label,exact:true});assert.equal(await link.count(),1);assert.ok((await geom(link)).opening,'retained opening link '+label);}assert.match(i.hero,/94 °C, then 93 °C \(90 °C watch\). Cause unconfirmed/);}
  i.violations=await audit(p);assert.deepEqual(i.violations,[]);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.equal(i.requests.filter(u=>u.includes('scene.bundle.js')).length,0);
  if(width===390||width===1440)await p.screenshot({path:path.join(out,'home-'+width+'-'+theme+'.png'),animations:'disabled'});
 });
 if(candidate){
 for(const width of [320,375,390,720,768,1440])for(const theme of ['light','dark'])await profile(width,theme,'home-direct-hall',async(p,i)=>{
  await go(p,i,'');const l=p.locator('.home-intro').getByRole('link',{name:'Try the CA-01 decision',exact:true});assert.equal(await l.evaluate(e=>e.href),base+hall);assert.ok((await geom(l)).opening);
  const before=await p.evaluate(()=>({local:{...localStorage},session:{...sessionStorage}}));const t=Date.now();
  await act(p,i,l,'direct Hall');await waitHall(p);i.actionsToChoice=i.actions;i.readyMs=Date.now()-t;i.target=await geom(p.locator('[data-action="monitor"]'));assert.ok(i.target.opening);
  assert.equal(await p.locator('#hall-next-links').isVisible(),false);assert.equal(await p.locator('dialog[open]').count(),0);
  const icon=await p.locator('link[rel="icon"]').evaluate(e=>e.href);assert.equal(icon,base+'assets/favicon.svg');
  await act(p,i,p.locator('[data-action="monitor"]'),'preview only');await p.getByRole('dialog').waitFor();if(width===390||width===1440)await p.screenshot({path:path.join(out,'hall-pending-'+width+'-'+theme+'.png'),animations:'disabled'});
  await act(p,i,p.locator('#hall-cancel'),'cancel preview');await p.getByRole('dialog').waitFor({state:'hidden'});await waitHall(p);
  await p.goBack();await p.waitForURL(base);await p.goForward();await waitHall(p);
  await p.reload();await waitHall(p);assert.deepEqual(await p.evaluate(()=>({local:{...localStorage},session:{...sessionStorage}})),before);assert.equal(i.requests.filter(u=>u.includes('scene.bundle.js')).length,0);i.recovered=true;
 });
 for(const width of [320,390,1440])await profile(width,'light','direct-forced-colors',async(p,i)=>{await go(p,i,'');const l=p.locator('.home-decision-entry');await l.focus();assert.equal(await l.evaluate(e=>document.activeElement===e),true);i.forced=await p.evaluate(()=>matchMedia('(forced-colors: active)').matches);i.target=await geom(l);i.violations=await audit(p);assert.deepEqual(i.violations,[]);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));},{forcedColors:'active'});
 await profile(320,'light','reflow-320',async(p,i)=>{await go(p,i,'');assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));i.target=await geom(p.locator('.home-decision-entry'));assert.ok(i.target.opening);});
 await profile(390,'light','direct-no-script',async(p,i)=>{await go(p,i,'');await act(p,i,p.locator('.home-decision-entry'),'direct Hall');assert.equal(p.url(),base+hall);await p.locator('#hall-case-record > summary').click();await p.locator('.hall-record-stage > summary').first().click();i.evidence=await p.locator('#condition-heading').locator('..').innerText();assert.match(i.evidence,/94 °C/);i.actionsToChoice=i.actions;},{javaScriptEnabled:false});
 }
 for(const width of [390,1440])for(const theme of ['light','dark']){
  for(const route of routes)await profile(width,theme,'surface-'+(route||'home'),async(p,i)=>{
   await go(p,i,route);if(route===hall)await waitHall(p);
   if(route===facility)await p.locator('#plant-app:not([inert])').waitFor();
   i.controls=await inventory(p);i.firstOpening=i.controls.filter(c=>c.opening).slice(0,20);
   i.h1=await p.locator('h1').first().innerText();i.activeNav=await p.locator('header [aria-current]').allTextContents();
   i.factoryRoute=await p.evaluate(()=>history.state?.factoryRoute??null);
   if(route===hall||route===facility||route===executive)await p.screenshot({path:path.join(out,'surface-'+width+'-'+theme+'-'+route.replace(/[^a-z0-9]/gi,'-')+'.png'),animations:'disabled'});
  });
  await profile(width,theme,'home-to-hall-via-facility',async(p,i)=>{
   await go(p,i,'');await act(p,i,p.getByRole('link',{name:'Explore the factory',exact:true}),'factory');await p.locator('#plant-app:not([inert])').waitFor();
   await act(p,i,p.getByRole('button',{name:'Inspect CA-01 condition',exact:true}),'inspect CA-01');await act(p,i,p.getByRole('link',{name:'Open the CA-01 service journey',exact:true}),'Hall');await waitHall(p);
   i.target=await geom(p.locator('[data-action="monitor"]'));i.actionsToChoice=i.actions;i.confirmations=0;
   await p.goBack();await p.waitForURL(base+'work/industrial-facility/?asset=aster%3Acompressor&layer=air#workbench');assert.equal(await p.locator('#asset-choice').inputValue(),'aster:compressor');i.events.push({type:'back',url:p.url()});await p.goForward();await waitHall(p);i.events.push({type:'forward',url:p.url()});
   await act(p,i,p.locator('header a').first(),'home');await p.waitForURL(base);i.recovered=true;
  });
  await profile(width,theme,'home-to-hall-via-enterprise',async(p,i)=>{
   await go(p,i,'');await act(p,i,p.getByRole('link',{name:'Explore the Aster Works enterprise',exact:true}),'enterprise');await act(p,i,p.locator('.enterprise-opening-actions a').first(),'Hall');await waitHall(p);i.target=await geom(p.locator('[data-action="monitor"]'));
  });
  await profile(width,theme,'home-professional-work',async(p,i)=>{await go(p,i,'');await header(p,i,'work/');assert.equal(p.url(),base+'work/');i.target=await geom(p.locator('h1').first());});
  for(const [name,target,link] of [['resume','resume/','View résumé'],['credentials','about/#credentials','Education and credentials']])await profile(width,theme,'home-'+name,async(p,i)=>{await go(p,i,'');await act(p,i,p.locator('.home-intro').getByRole('link',{name:link,exact:true}),name);assert.equal(p.url(),base+target);i.target=await geom(name==='credentials'?p.locator('#credentials h2'):p.locator('h1').first());});
  for(const [name,href] of [['strategy','smart-factory/'],['bi','business-intelligence/']])await profile(width,theme,'home-'+name,async(p,i)=>{await go(p,i,'');await header(p,i,href);assert.equal(p.url(),base+href);i.target=await geom(p.locator('h1').first());});
  await profile(width,theme,'home-challenges',async(p,i)=>{await go(p,i,'');await act(p,i,p.locator('.home-intro').getByRole('link',{name:'Try a business challenge',exact:true}),'challenge library');assert.equal(p.url(),base+'demos/#demo-library');i.target=await geom(p.locator('#demo-library'));});
  await profile(width,theme,'home-management',async(p,i)=>{await go(p,i,'');const l=p.locator('.home-intro').getByRole('link',{name:'Review business performance',exact:true});assert.equal(await l.evaluate(e=>e.href),base+'business-intelligence/management-overview.html?review=1#management-review-guide');await act(p,i,l,'management review',base+'business-intelligence/management-overview.html#management-review-guide');await p.waitForFunction(()=>history.state?.factoryRoute==='management'&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));const guide=p.locator('#management-review-guide');assert.equal(await guide.getAttribute('open'),'');assert.match(await p.locator('#management-review-scope').innerText(),/guided snapshot SYN-MANAGEMENT-1/i);i.target=await geom(guide);});
  await profile(width,theme,'home-contact',async(p,i)=>{await go(p,i,'');await act(p,i,p.locator('.home-quick-links a[href="#contact"]'),'contact');assert.equal(p.url(),base+'#contact');i.target=await geom(p.locator('#contact'));});
  await profile(width,theme,'menu-recovery',async(p,i)=>{await go(p,i,'');const toggle=p.locator('[data-nav-toggle]');if(await toggle.isVisible()){await toggle.focus();await p.keyboard.press('Enter');i.actions++;assert.equal(await toggle.getAttribute('aria-expanded'),'true');await p.keyboard.press('Escape');assert.equal(await toggle.getAttribute('aria-expanded'),'false');assert.ok(await toggle.evaluate(e=>e===document.activeElement));i.recovered=true;}else{i.recovered='desktop navigation visible';}});
  await profile(width,theme,'hall-to-executive',async(p,i)=>{await go(p,i,hall);await waitHall(p);assert.equal(await p.locator('#hall-next-links').isVisible(),false);await act(p,i,p.locator('[data-action="monitor"]'),'preview monitor');await p.getByRole('dialog').waitFor();await act(p,i,p.locator('#hall-confirm'),'confirm monitor');i.actions--;i.confirmations++;await p.getByRole('dialog').waitFor({state:'hidden'});await act(p,i,p.getByRole('link',{name:'Review executive evidence',exact:true}),'executive');await p.locator('#capture').waitFor();await act(p,i,p.locator('#capture'),'capture source');await p.waitForFunction(()=>document.querySelector('#exec-ca01-basis')?.textContent.startsWith('Captured session evidence · Validated native source'));i.evidence=await p.locator('#exec-ca01-basis').innerText();i.target=await geom(p.locator('#capture'));});
 }
 await profile(390,'light','no-script',async(p,i)=>{await go(p,i,'');await act(p,i,p.getByRole('link',{name:'Explore the factory',exact:true}),'facility');await act(p,i,p.getByRole('link',{name:'Review the CA-01 service case',exact:true}),'Hall');assert.equal(p.url(),base+hall);await p.locator('#hall-case-record > summary').click();i.actions++;await p.locator('.hall-record-stage > summary').first().click();i.actions++;i.evidence=await p.locator('#condition-heading').locator('..').innerText();assert.match(i.evidence,/94 °C/);},{javaScriptEnabled:false});
 }finally{if(browser)await browser.close();server.kill();save();for(const x of report.openings)console.log('UX01_OPEN '+JSON.stringify({width:x.width,theme:x.theme,directHall:x.directHall,directHallOpening:x.directHallOpening,openingControls:x.controls?.filter(c=>c.opening).map(c=>[c.text,c.top,c.bottom]),lab:x.lab,failure:x.failure}));for(const x of report.tasks)console.log('UX01_TASK '+JSON.stringify({width:x.width,theme:x.theme,task:x.task,actions:x.actions,events:x.events,target:x.target,actionsToChoice:x.actionsToChoice,readyMs:x.readyMs,confirmations:x.confirmations,firstOpening:x.firstOpening,evidence:x.evidence,recovered:x.recovered,pendingActivation:x.pendingActivation,failure:x.failure}));console.log('UX01_SUMMARY '+JSON.stringify({engine,openings:report.openings.length,tasks:report.tasks.length,failures:report.failures}));}
 assert.deepEqual(report.failures,[]);
})().catch(e=>{console.error(e);process.exitCode=1});
