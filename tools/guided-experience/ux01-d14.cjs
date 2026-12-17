'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const root=path.resolve(process.argv[2]),task=process.argv[3],group=process.argv[4],engine=process.env.BROWSER_ENGINE,out=process.env.UX_OUTPUT,width=Number(process.env.WIDTH),theme=process.env.THEME,base='http://127.0.0.1:4696/operations-automation-portfolio/',prefix=base+'business-intelligence/';
const routes=['policy-review.html','business-trends.html','guided-entry.html','invoice-intake.html','erp-controls.html','historical-analysis.html'];
const themeTag='<script src="../scripts/theme.js?v=20261203.4"></script>';
const sha=b=>createHash('sha256').update(b).digest('hex');
fs.mkdirSync(out,{recursive:true});
const record=(type,item)=>{const row={type,engine,task,group,width,theme,source:process.env.SOURCE_SHA,tree:process.env.SOURCE_TREE,...item};fs.appendFileSync(path.join(out,'observations.jsonl'),JSON.stringify(row)+'\n');console.log('D14_'+type+' '+JSON.stringify(row));};
function deadline(p,ms,label){let t;return Promise.race([p,new Promise((_,reject)=>{t=setTimeout(()=>reject(Error('Deadline '+label)),ms);})]).finally(()=>clearTimeout(t));}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function moveTag(html){assert.equal(html.split(themeTag).length,2);assert.equal(html.split('</head>').length,2);const moved=html.replace(themeTag,'').replace('</head>',themeTag+'</head>');assert.equal(moved.replace(themeTag,''),html.replace(themeTag,''));return moved;}
const sample=()=>{const h=document.documentElement,b=document.body;const read=e=>{if(!e)return null;const c=getComputedStyle(e);return {bg:c.backgroundColor,ink:c.color,token:c.getPropertyValue('--bg'),inkToken:c.getPropertyValue('--ink'),scheme:c.colorScheme,transition:c.transitionDuration,rect:e.getBoundingClientRect().toJSON()};};return {ms:performance.now(),nav:performance.timeOrigin,url:location.href,ready:document.readyState,theme:h.dataset.theme,chrome:document.querySelector('meta[name="theme-color"]')?.content,html:read(h),body:read(b),main:read(document.querySelector('main')),heading:read(document.querySelector('h1')),overflow:h.scrollWidth>innerWidth+1,fonts:document.fonts.status,links:[...document.querySelectorAll('link[rel=stylesheet]')].map(l=>({href:l.getAttribute('href'),sheet:!!l.sheet,media:l.media})),paint:performance.getEntriesByType('paint').map(e=>({name:e.name,start:e.startTime})),resources:performance.getEntriesByType('resource').filter(e=>/\.css|theme\.js/.test(e.name)).map(e=>({name:e.name.split('/').pop(),start:e.startTime,end:e.responseEnd,duration:e.duration})),shifts:window.__d14Shifts||[],early:window.__d14Frames||[],csp:window.__d14Csp||[]};};
function exact(s){const [bg,ink]=theme==='light'?['rgb(247, 250, 252)','rgb(21, 43, 66)']:['rgb(16, 30, 44)','rgb(247, 250, 252)'];return s.theme===theme&&s.html.bg===bg&&s.body?.bg===bg&&s.body?.ink===ink&&!s.overflow;}
async function watch(p,instrument){
 const events={errors:[],transfers:[],responses:[],failed:[]};
 p.on('pageerror',e=>events.errors.push(e.message));p.on('filechooser',()=>events.transfers.push('filechooser'));p.on('download',()=>events.transfers.push('download'));p.on('response',r=>{if(['stylesheet','script','document'].includes(r.request().resourceType()))events.responses.push({url:r.url(),status:r.status(),type:r.request().resourceType()});});p.on('requestfailed',r=>events.failed.push({url:r.url(),error:r.failure()?.errorText}));
 await p.addInitScript(instrument=>{window.__d14Csp=[];window.__d14Phase='runtime';document.addEventListener('securitypolicyviolation',e=>window.__d14Csp.push({directive:e.violatedDirective,blocked:e.blockedURI,source:e.sourceFile,phase:window.__d14Phase}));if(!instrument)return;window.__d14Frames=[];window.__d14Shifts=[];try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__d14Shifts.push({time:e.startTime,value:e.value});}).observe({type:'layout-shift',buffered:true});}catch{};function tick(t){const b=document.body,h=document.documentElement;if(b&&h&&window.__d14Frames.length<120){const a=getComputedStyle(h),c=getComputedStyle(b);window.__d14Frames.push({t,theme:h.dataset.theme,root:a.backgroundColor,body:c.backgroundColor,ink:c.color,bodyToken:c.getPropertyValue('--bg'),chrome:document.querySelector('meta[name="theme-color"]')?.content,ready:document.readyState});}if(t<3500&&window.__d14Frames.length<120)requestAnimationFrame(tick);}requestAnimationFrame(tick);},instrument);
 return events;
}
async function configure(ctx,state){
 await ctx.route('**/*',async route=>{const url=new URL(route.request().url());if(state.delay==='css'&&url.pathname.endsWith('/bi-shell.css'))await delay(250);if(state.delay==='theme'&&url.pathname.endsWith('/scripts/theme.js'))await delay(250);const name=url.pathname.split('/').pop();if(routes.includes(name)&&route.request().resourceType()==='document'&&state.variant!=='native'){const response=await route.fetch({timeout:8000});const html=await response.text();assert.equal(html,fs.readFileSync(path.join(root,'business-intelligence',name),'utf8'));await route.fulfill({response,body:state.variant==='reordered'?moveTag(html):html});return;}await route.continue();});
}
async function palette(browser){
 const {BI_PAGES}=await import(pathToFileURL(path.join(root,'tools/build-bi-pages.mjs')).href),{factoryRoutes}=await import(pathToFileURL(path.join(root,'scripts/factory-routes.js')).href);
 const h=width===390?844:900;
 const newCtx=()=>browser.newContext({viewport:{width,height:h},colorScheme:theme,reducedMotion:'reduce',acceptDownloads:false,deviceScaleFactor:1});
 async function observe(ctx,p,events,state,name,label,instrument){
  const item={label,route:name,variant:state.variant,delay:state.delay,instrument};const start=Date.now();for(const k of Object.keys(events))events[k].length=0;
  try{await deadline((async()=>{
   const url=prefix+(name==='index.html'?'':name);const response=await p.goto(url,{waitUntil:'commit',timeout:8000});assert.equal(response.status(),200);await p.locator('.bi-breadcrumbs').waitFor({timeout:8000});
   const factory=Object.values(factoryRoutes).find(r=>r.file==='business-intelligence/'+name);if(factory)await p.waitForFunction(id=>history.state?.factoryRoute===id&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'),factory.id,{timeout:8000});
   if(instrument&&routes.includes(name)){item.early=await p.evaluate(sample);}
   await p.waitForLoadState('load',{timeout:8000});await deadline(p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));}),5000,'fonts/frames');item.settled=await p.evaluate(sample);item.exact=exact(item.settled);item.elapsed=Date.now()-start;
   if(routes.includes(name)){await p.evaluate(()=>window.__d14Phase='screenshot');const png=await p.screenshot({path:path.join(out,label+'-settled.png'),timeout:5000,animations:'allow'});item.settledHash=sha(png);await p.evaluate(()=>window.__d14Phase='runtime');item.afterCapture=await p.evaluate(sample);}
   item.events=JSON.parse(JSON.stringify(events));
  })(),22000,label);}catch(e){item.failure=String(e);item.elapsed=Date.now()-start;record('CASE',item);throw e;}record('CASE',item);
 }
 const instrument=group!=='sequence';
 if(group==='sequence'){
  // Original BI_PAGES order; two separate reused contexts. No early CSSOM/frame instrumentation.
  for(const variant of ['control','reordered']){const state={variant,delay:'none'},ctx=await newCtx();try{await configure(ctx,state);const p=await ctx.newPage(),events=await watch(p,false);for(const route of BI_PAGES)await observe(ctx,p,events,state,route.output,group+'-'+variant+'-'+route.output,false);}finally{await deadline(ctx.close(),4000,'close');}}
 }else if(group==='reused'){
  const ctx=await newCtx(),state={variant:'native',delay:'none'};try{await configure(ctx,state);const p=await ctx.newPage(),events=await watch(p,true);await observe(ctx,p,events,state,'index.html','reused-initial',false);for(let j=0;j<routes.length;j++)for(const variant of j%2?['reordered','control']:['control','reordered']){state.variant=variant;await observe(ctx,p,events,state,routes[j],group+'-'+variant+'-'+routes[j],true);}}finally{await deadline(ctx.close(),4000,'close');}
 }else{
  const delayed=group==='css'||group.startsWith('theme-');for(let j=0;j<routes.length;j++)for(const variant of j%2?['reordered','control']:['control','reordered']){const ctx=await newCtx(),state={variant,delay:delayed?(group==='css'?'css':'theme'):'none'};try{await configure(ctx,state);const p=await ctx.newPage(),events=await watch(p,group==='theme-read');await observe(ctx,p,events,state,routes[j],group+'-'+variant+'-'+routes[j],group==='theme-read');}finally{await deadline(ctx.close(),4000,'close');}}
 }
}
const measure=()=>{const target=document.querySelector('.home-method-links a[href="smart-factory/"]'),contact=document.querySelector('#contact'),link=document.querySelector('a[data-contact-link=linkedin]');if(!target||!contact||!link)throw Error('Missing homepage controls');const r=target.getBoundingClientRect(),c=getComputedStyle(target),nodes=[...document.querySelectorAll('.home-method-links a,#contact a,header')].map(e=>({text:e.textContent.trim().slice(0,80),href:e.getAttribute('href'),rect:e.getBoundingClientRect().toJSON(),position:getComputedStyle(e).position,hitHeight:(()=>{const r=e.getBoundingClientRect();let n=0;for(let y=Math.max(0,Math.ceil(r.top));y<Math.min(innerHeight,r.bottom);y+=2){const top=document.elementFromPoint(Math.max(0,Math.min(innerWidth-1,r.left+r.width/2)),y);if(top===e||e.contains(top))n+=2;}return n;})()}));let hits=[];for(let y=Math.max(0,Math.ceil(r.top));y<Math.min(innerHeight,r.bottom);y+=2){const x=Math.max(0,Math.min(innerWidth-1,r.left+r.width/2)),e=document.elementFromPoint(x,y);hits.push({y,hit:e===target||target.contains(e),top:e?.tagName,cls:e?.className?.toString().slice(0,120)});}return {url:location.href,scrollY,viewport:[innerWidth,innerHeight],target:r.toJSON(),minHeight:c.minHeight,lineHeight:c.lineHeight,clientRects:[...target.getClientRects()].map(r=>r.toJSON()),focus:document.activeElement?.outerHTML.slice(0,180),contact:contact.getBoundingClientRect().toJSON(),neighbors:nodes,hits,hitHeight:hits.filter(x=>x.hit).length*2,overflow:document.documentElement.scrollWidth>innerWidth+1,csp:window.__d14Csp};};
async function tablet(browser){
 const [w,t,mode]=group.split('-'),n=Number(w);const ctx=await browser.newContext({viewport:{width:n,height:900},colorScheme:t,forcedColors:mode==='forced'?'active':'none',reducedMotion:'reduce',hasTouch:true,acceptDownloads:false});const p=await ctx.newPage(),events=await watch(p,false);const axe=fs.readFileSync(process.env.AXE_CORE_PATH,'utf8');let item={profile:group,states:[]};const target=p.locator('.home-method-links a[href="smart-factory/"]'),contact=p.locator('a[data-contact-link=linkedin]');item.input=[];item.navigation=[];p.on('console',m=>{if(m.text().startsWith('D14_INPUT '))item.input.push(m.text().slice(10));});p.on('framenavigated',f=>{if(f===p.mainFrame())item.navigation.push(f.url());});await p.addInitScript(()=>{for(const type of ['keydown','click','touchend'])document.addEventListener(type,e=>console.log('D14_INPUT '+JSON.stringify({type,key:e.key,tag:e.target?.tagName,href:e.target?.closest?.('a')?.getAttribute('href'),trusted:e.isTrusted,focus:document.activeElement?.getAttribute('href'),hasFocus:document.hasFocus()})),true);});
 async function state(name,audit=false){const m=await p.evaluate(measure);if(audit){await p.evaluate(axe);m.audit=await p.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.flatMap(v=>v.nodes.map(n=>({id:v.id,target:n.target,checks:n.any.map(c=>({id:c.id,data:c.data}))}))));}item.states.push({name,...m});record('TABLET_STATE',{profile:group,name,...m});if(audit){await p.evaluate(()=>window.__d14Phase='screenshot');await p.screenshot({path:path.join(out,group+'-'+name+'.png'),timeout:5000});await p.evaluate(()=>window.__d14Phase='runtime');}}
 try{
  await deadline((async()=>{
   await p.goto(base,{timeout:8000});await p.evaluate(()=>document.fonts.ready);
   // D13 contact state: genuine focus and pointer hover, not dimension manipulation.
   await contact.focus();await contact.hover({timeout:5000});await state('contact-focus-hover',true);
   await p.goto(base+'#contact',{timeout:8000});await state('direct-contact',true);
   await p.goto(base,{timeout:8000});const nav=p.locator('header a[href="#contact"]');if(!await nav.isVisible())await p.locator('[data-nav-toggle]').click();await nav.click();await p.waitForURL('**/#contact');await state('in-page-contact');
   await target.scrollIntoViewIfNeeded();await state('ordinary-scroll');
   const tabTo=async()=>{await target.focus();await p.keyboard.press('Shift+Tab');await p.keyboard.press('Tab');assert.equal(await target.evaluate(e=>e===document.activeElement),true);};
   const destination=async(action)=>{await Promise.all([p.waitForURL(u=>u.pathname==='/operations-automation-portfolio/smart-factory/',{waitUntil:'commit',timeout:8000}),action()]);await p.locator('main').waitFor({timeout:8000});assert.equal(new URL(p.url()).pathname,'/operations-automation-portfolio/smart-factory/');};
   await tabTo();await state('keyboard');item.keyboardBefore=await target.evaluate(e=>({focus:document.activeElement===e,documentFocus:document.hasFocus(),href:e.href}));
   // Exercise actual activation without an intervening axe evaluation or screenshot; capture those separately.
   try{await destination(()=>p.keyboard.press('Enter'));item.keyboardDestination=p.url();await p.goBack({waitUntil:'domcontentloaded',timeout:8000});await state('back');}catch(e){item.keyboardFailure=String(e);item.keyboardFailureURL=p.url();await p.goto(base,{timeout:8000});}
   await tabTo();await state('keyboard-audit',true);
   try{await destination(()=>target.tap({timeout:5000}));item.touchDestination=p.url();await p.goBack({waitUntil:'domcontentloaded',timeout:8000});await state('touch-back');}catch(e){item.touchFailure=String(e);item.touchFailureURL=p.url();}
   assert.ok(!item.keyboardFailure&&!item.touchFailure,JSON.stringify({keyboard:item.keyboardFailure,touch:item.touchFailure}));
  })(),55000,'tablet '+group);
 }catch(e){item.failure=String(e);throw e;}finally{item.events=events;record('TABLET',item);await deadline(ctx.close(),4000,'close tablet');}
}

async function boundary(browser){
 const [w,t,m]=group.split('-'),n=Number(w),h=Number(process.env.HEIGHT),ctx=await browser.newContext({viewport:{width:n,height:h},colorScheme:t,forcedColors:m==='forced'?'active':'none',reducedMotion:'reduce',hasTouch:true,acceptDownloads:false}),p=await ctx.newPage(),events=await watch(p,false),variant=process.env.D14_VARIANT;
 const item={profile:group,variant,height:h,states:[],errors:[]},links=p.locator('.home-method-links a'),contact=p.locator('a[data-contact-link=linkedin]');
 const point=async a=>a.evaluate(e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);const samples=[];for(let y=Math.max(0,Math.ceil(r.top));y<Math.min(innerHeight,r.bottom);y+=2){const hit=document.elementFromPoint(r.left+r.width/2,y);if(hit===e||e.contains(hit))samples.push(y);}return {focus:document.activeElement===e,rect:r.toJSON(),hitHeight:samples.length*2,minHeight:cs.minHeight,href:e.getAttribute('href'),focusVisible:e.matches(':focus-visible')};});
 async function state(name,shot=false){const x=await p.evaluate(measure);item.states.push({name,...x});if(shot){await p.evaluate(()=>window.__d14Phase='screenshot');await p.screenshot({path:path.join(out,group+'-'+h+'-'+name+'.png'),timeout:5000,animations:'allow'});await p.evaluate(()=>window.__d14Phase='runtime');}record('BOUNDARY',{variant,profile:group,height:h,name,...x});}
 try{await deadline((async()=>{
  await p.goto(base+'#contact',{waitUntil:'load',timeout:10000});await deadline(p.evaluate(()=>document.fonts.ready),5000,'fonts');await state('direct-contact',true);
  await contact.focus();await contact.hover({timeout:5000});await state('contact-focus-hover');
  assert.equal(await links.count(),4);
  // Use real sequential keyboard navigation, not artificial repositioning to conceal focus occlusion.
  await links.first().focus();for(let j=0;j<4;j++){if(j)await p.keyboard.press('Tab');const a=links.nth(j),g=await point(a);item.states.push({name:'neighbor-keyboard-'+j,...g});record('NEIGHBOR',{variant,profile:group,height:h,index:j,...g});assert.equal(g.focus,true);if(variant==='after'&&g.hitHeight<24)item.errors.push({index:j,reason:'focused link hit height below 24px',g});}
  await state('last-keyboard',true);await p.keyboard.press('Enter');await p.waitForURL('**/smart-factory/',{timeout:8000,waitUntil:'domcontentloaded'});await p.goBack({timeout:8000,waitUntil:'domcontentloaded'});assert.equal(new URL(p.url()).hash,'#contact');await state('back',true);
  assert.ok(item.states.filter(x=>x.overflow!==undefined).every(x=>!x.overflow),'horizontal overflow');
 })(),50000,'boundary '+group);}catch(e){item.failure=String(e);}finally{item.events=events;record('BOUNDARY_RESULT',item);await deadline(ctx.close(),5000,'boundary close');}
 if(item.failure||item.errors.length)throw Error(JSON.stringify({failure:item.failure,errors:item.errors}));
}

async function child(){const pw=require(process.env.PLAYWRIGHT_MODULE);const browser=await pw[engine].launch({timeout:12000});try{if(task==='palette')await palette(browser);else if(task==='boundary')await boundary(browser);else await tablet(browser);}finally{await deadline(browser.close(),5000,'close browser');}}
async function main(){
 const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:'4696',BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','pipe']});
 const fail=[];try{await deadline(new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',c=>no(Error('Server exited '+c)));}),8000,'server');
 const groups=task==='boundary'?[700,701,720,768,820,821].flatMap(w=>['light','dark'].map(t=>[w,t,'normal'].join('-'))):task==='palette'?['theme-late','theme-read']:[720,767,768,769,820].flatMap(w=>['light','dark'].flatMap(t=>['normal','forced'].map(m=>[w,t,m].join('-'))));
 for(const g of groups){const child=spawn(process.execPath,[__filename,root,task,g],{stdio:'inherit',detached:true});let timer;const result=await new Promise(resolve=>{let done=false;const finish=v=>{if(done)return;done=true;clearTimeout(timer);resolve(v);};timer=setTimeout(()=>{try{process.kill(-child.pid,'SIGKILL');}catch{}finish('hard-timeout');},task==='palette'?165000:75000);child.on('exit',(code,signal)=>finish(code===0?'ok':String(code)+'/'+signal));child.on('error',e=>finish(String(e)));});record('GROUP',{group:g,result});if(result!=='ok')fail.push({group:g,result});}
 record('SUMMARY',{failures:fail});if(fail.length)process.exitCode=1;
 }finally{server.kill();}
}
(group?child():main()).catch(e=>{record('FAILURE',{error:String(e),stack:e.stack});process.exitCode=1;});
