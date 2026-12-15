'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events'),{createHash}=require('node:crypto');
const root=process.cwd(),out=process.env.CF01_EVIDENCE_OUTPUT,port=4792,mount='/operations-automation-portfolio',base='http://127.0.0.1:'+port+mount+'/',playwright=require(process.env.PLAYWRIGHT_MODULE);
const from=n=>require(path.join(root,'tools/bi-prototype/preview',n)),J=from('journey-rules.js'),S=from('inbox-samples.js'),C=from('inbox-context.js'),Inbox=from('inbox-rules.js');
const {attach}=require(path.join(root,'tools/guided-experience/cf01-transfer-guard.cjs'));
const report={source:'a66258f2248375021ebc3ad74c9392580bada6f7',engine:null,states:[],faults:[],boundary:'Public fictional fixtures. Hosted software renderer; no physical-device, human or assistive-technology acceptance.'};
const sha=b=>createHash('sha256').update(b).digest('hex');
async function stable(p){await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});}
async function capture(p,monitor,errors,name,target,width){
 const el=p.locator(target).first();await el.waitFor({state:'visible'});await p.keyboard.press('Tab');await el.focus();await el.scrollIntoViewIfNeeded();await stable(p);
 const check=await el.evaluate(e=>{const b=e.getBoundingClientRect();return {focused:e===document.activeElement,scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth,rect:{x:b.x,y:b.y,width:b.width,height:b.height},visible:!!e.getClientRects().length,withinHorizontal:b.left>=-1&&b.right<=innerWidth+1}});
 assert.equal(check.focused,true);assert.equal(check.visible,true);assert.equal(check.withinHorizontal,true);assert.ok(check.scrollWidth<=check.viewport+1);
 const findings=await monitor.inspect(p);assert.deepEqual(findings.findings,[]);assert.deepEqual(errors,[]);
 const file=name+'-'+width+'.png';const data=await p.screenshot({path:path.join(out,file),animations:'disabled'});report.states.push({name,route:new URL(p.url()).pathname+new URL(p.url()).hash,width,height:844,focus:target,check,sha256:sha(data),file,storage:findings.storage});
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const baseline=J.serialize(S.journal()),context=await C.capture(baseline),sample=C.example(context,S.journal().erp.lines[0].id)[0],held={...sample,id:'HELD',order:1,content:sample.content.replace(/^Invoice: .*$/m,'Invoice: MANAGEMENT-HELD').replace('Net-Total: 1250.00','Net-Total: 1300.00')};
 let state=J.restore((await Inbox.stage(await Inbox.prepareCurrent([sample,held],baseline),baseline,'AP')).checkpoint);
 const paid=state.documents.find(d=>d.status==='Ready').id;for(const type of ['post','authorize','pay'])state=J.dispatch(state,{id:'PAID-'+type,type,actor:J.roles[type],payload:{documentId:paid}});
 const raw=J.serialize(state),key='portfolio-phase2-connected-v1';
 const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});let browser;
 try{
 await once(server.stdout,'data');browser=await playwright.chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});report.engine=browser.version();
 for(const width of [390,1440])for(const kind of ['purchasing','batch','management','workplace']){
  const ctx=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:1,colorScheme:'light',reducedMotion:'reduce',hasTouch:width===390,acceptDownloads:false});
  if(['purchasing','management'].includes(kind))await ctx.addInitScript(({key,raw})=>{if(sessionStorage.getItem(key)===null)sessionStorage.setItem(key,raw)},{key,raw});
  const monitor=await attach(ctx),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)});
  try{
   if(kind==='purchasing'){
    await p.goto(base+'business-intelligence/connected-journey.html?invoice='+encodeURIComponent(paid)+'#invoice-trail');
    await p.waitForFunction(()=>!document.getElementById('invoice-trail-content').hidden&&document.getElementById('invoice-trail-status').textContent.includes('Paid'));
    assert.equal(await p.locator('#journey-document-select').inputValue(),paid);assert.match(await p.locator('#invoice-trail-financial').innerText(),/1,250.00/);
    await capture(p,monitor,errors,'purchasing-paid','#invoice-trail-refresh',width);
    assert.equal(await p.evaluate(key=>sessionStorage.getItem(key),key),raw);
   }else if(kind==='batch'){
    await p.goto(base+'business-intelligence/invoice-batch.html');assert.match(await p.locator('#batch-counts').innerText(),/8 documents.*9 lines/);
    await p.getByText('Inspect the built-in structured invoice rows',{exact:true}).click();assert.equal(await p.locator('#batch-csv').getAttribute('readonly'),'');
    await capture(p,monitor,errors,'batch-preview','#preview-batch',width);
    await p.locator('#batch-documents button').first().click();await p.locator('#batch-document-detail h3').waitFor();await capture(p,monitor,errors,'batch-line-evidence','#batch-documents button',width);await p.locator('#batch-document-detail h3').scrollIntoViewIfNeeded();await stable(p);const detailFile='batch-document-detail-'+width+'.png';const detail=await p.screenshot({path:path.join(out,detailFile),animations:'disabled'});report.states.push({name:'batch-document-detail',width,height:844,file:detailFile,sha256:sha(detail),route:new URL(p.url()).pathname,focus:'retained invoice selection'});
    assert.equal(await p.evaluate(key=>sessionStorage.getItem(key),key),null);
   }else if(kind==='management'){
    await p.goto(base+'business-intelligence/management-overview.html?source=current');await p.waitForFunction(()=>!document.getElementById('management-source-invoice-content').hidden);
    assert.equal(await p.locator('#management-source-invoice-rows tr').count(),2);await p.locator('#management-source-invoice-filter').selectOption('Paid');assert.match(await p.locator('#management-source-invoice-rows').innerText(),new RegExp(paid));
    await capture(p,monitor,errors,'management-paid','#management-source-invoice-filter',width);
    assert.equal(await p.evaluate(key=>sessionStorage.getItem(key),key),raw);
   }else{
    await p.goto(base+'work/workplace-planning/studio.html#workspace');await p.locator('#studio-results').waitFor();await p.locator('#spatial-stage').scrollIntoViewIfNeeded();
    await p.waitForFunction(()=>Number(document.querySelector('#spatial-canvas canvas')?.dataset.frames)>0||document.querySelector('#scene-status').textContent.startsWith('3D is unavailable'));
    const canvas=p.locator('#spatial-canvas canvas');assert.equal(await canvas.count(),1,'Hosted GPU required to capture default 3D');
    assert.equal(await p.locator('#view-3d').getAttribute('aria-pressed'),'true');await capture(p,monitor,errors,'workplace-default-3d','#view-3d',width);const gl=await canvas.evaluate(n=>{const g=n.getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)});report.states.at(-1).renderer=gl;
    await p.locator('#view-plan').click();assert.equal(await canvas.count(),0);assert.equal(await p.locator('#view-plan').getAttribute('aria-pressed'),'true');assert.ok(await p.locator('#floor-plan').isVisible());await capture(p,monitor,errors,'workplace-plan','#view-plan',width);
   }
  }catch(e){report.faults.push({kind,width,error:String(e.stack||e).slice(0,1200),errors});}finally{await ctx.close()}
 }
 }catch(e){report.faults.push({error:String(e.stack||e).slice(0,1200)})}finally{await browser?.close();server.kill();fs.writeFileSync(path.join(out,'render-manifest.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({engine:report.engine,states:report.states.map(s=>({name:s.name,width:s.width,sha256:s.sha256})),faults:report.faults}));if(report.faults.length)process.exitCode=1;}
})().catch(e=>{console.error(e);process.exitCode=1});
