'use strict';
// Test-only exact-draft provenance and live behavior check. Not an application policy.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const pin=require('./living-plant-transfer-pin.json');
const {attach}=require('./cf01-transfer-guard.cjs');
const simulator='enterprise/living-plant/';
const types=['dragenter','dragover','drop','paste'];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const handler=(page,name)=>page.getByRole('button',{name,exact:true});
const sleepFrames=p=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
const recognizedTarget=target=>[simulator,simulator+'index.html'].some(route=>target===route||target===route+'?start=guided');
function verifyBytes(root){
 assert.equal(pin.version,1);
 const expected=Object.keys(pin.files).sort();
 assert.equal(expected.length,12);
 const walk=(dir,prefix)=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
  const rel=prefix+e.name;
  if(e.isDirectory())return walk(path.join(dir,e.name),rel+'/');
  assert.ok(e.isFile(),rel+' is not a regular file');return [rel];
 });
 assert.deepEqual(walk(path.join(root,simulator),simulator).sort(),expected,'Living Plant inventory changed');
 const files=Object.fromEntries(expected.map(key=>[key,fs.readFileSync(path.join(root,key))]));
 for(const [key,bytes] of Object.entries(files))assert.equal(sha(bytes),pin.files[key],'Stale attribution: '+key);
 return files;
}
function frameworkRegistrations(rows,url,engine){
 assert.equal(rows.length,8,'Unrecognized transfer registration count');
 const seen=new Set(), expected=pin.frames[engine];
 assert.ok(expected,'Unknown browser engine for attribution');
 for(const row of rows){
  assert.ok(types.includes(row.type)&&row.target==='root'&&row.callbackType==='function'&&typeof row.capture==='boolean',
   'Unrecognized transfer registration type, target, callback or phase');
  const pair=row.type+':'+row.capture;
  assert.ok(!seen.has(pair),'Duplicate transfer registration phase');seen.add(pair);
  // Match the exact ordered HTTP frame chain proven against the private source map.
  // Ignore engine-generated debugger and native frames, not arbitrary script URLs.
  const frames=[...row.stack.matchAll(/(https?:\/\/[^\s)]+?):(\d+):(\d+)(?=[)\s]|$)/g)]
   .map(match=>{assert.equal(match[1],url,'Unrecognized transfer registration script');return match[2]+':'+match[3]});
  assert.deepEqual(frames,expected[row.capture?'capture':'bubble'],'Unrecognized transfer registration site');
 }
 return seen.size;
}
async function snapshot(page){
 return page.evaluate(()=>{
  const main=document.querySelector('main');
  const walker=document.createTreeWalker(main,NodeFilter.SHOW_TEXT,{acceptNode(node){
   return node.parentElement?.closest('.twin-host,[hidden],svg,canvas')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT;
  }});
  const text=[];while(walker.nextNode())text.push(walker.currentNode.data);
  const inputs=[...main.querySelectorAll('input,select,textarea')].map(n=>[n.id,n.value,n.checked??null]);
  return {text,inputs,href:location.href,historyLength:history.length,focus:document.activeElement?.id,
   local:localStorage.length,session:sessionStorage.length,cookie:document.cookie};
 });
}
async function dispatch(page,selector){
 return page.locator(selector).evaluate(el=>{
  const fixture=new DataTransfer();
  fixture.setData('text/plain','Living Plant synthetic transfer sentinel');
  fixture.items.add(new File(['synthetic fixture'],'fixture.txt',{type:'text/plain'}));
  return ['dragenter','dragover','drop','paste'].map(type=>{
   const options={bubbles:true,cancelable:true,composed:true};
   const key=type==='paste'?'clipboardData':'dataTransfer';
   const ev=type==='paste'?new ClipboardEvent(type,{...options,clipboardData:fixture}):new DragEvent(type,{...options,dataTransfer:fixture});
   const isFixture=d=>d&&Array.from(d.types).includes('text/plain')&&Array.from(d.types).some(t=>t.toLowerCase()==='files');
   const syntheticField=!isFixture(ev[key]);
   if(syntheticField)Object.defineProperty(ev,key,{value:fixture});
   const delivered=!!isFixture(ev[key]),handled=!el.dispatchEvent(ev);
   return {type,delivered,handled,syntheticField};
  });
 });
}
function beforeScripts(page,base){
 const allowed=new URL(base),prefix=allowed.pathname;
 const received=[],requests=[],errors=[];
 page.on('request',request=>requests.push({url:request.url(),method:request.method()}));
 page.on('pageerror',error=>errors.push(error.message));
 page.on('response',response=>{
  const q=response.request(),type=q.resourceType();
  if(!['script','document','stylesheet'].includes(type))return;
  received.push((async()=>{
   const u=new URL(response.url());
   assert.equal(u.origin,allowed.origin,'Unreviewed executable or document origin');
   assert.ok(u.pathname.startsWith(prefix),'Unreviewed executable or document path');
   const rel=u.pathname.slice(prefix.length);
   const file=rel===simulator?simulator+'index.html':rel;
   assert.equal(response.status(),200,file+' HTTP status');
   assert.ok(Object.hasOwn(pin.files,file),'Unreviewed served file: '+file);
   assert.ok(!u.hash&&(!u.search||type==='document'&&u.search==='?start=guided'),'Unexpected executable or document URL variant');
   const body=await response.body();
   assert.equal(sha(body),pin.files[file],'Stale served bytes: '+file);
   return file;
  })().then(file=>({file}),error=>({error:error.message})));
 });
 return {received,requests,errors};
}
function assertNoActiveTransfer(report,context){
 assert.deepEqual(report.findings.filter(x=>x.kind!=='transfer-listener'),[],context+' active transfer finding');
}
async function exercise(page,monitor,activity,base,target,engine){
 assert.ok(recognizedTarget(target),'No Living Plant behavior check for '+target);
 assert.equal(page.url(),new URL(target,base).href,'Wrong Living Plant document');
 const entryURL=new URL(pin.entry,base).href;
 const guided=target.endsWith('?start=guided');
 await page.locator(guided?'#enterprise-heading':'#title').waitFor({timeout:15000});
 const raw=await monitor.inspect(page);
 assert.ok(raw.instrumented,'Missing guard instrumentation');
 assert.equal(frameworkRegistrations(raw.registrations,entryURL,engine),8);
 assert.deepEqual(raw.findings.filter(x=>x.kind==='transfer-listener').map(x=>x.detail).sort(),types,
  'Unexpected raw transfer findings');
 const behavior=[];
 const check=async(selector,label)=>{
  await page.waitForLoadState('networkidle');
  const before=await snapshot(page), prior=await monitor.inspect(page), n=activity.requests.length;
  const payloads=await dispatch(page,selector);
  assert.ok(payloads.every(x=>x.delivered&&!x.handled),label+' synthetic transfer not delivered or intercepted');
  await sleepFrames(page);
  await page.waitForTimeout(150);
  const after=await monitor.inspect(page);
  assert.deepEqual(await snapshot(page),before,label+' transfer altered semantic or input state');
  assert.deepEqual(after.storage,prior.storage,label+' transfer accessed storage');
  assertNoActiveTransfer(after,label);
  assert.deepEqual(activity.requests.slice(n),[],label+' transfer caused network activity');
  assert.equal(frameworkRegistrations(after.registrations,entryURL,engine),8);
  behavior.push({label,events:payloads});
 };
 const focus=id=>page.waitForFunction(id=>document.activeElement?.id===id,id,{timeout:3000});
 const nav=page.getByRole('navigation',{name:'Aster Works locations'});
 const ready=()=>page.locator('.campus-model[data-map-ready=true] canvas,.campus-fallback').waitFor({state:'visible',timeout:12000});
 const tick=()=>page.locator('.clock-card strong').innerText();
 if(!guided){
   assert.equal(await tick(),'06:00','Full mode must start in Aster Hall at 06:00');
   await handler(page,'Plan').press('Enter');await page.locator('.twin-map-svg').waitFor();
   await check('.twin-map-svg','Full Hall at 06:00');
   for(let i=0;i<7;i++)await handler(page,'+30 min').press('Enter');
   assert.equal(await tick(),'09:30','Full mode must play to the actual decision gate');
   await handler(nav,'Enterprise Map').press('Enter');await focus('enterprise-heading');
 }else await page.locator('#enterprise-heading').waitFor();
 await ready();
 await check('#enterprise-heading','Executive overview');
 for(const [label,id] of [['Lakeside','lakeside-heading'],['Larkspur','larkspur-heading']]){
  await handler(nav,label).press('Enter');await focus(id);
  await handler(page,'Plan').press('Enter');await page.locator('.site-plan-svg').waitFor();
  await check('.site-plan-svg',label+' Plan');
 }
 await handler(nav,'Enterprise Map').press('Enter');await focus('enterprise-heading');await ready();
 const attention=page.getByRole('region',{name:'Leadership attention',exact:true});
 await handler(attention,'Open Aster Hall').press('Enter');await focus('decision-heading');
 await handler(page,'Plan').press('Enter');await page.locator('.twin-map-svg').waitFor();
 await check('.twin-map-svg','Aster Hall Plan and pending decision');
 await handler(page,'Business systems').press('Enter');await check('#business-heading','Aster Hall business systems');
 await handler(page,'Factory & manager desk').press('Enter');
 await page.getByRole('button',{name:/^Move Batch 4/}).press('Enter');await focus('journal-heading');
 assert.equal(await page.locator('#journal-heading').innerText(),guided?'Shift journal':'Compare recovery paths');
 if(!guided)await handler(page,'Journal').press('Enter');
 const journal=page.getByRole('region',{name:'Shift journal',exact:true});
 const approved='You approved Batch 4 for the alternate, after setup and qualification.';
 assert.equal(await journal.getByText(approved,{exact:true}).count(),1);
 await check('#journal-heading','Aster Hall confirmed journal');
 await handler(journal,'Return to executive overview').press('Enter');await focus('enterprise-heading');await ready();
 await attention.getByText('Alternate recovery is underway',{exact:true}).waitFor();
 await check('#enterprise-heading','Executive Watch after approval');
 assert.equal(behavior.length,guided?7:8,'Missing mandatory behavioral checkpoint');
 const report=await monitor.inspect(page);
 const served=await Promise.all(activity.received);
 assert.deepEqual(served.filter(r=>r.error),[],'Served bytes did not match the reviewed bundle');
 assert.ok(served.some(r=>r.file===pin.entry)&&served.some(r=>r.file===simulator+'index.html'),'Missing served provenance');
 assert.deepEqual(activity.requests.filter(r=>r.method!=='GET'||!r.url.startsWith(base)),[],'Unexpected network request');
 assert.deepEqual(activity.errors,[],'Application error during behavior check');
 assert.deepEqual(report.storage,[],'Living Plant accessed storage');
 assert.equal(frameworkRegistrations(report.registrations,entryURL,engine),8);
 assertNoActiveTransfer(report,'Living Plant');
 // Caller retains raw registrations/findings in its route report. An attribution is
 // emitted only after the exact bytes, registration chain and behavior all pass.
 return {raw,report,behavior,attribution:{pin:pin.provenance,registrations:8,mode:guided?'guided':'full',route:target,served:[...new Set(served.map(r=>r.file))].sort()}};
}
function rejectionChecks(raw,url,engine){
 const changed=(i,delta)=>raw.map((row,j)=>i===j?{...row,...delta}:row);
 assert.throws(()=>frameworkRegistrations(changed(0,{stack:'http://127.0.0.1/unrelated.js:9:10'}),url,engine),/Unrecognized/);
 assert.throws(()=>frameworkRegistrations(changed(0,{stack:raw[0].stack.replace(/:\d+:\d+(?=[)\s]|$)/g,':1:1')}),url,engine),/Unrecognized/);
 assert.throws(()=>frameworkRegistrations(changed(0,{capture:!raw[0].capture}),url,engine),/Unrecognized|Duplicate/);
 assert.throws(()=>frameworkRegistrations(changed(0,{type:'copy'}),url,engine),/Unrecognized/);
 assert.throws(()=>frameworkRegistrations([...raw,raw[0]],url,engine),/count/);
 assert.throws(()=>frameworkRegistrations(raw.slice(1),url,engine),/count/);
}
async function positiveControls(browser,base,files,engine){
 const url=new URL(simulator,base).href,entryURL=new URL(pin.entry,base).href;
 const pinned=files[pin.entry], original=pinned.toString('utf8');
 // Test-only: mount a real app handler through the exact bundled React runtime,
 // on the very same root. Preserve the createRoot callsite and everything before it.
 const terminal=/\.createRoot\(document\.getElementById\("root"\)\)\.render\(([\w$]+)\.jsx\([\w$]+,\{\}\)\);(?=export\{)/g;
 const launches=[...original.matchAll(terminal)];
 assert.equal(launches.length,1,'Review React fixture entry after a rebuild');
 const {0:launch,1:jsx}=launches[0];
 const fixture=original.replace(launch,launch.slice(0,launch.indexOf('.render('))+
  '.render('+jsx+'.jsx("main",{id:"react-transfer-fixture",onDrop(ev){ev.currentTarget.dataset.drop=ev.dataTransfer.getData("text/plain");ev.currentTarget.dataset.files=String(ev.dataTransfer.files.length)},onPaste(ev){ev.currentTarget.dataset.paste=ev.clipboardData.getData("text/plain")},children:"Isolated functional transfer fixture"}));');
 assert.notEqual(sha(Buffer.from(fixture)),pin.files[pin.entry]);
 const controls={};
 for(const kind of ['delegated','native','stale']){
  const ctx=await browser.newContext({acceptDownloads:false});
  try{
   const monitor=await attach(ctx),page=await ctx.newPage(), activity=beforeScripts(page,base);
   if(kind==='delegated')await page.route(entryURL,r=>r.fulfill({contentType:'text/javascript',body:fixture}));
   if(kind==='stale')await page.route(entryURL,r=>r.fulfill({contentType:'text/javascript',body:original+'\n/* stale test bytes */\n'}));
   await page.goto(url);
   if(kind==='delegated'){
    await page.locator('#react-transfer-fixture').waitFor();
    const before=await monitor.inspect(page);
    assert.equal(frameworkRegistrations(before.registrations,entryURL,engine),8);
    assert.deepEqual(before.findings.filter(x=>x.kind!=='transfer-listener'),[]);
    assert.ok((await dispatch(page,'#react-transfer-fixture')).every(x=>x.delivered));
    assert.equal(await page.locator('#react-transfer-fixture').getAttribute('data-drop'),'Living Plant synthetic transfer sentinel');
    assert.equal(await page.locator('#react-transfer-fixture').getAttribute('data-paste'),'Living Plant synthetic transfer sentinel');
    assert.equal(await page.locator('#react-transfer-fixture').getAttribute('data-files'),'1');
    const result=await monitor.inspect(page);
    assert.deepEqual(result.registrations,before.registrations,'The positive must not add a native listener');
    assert.equal(frameworkRegistrations(result.registrations,entryURL,engine),8);
    assert.throws(()=>assertNoActiveTransfer(result,kind),/active transfer finding/);
    assert.ok(result.findings.some(f=>f.kind==='drag-drop-api'&&f.detail==='getData'));
    assert.ok(result.findings.some(f=>f.kind==='drag-drop-api'&&f.detail==='files'));
    controls.delegated={realReactHandler:true,noNewRegistration:true,activeApiCaught:true};
   }else if(kind==='native'){
    await page.locator('#title').waitFor();
    const before=await monitor.inspect(page);
    rejectionChecks(before.registrations,entryURL,engine);
    await page.evaluate(()=>{
     const root=document.getElementById('root');
     root.addEventListener('drop',e=>{root.dataset.fixture=e.dataTransfer.getData('text/plain');});
    });
    assert.ok((await dispatch(page,'#title')).every(x=>x.delivered));
    const result=await monitor.inspect(page);
    assert.equal(await page.locator('#root').getAttribute('data-fixture'),'Living Plant synthetic transfer sentinel');
    assert.throws(()=>frameworkRegistrations(result.registrations,entryURL,engine),/count/);
    assert.throws(()=>assertNoActiveTransfer(result,kind),/active transfer finding/);
    assert.ok(result.findings.some(f=>f.kind==='drag-drop-api'&&f.detail==='getData'));
    controls.native={sameRoot:true,unrecognizedRegistrationCaught:true,activeApiCaught:true};
   }else{
    await page.locator('#title').waitFor();
    assert.ok((await Promise.all(activity.received)).some(row=>row.error?.includes('Stale served bytes: '+pin.entry)));
    controls.stale={alteredServedBytesRejected:true};
   }
  }finally{await ctx.close();}
 }
 return controls;
}
module.exports={recognizedTarget,verifyBytes,beforeScripts,exercise,positiveControls};
