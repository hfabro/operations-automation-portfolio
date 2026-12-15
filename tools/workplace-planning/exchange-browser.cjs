const assert=require('node:assert/strict');
const {join}=require('node:path');
const {activate}=require('./editor-browser.cjs');
const id=(p,k)=>p.locator('#'+k),layout=p=>id(p,'layout'),drafts=p=>layout(p).locator('optgroup[label="Unsaved session drafts"] option');
const geometry=p=>p.locator('#floor-plan [data-object]').evaluateAll(nodes=>nodes.map(n=>({id:n.dataset.object,catalog:n.dataset.catalog,x:n.dataset.x,y:n.dataset.y,rotation:n.dataset.rotation})).sort((a,b)=>a.id.localeCompare(b.id)));
const deskCount=p=>p.locator('#floor-plan [data-desk]').count();
const noTransfers=async p=>assert.equal(await p.locator('input[type=file],a[download],#import-layout,#export-layout,#copy-assistant-instructions').count(),0);
async function example(p){
  const button=id(p,'example-layout');
  if(!(await button.isVisible()))await p.getByText('Try six additional shared desks',{exact:true}).click();
  await button.click();
}
async function journey(p,audit,output){
  const url=p.url(),requests=[],transfers=[];p.on('request',r=>requests.push(r.url()));for(const event of ['download','filechooser'])p.on(event,()=>transfers.push(event));
  await layout(p).selectOption('reconfigure');
  const baseline=await geometry(p);assert.equal(await deskCount(p),136);
  await id(p,'duplicate-layout').click();assert.match(await layout(p).inputValue(),/^draft-/);assert.deepEqual(await geometry(p),baseline);
  p.once('dialog',d=>d.dismiss());await id(p,'discard-layout').click();assert.equal(await drafts(p).count(),1);
  p.once('dialog',d=>d.accept());await id(p,'discard-layout').click();assert.equal(await drafts(p).count(),0);
  await id(p,'growth').fill('10');
  await example(p);const first=await layout(p).inputValue();assert.match(first,/^draft-/);assert.equal(await id(p,'growth').inputValue(),'10');assert.equal(await deskCount(p),142);
  const original=await geometry(p),additions=original.filter(x=>!baseline.some(b=>b.id===x.id));
  const {referenceDesks}=await import('../../work/workplace-planning/spatial.js');
  const order=a=>a.map(x=>[Number(x.x),Number(x.y)]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  assert.deepEqual(order(additions),order(referenceDesks));assert.equal(additions.length,6);
  await id(p,'growth').fill('0');assert.match(await id(p,'draft-metrics').innerText(),/136 → 142[\s\S]*84 → 90[\s\S]*5 → 0/);
  assert.match(await id(p,'gate-table').innerText(),/Draft load unverified/);assert.match(await id(p,'cash-flow').textContent(),/Draft cost is unresolved/);assert.match(await id(p,'observed-summary').innerText(),/275 occupied of 360 available/);
  assert.match(await id(p,'brief-preview').textContent(),/DECISION FOR BUILT-IN OPTIONS/);assert.match(await id(p,'recommendation').innerText(),/Investigate: Consolidate/);
  await id(p,'undo-layout').click();assert.deepEqual(await geometry(p),baseline);await id(p,'redo-layout').click();assert.deepEqual(await geometry(p),original);
  await id(p,'desk-object').selectOption(additions.find(x=>Number(x.x)===36.15).id);const webgl=await activate(p,process.env.REQUIRE_WORKPLACE_GPU==='1');if(webgl){await p.waitForFunction(()=>document.querySelector('#spatial-canvas canvas')?.dataset.deskCenter==='16.15,-8');assert.equal(await p.locator('#spatial-canvas canvas').getAttribute('data-desk-x-axis'),'1,0');await id(p,'view-plan').click();}
  await id(p,'add-desk').click();await id(p,'desk-x').fill('29400');await id(p,'desk-y').fill('8500');await id(p,'apply-desk').press('Enter');assert.equal(await deskCount(p),143);
  const revised=await geometry(p);await example(p);assert.notEqual(await layout(p).inputValue(),first);assert.equal(await deskCount(p),142);await layout(p).selectOption(first);assert.deepEqual(await geometry(p),revised);
  await layout(p).selectOption('reconfigure');assert.deepEqual(await geometry(p),baseline);await layout(p).selectOption(first);
  if(output){await id(p,'draft-comparison').scrollIntoViewIfNeeded();await p.screenshot({path:join(output,'built-in-alternative-desktop.jpg'),quality:85});}
  await noTransfers(p);await audit(p);await p.goto(url);await id(p,'studio-app').waitFor();assert.equal(await drafts(p).count(),0);assert.deepEqual(await p.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]),[[],[]]);
  for(let i=0;i<12;i++)await id(p,'duplicate-layout').click();assert.equal(await drafts(p).count(),12);assert.equal(await id(p,'example-layout').isDisabled(),true);assert.equal(await id(p,'duplicate-layout').isDisabled(),true);await noTransfers(p);assert.deepEqual(transfers,[]);
  console.log(JSON.stringify({builtInWorkstations:142,editedWorkstations:143,independentDrafts:12,webgl:!!webgl,transfers:0}));
}
async function mobile(p,audit,output){
  const transfers=[];for(const event of ['download','filechooser'])p.on(event,()=>transfers.push(event));
  await id(p,'jump-exchange').tap();assert.equal(new URL(p.url()).hash,'#layout-exchange');assert.equal(await id(p,'layout-exchange').getAttribute('open'),'');
  await example(p);assert.equal(await deskCount(p),142);assert.match(await id(p,'draft-metrics').innerText(),/136 → 142/);
  await noTransfers(p);await audit(p);if(output)await p.screenshot({path:join(output,'built-in-alternative-mobile.jpg'),quality:85});
  await p.setViewportSize({width:320,height:800});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320);await noTransfers(p);assert.deepEqual(transfers,[]);await p.setViewportSize({width:390,height:900});
}
module.exports={journey,mobile};
