'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events'),{randomInt,createHash}=require('node:crypto');
const {monitor}=require('./cf02-browser.cjs'),{exercise}=require('./cf02-memory.test.cjs');
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright'),root=path.resolve(__dirname,'../..'),port=randomInt(9400,9700);
const origin='http://127.0.0.1:'+port,base=origin+'/operations-automation-portfolio/',host=base+'tools/guided-experience/cf02-lifecycle-host.html',moduleURL=base+'tools/guided-experience/cf02-lifecycle-host.mjs',setup=base+'__cf02_lifecycle_setup';
const read=file=>fs.readFileSync(file,'utf8'),digest=x=>createHash('sha256').update(x).digest('hex');
const title='From critical finding to verified disposition',overview='Factory overview',open='Review the ladder corrective-action case',back='Return to the Aster Works hall';
const heading=(page,name)=>page.getByRole('heading',{name,exact:true}).waitFor();
const button=(page,name)=>page.getByRole('button',{name,exact:true});
const snap=page=>page.evaluate(()=>window.cf02Lifecycle.snapshot());
const audit=page=>page.evaluate(()=>window.__cf02Audit.inspect());
const dialog=page=>page.getByRole('dialog');
const wait=page=>page.waitForFunction(()=>!!window.cf02Lifecycle);
const report=async page=>JSON.parse(await page.locator('#case-report').textContent());
async function preview(page,label,role){await page.getByLabel('Acting role').selectOption(role);await button(page,label).click();await dialog(page).waitFor();}
async function confirm(page,revision){await button(page,'Confirm').click();await dialog(page).waitFor({state:'hidden'});if(revision!==undefined)assert.match(await page.locator('#case-status').innerText(),new RegExp('revision '+revision+'\\.'));}
async function checkFocus(page,selector){assert.equal(await page.locator(selector).evaluate(el=>el===document.activeElement),true,selector+' focus');}
(async()=>{
 const oracle=await exercise(),{registry}=await import('./cf02-proof-host.mjs'),L=await import('../../enterprise/ladder/ladder-case.js');
 const F=L.fixture,identity={asset:F.asset,occurrence:F.occurrence},mapped={case:F.corrective,asset:F.asset,replacement:F.replacement};
 const steps=[
 ['inspect',{...identity,identity:'qr',responses:L.guidedResponses,evidence:F.inspectionEvidence}],
 ['disposition',{case:F.corrective,asset:F.asset,decision:'replace',evidence:F.inspectionEvidence}],
 ['stage',{case:F.corrective,replacement:F.replacement,evidence:F.replacementEvidence}],
 ['perform',{...mapped,evidence:'ASTER-LAD-WORK-1'}],
 ['return',{case:F.corrective,work:F.corrective+'-V1',evidence:'ASTER-LAD-RETURN-1'}],
 ['perform',{...mapped,evidence:'ASTER-LAD-WORK-2'}],
 ['verify',{case:F.corrective,work:F.corrective+'-V2',evidence:'ASTER-LAD-VERIFY-2'}]];
 const native=steps.reduce((out,[action,payload],index)=>[...out,L.journal.preview(out.at(-1)?.raw??null,L.journal.command(index,action,L.roles[action],payload))],[]);
 const seeds=Object.fromEntries(registry.map(({id,key})=>[key,id==='ladder'?native.at(-1).raw:id==='stock'?oracle.distinct.stock:id==='ca01'?oracle.monitor.raw:oracle.work.sources[id]]));
 seeds['cf02-unrelated-sentinel']='unchanged';assert.ok(Object.values(seeds).every(x=>typeof x==='string'));
 // Test server routes only two fixture files. Compose from a fixed, checked-in canonical main,
 // not visitor input, remote content, or runtime HTML fetched into the application.
 const canonical=read(path.join(root,'enterprise/ladder/index.html'));
 const match=canonical.match(/<main id="main"[^>]*>([\s\S]*?)<\/main>/);assert.ok(match,'Canonical ladder main');
 let markup=match[1];const link='href="../../enterprise/#sites"',copy='This case has its own browser-session journal.';
 assert.equal(markup.split(link).length,3);assert.equal(markup.split(copy).length,2);
 markup=markup.replaceAll(link,link+' data-factory-route="overview"').replace(copy,'This test case has its own temporary in-memory journal.');
 const shell=read(path.join(__dirname,'cf02-lifecycle-host.html')),marker='<!-- CANONICAL_LADDER_MAIN -->';
 assert.equal(shell.split(marker).length,2);const documentHTML=shell.replace(marker,markup);
 const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','inherit']});
 let browser;
 try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('Preview exited '+code)})]);
  browser=await playwright.chromium.launch();
  const ctx=await browser.newContext({viewport:{width:390,height:900},reducedMotion:'reduce',acceptDownloads:false});
  assert.equal((await ctx.request.get(host)).status(),404);
  const exact=route=>new URL(route.request().url()).pathname===new URL(host).pathname;
  await ctx.route(host+'*',route=>exact(route)?route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:documentHTML}):route.continue());
  await ctx.route(moduleURL,route=>route.fulfill({status:200,contentType:'text/javascript; charset=utf-8',body:read(path.join(__dirname,'cf02-lifecycle-host.mjs'))}));
  await ctx.route(setup,route=>route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:'<!doctype html><title>Isolated setup</title>'}));
  const errors=[],failures=[],transfers=[],requests=[],events=[];
  const measured=async page=>{
   await page.goto(setup);await page.evaluate(values=>{for(const storage of [localStorage,sessionStorage])for(const [key,value] of Object.entries(values))storage.setItem(key,value);},seeds);
   await page.addInitScript(monitor,Object.keys(seeds));
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{const s=m.text();if(s.startsWith('CF02_LIFECYCLE_EVENT '))events.push(JSON.parse(s.slice(21)));if(/Content Security Policy|Refused to/i.test(s))errors.push(s);});
   page.on('request',r=>requests.push({url:r.url(),method:r.method()}));page.on('requestfailed',r=>failures.push(r.url()));
   page.on('download',()=>transfers.push('download'));page.on('filechooser',()=>transfers.push('filechooser'));
  };
  const clean=async page=>{const observation=await audit(page);assert.deepEqual(observation.events,[]);assert.deepEqual(observation.sentinels,{local:seeds,session:seeds});};
  const p=await ctx.newPage();await measured(p);await p.goto(host);await wait(p);await heading(p,overview);assert.deepEqual(await snap(p),oracle.empty);
  await p.getByRole('link',{name:open}).click();await heading(p,title);await checkFocus(p,'h1');
  assert.equal(p.url(),host+'?view=ladder');assert.deepEqual(await p.evaluate(()=>history.state),{factoryRoute:'ladder'});
  await button(p,'Load fictional finding').click();await preview(p,'Preview inspection','Inspector');
  assert.deepEqual(await snap(p),oracle.empty);
  await p.evaluate(()=>window.cf02Lifecycle.remember());await p.goBack();await heading(p,overview);await checkFocus(p,'[data-factory-route="ladder"]');
  assert.equal(await dialog(p).count(),0);assert.deepEqual(await snap(p),oracle.empty);
  await p.goForward();await heading(p,title);await checkFocus(p,'h1');assert.equal(await dialog(p).isVisible(),false);
  assert.match(await p.evaluate(raw=>window.cf02Lifecycle.stale(raw),native[0].raw),/revoked/);assert.deepEqual(await snap(p),oracle.empty);
  await button(p,'Load fictional finding').click();await preview(p,'Preview inspection','Inspector');await p.keyboard.press('Escape');await dialog(p).waitFor({state:'hidden'});assert.deepEqual(await snap(p),oracle.empty);
  await preview(p,'Preview inspection','Inspector');await confirm(p,1);
  const verifiedStep=async(index)=>{assert.equal((await snap(p)).ladder,native[index].raw,'one native command per confirmation');assert.deepEqual(await report(p),L.report(native[index]));};
  await verifiedStep(0);
  // Repeated actual mounts via admitted link and real history. Confirmed commands survive.
  for(let cycle=0;cycle<3;cycle++){await p.getByRole('link',{name:back,exact:true}).click();await heading(p,overview);await checkFocus(p,'[data-factory-route="ladder"]');await p.goBack();await heading(p,title);await verifiedStep(0);}
  await p.getByLabel('Disposition decision').selectOption('replace');await preview(p,'Preview disposition','Safety reviewer');await confirm(p,2);await verifiedStep(1);
  for(const [index,label,role] of [[2,'Preview work scope','Facilities planner'],[3,'Preview work record','Technician'],[4,'Preview return','Independent verifier'],[5,'Preview work record','Technician'],[6,'Preview verification','Independent verifier']]){
   await preview(p,label,role);await confirm(p,index+1);await verifiedStep(index);
  }
  assert.deepEqual((await report(p)).work.map(x=>x.status),['Returned','Verified']);
  assert.deepEqual([(await report(p)).measures.criticalResponses,(await report(p)).measures.verifiedCases,(await report(p)).measures.financialAmount],[2,1,null]);
  await p.evaluate(raw=>window.cf02Lifecycle.seed('stock',raw),oracle.distinct.stock);const final=await snap(p);
  const tab=await ctx.newPage();await measured(tab);await tab.goto(host+'?view=ladder');await wait(tab);await heading(tab,title);assert.deepEqual(await snap(tab),oracle.empty);
  await button(tab,'Load fictional finding').click();await preview(tab,'Preview inspection','Inspector');await confirm(tab,1);assert.equal((await snap(tab)).ladder,native[0].raw);
  assert.deepEqual(await snap(p),final);
  await button(p,'Reset this case').click();await button(p,'Cancel').click();assert.deepEqual(await snap(p),final);
  await button(p,'Reset this case').click();await p.evaluate(()=>window.cf02Lifecycle.remember());
  // Out-of-band native fixture update after preview makes the exact reset precondition stale.
  await p.evaluate(raw=>window.cf02Lifecycle.seed('ladder',raw),native[0].raw);await button(p,'Confirm').click();
  assert.match(await p.locator('#review-error').innerText(),/Stale memory source/);assert.equal((await snap(p)).ladder,native[0].raw);
  await button(p,'Cancel').click();await p.getByRole('link',{name:back,exact:true}).click();await p.getByRole('link',{name:open}).click();await heading(p,title);
  await button(p,'Reset this case').click();await p.evaluate(()=>window.cf02Lifecycle.remember());await confirm(p);
  await checkFocus(p,'#reset-case');assert.equal((await snap(p)).ladder,null);assert.equal((await snap(p)).stock,oracle.distinct.stock);
  assert.match(await p.evaluate(raw=>window.cf02Lifecycle.stale(raw),native[0].raw),/revoked/);assert.equal((await snap(p)).ladder,null);
  assert.equal((await snap(tab)).ladder,native[0].raw);
  await clean(p);await clean(tab);await p.reload();await wait(p);await heading(p,title);assert.deepEqual(await snap(p),oracle.empty);await clean(p);
  // Real cross-document back. Browser decides BFCache eligibility; record real flags.
  await button(p,'Load fictional finding').click();await preview(p,'Preview inspection','Inspector');await confirm(p,1);await clean(p);
  await p.goto(setup);await p.goBack();await wait(p);await heading(p,title);assert.deepEqual(await snap(p),oracle.empty);await clean(p);
  // Separate synthetic lifecycle event branch tests disposal/reconstruction, not actual BFCache.
  await button(p,'Load fictional finding').click();await preview(p,'Preview inspection','Inspector');await confirm(p,1);
  await p.evaluate(()=>{window.cf02Lifecycle.remember();window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));});
  assert.match(await p.evaluate(raw=>window.cf02Lifecycle.stale(raw),native[0].raw),/disposed/);
  await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await heading(p,title);assert.deepEqual(await snap(p),oracle.empty);assert.match(await p.evaluate(raw=>window.cf02Lifecycle.stale(raw),native[0].raw),/disposed/);await clean(p);await clean(tab);
  assert.ok(events.some(e=>e.type==='popstate'&&e.trusted),'Real popstate observed');
  assert.ok(events.some(e=>e.type==='pagehide'&&!e.trusted&&e.persisted)&&events.some(e=>e.type==='pageshow'&&!e.trusted&&e.persisted),'Synthetic branch recorded separately');
  assert.equal(p.frames().length,1);assert.equal(tab.frames().length,1);
  assert.ok(requests.every(x=>new URL(x.url).origin===origin&&x.method==='GET'),JSON.stringify(requests));assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);assert.deepEqual(transfers,[]);
  // Native no-script entry remains navigable. The unchanged E3a suite covers direct persisted behavior.
  const nojs=await browser.newContext({javaScriptEnabled:false});const direct=await nojs.newPage();await direct.goto(base+'enterprise/ladder/');
  assert.equal(await direct.locator('#ladder-startup').isVisible(),true);assert.equal(await direct.getByRole('link',{name:back,exact:true}).getAttribute('href'),'../../enterprise/#sites');await nojs.close();
  const result={engine:browser.version(),sourceMarkupDigest:digest(match[1]),nativeTraceDigest:digest(JSON.stringify(native)),confirmedCommands:7,repeatMountCycles:3,sameDocumentHistory:true,staleCallbackRefused:true,cancelledConfirmation:true,exactResetPrecondition:true,scopedReset:true,twoTabs:true,reloadClean:true,crossDocumentBackClean:true,realLifecycle:events.filter(x=>x.trusted),syntheticLifecycle:events.filter(x=>!x.trusted),actualBFCacheRestore:events.some(x=>x.trusted&&x.type==='pageshow'&&x.persisted),noScriptDirect:true,legacyValuesPreserved:14,measuredStorageEvents:0,errors,failures,transfers,requests:requests.length};
  console.log('CF02_LIFECYCLE_PASS '+JSON.stringify(result));if(process.env.CF02_PROOF_OUTPUT){fs.mkdirSync(process.env.CF02_PROOF_OUTPUT,{recursive:true});fs.writeFileSync(path.join(process.env.CF02_PROOF_OUTPUT,'lifecycle-proof.json'),JSON.stringify(result,null,2));fs.writeFileSync(path.join(process.env.CF02_PROOF_OUTPUT,'ladder-native-trace.json'),JSON.stringify(native,null,2));}
  await ctx.close();
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
