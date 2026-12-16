'use strict';
// QA-only evidence producer: separate exact frozen checkout, actual public mounts,
// real native actions, no journal seeding or test-only application adapter.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn,execFileSync}=require('node:child_process'),{once}=require('node:events'),{createHash}=require('node:crypto'),{pathToFileURL}=require('node:url');
const root=fs.realpathSync(process.env.FROZEN_ROOT),out=path.resolve(process.env.CAPTURE_OUTPUT),source='68140122c2f7c5f59c5d32c8191efbe35f955f1f',tree='4c17fc8be4148621d18c6c5d74f50bb02cff1387';
const git=(...args)=>execFileSync('git',['-c','safe.directory='+root,...args],{cwd:root,encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),source);assert.equal(git('rev-parse','HEAD^{tree}'),tree);assert.equal(git('status','--porcelain'),'');
fs.mkdirSync(out,{recursive:true});
const {chromium}=require(process.env.PLAYWRIGHT_MODULE);
const J=require(path.join(root,'tools/bi-prototype/preview/journey-rules.js')),C=require(path.join(root,'tools/bi-prototype/preview/inbox-context.js')),Inbox=require(path.join(root,'tools/bi-prototype/preview/inbox-rules.js')),Trail=require(path.join(root,'tools/bi-prototype/preview/invoice-trail-rules.js')),R=require(path.join(root,'tools/bi-prototype/preview/report-model.js'));
const port='4788',origin='http://127.0.0.1:'+port,base=origin+'/operations-automation-portfolio/';
const hash=b=>createHash('sha256').update(b).digest('hex');
const report={source,tree,qa:process.env.GITHUB_SHA,run:process.env.GITHUB_RUN_ID,engine:'chromium',base,rows:[],issues:[],limitations:['Chromium CI, CSS viewports; not physical-device, native AT, human acceptance, field performance, or trusted BFCache restoration.','Bounding-box and overflow heuristics are review aids, not independent visual acceptance.','Full-document and focus-viewport PNGs are actual public simulation states; no journals are injected.','Identity assessment limited to public fictional scenario and changed presentation; no private comparison data.']};
let browser,server;
(async()=>{
try{
 const {factoryRoutes}=await import(pathToFileURL(path.join(root,'scripts/factory-routes.js')).href);
 server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:port,BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','inherit']});
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('Preview exited '+code);})]);
 browser=await chromium.launch({args:['--no-sandbox']});report.browser=browser.version();
 for(const width of [390,1440]){
  const height=900,ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,colorScheme:'light',reducedMotion:'reduce',acceptDownloads:false});
  const page=await ctx.newPage(),issues=[],documents=[];
  await page.exposeFunction('recordCaptureCSP',value=>issues.push({kind:'csp',...value}));
  await page.addInitScript(()=>{window.__captureIdentity=Math.random();document.addEventListener('securitypolicyviolation',e=>window.recordCaptureCSP({directive:e.violatedDirective,blocked:e.blockedURI,phase:window.__capturePhase||'runtime'}));});
  page.on('pageerror',e=>issues.push({kind:'pageerror',message:e.message}));
  page.on('requestfailed',r=>issues.push({kind:'requestfailed',url:r.url(),reason:r.failure()?.errorText}));
  page.on('response',r=>{if(r.status()>=400)issues.push({kind:'http',url:r.url(),status:r.status()});if(r.request().resourceType()==='document')documents.push(r.url());});
  for(const event of ['download','filechooser','websocket'])page.on(event,()=>issues.push({kind:event}));
  const $=s=>page.locator(s);
  const ready=async id=>{const result=await page.waitForFunction(id=>{const status=document.querySelector('.factory-session-notice [role=status]')?.textContent;return status?.startsWith('Navigation unavailable:')?status:history.state?.factoryRoute===id&&status?.startsWith('Temporary fictional simulation')?status:false;},id);assert.match(await result.jsonValue(),/^Temporary fictional simulation/);assert.deepEqual(await page.evaluate(()=>history.state),{factoryRoute:id});assert.equal(new URL(page.url()).search,'');};
  await page.goto(base+'enterprise/');await ready('overview');const identity=await page.evaluate(()=>window.__captureIdentity);
  const clean=async()=>{assert.equal(await page.evaluate(()=>window.__captureIdentity),identity);assert.equal(documents.length,1);assert.deepEqual(issues,[]);};
  const overview=async()=>{if(await page.evaluate(()=>history.state.factoryRoute)!=='overview'){await $('.factory-session-notice a').first().click();await ready('overview');}await clean();};
  const go=async(id,query='')=>{
   await overview();const url=base+factoryRoutes[id].path,links=$('main a').filter({visible:true});
   const index=await links.evaluateAll((els,{url,query})=>els.findIndex(a=>query?a.href===url+query:a.href===url||a.href.startsWith(url+'#')||a.href.startsWith(url+'?')),{url,query});
   assert.ok(index>=0,'No native overview link to '+id+query);await links.nth(index).click();await ready(id);await clean();
  };
  const theme=async value=>{if(await $('html').getAttribute('data-theme')!==value)await $('[data-theme-toggle]').click();assert.equal(await $('html').getAttribute('data-theme'),value);};
  const settle=()=>page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.complete&&i.naturalWidth).map(i=>i.decode().catch(()=>{})));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  async function capture(name,focus,expectedTheme,state){
   await theme(expectedTheme);await settle();
   // Keyboard modality and a real visible focus target, not a synthetic CSS outline.
   await page.keyboard.press('Tab');await focus.focus();await focus.scrollIntoViewIfNeeded();await settle();
   assert.equal(await focus.evaluate(e=>e===document.activeElement),true);
   const notice=$('.factory-session-notice');assert.match(await notice.innerText(),/Temporary fictional simulation.*Reload, exit or a new tab starts fresh/s);
   const geometry=await page.evaluate(()=>{
    const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};};
    const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&!e.closest('[hidden]');};
    const active=document.activeElement,fr=rect(active),style=getComputedStyle(active),x=fr.x+fr.w/2,y=fr.y+fr.h/2,hit=document.elementFromPoint(x,y);
    const controls=[...document.querySelectorAll('main button,main input:not([type=hidden]),main select,main summary,main a[href],.factory-session-notice a')].filter(visible).map(e=>({e,r:rect(e),label:(e.innerText||e.getAttribute('aria-label')||e.id||e.tagName).trim().slice(0,85)}));
    const overlap=[];for(let i=0;i<controls.length;i++)for(let j=i+1;j<controls.length;j++){const a=controls[i],b=controls[j];if(a.e.contains(b.e)||b.e.contains(a.e))continue;const w=Math.min(a.r.x+a.r.w,b.r.x+b.r.w)-Math.max(a.r.x,b.r.x),h=Math.min(a.r.y+a.r.h,b.r.y+b.r.h)-Math.max(a.r.y,b.r.y);if(w>3&&h>3&&w*h>Math.min(a.r.w*a.r.h,b.r.w*b.r.h)*.35)overlap.push({a:a.label,b:b.label,w,h});}
    const staleLines=document.body.innerText.split('\n').filter(line=>/browser storage|sessionStorage|localStorage|save\/restore|reload saved|download|upload|import file|export file|saved journal|saved revision|this tab|this page loses/i.test(line)).map(line=>line.slice(0,260)).slice(0,30);
    return {width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,theme:document.documentElement.dataset.theme,heading:document.querySelector('main h1')?.innerText,notice:document.querySelector('.factory-session-notice [role=status]')?.innerText,focus:{id:active.id||null,tag:active.tagName,text:(active.innerText||active.getAttribute('aria-label')||'').slice(0,100),rect:fr,visible:visible(active),focusVisible:active.matches(':focus-visible'),outline:style.outlineStyle,outlineWidth:style.outlineWidth,outlineColor:style.outlineColor,boxShadow:style.boxShadow,centerHit:!!hit&&(hit===active||active.contains(hit))},overlap:overlap.slice(0,20),overlapTotal:overlap.length,staleLines};
   });
   assert.equal(geometry.width,width);assert.equal(geometry.theme,expectedTheme);assert.ok(geometry.focus.visible);
   const warnings=[];if(geometry.scrollWidth>width+1)warnings.push('document horizontal overflow');if(!geometry.focus.focusVisible)warnings.push('focus-visible pseudo-class absent');if(!geometry.focus.centerHit)warnings.push('focused element center may be occluded or outside viewport');if(geometry.overlapTotal)warnings.push('potential actionable overlap; inspect image');
   const files=[];
   for(const fullPage of [false,true]){
    const filename=width+'-'+expectedTheme+'-'+name+(fullPage?'-full':'-focus')+'.png',file=path.join(out,filename);
    await page.evaluate(()=>window.__capturePhase='screenshot');await page.screenshot({path:file,fullPage,animations:'disabled',caret:'hide'});await page.evaluate(()=>window.__capturePhase='runtime');const bytes=fs.readFileSync(file);files.push({file:filename,bytes:bytes.length,sha256:hash(bytes),kind:fullPage?'full-document':'focused-viewport'});
   }
   await clean();report.rows.push({name,url:page.url(),width,height,theme:expectedTheme,state,geometry,warnings,files});fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(report,null,2)+'\n');
   console.log('CF02_GATE_CAPTURE '+JSON.stringify({name,width,theme:expectedTheme,state,warnings,files,focus:geometry.focus,staleLines:geometry.staleLines}));
  }
  await capture('overview',$('main a[href$="/enterprise/executive/"]').first(),'light',{route:'overview',source:'fictional enterprise orientation',records:'none'});
  await go('machine');const asset=$('#machine-assets button').first();await asset.press('Enter');await $('#state-segments button').first().waitFor({state:'visible'});
  await capture('machine',asset,'dark',{route:'machine',asset:await asset.innerText(),selection:await $('#asset-context').innerText(),source:'fixed fictional observation window'});
  await go('management','?review=1#management-review-guide');const guide=$('#management-review-guide');assert.equal(await guide.getAttribute('open'),'');assert.match(await $('#management-review-scope').innerText(),/guided snapshot SYN-MANAGEMENT-1/);
  await capture('management',guide.locator('summary'),'light',{route:'management',guideOpen:true,source:await $('#management-review-scope').innerText()});
  await go('purchasing');let state=J.create();
  const confirm=async selector=>{page.once('dialog',d=>d.accept());await $(selector).click();};
  async function act(type,payload,id,selector){
   await page.selectOption('#journey-role',J.roles[type]);const next=J.dispatch(state,{id,type,actor:J.roles[type],payload,expectedRevision:state.revision});
   await confirm(selector);state=next;assert.match(await $('#journal-revision').innerText(),new RegExp('Journal revision '+state.revision+'\\b'));assert.equal(await $('#journey-audit li').count(),state.audit.length);
  }
  const requestId='GATE-REPAIR',itemId='ITEM-PUMP',purposeId='WORK-REPAIR',quantity=2;
  await $('#journey-request-id').fill(requestId);await page.selectOption('#journey-item',itemId);await page.selectOption('#journey-purpose',purposeId);await $('#journey-quantity').fill(String(quantity));
  await act('stage',{requestId,itemId,purposeId,quantity},'stage:'+requestId,'#journey-stage');
  await page.selectOption('#journey-request-select',requestId);const reason='Fictional capture authorization';await $('#approval-reason').fill(reason);await act('approve',{requestId,reason},'approve:'+requestId,'#journey-approve');
  const poLineId=state.erp.lines[0].id,receiptReference='GATE-ACCEPT';await page.selectOption('#journey-po-select',poLineId);await $('#acceptance-reference').fill(receiptReference);await $('#acceptance-quantity').fill('2');await act('receive',{poLineId,receiptReference,quantity},'receive:'+poLineId+':'+receiptReference,'#journey-receive');
  async function stageInvoice(){
   const raw=J.serialize(state),sample=C.example(await C.capture(raw),poLineId)[0],expected=await Inbox.stage(await Inbox.prepareCurrent([sample],raw),raw,'AP');
   await $('main a[href$="document-inbox.html#context-heading"]').click();await ready('inbox');await $('#inbox-capture').click();await $('#inbox-captured').waitFor({state:'visible'});await page.selectOption('#inbox-context-po',poLineId);await $('#inbox-context-example').click();await page.waitForFunction(()=>!document.getElementById('inbox-results').hidden&&document.getElementById('inbox-results').getAttribute('aria-busy')==='false');await page.selectOption('#inbox-stage-role','AP');await confirm('#inbox-stage-button');
   const link=$('#inbox-invoice-handoffs a').first();await link.waitFor({state:'visible'});const id=new URL(await link.getAttribute('href'),page.url()).searchParams.get('invoice');assert.equal(id,expected.documentIds[0]);state=J.restore(expected.checkpoint);
   await link.click();await ready('purchasing');await $('#invoice-trail-content').waitFor({state:'visible'});assert.equal(await $('#journey-document-select').inputValue(),id);assert.match(await $('#invoice-trail-source').innerText(),new RegExp(expected.receipts[0].sourceSha256));return id;
  }
  const first=await stageInvoice();for(const type of ['post','authorize','pay']){await act(type,{documentId:first},type+':'+first,'#journey-'+type);}
  const target=await stageInvoice();assert.notEqual(target,first);await act('post',{documentId:target},'post:'+target,'#journey-post');
  await page.waitForFunction(()=>!document.getElementById('invoice-trail-content').hidden&&document.getElementById('invoice-trail-status').textContent.includes(' · Posted ·'));
  const trail=await Trail.build(J.serialize(state),target),totals=R.compile(state).totals||R.select(R.compile(state),{costCenter:'all',account:'all',project:'all'}).totals;
  assert.equal(trail.financial.postedNetCents,125000);assert.equal(trail.financial.unpaidNetCents,125000);assert.equal(trail.financial.paidNetCents,0);assert.equal(totals.paid,125000);assert.equal(totals.invoiced,250000);
  assert.match(await $('#invoice-trail-financial').innerText(),/full current journal/);
  await capture('invoice-trail',$('#invoice-trail-financial a'),'dark',{route:'purchasing',source:'current temporary purchasing',selected:target,sourceFingerprint:trail.receipt.sourceSha256,revision:state.revision,invoiceFinancial:trail.financial,journalTotals:totals});
  await go('executive');await $('#exec-app').waitFor({state:'visible'});await $('#capture').click();await page.waitForFunction(()=>document.getElementById('mode-label').textContent==='Captured session evidence'&&!document.getElementById('exec-app').hasAttribute('aria-busy'));
  assert.match(await $('#coverage').innerText(),/^1 \/ 6/);
  await $('#evidence-pack > summary').click();await page.waitForFunction(()=>document.getElementById('evidence-pack-json').textContent.trim().length>0);
  const pack=JSON.parse(await $('#evidence-pack-json').textContent());assert.equal(pack.lakeside.finance.totals.paid,125000);assert.equal(pack.lakeside.finance.totals.invoiced,250000);assert.equal(pack.sources.filter(s=>s.status==='available').length,1);
  await $('#evidence-pack > summary').click();await page.getByText('Source coverage and provenance',{exact:true}).click();await page.getByText('Financial control · Lakeside',{exact:true}).click();
  await capture('executive',$('#capture'),'light',{route:'executive',source:await $('#mode-label').innerText(),coverage:await $('#coverage').innerText(),totals:pack.lakeside.finance.totals,fingerprint:pack.evidenceFingerprint.value,selectedInvoice:target});
  await clean();report.issues.push(...issues);await ctx.close();
 }
 assert.equal(report.rows.length,10);assert.equal(report.rows.flatMap(r=>r.files).length,20);assert.equal(git('status','--porcelain'),'');report.completed=true;
}catch(e){report.failure=e.stack;process.exitCode=1;console.error(e);}
finally{fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(report,null,2)+'\n');console.log('CF02_GATE_MANIFEST '+JSON.stringify({source,tree,completed:!!report.completed,browser:report.browser,rows:report.rows.length,files:report.rows.flatMap(r=>r.files).length,warnings:report.rows.flatMap(r=>r.warnings.map(w=>({name:r.name,width:r.width,warning:w}))),issues:report.issues,failure:report.failure,manifestSha256:hash(fs.readFileSync(path.join(out,'manifest.json')))}));if(browser)await browser.close();if(server)server.kill();}
})();
