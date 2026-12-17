'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const pw=require(process.env.PLAYWRIGHT_MODULE),engine=process.env.BROWSER_ENGINE,out=process.env.UX_OUTPUT,root=path.resolve(process.argv[2]);
const port=process.env.TEST_PORT||'4696',base='http://127.0.0.1:'+port+'/operations-automation-portfolio/',guide='#management-review-guide',url=base+'business-intelligence/management-overview.html',entry=url+'?review=1'+guide;
const report={engine,source:process.env.SOURCE_SHA,tree:process.env.SOURCE_TREE,qa:process.env.GITHUB_SHA,profiles:[],failures:[]};
fs.mkdirSync(out,{recursive:true});const save=()=>fs.writeFileSync(path.join(out,'native-keyboard-probe.json'),JSON.stringify(report,null,2)+'\n');
// Lightweight observation only: no layout reads, prototype wrappers or mutation observers.
const traceInit=()=>{
 const entries=[];window.__d12Trace=entries;
 for(const name of ['focusin','focusout','DOMContentLoaded','load','hashchange','scroll'])addEventListener(name,e=>{
  if(entries.length<100)entries.push({event:name,t:performance.now(),id:e.target?.id||'',tag:e.target?.tagName||'',hash:location.hash});
 },{capture:true,passive:true});
};
async function snap(p){return p.evaluate(()=>{const g=document.querySelector('#management-review-guide'),s=g?.querySelector('summary'),r=s?.getBoundingClientRect(),a=document.activeElement;const obs=[...document.querySelectorAll('header,.factory-session-notice')].map(e=>({e,s:getComputedStyle(e),r:e.getBoundingClientRect()})).filter(x=>['sticky','fixed'].includes(x.s.position)&&x.r.bottom>0&&x.r.top<innerHeight).map(x=>({name:x.e.className,top:x.r.top,bottom:x.r.bottom}));return {time:performance.now(),url:location.href,historyLength:history.length,historyState:history.state,scrollY,scrollX,viewport:innerHeight,summary:r?{top:r.top,bottom:r.bottom,left:r.left,right:r.right}:null,visible:!!r&&r.top>=Math.max(0,...obs.map(x=>x.bottom))-1&&r.bottom<=innerHeight+1,obstructions:obs,focus:{id:a?.id,tag:a?.tagName,text:a?.textContent?.trim().slice(0,100)},open:g?.open,source:document.querySelector('#management-status')?.textContent,example:document.querySelector('#management-example')?.getAttribute('aria-pressed'),current:document.querySelector('#management-current')?.getAttribute('aria-pressed'),fontStatus:document.fonts.status,styles:[...document.querySelectorAll('link[rel=stylesheet]')].map(e=>({href:e.href.split('/').pop(),media:e.media,loaded:!!e.sheet}))};});}
async function ready(p){await p.waitForFunction(()=>history.state?.factoryRoute==='management'&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation')&&document.querySelector('#management-status')?.textContent.includes('Read-only'));assert.equal(p.url(),url+guide);}
async function settle(p){await p.evaluate(()=>document.fonts.ready);let previous='',same=0,samples=[],start=Date.now();while(Date.now()-start<6000){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));let x=await snap(p),k=JSON.stringify([x.summary,x.scrollY,x.focus.id,x.focus.tag,x.obstructions,x.fontStatus]);samples.push({ms:Date.now()-start,top:x.summary?.top,y:x.scrollY,visible:x.visible,focus:x.focus.id||x.focus.tag});if(k===previous)same++;else same=0;previous=k;if(same>=8&&Date.now()-start>=350)return {stable:true,samples,last:x};}return {stable:false,samples,last:await snap(p)};}

const sources={before:{root:path.resolve(process.argv[3]),port:4697},after:{root,port:4696}};
const servers=Object.entries(sources).map(([variant,s])=>{s.base='http://127.0.0.1:'+s.port+'/operations-automation-portfolio/';return spawn(process.execPath,['tools/serve.mjs'],{cwd:s.root,env:{...process.env,PORT:String(s.port),BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','inherit']});});
async function routeReady(p,route){await p.waitForFunction(route=>history.state?.factoryRoute===route&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'),route);}
const guideURL=b=>b+'business-intelligence/management-overview.html',destination=b=>guideURL(b)+'?review=1'+guide;
async function inspect(p,b,source='example',strict=true){
 await routeReady(p,'management');assert.equal(p.url(),guideURL(b)+guide);
 const a=await snap(p),s=await settle(p);await p.waitForTimeout(900);const l=await snap(p);
 assert.equal(l.open,true);assert.equal(l[source],'true');assert.match(l.source,/Read-only/);
 if(strict){assert.ok(s.stable&&s.last.visible&&l.visible,JSON.stringify({settled:s.last,late:l}));assert.equal(l.focus.id,'management-review-guide');}
 return {initial:a,settled:s,late:l};
}
async function activate(p,l,kind){if(kind==='keyboard'){await l.focus();await p.keyboard.press('Enter');}else if(kind==='touch')await l.tap();else await l.click();}
async function testProfile(browser,variant,width,theme,rep,scenario,kind,motion){
 const b=sources[variant].base,context=await browser.newContext({viewport:{width,height:width<600?844:900},colorScheme:theme,reducedMotion:motion,hasTouch:kind==='touch',deviceScaleFactor:1,javaScriptEnabled:!['no-script','static-keyboard-probe'].includes(scenario)});
 const p=await context.newPage(),item={variant,width,theme,rep,scenario,kind,motion,errors:[],transfers:[],documents:[],failedRequests:[]};p.setDefaultTimeout(15000);
 p.on('pageerror',e=>item.errors.push(e.message));p.on('download',()=>item.transfers.push('download'));p.on('filechooser',()=>item.transfers.push('filechooser'));p.on('response',r=>{if(r.request().resourceType()==='document')item.documents.push(r.url());});p.on('requestfailed',r=>item.failedRequests.push({url:r.url(),error:r.failure()?.errorText}));
 try{
  if(scenario==='home'){
   await p.goto(b,{waitUntil:'load'});await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
   const l=p.getByRole('link',{name:'Review business performance',exact:true});assert.equal(await l.getAttribute('href'),'business-intelligence/management-overview.html?review=1#management-review-guide');
   const prior=await p.evaluate(()=>history.length);await Promise.all([p.waitForURL(guideURL(b)+guide,{waitUntil:'load'}),activate(p,l,kind)]);
   Object.assign(item,await inspect(p,b,'example',variant==='after'));item.historyDelta=item.late.historyLength-prior;assert.equal(item.historyDelta,1);
   if(variant==='after'){await p.keyboard.press('Tab');item.keyboard=await p.evaluate(()=>({inside:!!document.activeElement.closest('#management-review-guide'),tag:document.activeElement.tagName}));assert.ok(item.keyboard.inside);}
  }else if(scenario==='direct'||scenario==='reload'){
   await p.goto(destination(b));Object.assign(item,await inspect(p,b));
   if(scenario==='reload'){const n=await p.evaluate(()=>history.length);await p.reload();await routeReady(p,'management');assert.equal(p.url(),guideURL(b)+guide);assert.equal(await p.evaluate(()=>history.length),n);const x=await settle(p);assert.ok(x.last.visible);assert.equal(x.last.focus.id,'management-review-guide');item.reload=x.last;}
  }else if(scenario==='bi-example'||scenario==='bi-current'||scenario==='history'){
   await p.goto(b+'business-intelligence/');await routeReady(p,'showcase');
   const n=await p.evaluate(()=>history.length),d=item.documents.length;
   const l=p.locator(scenario==='bi-current'?'.review-entry-current[href*="source=current"]':'.review-entry');await activate(p,l,kind);
   Object.assign(item,await inspect(p,b,scenario==='bi-current'?'current':'example'));assert.equal(await p.evaluate(()=>history.length),n+1);assert.equal(item.documents.length,d);
   if(scenario==='history'){await p.goBack();await routeReady(p,'showcase');await p.goForward();await routeReady(p,'management');const s=await settle(p);assert.ok(s.last.visible);assert.equal(s.last.focus.id,'management-review-guide');assert.equal(await p.evaluate(()=>history.length),n+1);item.forward=s.last;}
  }else if(scenario==='no-fragment'||scenario==='other-fragment'){
   const hash=scenario==='no-fragment'?'':'#finance-heading';await p.goto(guideURL(b)+hash);await routeReady(p,'management');assert.equal(p.url(),guideURL(b)+hash);assert.equal(await p.locator(guide).getAttribute('open'),null);item.negative=await snap(p);assert.notEqual(item.negative.focus.id,'management-review-guide');
  }else if(['user-focus','user-scroll','departure'].includes(scenario)){
   // Delay the actual view module, not the production controller or user action.
   let release,held;const gate=new Promise(r=>{release=r;}),waiting=new Promise(r=>{held=r;});
   await p.route('**/scripts/factory-views/management.js',async route=>{held();await gate;await route.continue();});
   await p.goto(destination(b),{waitUntil:'domcontentloaded'});await waiting;
   try{
    if(scenario==='user-focus'){
     await p.keyboard.press('Tab');
     const focus=await p.evaluate(()=>({id:document.activeElement.id,tag:document.activeElement.tagName,href:document.activeElement.getAttribute('href')}));
     assert.notEqual(focus.tag,'BODY');
     release();await routeReady(p,'management');await settle(p);
     assert.notEqual(await p.evaluate(()=>document.activeElement.id),'management-review-guide');item.interruption={focus,after:await snap(p)};
    }else if(scenario==='user-scroll'){
     await p.mouse.wheel(0,-600);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     release();await routeReady(p,'management');await settle(p);assert.notEqual(await p.evaluate(()=>document.activeElement.id),'management-review-guide');item.interruption=await snap(p);
    }else{
     await p.locator('.factory-session-notice a').first().click();await routeReady(p,'overview');
     const prior=await p.evaluate(()=>({focus:document.activeElement.id,scroll:scrollY,length:history.length,url:location.href}));
     release();await p.waitForTimeout(900);assert.equal(await p.locator(guide).count(),0);assert.deepEqual(await p.evaluate(()=>({focus:document.activeElement.id,scroll:scrollY,length:history.length,url:location.href})),prior);item.departure=prior;
    }
   }finally{release();}
  }else if(scenario==='no-script'){
   await p.goto(destination(b));assert.equal(await p.locator(guide).count(),1);assert.equal(await p.locator('.factory-session-notice').count(),0);assert.equal(await p.locator('h1').count(),1);item.noScript=true;
  }else if(['keyboard-tab','keyboard-alt-tab','same-route-history'].includes(scenario)){
   await p.addInitScript(traceInit);await p.goto(destination(b));Object.assign(item,await inspect(p,b,'example',variant==='after'));
   if(scenario==='same-route-history'){
    const n=await p.evaluate(()=>history.length);
    await p.locator('.management-review-stops a').first().click();await routeReady(p,'management');assert.equal(new URL(p.url()).hash,'#finance-heading');
    item.stop=await snap(p);
    await p.evaluate(()=>{window.__priorGuide=document.querySelector('#management-review-guide');});
    await p.goBack();await p.waitForURL(guideURL(b)+guide);
    await p.waitForFunction(()=>document.querySelector('#management-review-guide')!==window.__priorGuide);
    await routeReady(p,'management');const x=await settle(p);await p.waitForTimeout(900);
    item.back={settled:x.last,late:await snap(p),trace:await p.evaluate(()=>window.__d12Trace??[])};
    assert.equal(item.back.late.historyLength,n+1);
    // Diagnostic records actual settled focus, including browser-native history focus.
    item.historyFocus=item.back.late.focus.id==='management-review-guide';assert.ok(item.historyFocus&&item.back.late.visible,'settled Back guide focus and visibility');
   }else{
    const key=scenario==='keyboard-tab'?'Tab':'Alt+Tab';item.keyboardTrace=[];
    await p.screenshot({path:path.join(out,engine+'-'+variant+'-'+scenario+'-'+width+'-'+theme+'-landing.png'),animations:'disabled'});
    for(let n=0;n<5;n++){
     await p.keyboard.press(key);const x=await p.evaluate(()=>{const e=document.activeElement;return {id:e.id,tag:e.tagName,text:e.textContent.trim().slice(0,90),href:e.getAttribute('href'),inside:!!e.closest('#management-review-guide'),stop:!!e.closest('.management-review-stops a')};});
     item.keyboardTrace.push(x);
     if(x.stop){item.reachedStop=true;await p.keyboard.press('Enter');await routeReady(p,'management');item.activated=new URL(p.url()).hash;break;}
     if(!x.inside)break;
    }
    if(scenario==='keyboard-tab'){assert.equal(item.reachedStop,true,'native Tab reaches first guide stop');assert.equal(item.activated,'#finance-heading');}
   }
  }else if(scenario==='native-keyboard-probe'){
   // Diagnostic only: preserve actual site landing before moving test focus.
   await p.goto(destination(b));Object.assign(item,await inspect(p,b));
   const describe=()=>p.evaluate(()=>{const e=document.activeElement;return {tag:e.tagName,id:e.id,text:e.textContent.trim().slice(0,100),href:e.getAttribute('href'),tabIndex:e.tabIndex};});
   item.controls=await p.locator('#management-review-guide summary,#management-review-guide .management-review-stops a').evaluateAll(es=>es.map(e=>({tag:e.tagName,tabIndex:e.tabIndex,href:e.getAttribute('href'),visible:!!e.getClientRects().length})));
   item.probes=[];
   for(const [selector,key] of [['#management-review-guide','Tab'],['#management-review-guide > summary','Tab'],['.management-review-stops a','Tab'],['.management-review-stops a','Alt+Tab'],['.factory-session-notice a','Tab']]){
    await p.locator(selector).first().focus();const initial=await describe();await p.keyboard.press(key);item.probes.push({selector,key,initial,next:await describe()});
   }
   // This is explicitly a test of native activation, not proof of sequential access.
   await p.locator('.management-review-stops a').first().focus();item.directFocus=await describe();await p.keyboard.press('Enter');await routeReady(p,'management');item.directEnter=new URL(p.url()).hash;assert.equal(item.directEnter,'#finance-heading');
  }else if(scenario==='static-keyboard-probe'){
   await p.goto(guideURL(b)+guide);
   // The static details are initially closed. Open with its actual semantic control.
   await p.locator('#management-review-guide > summary').click();assert.equal(await p.locator(guide).getAttribute('open'),'');
   item.staticProbe=[];
   for(const selector of ['#management-review-guide > summary','.management-review-stops a','header .brand']){
    await p.locator(selector).first().focus();await p.keyboard.press('Tab');
    item.staticProbe.push({selector,next:await p.evaluate(()=>({tag:document.activeElement.tagName,id:document.activeElement.id,href:document.activeElement.getAttribute('href'),text:document.activeElement.textContent.trim().slice(0,80)}))});
   }
  }else if(scenario==='first-stop'){
   await p.goto(destination(b));Object.assign(item,await inspect(p,b));const n=await p.evaluate(()=>history.length);
   await p.locator('.management-review-stops a').first().click();await routeReady(p,'management');assert.equal(new URL(p.url()).hash,'#finance-heading');assert.equal(await p.evaluate(()=>history.length),n+1);assert.equal(await p.evaluate(()=>document.activeElement.id),'finance-heading');item.firstStop=true;
  }
  assert.deepEqual(item.errors,[]);assert.deepEqual(item.transfers,[]);
  if((rep===0&&[390,1440].includes(width))||item.late?.visible===false)await p.screenshot({path:path.join(out,engine+'-'+variant+'-'+scenario+'-'+width+'-'+theme+'-'+rep+'.png'),animations:'disabled'});
  item.outcome=item.late?item.late.visible?'visible':'offscreen':'pass';
 }catch(e){item.failure=String(e);try{item.exception=await snap(p);await p.screenshot({path:path.join(out,engine+'-'+variant+'-'+scenario+'-'+width+'-'+theme+'-'+rep+'-failed.png'),animations:'disabled'});}catch{}report.failures.push({variant,width,theme,rep,scenario,error:item.failure});}
 finally{report.profiles.push(item);console.log('D12_PROFILE '+JSON.stringify(item));save();await context.close();}
}
(async()=>{let browser;try{
 for(const s of Object.values(sources))for(let n=0;n<80;n++){try{if((await fetch(s.base)).ok)break;}catch{}if(n===79)throw Error('server not ready '+s.base);await new Promise(r=>setTimeout(r,100));}
 browser=await pw[engine].launch();report.browser=browser.version();
 for(const width of [390,1440])for(const theme of ['light','dark'])for(const scenario of ['native-keyboard-probe','static-keyboard-probe'])await testProfile(browser,'after',width,theme,0,scenario,'pointer','reduce');
 console.log('D12_COMPARISON '+JSON.stringify({engine,profiles:report.profiles.length,counts:Object.fromEntries(['before','after'].map(v=>[v,{visible:report.profiles.filter(x=>x.variant===v&&x.outcome==='visible').length,offscreen:report.profiles.filter(x=>x.variant===v&&x.outcome==='offscreen').length}])),failures:report.failures}));assert.deepEqual(report.failures,[]);
 }finally{await browser?.close();for(const server of servers)server.kill();save();}
})().catch(e=>{console.error(e);process.exitCode=1;});
