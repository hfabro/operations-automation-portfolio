'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const root=path.resolve(process.argv[2]),task=process.argv[3],group=process.argv[4],engine=process.env.BROWSER_ENGINE,out=process.env.UX_OUTPUT,width=Number(process.env.WIDTH),theme=process.env.THEME,base='http://127.0.0.1:4696/operations-automation-portfolio/',prefix=base+'business-intelligence/';
const routes=['policy-review.html','business-trends.html','guided-entry.html','invoice-intake.html','erp-controls.html','historical-analysis.html'];
const themeTag='<script src="../scripts/theme.js?v=20261203.4"></script>';
const sha=b=>createHash('sha256').update(b).digest('hex');
fs.mkdirSync(out,{recursive:true});
const record=(type,item)=>{const row={type,engine,task,group,width,theme,source:process.env.SOURCE_SHA,tree:process.env.SOURCE_TREE,...item};fs.appendFileSync(path.join(out,'observations.jsonl'),JSON.stringify(row)+'\n');console.log('D16_'+type+' '+JSON.stringify(row));};
function deadline(p,ms,label){let t;return Promise.race([p,new Promise((_,reject)=>{t=setTimeout(()=>reject(Error('Deadline '+label)),ms);})]).finally(()=>clearTimeout(t));}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function moveTag(html){assert.equal(html.split(themeTag).length,2);assert.equal(html.split('</head>').length,2);const moved=html.replace(themeTag,'').replace('</head>',themeTag+'</head>');assert.equal(moved.replace(themeTag,''),html.replace(themeTag,''));return moved;}
const sample=()=>{const h=document.documentElement,b=document.body;const read=e=>{if(!e)return null;const c=getComputedStyle(e);return {bg:c.backgroundColor,ink:c.color,token:c.getPropertyValue('--bg'),inkToken:c.getPropertyValue('--ink'),scheme:c.colorScheme,transition:c.transitionDuration,rect:e.getBoundingClientRect().toJSON()};};return {ms:performance.now(),nav:performance.timeOrigin,url:location.href,ready:document.readyState,theme:h.dataset.theme,chrome:document.querySelector('meta[name="theme-color"]')?.content,html:read(h),body:read(b),main:read(document.querySelector('main')),heading:read(document.querySelector('h1')),overflow:h.scrollWidth>innerWidth+1,fonts:document.fonts.status,links:[...document.querySelectorAll('link[rel=stylesheet]')].map(l=>({href:l.getAttribute('href'),sheet:!!l.sheet,media:l.media})),paint:performance.getEntriesByType('paint').map(e=>({name:e.name,start:e.startTime})),resources:performance.getEntriesByType('resource').filter(e=>/\.css|theme\.js/.test(e.name)).map(e=>({name:e.name.split('/').pop(),start:e.startTime,end:e.responseEnd,duration:e.duration})),shifts:window.__d16Shifts||[],early:window.__d16Frames||[],csp:window.__d16Csp||[]};};
function exact(s,appearance=theme){const [bg,ink]=appearance==='light'?['rgb(247, 250, 252)','rgb(21, 43, 66)']:['rgb(16, 30, 44)','rgb(247, 250, 252)'];return s.theme===appearance&&s.html.bg===bg&&s.body?.bg===bg&&s.body?.ink===ink&&!s.overflow;}
async function watch(p,instrument){
 const events={errors:[],transfers:[],responses:[],failed:[]};
 p.on('pageerror',e=>events.errors.push(e.message));p.on('filechooser',()=>events.transfers.push('filechooser'));p.on('download',()=>events.transfers.push('download'));p.on('response',r=>{if(['stylesheet','script','document'].includes(r.request().resourceType()))events.responses.push({url:r.url(),status:r.status(),type:r.request().resourceType()});});p.on('requestfailed',r=>events.failed.push({url:r.url(),error:r.failure()?.errorText}));
 await p.addInitScript(instrument=>{window.__d16Csp=[];window.__d16Phase='runtime';document.addEventListener('securitypolicyviolation',e=>window.__d16Csp.push({directive:e.violatedDirective,blocked:e.blockedURI,source:e.sourceFile,phase:window.__d16Phase}));if(!instrument)return;window.__d16Frames=[];window.__d16Shifts=[];try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__d16Shifts.push({time:e.startTime,value:e.value});}).observe({type:'layout-shift',buffered:true});}catch{};function tick(t){const b=document.body,h=document.documentElement;if(b&&h&&window.__d16Frames.length<120){const a=getComputedStyle(h),c=getComputedStyle(b);window.__d16Frames.push({t,theme:h.dataset.theme,root:a.backgroundColor,body:c.backgroundColor,ink:c.color,bodyToken:c.getPropertyValue('--bg'),chrome:document.querySelector('meta[name="theme-color"]')?.content,ready:document.readyState});}if(t<3500&&window.__d16Frames.length<120)requestAnimationFrame(tick);}requestAnimationFrame(tick);},instrument);
 return events;
}
async function configure(ctx,state){
 if(state.variant==='actual'){if(state.delay!=='none')await ctx.route('**/*',async route=>{const p=new URL(route.request().url()).pathname;if((state.delay==='css'&&p.endsWith('/bi-shell.css'))||(state.delay==='theme'&&p.endsWith('/scripts/theme.js')))await delay(250);await route.continue();});return;}
 const {brand}=await import(pathToFileURL(path.join(root,'tools/design-system/brand.mjs')).href);
 const blocks=[...brand(root).matchAll(/:root:is\(\[data-theme="dark"\], \[data-brand-theme="dark"\]\)\s*\{([^{}]+)\}/g)];
 assert.equal(blocks.length,1,'exactly one canonical dark block');
 const declarations=blocks[0][1];assert.equal([...declarations.matchAll(/--brand-[\w-]+\s*:/g)].length,9);assert.ok(declarations.includes('--brand-canvas:')&&declarations.includes('--brand-ink:'));
 const originalShell=fs.readFileSync(path.join(root,'business-intelligence/bi-shell.css'),'utf8');
 assert.equal(originalShell,fs.readFileSync(path.join(root,'tools/bi-shell.css'),'utf8').trimEnd()+'\n');
 const warm=[...originalShell.matchAll(/:root\[data-theme="dark"\]\s*\{([^{}]+)\}/g)];assert.equal(warm.length,1);assert.match(warm[0][1],/color-scheme: dark;/);
 const fallback='\n/* QA only, canonical roles. */\n@media (prefers-color-scheme: dark) {\n:root[data-static-bi]:not([data-theme]):not([data-brand-theme]) {'+declarations+warm[0][1]+'\n}\n}\n';
 const markup=(html,variant)=>{assert.equal(html.split('<html lang="en">').length,2);let marked=html.replace('<html lang="en">','<html lang="en" data-static-bi>');if(variant==='sync-fallback')return moveTag(marked);if(variant==='defer-fallback')return marked.replace(themeTag,themeTag.replace('></script>',' defer></script>'));return html;};
 await ctx.route('**/*',async route=>{const url=new URL(route.request().url());const name=url.pathname.split('/').pop();
 if(state.delay==='css'&&url.pathname.endsWith('/bi-shell.css'))await delay(250);
 if(state.delay==='theme'&&url.pathname.endsWith('/scripts/theme.js'))await delay(250);
 if(name==='bi-shell.css'&&state.variant.endsWith('-fallback')){const response=await route.fetch({timeout:8000});const css=await response.text();assert.equal(css,originalShell);await route.fulfill({response,body:css+fallback});return;}
 if(name==='bi-shell.css'&&state.variant==='missing-css'){await route.abort('failed');return;}
 if(name==='bi-shell.css'&&state.variant==='wrong-css'){const response=await route.fetch({timeout:8000});await route.fulfill({response,body:originalShell+'\n:root, body, main { --bg: magenta; --ink: lime; background-color: magenta; color: lime; }\n'});return;}
 if(routes.includes(name)&&route.request().resourceType()==='document'){const response=await route.fetch({timeout:8000});const html=await response.text();assert.equal(html,fs.readFileSync(path.join(root,'business-intelligence',name),'utf8'));await route.fulfill({response,body:markup(html,state.variant)});return;}await route.continue();});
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
   item.inheritance=await p.evaluate(()=>{const read=e=>{const c=getComputedStyle(e);return {tag:e.tagName,id:e.id,cls:String(e.className),bg:c.backgroundColor,ink:c.color,bgToken:c.getPropertyValue('--bg').trim(),inkToken:c.getPropertyValue('--ink').trim(),scheme:c.colorScheme,disabled:'disabled'in e?e.disabled:undefined,display:c.display};};return [...document.querySelectorAll('main,.intro,.lead,.workspace,.panel,button:not([data-theme-toggle]),select,input')].slice(0,20).map(read);});
   if(routes.includes(name)){await p.evaluate(()=>window.__d16Phase='screenshot');const png=await p.screenshot({path:path.join(out,label+'-settled.png'),timeout:5000,animations:'allow'});item.settledHash=sha(png);await p.evaluate(()=>window.__d16Phase='runtime');item.afterCapture=await p.evaluate(sample);}
   item.events=JSON.parse(JSON.stringify(events));
  })(),22000,label);}catch(e){item.failure=String(e);item.elapsed=Date.now()-start;record('CASE',item);throw e;}record('CASE',item);
 }
 const variants=process.env.D16_ACTUAL==='yes'?['actual']:['control','sync-fallback'];
 const instrument=group.endsWith('-read');
 if(group==='interaction'||group==='noscript'||group==='forced'){
  const opposite=theme==='dark'?'light':'dark';
  const settle=async p=>{await p.waitForLoadState('load',{timeout:8000});await deadline(p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));}),5000,'frames');};
  for(const name of routes){
   const ctx=await browser.newContext({viewport:{width,height:h},colorScheme:theme,reducedMotion:'reduce',javaScriptEnabled:group!=='noscript',forcedColors:group==='forced'?'active':'none',acceptDownloads:false});
   const state={variant:process.env.D16_ACTUAL==='yes'?'actual':'sync-fallback',delay:'none'},item={route:name,variant:state.variant,checks:[],failures:[]};
   try{await configure(ctx,state);const p=await ctx.newPage(),events=await watch(p,false);const url=prefix+name;await p.goto(url,{waitUntil:'load',timeout:10000});if(group!=='noscript')await settle(p);
    const check=async(label,appearance)=>{const o=await p.evaluate(sample);const pass=exact(o,appearance);item.checks.push({label,pass,appearance,sample:o});if(!pass)item.failures.push(label);return o;};
    if(group==='noscript'){
     const o=await p.evaluate(sample);const [bg,ink]=theme==='dark'?['rgb(16, 30, 44)','rgb(247, 250, 252)']:['rgb(247, 250, 252)','rgb(21, 43, 66)'];const notice=await p.locator('.bi-noscript').isVisible(),pass=!o.theme&&o.html.bg===bg&&o.body?.bg===bg&&o.body?.ink===ink&&notice&&o.links.every(l=>l.sheet);item.checks.push({label:'no-script system fallback and readable notice',pass,sample:o,notice});if(!pass)item.failures.push('no-script');const png=await p.screenshot({path:path.join(out,name+'-noscript.png'),timeout:5000,animations:'allow'});item.captureHash=sha(png);
    }else if(group==='forced'){
     const o=await p.evaluate(sample);const audit=await p.evaluate(()=>({forced:matchMedia('(forced-colors:active)').matches,root:document.documentElement.dataset.theme,heading:!!document.querySelector('h1'),toggle:!!document.querySelector('[data-theme-toggle]'),overflow:document.documentElement.scrollWidth>innerWidth+1}));const pass=audit.forced&&audit.root===theme&&audit.heading&&audit.toggle&&!audit.overflow;item.checks.push({label:'forced colors actual mode',pass,audit,sample:o});if(!pass)item.failures.push('forced');await p.evaluate(()=>window.__d16Phase='screenshot');await p.screenshot({path:path.join(out,name+'-forced.png'),timeout:5000});await p.evaluate(()=>window.__d16Phase='runtime');
    }else{
     await check('initial',theme);await p.emulateMedia({colorScheme:opposite});await settle(p);await check('system change',opposite);
     const toggle=p.locator('[data-theme-toggle]');await toggle.click();await settle(p);await check('explicit override',theme);await toggle.click();await settle(p);await check('explicit toggle back',opposite);
     await p.emulateMedia({colorScheme:theme});await settle(p);await check('explicit override survives system change',opposite);
     await p.reload({waitUntil:'load',timeout:10000});await settle(p);await check('fresh refresh',theme);
     await p.goto(prefix+(name===routes[0]?routes[1]:routes[0]),{waitUntil:'load',timeout:10000});await p.goBack({waitUntil:'load',timeout:10000});await settle(p);assert.equal(p.url(),url);await check('native history return',theme);
    }
    item.events=events;
   }catch(e){item.failure=String(e);}finally{record('INTERACTION',item);await deadline(ctx.close(),5000,'close interaction');}
  }
  return;
 }
 const delayed=group.startsWith('theme')?'theme':group.startsWith('css')?'css':'none';
 const reused=group.startsWith('reused');
 if(group==='negatives'){
  for(const variant of ['wrong-css','missing-css']){const state={variant,delay:'none'},ctx=await newCtx();try{await configure(ctx,state);const p=await ctx.newPage(),events=await watch(p,false);await observe(ctx,p,events,state,routes[0],group+'-'+variant,false);}finally{await deadline(ctx.close(),4000,'close negative');}}
 }else if(reused){
  for(const variant of variants){const state={variant,delay:delayed},ctx=await newCtx();try{await configure(ctx,state);const p=await ctx.newPage(),events=await watch(p,instrument);for(const name of routes)await observe(ctx,p,events,state,name,group+'-'+variant+'-'+name,instrument);}finally{await deadline(ctx.close(),4000,'close reused');}}
 }else{
  for(let j=0;j<routes.length;j++)for(const variant of j%2?[...variants].reverse():variants){const ctx=await newCtx(),state={variant,delay:delayed};try{await configure(ctx,state);const p=await ctx.newPage(),events=await watch(p,instrument);await observe(ctx,p,events,state,routes[j],group+'-'+variant+'-'+routes[j],instrument);}finally{await deadline(ctx.close(),4000,'close fresh');}}
 }
}
const measure=()=>{const target=document.querySelector('.home-method-links a[href="smart-factory/"]'),contact=document.querySelector('#contact'),link=document.querySelector('a[data-contact-link=linkedin]');if(!target||!contact||!link)throw Error('Missing homepage controls');const r=target.getBoundingClientRect(),c=getComputedStyle(target),nodes=[...document.querySelectorAll('.home-method-links a,#contact a,header')].map(e=>({text:e.textContent.trim().slice(0,80),href:e.getAttribute('href'),rect:e.getBoundingClientRect().toJSON(),position:getComputedStyle(e).position,hitHeight:(()=>{const r=e.getBoundingClientRect();let n=0;for(let y=Math.max(0,Math.ceil(r.top));y<Math.min(innerHeight,r.bottom);y+=2){const top=document.elementFromPoint(Math.max(0,Math.min(innerWidth-1,r.left+r.width/2)),y);if(top===e||e.contains(top))n+=2;}return n;})()}));let hits=[];for(let y=Math.max(0,Math.ceil(r.top));y<Math.min(innerHeight,r.bottom);y+=2){const x=Math.max(0,Math.min(innerWidth-1,r.left+r.width/2)),e=document.elementFromPoint(x,y);hits.push({y,hit:e===target||target.contains(e),top:e?.tagName,cls:e?.className?.toString().slice(0,120)});}return {url:location.href,scrollY,viewport:[innerWidth,innerHeight],target:r.toJSON(),minHeight:c.minHeight,lineHeight:c.lineHeight,clientRects:[...target.getClientRects()].map(r=>r.toJSON()),focus:document.activeElement?.outerHTML.slice(0,180),contact:contact.getBoundingClientRect().toJSON(),neighbors:nodes,hits,hitHeight:hits.filter(x=>x.hit).length*2,overflow:document.documentElement.scrollWidth>innerWidth+1,csp:window.__d16Csp};};
async function tablet(browser){
 const [w,t,mode]=group.split('-'),n=Number(w);const ctx=await browser.newContext({viewport:{width:n,height:900},colorScheme:t,forcedColors:mode==='forced'?'active':'none',reducedMotion:'reduce',hasTouch:true,acceptDownloads:false});const p=await ctx.newPage(),events=await watch(p,false);const axe=fs.readFileSync(process.env.AXE_CORE_PATH,'utf8');let item={profile:group,states:[]};const target=p.locator('.home-method-links a[href="smart-factory/"]'),contact=p.locator('a[data-contact-link=linkedin]');item.input=[];item.navigation=[];p.on('console',m=>{if(m.text().startsWith('D16_INPUT '))item.input.push(m.text().slice(10));});p.on('framenavigated',f=>{if(f===p.mainFrame())item.navigation.push(f.url());});await p.addInitScript(()=>{for(const type of ['keydown','click','touchend'])document.addEventListener(type,e=>console.log('D16_INPUT '+JSON.stringify({type,key:e.key,tag:e.target?.tagName,href:e.target?.closest?.('a')?.getAttribute('href'),trusted:e.isTrusted,focus:document.activeElement?.getAttribute('href'),hasFocus:document.hasFocus()})),true);});
 async function state(name,audit=false){const m=await p.evaluate(measure);if(audit){await p.evaluate(axe);m.audit=await p.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.flatMap(v=>v.nodes.map(n=>({id:v.id,target:n.target,checks:n.any.map(c=>({id:c.id,data:c.data}))}))));}item.states.push({name,...m});record('TABLET_STATE',{profile:group,name,...m});if(audit){await p.evaluate(()=>window.__d16Phase='screenshot');await p.screenshot({path:path.join(out,group+'-'+name+'.png'),timeout:5000});await p.evaluate(()=>window.__d16Phase='runtime');}}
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

const focusEnhancement="\n// Reveal only an obscured, still-current homepage method link reached by native Tab.\n(() => {\n  if (!document.body.classList.contains('home-page')) return;\n  let pending = false, frame = 0;\n  const cancelFrame = () => { if (frame) cancelAnimationFrame(frame); frame = 0; };\n  const cancel = () => { pending = false; cancelFrame(); };\n  document.addEventListener('keydown', event => {\n    cancel();\n    if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;\n    pending = true;\n    frame = requestAnimationFrame(cancel);\n  }, true);\n  document.addEventListener('focusout', () => { if (!pending) cancel(); }, true);\n  document.addEventListener('focusin', event => {\n    const target = event.target, keyboard = pending;\n    cancel();\n    if (!keyboard || !target.matches?.('.home-method-links a')) return;\n    frame = requestAnimationFrame(() => {\n      frame = requestAnimationFrame(() => {\n        frame = 0;\n        if (document.activeElement !== target || !document.hasFocus() || document.hidden || !target.matches(':focus-visible')) return;\n        const ring = 6, rect = target.getBoundingClientRect();\n        let upper = 0;\n        for (const bar of document.querySelectorAll('[data-header], .home-contents')) {\n          const box = bar.getBoundingClientRect(), position = getComputedStyle(bar).position;\n          if ((position === 'sticky' || position === 'fixed') && box.bottom > 0 && box.top <= upper + 1) upper = Math.max(upper, box.bottom);\n        }\n        const top = upper + ring, bottom = innerHeight - ring;\n        if (rect.height > bottom - top) return;\n        const delta = rect.top < top ? rect.top - top : rect.bottom > bottom ? rect.bottom - bottom : 0;\n        if (delta) window.scrollBy({top: delta, left: 0, behavior: 'instant'});\n      });\n    });\n  }, true);\n  for (const type of ['pointerdown', 'touchstart', 'wheel']) document.addEventListener(type, cancel, {capture:true, passive:true});\n  for (const type of ['pagehide', 'blur', 'resize']) window.addEventListener(type, cancel);\n  document.addEventListener('visibilitychange', cancel);\n})();\n";
async function boundary(browser){
 const [w,t,m]=group.split('-'),n=Number(w),h=Number(process.env.HEIGHT),ctx=await browser.newContext({viewport:{width:n,height:h},colorScheme:t,forcedColors:m==='forced'?'active':'none',reducedMotion:process.env.FOCUS_MOTION==='normal'?'no-preference':'reduce',hasTouch:true,acceptDownloads:false}),p=await ctx.newPage(),events=await watch(p,false),variant=process.env.D16_VARIANT;
 if(variant==='enhanced'){await ctx.route('**/scripts/showcase-gallery.js*',async route=>{const response=await route.fetch({timeout:8000});const js=await response.text();assert.equal(js,fs.readFileSync(path.join(root,'scripts/showcase-gallery.js'),'utf8'));await route.fulfill({response,body:js+focusEnhancement});});}
 const item={profile:group,variant,height:h,states:[],errors:[],navigation:[]},links=p.locator('.home-method-links a'),contact=p.locator('a[data-contact-link=linkedin]');
 const point=async()=>p.evaluate(()=>{const e=document.activeElement,r=e.getBoundingClientRect(),c=getComputedStyle(e),header=document.querySelector('header').getBoundingClientRect(),bar=document.querySelector('.home-contents').getBoundingClientRect();let hitHeight=0;for(let y=Math.max(0,Math.ceil(r.top));y<Math.min(innerHeight,r.bottom);y+=2){const top=document.elementFromPoint(r.left+r.width/2,y);if(top===e||e.contains(top))hitHeight+=2;}return {focus:e.outerHTML.slice(0,220),href:e.getAttribute('href'),method:e.matches('.home-method-links a'),rect:r.toJSON(),header:header.toJSON(),bar:bar.toJSON(),hitHeight,scrollY,focusVisible:e.matches(':focus-visible'),documentFocus:document.hasFocus(),minHeight:c.minHeight,outlineStyle:c.outlineStyle,outlineWidth:c.outlineWidth,outlineOffset:c.outlineOffset};});
 const frames=()=>deadline(p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))),5000,'two frames');
 async function step(name,key){if(key)await p.keyboard.press(key);const immediate=await point();await frames();const twoFrames=await point();await deadline(p.evaluate(()=>new Promise(resolve=>{let last=scrollY,stable=0,count=0;function check(){const y=scrollY;stable=Math.abs(y-last)<.5?stable+1:0;last=y;if(stable>=3||++count>=16)resolve();else requestAnimationFrame(check);}requestAnimationFrame(check);})),5000,'bounded native scroll settle');const settled=await point();item.states.push({name,immediate,twoFrames,settled});record('FOCUS',{variant,profile:group,height:h,name,immediate,twoFrames,settled});if(settled.method&&(!settled.focusVisible||settled.hitHeight<Math.max(24,settled.rect.height-4)))item.errors.push({name,immediate,twoFrames,settled});return settled;}
 async function land(){await p.goto(base+'#contact',{waitUntil:'load',timeout:10000});await deadline(p.evaluate(()=>document.fonts.ready),5000,'fonts');await frames();await contact.focus();await frames();assert.equal(await contact.evaluate(e=>document.activeElement===e),true);}
 try{await deadline((async()=>{
  await land();assert.equal(await links.count(),4);
  const expected=['smart-factory/','business-intelligence/historical-analysis.html','business-intelligence/data-and-methods.html','work/'];
  let seen=[];for(let j=0;j<8&&seen.length<4;j++){const f=await step('reverse-'+j,'Shift+Tab');if(f.method)seen.push(f.href);}
  assert.deepEqual(seen,expected,'native reverse Tab order from contact');
  const prior=await step('neighbor-before-methods','Shift+Tab');assert.equal(prior.method,false);
  seen=[];for(let j=0;j<4;j++){const f=await step('forward-'+j,'Tab');seen.push(f.href);}assert.deepEqual(seen,expected.slice().reverse(),'native forward Tab order');
  const pre=await point();assert.equal(pre.href,'smart-factory/');assert.ok(pre.documentFocus);
  // No screenshot or axe calls before activation; register navigation listener before keypress.
  await Promise.all([p.waitForURL(u=>u.pathname==='/operations-automation-portfolio/smart-factory/',{waitUntil:'commit',timeout:8000}),p.keyboard.press('Enter')]);await p.locator('main').waitFor({timeout:8000});item.navigation.push({kind:'keyboard',url:p.url(),pre});
  await p.waitForLoadState('load',{timeout:8000});await frames();await p.goBack({waitUntil:'domcontentloaded',timeout:8000});assert.equal(new URL(p.url()).hash,'#contact');
  await land();let f;for(let j=0;j<8;j++){f=await step('capture-reverse-'+j,'Shift+Tab');if(f.href==='smart-factory/')break;}assert.equal(f.href,'smart-factory/');item.captureBefore=await point();await p.evaluate(()=>window.__d16Phase='screenshot');const capture=await p.screenshot({path:path.join(out,group+'-'+h+'-focus.png'),timeout:5000,animations:'allow'});await p.evaluate(()=>window.__d16Phase='runtime');item.captureAfter=await point();item.captureHash=sha(capture);record('CAPTURE_STATE',{variant,profile:group,height:h,before:item.captureBefore,after:item.captureAfter,hash:item.captureHash});
  await land();const a=links.last();await a.scrollIntoViewIfNeeded();await frames();await Promise.all([p.waitForURL(u=>u.pathname==='/operations-automation-portfolio/smart-factory/',{waitUntil:'commit',timeout:8000}),a.tap({timeout:5000})]);await p.locator('main').waitFor({timeout:8000});await p.waitForLoadState('load',{timeout:8000});await frames();item.navigation.push({kind:'touch',url:p.url()});await p.goBack({waitUntil:'domcontentloaded',timeout:8000});assert.equal(new URL(p.url()).hash,'#contact');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  if(process.env.FOCUS_EXTRA==='yes'&&(n===390||n===768||n===1440)){
   await p.goto(base,{waitUntil:'load',timeout:10000});const nav=p.locator('header a[href="#contact"]');if(!await nav.isVisible())await p.locator('[data-nav-toggle]').click();await nav.click();await p.waitForURL('**/#contact',{timeout:8000});await frames();await contact.focus();
   let f;for(let j=0;j<8;j++){f=await step('inpage-reverse-'+j,'Shift+Tab');if(f.href==='smart-factory/')break;}assert.equal(f.href,'smart-factory/');item.inPageContact=true;
   // Real rapid traversal and pointer interruption; measure settled focused link, never force scroll after input.
   await p.keyboard.press('Shift+Tab');await p.keyboard.press('Tab');const before=await point();await p.mouse.wheel(0,90);await frames();const after=await point();item.interruption={before,after};assert.equal(before.href,after.href,'wheel must not move focus');await p.keyboard.press('Tab');await frames();assert.equal((await point()).method,false,'native neighboring focus after interruption');
  }
 })(),70000,'boundary '+group);}catch(e){item.failure=String(e);}finally{item.events=events;record('FOCUS_RESULT',item);await deadline(ctx.close(),5000,'boundary close');}
 if(item.failure||item.errors.length)throw Error(JSON.stringify({failure:item.failure,errors:item.errors}));
}

async function noscriptFocus(browser){
 const [w,t]=group.split('-'),n=Number(w),h=Number(process.env.HEIGHT),ctx=await browser.newContext({viewport:{width:n,height:h},colorScheme:t,reducedMotion:'reduce',javaScriptEnabled:false,hasTouch:true,acceptDownloads:false}),p=await ctx.newPage();
 const item={profile:group,height:h,states:[],navigation:[],errors:[]};
 const links=p.locator('.home-method-links a'),contact=p.locator('a[data-contact-link=linkedin]');
 const point=()=>p.evaluate(()=>{const e=document.activeElement,r=e.getBoundingClientRect();let hit=0;for(let y=Math.max(0,Math.ceil(r.top));y<Math.min(innerHeight,r.bottom);y+=2){const a=document.elementFromPoint(r.left+r.width/2,y);if(a===e||e.contains(a))hit+=2;}return {href:e.getAttribute('href'),method:e.matches('.home-method-links a'),focusVisible:e.matches(':focus-visible'),rect:r.toJSON(),hit,scrollY,theme:document.documentElement.dataset.theme};});
 try{
  await p.goto(base+'#contact',{waitUntil:'load',timeout:10000});assert.equal(await links.count(),4);await contact.focus();assert.equal(await contact.evaluate(e=>e===document.activeElement),true);
  const wanted=['smart-factory/','business-intelligence/historical-analysis.html','business-intelligence/data-and-methods.html','work/'];let seen=[];
  for(let j=0;j<10&&seen.length<4;j++){await p.keyboard.press('Shift+Tab');const o=await point();item.states.push({name:'reverse-'+j,...o});if(o.method){seen.push(o.href);if(o.hit<24)item.errors.push(o);}}
  assert.deepEqual(seen,wanted);await p.keyboard.press('Shift+Tab');seen=[];
  for(let j=0;j<4;j++){await p.keyboard.press('Tab');const o=await point();item.states.push({name:'forward-'+j,...o});seen.push(o.href);if(o.hit<24)item.errors.push(o);}
  assert.deepEqual(seen,wanted.slice().reverse());await Promise.all([p.waitForURL('**/smart-factory/',{waitUntil:'load',timeout:8000}),p.keyboard.press('Enter')]);item.navigation.push(p.url());await p.goBack({waitUntil:'load',timeout:8000});assert.equal(new URL(p.url()).hash,'#contact');
  const a=links.last();await a.scrollIntoViewIfNeeded();await Promise.all([p.waitForURL('**/smart-factory/',{waitUntil:'load',timeout:8000}),a.tap({timeout:5000})]);item.navigation.push(p.url());await p.goBack({waitUntil:'load',timeout:8000});assert.equal(new URL(p.url()).hash,'#contact');
  await p.screenshot({path:path.join(out,group+'-noscript.png'),timeout:5000});item.overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);assert.equal(item.overflow,false);
 }catch(e){item.failure=String(e);}finally{record('NOSCRIPT_FOCUS',item);await deadline(ctx.close(),5000,'close no-script');}
 if(item.failure)throw Error(item.failure);
}
async function libraryProbe(browser){
 const [w,t]=group.split('-'),n=Number(w),h=Number(process.env.HEIGHT),result=[];
 for(let j=0;j<3;j++){const ctx=await browser.newContext({viewport:{width:n,height:h},colorScheme:t,forcedColors:'active',reducedMotion:'reduce',hasTouch:true,acceptDownloads:false});const p=await ctx.newPage(),item={profile:group,repeat:j};try{
 const url=base+'demos/#demo-library',expected=base+'demos/digital-kanban/';await p.goto(url,{waitUntil:'load',timeout:10000});const card=p.locator('.visitor-challenge').nth(2),a=card.locator('a');await a.focus();assert.equal(await a.evaluate(e=>e===document.activeElement),true);
 await Promise.all([p.waitForURL(expected,{waitUntil:'load',timeout:8000}),p.keyboard.press('Enter')]);await p.goBack({waitUntil:'load',timeout:8000});assert.equal(p.url(),url);await p.goForward({waitUntil:'load',timeout:8000});assert.equal(p.url(),expected);await p.goBack({waitUntil:'load',timeout:8000});assert.equal(p.url(),url);
 const probe=()=>card.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,target=document.elementFromPoint(x,y),link=e.querySelector('a');return {x,y,hit:target===link||link.contains(target),actual:target?.outerHTML.slice(0,200),rect:r.toJSON(),scrollY};});
 await card.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));item.initial=await probe();await deadline(p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))),5000,'frames');item.settled=await probe();
 assert.ok(item.settled.hit,'center hit '+JSON.stringify(item.settled));await Promise.all([p.waitForURL(expected,{waitUntil:'load',timeout:8000}),p.touchscreen.tap(item.settled.x,item.settled.y)]);assert.equal(p.url(),expected);item.pass=true;
 }catch(e){item.failure=String(e);}finally{result.push(item);record('LIBRARY_PROBE',item);await deadline(ctx.close(),5000,'close library');}}
 assert.ok(result.every(v=>v.pass),JSON.stringify(result));
}


async function d17palette(browser){
 for(const spec of [{name:'erp-controls.html',js:false},{name:'policy-review.html',js:true}]){
  for(const routing of ['direct','pass-through',...(spec.js?['delay-css']:[])]){
   for(const instrument of [false,true]){
    const ctx=await browser.newContext({viewport:{width:390,height:844},colorScheme:'dark',javaScriptEnabled:spec.js,reducedMotion:'reduce',deviceScaleFactor:1,acceptDownloads:false});
    const item={...spec,routing,instrument};try{
     if(routing!=='direct')await ctx.route('**/*',async route=>{if(routing==='delay-css'&&new URL(route.request().url()).pathname.endsWith('/bi-shell.css'))await delay(250);await route.continue();});
     const p=await ctx.newPage(),events={errors:[],failed:[],responses:[],console:[]};
     p.on('pageerror',e=>events.errors.push(e.message));p.on('requestfailed',q=>events.failed.push(q.failure()?.errorText));p.on('response',q=>{if(['stylesheet','document','script'].includes(q.request().resourceType()))events.responses.push({url:q.url(),status:q.status()});});p.on('console',q=>{if(q.type()==='error')events.console.push(q.text().slice(0,300));});
     if(instrument)await watch(p,spec.js);
     await p.goto(prefix+spec.name,{waitUntil:'load',timeout:10000});
     if(spec.js)await deadline(p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));}),5000,'fonts/frames');
     item.first=await p.evaluate(sample);item.notice=await p.locator('.bi-noscript').isVisible();item.links=await p.locator('a[href]').count();
     await delay(200);item.late=await p.evaluate(sample);
     const label=spec.name+'-'+routing+'-'+instrument;
     item.captureBefore=sha(await p.screenshot({path:path.join(out,label+'-first.png'),timeout:5000,animations:'allow'}));item.postCapture=await p.evaluate(sample);
     await delay(200);item.final=await p.evaluate(sample);item.captureAfter=sha(await p.screenshot({path:path.join(out,label+'-late.png'),timeout:5000,animations:'allow'}));
     item.events=events;const ok=s=>s.html.bg==='rgb(16, 30, 44)'&&s.body?.bg==='rgb(16, 30, 44)'&&s.body?.ink==='rgb(247, 250, 252)'&&s.links.every(l=>l.sheet);
     item.checks=[item.first,item.late,item.postCapture,item.final].map(ok);
    }catch(e){item.failure=String(e);}finally{record('D17_PALETTE',item);await deadline(ctx.close(),5000,'close diagnostic');}
   }
  }
 }
}
const d17point=()=>{const e=document.activeElement,r=e.getBoundingClientRect(),c=getComputedStyle(e);let top=0;for(const x of document.querySelectorAll('[data-header],.home-contents')){const b=x.getBoundingClientRect(),s=getComputedStyle(x);if(['sticky','fixed'].includes(s.position)&&b.bottom>0&&b.top<=top+1)top=Math.max(top,b.bottom);}
 const ring=c.outlineStyle==='none'?0:Math.max(0,parseFloat(c.outlineWidth)||0)+Math.max(0,parseFloat(c.outlineOffset)||0);let hit=0;for(let y=Math.max(0,Math.ceil(r.top));y<Math.min(innerHeight,r.bottom);y+=2){const a=document.elementFromPoint(Math.min(innerWidth-1,Math.max(0,r.left+r.width/2)),y);if(a===e||e.contains(a))hit+=2;}
 return {tag:e.tagName,href:e.getAttribute('href'),id:e.id,cls:String(e.className),text:(e.textContent||'').trim().slice(0,70),method:e.matches('.home-method-links a'),about:e.matches('.home-background a[href="about/"]'),contact:e.matches('a[data-contact-link=linkedin]'),visible:e.matches(':focus-visible'),rect:r.toJSON(),top,ring,outline:c.outlineStyle,outlineWidth:c.outlineWidth,outlineOffset:c.outlineOffset,clearance:r.top-top-ring,bottomClearance:innerHeight-r.bottom-ring,hit,scrollY,documentFocus:document.hasFocus()};};
async function d17focus(browser){
 const [w,t,m]=group.split('-'),n=Number(w),h=Number(process.env.HEIGHT);
 for(const js of process.env.D17_CSS_VARIANT==='actual'?[true,false]:[false]){
  for(const capture of [false,true]){
   const ctx=await browser.newContext({viewport:{width:n,height:h},colorScheme:t,forcedColors:m==='forced'?'active':'none',reducedMotion:'reduce',javaScriptEnabled:js,hasTouch:true,acceptDownloads:false});
   const variant=process.env.D17_CSS_VARIANT||'actual';
   const item={profile:group,height:h,js,capture,variant,steps:[],navigation:[],flags:[]};try{
    if(variant!=='actual'){
     await ctx.route('**/assets/home.css*',async route=>{const response=await route.fetch({timeout:8000}),body=await response.text();assert.equal(body,fs.readFileSync(path.join(root,'assets/home.css'),'utf8'));
       const rule=variant==='margin'?'@media (min-height:580px) and (max-height:899px){.home-page .home-method-links a{scroll-margin-block:9rem 1rem;}}':'@media (min-height:580px) and (max-height:899px){.home-page .home-contents{position:static}.home-page .home-method-links a{scroll-margin-block:6rem 1rem;}}';
       await route.fulfill({response,body:body+'\n'+rule+'\n'});
     });
    }
    const p=await ctx.newPage();const point=()=>p.evaluate(d17point);
    await p.goto(base+'#contact',{waitUntil:'load',timeout:10000});item.initial=await point();
    const step=async(key)=>{await p.keyboard.press(key);const first=await point();if(js)await deadline(p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))),4000,'focus frames');else await delay(40);const frames=await point();await delay(100);const settled=await point();await delay(100);const late=await point();const x={key,first,frames,settled,late};item.steps.push(x);if(settled.tag!=='BODY'&&settled.tag!=='HTML'&&(settled.hit<Math.min(24,settled.rect.height)||settled.visible&&settled.ring>0&&(settled.clearance<-.25||settled.bottomClearance<-.25)))item.flags.push({key,settled});return settled;};
    let f=item.initial;
    // Native Tab from initial fragment; do not call focus or scroll to a target.
    for(let j=0;j<24&&!f.contact;j++)f=await step('Tab');
    item.reachedContact=f.contact;
    if(!f.contact){item.nativeTraversalLimited=true;throw Error('Native contact not reached within bound');}
    for(let j=0;j<8;j++){f=await step('Shift+Tab');if(f.href==='work/')break;}
    item.reverseMethods=item.steps.filter(x=>x.key==='Shift+Tab'&&x.settled.method).map(x=>x.settled.href);const expectedReverse=['about/','smart-factory/','business-intelligence/historical-analysis.html','business-intelligence/data-and-methods.html','work/'];item.reverseReached=item.steps.filter(x=>x.key==='Shift+Tab'&&(x.settled.method||x.settled.about)).map(x=>x.settled.href);item.skippedReverse=expectedReverse.filter(x=>!item.reverseReached.includes(x));
    if(!capture){
     for(let j=0;j<8;j++){f=await step('Tab');if(f.href==='smart-factory/'&&f.method)break;}
     item.forwardMethods=item.steps.filter(x=>x.key==='Tab'&&x.settled.method).map(x=>x.settled.href);if(f.method&&f.href==='smart-factory/'){
      await Promise.all([p.waitForURL('**/smart-factory/',{waitUntil:'commit',timeout:8000}),p.keyboard.press('Enter')]);item.navigation.push(p.url());await p.waitForLoadState('load',{timeout:10000});await p.goBack({waitUntil:'load',timeout:8000});item.back=p.url();
     }
     if(js&&f.method){await p.keyboard.press('Tab');await p.keyboard.press('Shift+Tab');item.interruptionBefore=await point();await p.mouse.wheel(0,80);await delay(100);item.interruptionAfter=await point();} const target=p.locator('.home-method-links a[href="smart-factory/"]');await target.scrollIntoViewIfNeeded();await Promise.all([p.waitForURL('**/smart-factory/',{waitUntil:'load',timeout:8000}),target.tap({timeout:5000})]);item.touch=p.url();await p.goBack({waitUntil:'load',timeout:8000});item.touchBack=p.url();
     // Separate native About activation trial, after methods navigation and touch have been recorded.
     await p.goto(base+'#contact',{waitUntil:'load',timeout:10000});let a=await point();for(let j=0;j<24&&!a.contact;j++)a=await step('Tab');if(a.contact){a=await step('Shift+Tab');if(a.about){await Promise.all([p.waitForURL('**/about/',{waitUntil:'commit',timeout:8000}),p.keyboard.press('Enter')]);item.aboutEnter=p.url();await p.waitForLoadState('load');await p.goBack({waitUntil:'load',timeout:8000});item.aboutBack=p.url();}}const about=p.locator('.home-background a[href="about/"]');await about.scrollIntoViewIfNeeded();await Promise.all([p.waitForURL('**/about/',{waitUntil:'load',timeout:8000}),about.tap({timeout:5000})]);item.aboutTouch=p.url();await p.goBack({waitUntil:'load',timeout:8000});item.aboutTouchBack=p.url();
    }else{
     item.captureBefore=await point();item.captureHash=sha(await p.screenshot({path:path.join(out,group+'-'+h+'-'+js+'-'+variant+'-capture.png'),timeout:5000,animations:'allow'}));item.captureAfter=await point();
    }
   }catch(e){item.failure=String(e);}finally{record('D17_FOCUS',item);await deadline(ctx.close(),5000,'focus close');}
  }
 }
}


async function d17cache(browser){
 const http=require('node:http'),requests=[];let phase='baseline';
 const before=path.join(process.env.GITHUB_WORKSPACE,'before'),oldServer=spawn(process.execPath,[path.join(before,'tools/serve.mjs')],{cwd:before,env:{...process.env,PORT:'4697',BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','pipe']});
 let proxy;const errors=[];
 try{
  await deadline(new Promise((yes,no)=>{oldServer.stdout.once('data',yes);oldServer.once('error',no);oldServer.once('exit',c=>no(Error('baseline server '+c)));}),8000,'baseline server');
  proxy=http.createServer(async(req,res)=>{try{
   const url=new URL(req.url,'http://127.0.0.1:4698');const upstream=await fetch('http://127.0.0.1:'+(phase==='baseline'?4697:4696)+url.pathname+url.search);const data=Buffer.from(await upstream.arrayBuffer()),etag='"'+sha(data)+'"',asset=/\.(?:js|mjs|css)$/.test(url.pathname),cc=asset?'public, max-age=600':'no-store',unchanged=asset&&upstream.ok&&req.headers['if-none-match']===etag;
   const headers={'Content-Type':upstream.headers.get('content-type')||'text/plain','Cache-Control':cc,'X-Content-Type-Options':'nosniff',ETag:etag};
   requests.push({phase,url:url.pathname+url.search,status:unchanged?304:upstream.status,etag,ifNoneMatch:req.headers['if-none-match']||null,cacheControl:req.headers['cache-control']||null,sha:sha(data)});
   res.writeHead(unchanged?304:upstream.status,headers);res.end(unchanged?undefined:data);
  }catch(e){res.writeHead(502);res.end('Local fixture error');}});
  await new Promise(r=>proxy.listen(4698,'127.0.0.1',r));
  const project='http://127.0.0.1:4698/operations-automation-portfolio/',boot='scripts/factory-bootstrap.js',version=require(path.join(root,'tools/factory-bootstrap-path.cjs')),files=['assets/home.css','assets/component-explorer.css','assets/showcase.css','scripts/showcase-gallery.js','assets/bright-home.css',boot],expected=Object.fromEntries(files.map(f=>[f,{baseline:sha(fs.readFileSync(path.join(before,f))),candidate:sha(fs.readFileSync(path.join(root,f)))}]));
  assert.equal(expected[boot].candidate,'2b9a4ad591d723b0014a039f65be1e83009955ea3f1b079d3458ac0b874cb313');
  const bare='business-intelligence/management-overview.html#management-review-guide',guided='business-intelligence/management-overview.html?review=1#management-review-guide';
  const routes=['',bare,guided,'enterprise/executive/'];
  const known={baseline:fs.readFileSync(path.join(before,boot)),candidate:fs.readFileSync(path.join(root,boot))};
  async function inspectBody(response,url){
   try{
    const b=await response.body(),again=await response.body(),text=await response.text(),digest=sha(b),expectedBytes=known[url.search?'candidate':'baseline'];let first=-1;
    for(let i=0;i<Math.min(expectedBytes.length,b.length);i++)if(expectedBytes[i]!==b[i]){first=i;break;}if(first===-1&&expectedBytes.length!==b.length)first=Math.min(expectedBytes.length,b.length);
    const result={sha:digest,secondSha:sha(again),textSha:sha(Buffer.from(text)),size:b.length,expectedSize:expectedBytes.length,firstDifference:first,headers:await response.allHeaders(),utf8RoundTrip:sha(Buffer.from(b.toString('utf8'))),latin1RoundTrip:sha(Buffer.from(b.toString('latin1'))),expectedUtf8AsLatin1:sha(Buffer.from(expectedBytes.toString('utf8'),'latin1')),expectedLatin1AsUtf8:sha(Buffer.from(expectedBytes.toString('latin1'),'utf8')),expectedReplacementRoundTrip:sha(Buffer.from(expectedBytes.toString('utf8')))};
    if(first>=0){result.observedHex=b.subarray(Math.max(0,first-12),first+32).toString('hex');result.expectedHex=expectedBytes.subarray(Math.max(0,first-12),first+32).toString('hex');result.observedEnd=b.subarray(-24).toString('hex');result.expectedEnd=expectedBytes.subarray(-24).toString('hex');}
    return result;
   }catch(e){return {sha:null,error:String(e)};}
  }

  const ctx=await browser.newContext({viewport:{width:768,height:650},colorScheme:'light',acceptDownloads:false});
  async function visit(context,label,route,reload=false){
   const page=await context.newPage(),responses=[],pageErrors=[],transfers=[];let start=requests.length;const item={label,route,phase};const check=(v,msg)=>{if(!v)errors.push({label,route,msg});};
   page.on('pageerror',e=>pageErrors.push(e.message));page.on('download',()=>transfers.push('download'));page.on('filechooser',()=>transfers.push('filechooser'));
   page.on('response',r=>{const url=new URL(r.url());if(files.some(f=>url.pathname.endsWith('/'+f)))responses.push({url:url.pathname+url.search,status:r.status(),promise:url.pathname.endsWith('/'+boot)?inspectBody(r,url):r.body().then(b=>({sha:sha(b)})).catch(e=>({sha:null,error:String(e)}))});});
   try{
    await page.goto(project+route,{waitUntil:'load',timeout:15000});
    const ready=()=>page.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'),null,{timeout:15000});
    if(route)await ready();
    if(reload){responses.length=0;pageErrors.length=0;start=requests.length;await page.reload({waitUntil:'load',timeout:15000});if(route)await ready();}
    const dom=await page.evaluate(()=>({active:document.activeElement?.outerHTML.slice(0,160),summary:document.activeElement===document.querySelector('#management-review-guide > summary'),guideOpen:document.querySelector('#management-review-guide')?.open,href:location.href,resources:performance.getEntriesByType('resource').filter(e=>/home\.css|component-explorer\.css|showcase\.css|showcase-gallery\.js|bright-home\.css|factory-bootstrap\.js/.test(e.name)).map(e=>({name:e.name,transfer:e.transferSize,encoded:e.encodedBodySize,decoded:e.decodedBodySize})),scripts:[...document.scripts].map(s=>s.getAttribute('src')).filter(Boolean),styles:[...document.querySelectorAll('link[rel=stylesheet]')].map(s=>s.getAttribute('href')),notice:document.querySelector('.factory-session-notice [role=status]')?.textContent,notices:document.querySelectorAll('.factory-session-notice').length,history:history.state,icon:document.querySelector('link[rel=icon]')?.href}));
    Object.assign(item,{dom,responses:await Promise.all(responses.map(async x=>({url:x.url,status:x.status,...await x.promise}))),requests:requests.slice(start).filter(x=>files.some(f=>x.url.includes('/'+f))),errors:pageErrors,transfers});
    check(pageErrors.length===0,'page errors');check(transfers.length===0,'unexpected transfers');
    if(route){
     const bootURL=project+(phase==='candidate'?version:boot);
     check(dom.notices===1,'one session notice');check(dom.resources.filter(x=>x.name.includes('/'+boot)).length===1,'one bootstrap resource');
     check(dom.resources.some(x=>x.name===bootURL),'exact bootstrap URL');
     check(dom.history?.factoryRoute===(route.includes('management')?'management':'executive'),'canonical route history');
     check(dom.icon?.startsWith(project),'project icon');
     const obs=item.responses.filter(x=>x.url.endsWith('/'+(phase==='candidate'?version:boot)));
     // Cache-only events can omit body bytes; first versioned load must have server byte evidence.
     check(obs.every(x=>!x.sha||x.sha===expected[boot][phase]),'known response bytes');
     if(label==='candidate-warm'&&route===bare)check(item.requests.some(x=>x.url.endsWith('/'+version)&&x.status===200&&x.sha===expected[boot].candidate),'warm first candidate fetch exact hash');
     if(phase==='candidate'&&route.includes('management')){
      check(dom.summary,'native summary initial focus');const historyBefore=await page.evaluate(()=>history.length);
      // Canonical review=1 intent is required to open the guide; reload consumes the transient query.
      const shouldOpen=route===guided&&!reload;
      check(dom.guideOpen===shouldOpen,'guide open state matches entry intent');
      await page.keyboard.press('Tab');item.afterTab=await page.evaluate(()=>({active:document.activeElement?.outerHTML.slice(0,180),first:document.activeElement===document.querySelector('#management-review-guide .management-review-stops a'),open:document.querySelector('#management-review-guide')?.open}));item.firstStop=item.afterTab.first;
      check(item.firstStop===shouldOpen,'native Tab matches open versus closed guide');
      // Closed fragment entry still supports explicit keyboard opening and first-stop traversal.
      if(!shouldOpen){
       await page.keyboard.press('Shift+Tab');item.reverseActive=await page.evaluate(()=>({active:document.activeElement?.outerHTML.slice(0,220),summary:document.activeElement===document.querySelector('#management-review-guide > summary'),open:document.querySelector('#management-review-guide')?.open}));
       item.returnSummary=item.reverseActive.summary;check(item.returnSummary,'reverse native Tab returns to summary');
       // Independent trial: enter the closed guide again, no forced focus or scripted state change.
       await page.reload({waitUntil:'load',timeout:15000});await ready();
       item.explicitStart=await page.evaluate(()=>({summary:document.activeElement===document.querySelector('#management-review-guide > summary'),open:document.querySelector('#management-review-guide')?.open,active:document.activeElement?.outerHTML.slice(0,220)}));
       check(item.explicitStart.summary&&!item.explicitStart.open,'closed guide independent native initial focus');
       if(item.explicitStart.summary&&!item.explicitStart.open){await page.keyboard.press('Enter');item.explicitOpen=await page.evaluate(()=>document.querySelector('#management-review-guide')?.open);check(item.explicitOpen,'native Enter opens closed guide');await page.keyboard.press('Tab');item.explicitAfterTab=await page.evaluate(()=>({active:document.activeElement?.outerHTML.slice(0,220),first:document.activeElement===document.querySelector('#management-review-guide .management-review-stops a')}));item.explicitFirst=item.explicitAfterTab.first;check(item.explicitFirst,'native first stop after explicit open');item.firstStop=item.explicitFirst;}
      }
      if(item.firstStop){await page.keyboard.press('Enter');await page.waitForURL('**/#finance-heading',{timeout:10000}).catch(()=>{});item.stopURL=page.url();check(new URL(page.url()).hash==='#finance-heading','first stop history');await page.goBack({waitUntil:'load',timeout:10000});await ready();item.back=await page.evaluate(()=>({href:location.href,summary:document.activeElement===document.querySelector('#management-review-guide > summary'),length:history.length}));check(item.back.href===project+bare&&item.back.summary&&item.back.length===historyBefore+1,'native Back summary/history');}
     }
    }else{
     for(const f of files.slice(0,5)){const seen=item.responses.filter(x=>x.url.includes('/'+f));const resource=dom.resources.filter(x=>new URL(x.name).pathname.endsWith('/'+f));check(resource.length===1,'homepage one '+f);check(seen.every(x=>!x.sha||x.sha===expected[f][phase]),'homepage bytes '+f);}
    }
   }catch(e){item.failure=String(e);errors.push({label,route,msg:item.failure});}finally{record('D18_CACHE',item);await page.close();}
  }
  for(const route of routes)await visit(ctx,'baseline-warm',route);
  phase='candidate';for(const route of routes)await visit(ctx,'candidate-warm',route);
  await visit(ctx,'candidate-browser-reload',guided,true);
  const conditional=await fetch(project+version,{headers:{'If-None-Match':'"'+expected[boot].baseline+'"','Cache-Control':'no-cache'}}),conditionalHash=sha(Buffer.from(await conditional.arrayBuffer()));
  assert.equal(conditional.status,200);assert.equal(conditionalHash,expected[boot].candidate);
  const same=await fetch(project+version,{headers:{'If-None-Match':'"'+expected[boot].candidate+'"','Cache-Control':'no-cache'}});assert.equal(same.status,304);
  record('D18_CONDITIONAL',{status:conditional.status,hash:conditionalHash,unchangedStatus:same.status,mode:'separate local HTTP request; not browser cache'});
  for(const route of routes)await visit(ctx,'candidate-after-revalidation',route);
  const cold=await browser.newContext({viewport:{width:768,height:650},colorScheme:'light',acceptDownloads:false});for(const route of routes)await visit(cold,'candidate-cold',route);await cold.close();
  phase='baseline';for(const route of routes)await visit(ctx,'baseline-recovery',route);await ctx.close();
  await d18closedComparison(browser);record('D18_CACHE_EXPECTED',{expected,version,cachePolicy:'simulated local asset max-age=600; ETag; HTML no-store; no live traffic',failures:errors});assert.deepEqual(errors,[]);
 }finally{if(proxy)await new Promise(r=>proxy.close(r));oldServer.kill();}
}

async function d18closedComparison(browser){
 const d17=path.join(process.env.GITHUB_WORKSPACE,'d17-before'),server=spawn(process.execPath,[path.join(d17,'tools/serve.mjs')],{cwd:d17,env:{...process.env,PORT:'4699',BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','pipe']});
 try{
  await deadline(new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',c=>no(Error('D17 comparison server '+c)));}),8000,'D17 comparison');
  for(const [label,origin] of [['D17','http://127.0.0.1:4699/operations-automation-portfolio/'],['D18',base]]){
   for(const intent of ['closed','guided']){
    for(const action of ['reverse','open']){
     const ctx=await browser.newContext({viewport:{width:768,height:650},colorScheme:'light',acceptDownloads:false});const p=await ctx.newPage(),row={label,intent,action,trace:[]};
     const snap=()=>p.evaluate(()=>{const a=document.activeElement,guide=document.querySelector('#management-review-guide'),summary=guide?.querySelector('summary');return {active:a?.outerHTML.slice(0,220),open:guide?.open,summary:a===summary,first:a===guide?.querySelector('.management-review-stops a'),detailsTab:guide?.getAttribute('tabindex'),summaryTab:summary?.tabIndex,history:history.state,href:location.href};});
     try{
      await p.goto(origin+'business-intelligence/management-overview.html'+(intent==='guided'?'?review=1':'')+'#management-review-guide',{waitUntil:'load',timeout:12000});
      await p.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'),null,{timeout:12000});
      row.trace.push({key:'initial',...await snap()});
      for(const key of action==='reverse'?['Tab','Shift+Tab','Shift+Tab','Tab']:intent==='closed'?['Enter','Tab','Shift+Tab']:['Tab','Shift+Tab']){await p.keyboard.press(key);await delay(100);row.trace.push({key,...await snap()});}
     }catch(e){row.failure=String(e);}finally{record('D18_CLOSED_COMPARISON',row);await ctx.close();}
    }
   }
  }
 }finally{server.kill();}
}

async function d18compat(browser){
 const version=require(path.join(root,'tools/factory-bootstrap-path.cjs')),bootURL=base+version,expected='2b9a4ad591d723b0014a039f65be1e83009955ea3f1b079d3458ac0b874cb313';
 const pairs=task==='compat-bi'?[['aster-hall-service.html','aster-hall-workspace.js'],['machine-intelligence.html','machine-intelligence.js'],['business-report.html','business-report.js'],['work-execution.html','work-execution.js'],['document-inbox.html','document-inbox.js'],['invoice-batch.html','invoice-batch.js'],['management-overview.html','management-overview.js'],['finance-resolution.html','finance-resolution.js'],['data-and-methods.html','data-and-methods.js'],['index.html','showcase.js'],['connected-journey.html','connected-journey.js']].map(a=>a.map(x=>'business-intelligence/'+x)):[['enterprise/ladder/index.html','enterprise/ladder/ladder.js'],['enterprise/replenishment/index.html','enterprise/replenishment/stock.js'],['enterprise/executive/index.html','enterprise/executive/executive.js']];
 const failures=[];
 for(const [direct,compat] of pairs)for(const isolated of [false,true]){
  const context=await browser.newContext({acceptDownloads:false,viewport:{width:768,height:650}}),page=await context.newPage(),responses=[],errors=[],transfers=[];const row={direct,compat,isolated};
  page.on('pageerror',e=>errors.push(e.message));page.on('download',()=>transfers.push('download'));page.on('filechooser',()=>transfers.push('filechooser'));page.on('response',r=>{if(r.url().includes('/scripts/factory-bootstrap.js'))responses.push({url:r.url(),body:r.body().then(sha).catch(()=>null)});});
  try{
   if(isolated){const directURL=base+direct;await page.route(directURL,async route=>{const response=await route.fetch({timeout:10000}),html=await response.text(),src=[...html.matchAll(/<script type="module" src="([^"]*factory-bootstrap\.js[^"]*)"><\/script>/g)];assert.equal(src.length,1);assert.equal(new URL(src[0][1],directURL).href,bootURL);await route.fulfill({response,body:html.replace(src[0][0],'<script type="module" src="'+base+compat+'"></script>')});});}
   await page.goto(base+direct,{waitUntil:'load',timeout:15000});await page.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'),null,{timeout:12000});
   const before=await page.evaluate(()=>{window.__d18Main=document.querySelector('main');window.__d18Notice=document.querySelector('.factory-session-notice');return {history:history.state,length:history.length,href:location.href,notices:document.querySelectorAll('.factory-session-notice').length,icon:document.querySelector('link[rel=icon]')?.href};});
   await page.evaluate(async url=>{await import(url);},base+compat);
   await delay(100);
   const after=await page.evaluate(()=>({history:history.state,length:history.length,href:location.href,notices:document.querySelectorAll('.factory-session-notice').length,icon:document.querySelector('link[rel=icon]')?.href,sameMain:document.querySelector('main')===window.__d18Main,sameNotice:document.querySelector('.factory-session-notice')===window.__d18Notice,resources:performance.getEntriesByType('resource').filter(x=>x.name.includes('/scripts/factory-bootstrap.js')).map(x=>x.name)}));
   Object.assign(row,{before,after,responses:await Promise.all(responses.map(async x=>({url:x.url,sha:await x.body}))),errors,transfers});
   assert.equal(before.notices,1);assert.equal(after.notices,1);assert.ok(after.sameMain&&after.sameNotice);assert.deepEqual(after.history,before.history);assert.equal(after.length,before.length);assert.equal(after.href,before.href);assert.equal(after.icon,before.icon);assert.deepEqual(after.resources,[bootURL]);assert.deepEqual(row.responses,[{url:bootURL,sha:expected}]);assert.deepEqual(errors,[]);assert.deepEqual(transfers,[]);
  }catch(e){row.failure=String(e);failures.push({direct,isolated,error:row.failure});}finally{record('D18_COMPAT',row);await context.close();}
 }
 assert.deepEqual(failures,[]);
}

async function d17scope(browser){
 const pages=['about/','approach/','business-intelligence/','demos/','enterprise/','smart-factory/','work/compliance-automation/','work/digital-kanban/','work/facilities-decision-support/','work/facilities-digital-operations/','work/facility-utility-tracing/','work/','work/industrial-facility/','work/ladder-inspection/','work/repair-or-replace/','work/telemetry-energy/','work/toolbox-talks/'];
 const ctx=await browser.newContext({viewport:{width:390,height:844},forcedColors:'active',colorScheme:'dark',acceptDownloads:false});try{for(const route of pages){const p=await ctx.newPage();try{await p.goto(base+route,{waitUntil:'load',timeout:10000});const o=await p.evaluate(()=>({home:document.body.classList.contains('home-page'),matches:document.querySelectorAll('.home-page .showcase-filter button,.home-page .home-contact a[data-contact-link="linkedin"]').length,refs:[...document.querySelectorAll('link[rel=stylesheet]')].map(x=>x.getAttribute('href')).filter(x=>x.includes('assets/showcase.css')),heading:!!document.querySelector('h1')}));assert.equal(o.home,false);assert.equal(o.matches,0);assert.equal(o.heading,true);record('D17_SCOPE',{route,...o});}finally{await p.close();}}}finally{await ctx.close();}
}

async function child(){const pw=require(process.env.PLAYWRIGHT_MODULE);const browser=await pw[engine].launch({timeout:12000});try{if(task==='compat-bi'||task==='compat-enterprise')await d18compat(browser);else if(task==='d17-scope')await d17scope(browser);else if(task==='d17-cache')await d17cache(browser);else if(task==='d17-palette')await d17palette(browser);else if(task==='d17-focus')await d17focus(browser);else if(task==='palette')await palette(browser);else if(task==='boundary')await boundary(browser);else if(task==='noscript-focus')await noscriptFocus(browser);else if(task==='library-probe')await libraryProbe(browser);else await tablet(browser);}finally{await deadline(browser.close(),5000,'close browser');}}
async function main(){
 const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:'4696',BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','pipe']});
 const fail=[];try{await deadline(new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',c=>no(Error('Server exited '+c)));}),8000,'server');
 const groups=task.startsWith('compat-')?['compat']:task==='d17-scope'?['scope']:task==='d17-cache'?['cache']:task==='d17-palette'?['diagnostic']:task==='d17-focus'?(['yes','smoke'].includes(process.env.D17_FULL)?(process.env.D17_FULL==='smoke'?[390,1440]:[700,701,720,768,820,821]).flatMap(w=>['light','dark'].map(t=>[w,t,process.env.FOCUS_MODE].join('-'))):[width+'-'+theme+'-'+process.env.FOCUS_MODE]):task==='noscript-focus'||task==='library-probe'?[width+'-'+theme]:task==='boundary'?(process.env.FOCUS_EXTRA==='yes'?(process.env.FOCUS_WIDTHS||'390,768,1440').split(',').map(Number):[700,701,720,768,820,821]).flatMap(w=>['light','dark'].map(t=>[w,t,process.env.FOCUS_MODE||'normal'].join('-'))):task==='palette'?(process.env.PALETTE_GROUP||'theme-read').split(','):[720,767,768,769,820].flatMap(w=>['light','dark'].flatMap(t=>['normal','forced'].map(m=>[w,t,m].join('-'))));
 for(const g of groups){const child=spawn(process.execPath,[__filename,root,task,g],{stdio:'inherit',detached:true});let timer;const result=await new Promise(resolve=>{let done=false;const finish=v=>{if(done)return;done=true;clearTimeout(timer);resolve(v);};timer=setTimeout(()=>{try{process.kill(-child.pid,'SIGKILL');}catch{}finish('hard-timeout');},task.startsWith('compat-')?360000:task==='palette'||task==='d17-focus'||task==='d17-palette'||task==='d17-cache'||task==='d17-scope'?165000:85000);child.on('exit',(code,signal)=>finish(code===0?'ok':String(code)+'/'+signal));child.on('error',e=>finish(String(e)));});record('GROUP',{group:g,result});if(result!=='ok')fail.push({group:g,result});}
 record('SUMMARY',{failures:fail});if(fail.length)process.exitCode=1;
 }finally{server.kill();}
}
(task==='generate'?Promise.resolve().then(generateThemeCandidate):group?child():main()).catch(e=>{record('FAILURE',{error:String(e),stack:e.stack});process.exitCode=1;});


function generateThemeCandidate(){
 const {execFileSync}=require('node:child_process');
 const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
 const run=(...args)=>execFileSync(process.execPath,args,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']});
 const read=p=>fs.readFileSync(path.join(root,p),'utf8');
 const write=(p,s)=>fs.writeFileSync(path.join(root,p),s);
 const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,'unique generator anchor '+a.slice(0,100));return s.replace(a,b);};
 const generator='tools/build-bi-pages.mjs',test='tools/test-bi-page-build.mjs',shell='business-intelligence/bi-shell.css',manifest='tools/bi-public-manifest.json';
 const expected=[generator,test,shell,manifest,...routes.map(n=>'business-intelligence/'+n)].sort();
 assert.equal(git('status','--porcelain'),'');
 console.log(run(generator,'--check'));
 let g=read(generator);
 g=replace(g,"import {themeMeta,brandStyleRefs}","import {themeMeta,brandStyleRefs,brand}");
 const helper=[
  'const staticBIThemePages=new Set('+JSON.stringify(routes)+');',
  'const staticThemeTag='+JSON.stringify(themeTag)+';',
  'const staticShellVersion="20261217.d16";',
  'function staticThemeFallback(root,shell){',
  ' const blocks=[...brand(root).matchAll(/:root:is\\(\\[data-theme="dark"\\], \\[data-brand-theme="dark"\\]\\)\\s*\\{([^{}]+)\\}/g)];',
  ' if(blocks.length!==1)throw Error("Expected exactly one canonical brand dark block");',
  ' const declarations=blocks[0][1];',
  ' if([...declarations.matchAll(/--brand-[\\w-]+\\s*:/g)].length!==9||!declarations.includes("--brand-canvas:")||!declarations.includes("--brand-ink:"))throw Error("Unexpected canonical dark roles");',
  ' const warm=[...shell.matchAll(/:root\\[data-theme="dark"\\]\\s*\\{([^{}]+)\\}/g)];',
  ' if(warm.length!==1||!warm[0][1].includes("color-scheme: dark;"))throw Error("Unexpected canonical shell dark roles");',
  ' return "\\n/* Generated static BI system appearance from canonical brand and shell roles. */\\n@media (prefers-color-scheme: dark) {\\n:root[data-static-bi]:not([data-theme]):not([data-brand-theme]) {"+declarations+warm[0][1].trimEnd()+"\\n}\\n}\\n";',
  '}',
  ''
 ].join('\n');
 g=replace(g,'export function buildPlan(root){',helper+'export function buildPlan(root){');
 const projectCode=[
  '  const mounted=html.includes(\'src="../scripts/factory-bootstrap.js"\');',
  '  if(staticBIThemePages.has(page.output)===mounted)throw Error("Unexpected static/mounted BI theme classification: "+page.output);',
  '  if(!mounted){',
  '   if(html.split(\'<html lang="en">\').length!==2||html.split(staticThemeTag).length!==2||html.split("</head>").length!==2||html.split(\'bi-shell.css?v=20261203.4\').length!==2)throw Error("Unexpected static BI theme projection: "+page.output);',
  '   html=html.replace(\'<html lang="en">\'," <html lang=\\"en\\" data-static-bi>".trimStart()).replace(staticThemeTag,"").replace("</head>",staticThemeTag+"</head>").replace("bi-shell.css?v=20261203.4","bi-shell.css?v="+staticShellVersion);',
  '  }',
  ''
 ].join('\n');
 g=replace(g,'  add(source,\'business-intelligence/\'+page.output,original,',projectCode+'  add(source,\'business-intelligence/\'+page.output,original,');
 g=replace(g,"const shell=text(resolve(root,'tools/bi-shell.css'));add('tools/bi-shell.css','business-intelligence/bi-shell.css',shell,shell.trimEnd()+'\\n');","const shell=text(resolve(root,'tools/bi-shell.css'));add('tools/bi-shell.css','business-intelligence/bi-shell.css',shell,shell+staticThemeFallback(root,shell));entries.at(-1).dependencies=[{source:'styles.css',sourceSha256:hash(text(resolve(root,'styles.css')))}];");
 write(generator,g);
 let t=read(test);
 const extra=[
  ' const staticThemePages=new Set('+JSON.stringify(routes)+');',
  ' for(const page of BI_PAGES){const html=plan.get("business-intelligence/"+page.output);const tag='+JSON.stringify(themeTag)+';assert.equal(html.split(tag).length,2);if(staticThemePages.has(page.output)){assert.match(html,/<html lang="en" data-static-bi>/);assert.ok(html.includes(tag+"</head>"));assert.match(html,/bi-shell\\.css\\?v=20261217\\.d16/);}else{assert.doesNotMatch(html,/data-static-bi/);assert.match(html,/bi-shell\\.css\\?v=20261203\\.4/);}}',
  ' const generatedShell=plan.get("business-intelligence/bi-shell.css"),canonicalShell=readFileSync(join(temporary,"tools/bi-shell.css"),"utf8");assert.ok(generatedShell.startsWith(canonicalShell));assert.match(generatedShell,/@media \\(prefers-color-scheme: dark\\) \\{\\n:root\\[data-static-bi\\]:not\\(\\[data-theme\\]\\):not\\(\\[data-brand-theme\\]\\)/);',
  ' const manifest=JSON.parse(plan.get("tools/bi-public-manifest.json")),shellEntry=manifest.files.find(v=>v.output==="business-intelligence/bi-shell.css");assert.equal(shellEntry.dependencies.length,1);assert.equal(shellEntry.dependencies[0].source,"styles.css");assert.match(shellEntry.dependencies[0].sourceSha256,/^[0-9a-f]{64}$/);',
  ''
 ].join('\n');
 t=replace(t,' for(const step of BI_STORY){',extra+' for(const step of BI_STORY){');
 write(test,t);
 console.log(run(generator));console.log(run(generator,'--check'));console.log(run(test));
 const changed=git('diff','--name-only').split('\n').sort();assert.deepEqual(changed,expected);
 try{git('diff','--check');}catch(e){console.error('STRICT_DIFF_FAILURE '+String(e.stdout||'')+' '+String(e.stderr||''));throw e;}
 // Prove each generated static route changed only marker, stylesheet version and script position.
 for(const name of routes){const p='business-intelligence/'+name,b=execFileSync('git',['show','HEAD:'+p],{cwd:root,encoding:'utf8'});const old=b.replace('<html lang="en">','<html lang="en" data-static-bi>').replace(themeTag,'').replace('</head>',themeTag+'</head>').replace('bi-shell.css?v=20261203.4','bi-shell.css?v=20261217.d16');assert.equal(read(p),old,p);}
 console.log('D16_GENERATED_SCOPE '+JSON.stringify(expected));
 for(const p of expected){const b=fs.readFileSync(path.join(root,p)),gitBlob=git('hash-object',p),digest=sha(b),chunks=b.toString('base64').match(/.{1,3000}/g)||[];console.log('D16_GENERATED_META '+JSON.stringify({path:p,sha256:digest,blob:gitBlob,size:b.length,chunks:chunks.length}));for(let index=0;index<chunks.length;index++)console.log('D16_GENERATED_CHUNK '+JSON.stringify({path:p,index,data:chunks[index]}));const dest=path.join(out,'generated',p);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,b);}
 console.log(run('tools/validate-site.mjs'));console.log(run('tools/design-system/brand.mjs','--check'));console.log(run('tools/test-card-links.mjs'));console.log(run('tools/positioning/verify.cjs'));
}
