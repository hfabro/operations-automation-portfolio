'use strict';
// Focused CF02-ZERO appearance proof on actual public pages, not a substitute for the full route audit.
const assert=require('node:assert/strict'),{spawn,execFileSync}=require('node:child_process'),{once}=require('node:events'),path=require('node:path'),{randomInt}=require('node:crypto');
const {installZeroAudit}=require('./cf02-zero-audit.cjs');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright'),engine=process.env.BROWSER_ENGINE||'chromium';
const root=path.resolve(__dirname,'../..'),port=randomInt(8700,9000),mount='/operations-automation-portfolio',origin='http://127.0.0.1:'+port,base=origin+mount+'/',setup=base+'__cf02_theme_setup';
const demos=execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(p=>/^demos\/[^/]+\/index\.html$/.test(p));
const routes=['index.html','enterprise/index.html',...demos];
const opposite=theme=>theme==='light'?'dark':'light';
(async()=>{
 assert.equal(demos.length,15,'Every tracked demo entry is required');
 assert.ok(['chromium','firefox','webkit'].includes(engine));
 const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
 let browser;
 try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('Preview exited '+code)})]);
  browser=await pw[engine].launch(engine==='chromium'?{args:['--no-sandbox']}:{});
  const rows=[];
  for(const scheme of ['light','dark'])for(const denied of [false,true]){
   const context=await browser.newContext({colorScheme:scheme,reducedMotion:'reduce',viewport:{width:1440,height:900},acceptDownloads:false});
   await context.route(setup,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Theme test setup only</title>'}));
   const seeds={'portfolio-theme':opposite(scheme),'cf02-zero-unrelated':'untouched'};
   const keys=Object.keys(seeds);
   const page=await context.newPage();
   await page.goto(setup);
   await page.evaluate(values=>{for(const store of [localStorage,sessionStorage])for(const [key,value] of Object.entries(values))store.setItem(key,value);},seeds);
   await page.addInitScript(installZeroAudit,{keys,denied});
   const issues=[],csp=[];
   await page.exposeBinding('cf02ThemeCSP',(_,event)=>csp.push(event));
   await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>window.cf02ThemeCSP({directive:e.violatedDirective,uri:e.blockedURI})));
   page.on('pageerror',e=>issues.push(e.message));page.on('download',()=>issues.push('download'));page.on('filechooser',()=>issues.push('filechooser'));
   page.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))issues.push('unexpected network method '+r.method());});
   const audit=async p=>{
    const data=await p.evaluate(()=>window.__cf02ZeroAudit.inspect());
    assert.deepEqual(data.events,[],'prohibited events at '+p.url());
    assert.deepEqual(data.sentinels,{localStorage:seeds,sessionStorage:seeds},'legacy values at '+p.url());
    assert.deepEqual(issues,[]);assert.deepEqual(csp,[]);
   };
   const appearance=async(p,expected,brandOnly)=>{
    const attr=brandOnly?'brandTheme':'theme';
    await p.waitForFunction(([attr,expected])=>document.documentElement.dataset[attr]===expected,[attr,expected]);
    const meta=await p.locator('meta[name=theme-color]').getAttribute('content');
    const palette=await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--brand-canvas').trim());
    const dark=await p.locator('meta[name=theme-color]').getAttribute('data-dark');
    assert.ok(meta&&(expected==='dark'?meta===dark||meta===palette:meta!==dark),'theme color '+p.url());
   };
   const button=page.locator('[data-theme-toggle]').first();
   for(const route of routes){
    await page.emulateMedia({colorScheme:scheme});
    await page.goto(base+route,{waitUntil:'load'});
    const brandOnly=await page.locator('script[data-theme-scope=brand]').count()>0;
    await appearance(page,scheme,brandOnly);
    const toggle=await button.count()>0&&await button.isVisible();
    if(toggle){
     assert.equal(brandOnly,false,'Brand-only workspaces must not receive full-theme overrides');
     await button.click();
     await appearance(page,opposite(scheme),false);
     assert.equal(await button.getAttribute('aria-pressed'),String(opposite(scheme)==='dark'));
     assert.match(await button.getAttribute('aria-label'),new RegExp('Switch to '+scheme+' theme','i'));
     await audit(page);
     // An override remains document-local; a true reload returns to system.
     await page.reload({waitUntil:'load'});await appearance(page,scheme,false);
    }
    await audit(page);
    rows.push({route,scheme,denied,brandOnly,toggle});
   }
   // Live system change and explicit override, without a new document.
   await page.goto(base+'index.html',{waitUntil:'load'});
   await page.emulateMedia({colorScheme:opposite(scheme)});await appearance(page,opposite(scheme),false);
   await button.click();await appearance(page,scheme,false);
   await page.emulateMedia({colorScheme:scheme});await appearance(page,scheme,false);
   await page.emulateMedia({colorScheme:opposite(scheme)});await appearance(page,scheme,false);
   await audit(page);
   // Connected route navigation retains the same document and temporary theme.
   await page.emulateMedia({colorScheme:scheme});
   await page.goto(base+'enterprise/',{waitUntil:'load'});
   const ready=async id=>{await page.waitForFunction(id=>history.state?.factoryRoute===id&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'),id);};
   await ready('overview');await appearance(page,scheme,false);
   await button.click();await appearance(page,opposite(scheme),false);
   await page.locator('main a[href$="/enterprise/executive/"]').first().click();await ready('executive');await appearance(page,opposite(scheme),false);
   await page.goBack();await ready('overview');await appearance(page,opposite(scheme),false);
   await audit(page);
   // Explicitly synthetic persisted-pageshow branch. This is not evidence of a real BFCache restore.
   await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
   await appearance(page,scheme,false);
   await audit(page);
   await page.reload({waitUntil:'load'});await ready('overview');await appearance(page,scheme,false);await audit(page);
   await context.close();
  }
  console.log('CF02_ZERO_THEME_PASS '+JSON.stringify({engine,version:browser.version(),routes:routes.length,routeStates:rows.length,rows,systemChange:true,temporaryOverride:true,connectedHistory:true,syntheticPersistedReset:true,actualBFCache:'not claimed',legacySentinelsUnchanged:true,prohibitedEvents:0}));
 }finally{await browser?.close();server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
