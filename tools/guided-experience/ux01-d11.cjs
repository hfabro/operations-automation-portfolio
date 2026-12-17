'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{randomInt}=require('node:crypto');
const pw=require(process.env.PLAYWRIGHT_MODULE),engine=process.env.BROWSER_ENGINE,out=process.env.UX_OUTPUT;
const roots={A:path.resolve(process.argv[2]),B2:path.resolve(process.argv[3])},mount='/operations-automation-portfolio',hall='business-intelligence/aster-hall-service.html';
const sources={A:{sha:process.env.CONTROL_SHA,tree:process.env.CONTROL_TREE},B2:{sha:process.env.SOURCE_SHA,tree:process.env.SOURCE_TREE}},report={engine,sources,qa:process.env.GITHUB_SHA,conditions:'alternating cold contexts, DPR1, loopback, pinned browser; lab not human/field',profiles:[],failures:[]};
const servers={},bases={};let browser;
fs.mkdirSync(out,{recursive:true});
const save=()=>fs.writeFileSync(path.join(out,'matrix.json'),JSON.stringify(report,null,2)+'\n');
const settle=async p=>p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
const geom=async l=>l.evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {text:(e.innerText||e.textContent||'').trim().slice(0,160),top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height,opening:r.top>=0&&r.bottom<=innerHeight&&r.left>=-1&&r.right<=innerWidth+1,focus:document.activeElement===e,color:s.color,background:s.backgroundColor,border:s.borderStyle,borderWidth:s.borderWidth,decoration:s.textDecorationLine,outline:s.outlineStyle,outlineWidth:s.outlineWidth};});
const audit=async p=>{await p.evaluate(fs.readFileSync(process.env.AXE_CORE_PATH,'utf8'));return p.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.flatMap(v=>v.nodes.map(n=>({id:v.id,target:n.target,summary:n.failureSummary}))));};
const waitHall=async p=>{await p.locator('[data-action="monitor"]').waitFor({state:'visible'});assert.match(await p.locator('#hall-step-heading').innerText(),/Monitor or release/);assert.equal(await p.locator('dialog[open]').count(),0);};
const click=async(p,l,dest)=>{if(dest&&dest!==p.url())await Promise.all([p.waitForURL(dest,{waitUntil:'load'}),l.click()]);else await l.click();};
const shot=async(p,name)=>p.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
const observe=()=>{window.__ux={lcp:null,cls:null};for(const [type,key] of [['largest-contentful-paint','lcp'],['layout-shift','cls']])try{if(!PerformanceObserver.supportedEntryTypes.includes(type))continue;if(key==='cls')window.__ux.cls=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(key==='lcp')window.__ux.lcp=e.startTime;else if(!e.hadRecentInput)window.__ux.cls+=e.value}).observe({type,buffered:true});}catch{}};
async function profile(v,width,theme,task,rep,fn,options={}){
 const height=width<500?844:900,context=await browser.newContext({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce',deviceScaleFactor:1,hasTouch:width<500,...options}),p=await context.newPage();
 p.setDefaultTimeout(12000);const item={v,width,height,theme,task,rep,errors:[],transfers:[],scene:[],source:sources[v].sha};
 p.on('pageerror',e=>item.errors.push(e.message));p.on('response',r=>{if(r.status()>=400)item.errors.push('HTTP '+r.status()+' '+r.url());});p.on('request',r=>{if(/scene\.bundle\.js/.test(r.url()))item.scene.push(r.url())});p.on('download',()=>item.transfers.push('download'));p.on('filechooser',()=>item.transfers.push('filechooser'));
 try{await fn(p,item,bases[v]);assert.deepEqual(item.errors,[]);assert.deepEqual(item.transfers,[]);}catch(e){item.failure=String(e);report.failures.push({v,width,theme,task,rep,error:String(e)});try{await shot(p,'exception-'+v+'-'+width+'-'+theme+'-'+task+'-'+rep)}catch{}}
 finally{await context.close();report.profiles.push(item);save();console.log('D11_PROFILE '+JSON.stringify(item));}
}
const order=n=>n%2===0?['A','B2']:['B2','A'];
async function snapshot(p,selector){
 return p.evaluate(sel=>{const e=document.querySelector(sel);if(!e)return null;const r=e.getBoundingClientRect(),obstructions=[...document.querySelectorAll('header,[data-header],.home-contents,.factory-session-notice')].filter(x=>{const s=getComputedStyle(x),b=x.getBoundingClientRect();return ['fixed','sticky'].includes(s.position)&&b.height>0&&b.bottom>0&&b.top<innerHeight}).map(x=>({name:x.id||x.className,top:x.getBoundingClientRect().top,bottom:x.getBoundingClientRect().bottom}));const a=document.activeElement;return {top:r.top,bottom:r.bottom,width:r.width,height:r.height,scrollX,scrollY,viewport:innerHeight,obstructions,visible:r.top>=Math.max(0,...obstructions.map(x=>x.bottom))&&r.bottom<=innerHeight,focus:{tag:a?.tagName,id:a?.id,text:a?.textContent?.trim().slice(0,120)},url:location.href,historyLength:history.length,historyState:history.state};},selector);
}
async function stable(p,selector){
 await p.evaluate(()=>document.fonts.ready);
 const samples=[];let prior=null,same=0;const started=Date.now();
 while(Date.now()-started<6000){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const x=await snapshot(p,selector);assert.ok(x,'landing target absent');const key=JSON.stringify([x.top,x.bottom,x.scrollX,x.scrollY,x.obstructions,x.url,x.focus.id]);samples.push({ms:Date.now()-started,top:x.top,bottom:x.bottom,scrollY:x.scrollY,visible:x.visible});if(key===prior)same++;else same=0;prior=key;if(same>=8&&Date.now()-started>=350)return {stable:true,last:x,samples};}
 return {stable:false,last:await snapshot(p,selector),samples};
}
(async()=>{try{
 for(const [v,root] of Object.entries(roots)){const port=randomInt(v==='A'?8300:8400,v==='A'?8399:8499);bases[v]='http://127.0.0.1:'+port+mount+'/';servers[v]=spawn(process.execPath,['tools/serve.mjs'],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});for(let j=0;j<80;j++){try{if((await fetch(bases[v])).ok)break}catch{}if(j===79)throw Error('preview startup failed '+v);await new Promise(r=>setTimeout(r,100));}}
 browser=await pw[engine].launch();report.browser=browser.version();
 for(const width of [320,375,390,720,768,1440])for(const theme of ['light','dark'])for(let rep=0;rep<3;rep++)for(const v of order(rep+(width===390||theme==='dark'?1:0)))await profile(v,width,theme,'opening',rep,async(p,i,base)=>{
  await p.addInitScript(observe);await p.goto(base,{waitUntil:'load'});await p.locator('#home-assets-panel img').first().evaluate(e=>e.decode());await settle(p);
  i.lab=await p.evaluate(()=>({...window.__ux,nav:performance.getEntriesByType('navigation')[0]?.duration,bytes:performance.getEntriesByType('resource').reduce((n,e)=>n+e.transferSize,0)}));
  const hero=p.locator('.home-intro'),lead=hero.locator('.home-position .home-intro-lead');assert.equal(await lead.innerText(),'I build systems that help teams spot risks, act on evidence and verify results.');assert.equal(await hero.locator('.home-position .showcase-label').textContent(),'Manufacturing · Facilities · Reliability');
  i.capability=await geom(lead);assert.ok(i.capability.opening,'capability not opening-visible');
  assert.equal(await hero.locator('.home-experience').count(),1);i.paths={};
  for(const [name,dest] of [['Explore the factory','work/industrial-facility/#workbench'],['Try a business challenge','demos/#demo-library'],['Review business performance','business-intelligence/management-overview.html?review=1#management-review-guide'],['View résumé','resume/']]){const l=hero.getByRole('link',{name,exact:true});assert.equal(await l.count(),1);assert.equal(await l.getAttribute('href'),dest);i.paths[name]=await geom(l);assert.ok(i.paths[name].opening,name+' not opening');assert.ok(i.paths[name].height>=44-1,name+' target height');}
  i.art=await geom(hero.locator('#home-assets-panel .bright-product img'));i.artLink=await geom(hero.locator('.home-aster h2'));assert.ok(i.artLink.opening);i.scrollWidth=await p.evaluate(()=>document.documentElement.scrollWidth);assert.ok(i.scrollWidth<=width+1);assert.equal(i.scene.length,0);
  if(v==='B2'){const l=hero.getByRole('link',{name:'Try the service decision',exact:true});assert.equal(await l.getAttribute('href'),hall);i.direct=await geom(l);assert.ok(i.direct.opening&&i.direct.height>=43);assert.match(await hero.locator('.home-simulation').innerText(),/Simulation: Compressor ran hot twice. Monitor or service/);i.invite=await geom(hero.locator('.home-simulation'));assert.ok(i.invite.top>=i.capability.bottom-1&&i.invite.opening);assert.equal(await hero.locator('.home-purpose').count(),0);}
  if(rep===0){i.violations=await audit(p);if([320,390,1440].includes(width))await shot(p,v+'-home-'+width+'-'+theme);}
 });
 for(const width of [320,375,390,720,768,1440])for(const theme of ['light','dark'])await profile('B2',width,theme,'direct',0,async(p,i,base)=>{
  await p.goto(base,{waitUntil:'load'});const l=p.locator('.home-decision-entry');assert.ok((await geom(l)).opening);const before=await p.evaluate(()=>({local:{...localStorage},session:{...sessionStorage}}));const t=Date.now();
  if(width<500)await Promise.all([p.waitForURL(base+hall,{waitUntil:'load'}),l.tap()]);else {await l.focus();await Promise.all([p.waitForURL(base+hall,{waitUntil:'load'}),p.keyboard.press('Enter')]);}
  await waitHall(p);i.actionsToChoice=1;i.readyMs=Date.now()-t;i.target=await geom(p.locator('[data-action="monitor"]'));assert.ok(i.target.opening);assert.equal(await p.locator('#hall-next-links').isVisible(),false);
  await p.locator('[data-action="monitor"]').click();await p.getByRole('dialog').waitFor();if([390,1440].includes(width))await shot(p,'B2-Hall-pending-'+width+'-'+theme);await p.locator('#hall-cancel').click();await waitHall(p);
  await p.goBack();await p.waitForURL(base);await p.goForward();await waitHall(p);await p.reload();await waitHall(p);assert.deepEqual(await p.evaluate(()=>({local:{...localStorage},session:{...sessionStorage}})),before);assert.equal(i.scene.length,0);i.recovered=true;
 });
 await profile('B2',390,'light','no-script',0,async(p,i,base)=>{await p.goto(base,{waitUntil:'load'});await click(p,p.locator('.home-decision-entry'),base+hall);await p.locator('#hall-case-record > summary').click();await p.locator('.hall-record-stage > summary').first().click();assert.match(await p.locator('#condition-heading').locator('..').innerText(),/94 °C/);i.actionsToEvidence=3;},{javaScriptEnabled:false});
 for(const width of [320,390,1440])for(const theme of ['light','dark'])for(const v of order(width===390||theme==='dark'?1:0))await profile(v,width,theme,'forced',0,async(p,i,base)=>{
  await p.goto(base,{waitUntil:'load'});assert.ok(await p.evaluate(()=>matchMedia('(forced-colors: active)').matches));i.states=[];
  const ids=['assets','workflows','evidence'];await p.locator('#home-assets').focus();await p.keyboard.press('ArrowLeft'); // wraps from initial Assets to Evidence
  for(const id of ['evidence','assets','workflows']){
   const radio=p.locator('#home-'+id);await radio.waitFor({state:'attached'});assert.ok(await radio.isChecked(),id+' not selected via keyboard');assert.ok(await radio.evaluate(e=>e===document.activeElement));const labels={};for(const k of ids)labels[k]=await geom(p.locator('label[for="home-'+k+'"]'));const selected=labels[id],inactive=labels[ids.find(k=>k!==id)];
   if(v==='B2'){assert.equal(selected.border,'double');assert.equal(selected.decoration,'underline');assert.equal(inactive.decoration,'none');assert.notEqual(selected.color,selected.background);assert.equal(selected.outline,'solid');assert.ok(parseFloat(selected.outlineWidth)>=2);}
   const violations=await audit(p);i.states.push({id,labels,violations});if([390,1440].includes(width))await shot(p,v+'-forced-'+width+'-'+theme+'-'+id);
   await p.keyboard.press('ArrowRight');
  }
 },{forcedColors:'active'});
 for(const width of [390,1440])for(const theme of ['light','dark'])for(let rep=0;rep<3;rep++)for(const v of order(rep+(theme==='dark'?1:0)))for(const route of ['management','bi'])await profile(v,width,theme,'landing-'+route,rep,async(p,i,base)=>{
  await p.goto(base,{waitUntil:'load'});await settle(p);let selector,action;
  if(route==='management'){const l=p.locator('.home-position').getByRole('link',{name:'Review business performance',exact:true});const dest=base+'business-intelligence/management-overview.html#management-review-guide';assert.equal(await l.getAttribute('href'),'business-intelligence/management-overview.html?review=1#management-review-guide');await click(p,l,dest);await p.waitForFunction(()=>history.state?.factoryRoute==='management'&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));assert.equal(await p.locator('#management-review-guide').getAttribute('open'),'');selector='#management-review-guide > summary';action=p.locator(selector);}
  else{const l=p.locator('header a[href="business-intelligence/"]').first();if(!await l.isVisible())await p.locator('[data-nav-toggle]').click();await click(p,l,base+'business-intelligence/');selector='h1';action=p.getByRole('link',{name:/Open the guided management review/}).first();}
  i.initial=await snapshot(p,selector);assert.ok(i.initial);i.settled=await stable(p,selector);i.firstAction=await geom(action);assert.ok(await action.isVisible());if(rep===0||!i.settled.stable||!i.settled.last.visible)await shot(p,v+'-'+route+'-'+width+'-'+theme+'-'+rep);
  // Only after read-only measurements, verify keyboard focus and Back recovery.
  await action.focus();assert.ok(await action.evaluate(e=>e===document.activeElement));i.keyboard=await geom(action);await p.goBack();await p.waitForURL(base);i.recovered=true;
 });
 // Compare exact paired normal/forced rule-target identities; preserve absolute findings.
 const key=x=>x.id+':'+JSON.stringify(x.target);
 const added=(a,b)=>b.map(key).filter(k=>!a.map(key).includes(k));
 const pairs=[];
 for(const B of report.profiles.filter(x=>x.v==='B2'&&!x.failure&&(x.task==='opening'||x.task==='forced'))){const A=report.profiles.find(x=>x.v==='A'&&x.task===B.task&&x.width===B.width&&x.theme===B.theme&&x.rep===B.rep);assert.ok(A&&!A.failure,'missing paired profile');if(B.task==='opening'){const delta={};for(const k of ['lcp','cls','nav','bytes'])delta[k]=Number.isFinite(A.lab[k])&&Number.isFinite(B.lab[k])?B.lab[k]-A.lab[k]:null;const newFindings=added(A.violations||[],B.violations||[]);pairs.push({task:B.task,width:B.width,theme:B.theme,rep:B.rep,delta,newFindings});if(newFindings.length)report.failures.push({task:'normal-a11y-delta',width:B.width,theme:B.theme,added:newFindings});}else for(const state of B.states){const old=A.states.find(x=>x.id===state.id),newFindings=added(old.violations,state.violations);pairs.push({task:'forced',width:B.width,theme:B.theme,id:state.id,absoluteA:old.violations,absoluteB:state.violations,newFindings});if(newFindings.length)report.failures.push({task:'forced-a11y-delta',width:B.width,theme:B.theme,id:state.id,added:newFindings});}}
 report.pairs=pairs;for(const p of pairs)console.log('D11_PAIR '+JSON.stringify(p));save();assert.deepEqual(report.failures,[]);
 }finally{if(browser)await browser.close();for(const s of Object.values(servers))s.kill();save();console.log('D11_SUMMARY '+JSON.stringify({engine,count:report.profiles.length,failures:report.failures}));}
})().catch(e=>{console.error(e);process.exitCode=1;});
