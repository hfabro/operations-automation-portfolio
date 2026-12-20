'use strict';
// Matched baseline/candidate visual diagnostics, real public routes and native commands.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events'),{randomInt,createHash}=require('node:crypto');
const {exercise}=require('./cf02-memory.test.cjs');
const native=name=>require('../bi-prototype/preview/'+name+'.js');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright'),engine=process.env.BROWSER_ENGINE||'chromium',root=path.resolve(__dirname,'../..');
const port=randomInt(8700,9000),mount='/operations-automation-portfolio',base='http://127.0.0.1:'+port+mount+'/',out=path.resolve(process.env.VISUAL_OUTPUT||path.join(root,'tmp','cf03-journey',engine));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),report={engine,revision:process.env.CF03_SOURCE||null,scope:'unthrottled loopback lab; DPR 1; reduced motion; LCP/CLS null if unsupported; no field or human acceptance',cases:[]};
fs.mkdirSync(out,{recursive:true});
const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
let browser;
async function settled(page){await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});}
async function ready(page,id){const status=await page.waitForFunction(id=>{const s=document.querySelector('.factory-session-notice [role=status]')?.textContent;return s?.startsWith('Navigation unavailable:')?s:history.state?.factoryRoute===id&&s?.startsWith('Temporary fictional simulation')?s:false;},id);assert.match(await status.jsonValue(),/^Temporary fictional simulation/);}
async function runCase(width,height,theme,outcome,oracle,model,sources){
 const item={width,height,theme,outcome,shots:[],steps:[],issues:[],toolCsp:[]};report.cases.push(item);
 const context=await browser.newContext({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce',deviceScaleFactor:1,hasTouch:width<500,acceptDownloads:false});
 let phase='app';
 await context.exposeBinding('cf03Csp',(_,e)=>{(phase==='screenshot'?item.toolCsp:item.issues).push({kind:'csp',...e});});
 await context.addInitScript(()=>{
  const data={lcp:null,shifts:[],maxWidth:0,widthSamples:[],supported:PerformanceObserver.supportedEntryTypes||[]};
  window.__cf03Lab=data;
  try{new PerformanceObserver(list=>{for(const e of list.getEntries())data.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});}catch{}
  try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)data.shifts.push([e.startTime,e.value]);}).observe({type:'layout-shift',buffered:true});}catch{}
  data.widthDiagnostics=[];
  let frames=0;const sample=()=>{const w=document.documentElement?.scrollWidth||0;data.maxWidth=Math.max(data.maxWidth,w);if(w>innerWidth+1&&data.widthDiagnostics.length<12){
    const offenders=[...document.querySelectorAll('body *')].flatMap(e=>{const r=e.getBoundingClientRect();if(r.width===0||r.right<=innerWidth+1&&r.left>=-1)return[];const s=getComputedStyle(e);if(s.display==='none'||s.position==='fixed'||s.visibility==='hidden')return[];return[{tag:e.tagName,id:e.id,classes:typeof e.className==='string'?e.className:'',parent:e.parentElement?.id||e.parentElement?.className||'',left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),scrollWidth:e.scrollWidth,display:s.display,position:s.position,minWidth:s.minWidth,overflow:s.overflowX}];}).sort((a,b)=>b.right-a.right).slice(0,15);
    data.widthDiagnostics.push({frame:frames,at:performance.now(),url:location.pathname,ready:document.readyState,width:w,innerWidth,bodyClass:document.body?.className,mainClass:document.querySelector('main')?.className,notice:document.querySelector('.factory-session-notice [role=status]')?.textContent,styles:[...document.querySelectorAll('link[rel=stylesheet]')].map(l=>({href:l.getAttribute('href'),media:l.media,sheet:!!l.sheet})),offenders});
  }if(frames<180)data.widthSamples.push(w);frames++;requestAnimationFrame(sample);};requestAnimationFrame(sample);
  document.addEventListener('securitypolicyviolation',e=>window.cf03Csp({directive:e.violatedDirective,blocked:e.blockedURI}));
 });
 const page=await context.newPage();const requests=[];page.on('pageerror',e=>item.issues.push({kind:'pageerror',message:e.message}));page.on('download',()=>item.issues.push({kind:'download'}));page.on('filechooser',()=>item.issues.push({kind:'filechooser'}));page.on('request',r=>requests.push(r.url()));
 const $=s=>page.locator(s),link=(name)=>page.getByRole('link',{name,exact:true});
 const capture=async(label)=>{
  await settled(page);
  const data=await page.evaluate(()=>{
   const lab=window.__cf03Lab||{},active=document.activeElement,actions=[...document.querySelectorAll('main a[href],main button,main select,main input')].flatMap(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&s.visibility!=='hidden'&&s.display!=='none'?[{text:(e.innerText||e.getAttribute('aria-label')||e.id||'').trim().slice(0,120),top:Math.round(r.top),left:Math.round(r.left),width:Math.round(r.width),height:Math.round(r.height)}]:[];});
   let cls=0,total=0,start=0,last=-Infinity;for(const [t,v] of lab.shifts||[]){if(t-last>1000||t-start>5000){start=t;total=0;}total+=v;last=t;cls=Math.max(cls,total);}
   return {url:location.pathname+location.search+location.hash,title:document.title,scrollWidth:document.documentElement.scrollWidth,innerWidth,scrollY,focus:active?.id||active?.textContent?.trim().slice(0,80),actions:actions.slice(0,12),lab:{lcp:lab.lcp??null,cls:lab.supported?.includes('layout-shift')?cls:null,maxWidth:lab.maxWidth,widthSamples:lab.widthSamples,widthDiagnostics:lab.widthDiagnostics},resources:performance.getEntriesByType('resource').reduce((a,r)=>({count:a.count+1,encoded:a.encoded+r.encodedBodySize,transfer:a.transfer+r.transferSize}),{count:0,encoded:0,transfer:0})};
  });
  const name=[width,theme,outcome,label].join('-')+'.png';phase='screenshot';let bytes;try{bytes=await page.screenshot({path:path.join(out,name),animations:'disabled'});}finally{phase='app';}
  item.shots.push({label,file:name,sha256:sha(bytes),...data});
 };
 const decide=async action=>{await $('[data-action="'+action+'"]').click();await page.getByRole('dialog').waitFor({state:'visible'});assert.equal(await $('#hall-confirm').textContent(),'Confirm decision');await $('#hall-confirm').click();await page.getByRole('dialog').waitFor({state:'hidden'});item.steps.push(action);};
 try{
  await page.goto(base,{waitUntil:'load'});await capture('home');
  const keyboard=[];for(let i=0;i<6;i++){await page.keyboard.press('Tab');keyboard.push(await page.evaluate(()=>({id:document.activeElement?.id,text:document.activeElement?.textContent?.trim().slice(0,100),tag:document.activeElement?.tagName})));}item.homeKeyboard=keyboard;
  await link('Read the Aster Works overview').click();await page.waitForURL(base+'enterprise/');await ready(page,'overview');await capture('enterprise');
  assert.equal(await $('.enterprise-visual').evaluate(e=>new URL(e.href).pathname),mount+'/work/industrial-facility/');
  await $('.enterprise-visual').click();await page.waitForURL(base+'work/industrial-facility/#workbench');await $('#plant-app:not([inert])').waitFor();await capture('facility-opening');
  await $('#plant-viewport').scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('#plant-scene canvas')||/3D is unavailable|3D could not start/.test(document.querySelector('#plant-message')?.textContent||''));
  if(await $('#plant-scene canvas').count())await page.waitForFunction(()=>Number(document.querySelector('#plant-scene canvas')?.dataset.frames)>0);
  await capture('facility-scene');
  await $('[data-layer="air"]').click();await $('#asset-choice').selectOption('aster:compressor');await $('#asset-evidence').waitFor({state:'visible'});
  if(!await $('#asset-evidence').evaluate(e=>e.open))await $('#asset-evidence > summary').click();
  await $('#asset-evidence').scrollIntoViewIfNeeded();await capture('compressor-evidence');
  const handoff=link('Open the CA-01 service journey');assert.equal(await handoff.evaluate(e=>e.href),base+'business-intelligence/aster-hall-service.html');
  await handoff.click();await ready(page,'hall');await capture('decision');
  // Both paths begin with real native confirmation. No journal injection.
  if(outcome==='monitor'){await decide('monitor');assert.match(await $('#hall-outcome').innerText(),/No service request, purchase order, spend, or work record/i);}
  else for(const step of oracle.release){await decide(step.action);if(step.action==='invoice')await capture('invoice-held');if(step.action==='pay')await capture('settlement');}
  await capture('outcome');
  await $('.factory-session-notice a').first().click();await ready(page,'overview');const execLink=$('main a[href]').filter({visible:true});const index=await execLink.evaluateAll((els,url)=>els.findIndex(e=>e.href===url),base+'enterprise/executive/');assert.ok(index>=0);await execLink.nth(index).click();await ready(page,'executive');await page.waitForFunction(()=>document.querySelector('#mode-label')?.textContent==='Guided evidence'&&!document.querySelector('#exec-app')?.hasAttribute('aria-busy'));await capture('executive-guided');
  await $('#capture').click();await page.waitForFunction(()=>document.querySelector('#mode-label')?.textContent==='Captured session evidence'&&!document.querySelector('#exec-app')?.hasAttribute('aria-busy'));await capture('executive-current');
  if(!await $('#evidence-pack').evaluate(e=>e.open))await $('#evidence-pack > summary').click();
  await page.waitForFunction(()=>document.querySelector('#evidence-pack-json')?.textContent.trim().length>0);
  const pack=JSON.parse(await $('#evidence-pack-json').textContent()),raw=outcome==='monitor'?oracle.monitor.raw:oracle.release.at(-1).raw;
  const expected=await model({read:key=>sources.find(s=>s.key===key)?.id==='ca01'?raw:null,capturedAt:pack.capturedAt});
  for(const key of Object.keys(expected))assert.deepEqual(pack[key],JSON.parse(JSON.stringify(expected[key])),'Native executive parity '+key);
  assert.equal(pack.ca01.financial.paid,outcome==='monitor'?0:48000);assert.equal(pack.ca01.verification,outcome==='monitor'?0:1);
  item.native={paidCents:pack.ca01.financial.paid,verification:pack.ca01.verification,sourceStatuses:pack.sources.map(s=>({id:s.id,status:s.status})),evidenceFingerprint:pack.evidenceFingerprint};
  item.sceneRequests=requests.filter(url=>/scene\.bundle\.js/.test(url));assert.ok(item.sceneRequests.length<=1);
  assert.ok(requests.every(url=>url.startsWith(base)));
 }catch(e){item.issues.push({kind:'test',message:e.stack||String(e)});try{await capture('failure');}catch{}}
 finally{await context.close();}
}
(async()=>{try{
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('Preview exited '+code)})]);
 browser=await pw[engine].launch();report.browser=browser.version();
 const oracle=await exercise();assert.equal(sha(JSON.stringify(oracle)),'94b9c76a5cbe0737cfed813ff17fdbe982be2c4a3983d47c40cde63b11ecc4c0');
 const {makeExecutive,sources}=await import('../../enterprise/executive/evidence.js');
 const model=makeExecutive({management:native('management-model'),examples:native('management-scenarios'),purchasing:native('journey-rules'),maintenance:native('machine-rules'),work:native('work-rules'),service:native('aster-hall-service'),stockPolicy:native('aster-stock-policy'),reporting:native('report-model')});
 for(const [w,h] of [[320,844],[390,844],[1440,900]])for(const theme of ['light','dark'])for(const outcome of ['monitor','release'])await runCase(w,h,theme,outcome,oracle,model,sources);
 }finally{if(browser)await browser.close();server.kill();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');}
 for(const c of report.cases)for(const shot of c.shots)if(shot.lab.widthDiagnostics?.length)console.log('CF03_WIDTH '+JSON.stringify({width:c.width,theme:c.theme,outcome:c.outcome,label:shot.label,observations:shot.lab.widthDiagnostics}));
 console.log(JSON.stringify({engine,browser:report.browser,revision:report.revision,cases:report.cases.length,shots:report.cases.reduce((n,c)=>n+c.shots.length,0),issues:report.cases.flatMap(c=>c.issues.map(e=>({width:c.width,theme:c.theme,outcome:c.outcome,...e}))),toolCsp:report.cases.reduce((n,c)=>n+c.toolCsp.length,0),native:report.cases.map(c=>c.native)}));
 assert.equal(report.cases.length,12);assert.deepEqual(report.cases.flatMap(c=>c.issues),[]);
 assert.deepEqual(report.cases.flatMap(c=>c.shots.filter(s=>s.scrollWidth>c.width+1||s.lab.maxWidth>c.width+1).map(s=>({width:c.width,theme:c.theme,outcome:c.outcome,label:s.label,settled:s.scrollWidth,sampled:s.lab.maxWidth}))),[],'No sampled or settled horizontal document overflow');
})().catch(e=>{console.error(e);process.exitCode=1;});
