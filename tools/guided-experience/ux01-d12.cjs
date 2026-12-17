'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const pw=require(process.env.PLAYWRIGHT_MODULE),engine=process.env.BROWSER_ENGINE,out=process.env.UX_OUTPUT,root=path.resolve(process.argv[2]);
const port=process.env.TEST_PORT||'4696',base='http://127.0.0.1:'+port+'/operations-automation-portfolio/',guide='#management-review-guide',url=base+'business-intelligence/management-overview.html',entry=url+'?review=1'+guide;
const report={engine,source:process.env.SOURCE_SHA,tree:process.env.SOURCE_TREE,qa:process.env.GITHUB_SHA,profiles:[],failures:[]};
fs.mkdirSync(out,{recursive:true});const save=()=>fs.writeFileSync(path.join(out,'baseline.json'),JSON.stringify(report,null,2)+'\n');
const traceInit=()=>{
 const log=[],ids=new WeakMap();let next=0;const id=e=>e?(ids.has(e)?ids.get(e):(ids.set(e,++next),next)):null;
 const desc=e=>e?{tag:e.tagName,id:e.id||'',node:id(e),text:e.tagName==='SUMMARY'?e.textContent.trim().slice(0,80):undefined}:null;
 const record=(event,detail={})=>{if(log.length<500)log.push({t:Math.round(performance.now()*10)/10,event,scrollY,hash:location.hash,focus:desc(document.activeElement),...detail});};
 window.__d12Trace=log;window.__d12Record=record;
 for(const name of ['focusin','focusout','pointerdown','keydown','wheel','touchstart','scroll','hashchange','popstate','DOMContentLoaded','load','pageshow','pagehide'])addEventListener(name,e=>record(name,{target:desc(e.target?.nodeType===1?e.target:null),trusted:e.isTrusted,key:e.key}),{capture:true,passive:true});
 for(const [owner,name] of [[HTMLElement.prototype,'focus'],[Element.prototype,'scrollIntoView'],[window,'scrollTo'],[History.prototype,'replaceState'],[History.prototype,'pushState'],[Element.prototype,'replaceChildren']]){
  const original=owner[name];if(typeof original!=='function')continue;
  owner[name]=function(...args){
   const tracked=name!=='replaceChildren'||this.matches?.('main,#management-sources,#management-finance');
   if(tracked)record('call:'+name,{target:this.nodeType===1?desc(this):null,args:name==='replaceChildren'?args.map(a=>a.nodeName):args,stack:new Error().stack?.split('\n').slice(1,5)});
   const result=original.apply(this,args);
   if(tracked)record('return:'+name,{target:this.nodeType===1?desc(this):null});
   return result;
  };
 }
 let last='',seenGuide=null;
 const observer=new MutationObserver(()=>{const g=document.getElementById('management-review-guide'),status=document.querySelector('.factory-session-notice [role=status]')?.textContent,model=document.getElementById('management-status')?.textContent;
  const key=JSON.stringify([id(g),g?.open,status,model]);if(key!==last){last=key;record('mutation:entry',{guide:desc(g),open:g?.open,status,model,connected:seenGuide?.isConnected});seenGuide=g;}
 });
 observer.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['open'],characterData:true});
 document.fonts?.ready.then(()=>record('fonts:initial-ready'));
};
async function snap(p){return p.evaluate(()=>{const g=document.querySelector('#management-review-guide'),s=g?.querySelector('summary'),r=s?.getBoundingClientRect(),a=document.activeElement;const obs=[...document.querySelectorAll('header,.factory-session-notice')].map(e=>({e,s:getComputedStyle(e),r:e.getBoundingClientRect()})).filter(x=>['sticky','fixed'].includes(x.s.position)&&x.r.bottom>0&&x.r.top<innerHeight).map(x=>({name:x.e.className,top:x.r.top,bottom:x.r.bottom}));return {time:performance.now(),url:location.href,historyLength:history.length,historyState:history.state,scrollY,scrollX,viewport:innerHeight,summary:r?{top:r.top,bottom:r.bottom,left:r.left,right:r.right}:null,visible:!!r&&r.top>=Math.max(0,...obs.map(x=>x.bottom))-1&&r.bottom<=innerHeight+1,obstructions:obs,focus:{id:a?.id,tag:a?.tagName,text:a?.textContent?.trim().slice(0,100)},open:g?.open,source:document.querySelector('#management-status')?.textContent,example:document.querySelector('#management-example')?.getAttribute('aria-pressed'),current:document.querySelector('#management-current')?.getAttribute('aria-pressed'),fontStatus:document.fonts.status,styles:[...document.querySelectorAll('link[rel=stylesheet]')].map(e=>({href:e.href.split('/').pop(),media:e.media,loaded:!!e.sheet}))};});}
async function ready(p){await p.waitForFunction(()=>history.state?.factoryRoute==='management'&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation')&&document.querySelector('#management-status')?.textContent.includes('Read-only'));assert.equal(p.url(),url+guide);}
async function settle(p){await p.evaluate(()=>document.fonts.ready);let previous='',same=0,samples=[],start=Date.now();while(Date.now()-start<6000){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));let x=await snap(p),k=JSON.stringify([x.summary,x.scrollY,x.focus.id,x.focus.tag,x.obstructions,x.fontStatus]);samples.push({ms:Date.now()-start,top:x.summary?.top,y:x.scrollY,visible:x.visible,focus:x.focus.id||x.focus.tag});if(k===previous)same++;else same=0;previous=k;if(same>=8&&Date.now()-start>=350)return {stable:true,samples,last:x};}return {stable:false,samples,last:await snap(p)};}
(async()=>{let browser;const server=spawn(process.execPath,['tools/serve.mjs'],{cwd:root,env:{...process.env,PORT:port,BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','inherit']});try{
 for(let n=0;n<80;n++){try{if((await fetch(base)).ok)break;}catch{}if(n===79)throw Error('server not ready');await new Promise(r=>setTimeout(r,100));}
 browser=await pw[engine].launch();report.browser=browser.version();
 for(const width of [390,1440])for(const theme of ['light','dark'])for(let rep=0;rep<3;rep++){
  const context=await browser.newContext({viewport:{width,height:width===390?844:900},colorScheme:theme,reducedMotion:'reduce',deviceScaleFactor:1});const p=await context.newPage();p.setDefaultTimeout(12000);const item={width,theme,rep,errors:[],transfers:[],trace:[]};p.on('pageerror',e=>item.errors.push(e.message));p.on('download',()=>item.transfers.push('download'));p.on('filechooser',()=>item.transfers.push('filechooser'));
  try{await p.addInitScript(traceInit);await p.goto(base,{waitUntil:'load'});const l=p.getByRole('link',{name:'Review business performance',exact:true});assert.equal(await l.getAttribute('href'),'business-intelligence/management-overview.html?review=1#management-review-guide');await Promise.all([p.waitForURL(url+guide,{waitUntil:'load'}),l.click()]);await ready(p);item.initial=await snap(p);item.settled=await settle(p);
   // A bounded late sample is observation only, never a repair or corrective focus/scroll.
   await p.waitForTimeout(900);item.late=await snap(p);item.trace=await p.evaluate(()=>window.__d12Trace);assert.ok(item.late.open);assert.equal(item.late.example,'true');assert.match(item.late.source,/Guided management example/);assert.deepEqual(item.errors,[]);assert.deepEqual(item.transfers,[]);if(rep===0||!item.late.visible)await p.screenshot({path:path.join(out,engine+'-'+width+'-'+theme+'-'+rep+'.png'),animations:'disabled'});
   item.outcome=item.late.visible?'visible':'offscreen';const bootstrapCalls=item.trace.filter(e=>e.event==='call:focus'||e.event==='call:scrollIntoView');const remount=item.trace.find(e=>e.event==='call:replaceChildren'&&e.target?.tag==='MAIN');const focusBefore=remount?item.trace.filter(e=>e.event==='focusin'&&e.t<=remount.t):[];item.diagnosis={remount,focusBefore,bootstrapCalls};
  }catch(e){item.failure=String(e);try{item.trace=await p.evaluate(()=>window.__d12Trace??[]);}catch{}report.failures.push({width,theme,rep,error:item.failure});}finally{report.profiles.push(item);console.log('D12_PROFILE '+JSON.stringify({...item,trace:undefined}));save();await context.close();}
 }
 console.log('D12_BASELINE '+JSON.stringify({engine,profiles:report.profiles.length,visible:report.profiles.filter(x=>x.outcome==='visible').length,offscreen:report.profiles.filter(x=>x.outcome==='offscreen').length,failures:report.failures}));assert.deepEqual(report.failures,[]);
 }finally{await browser?.close();server.kill();save();}
})().catch(e=>{console.error(e);process.exitCode=1;});
