'use strict';
// Exercise actual canonical documents, not the isolated D3 controller test host.
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),port=process.env.TEST_PORT||'4693',base='http://127.0.0.1:'+port+'/operations-automation-portfolio/';
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const keys=['portfolio-phase2-connected-v1','portfolio-phase2-machines-v1','portfolio-phase2-work-v1','portfolio-aster-hall-service-v1','portfolio-aster-ladder-v1','portfolio-aster-stock-v1'];
const anchors={overview:'sites',ladder:'workspace',stock:'stock-workspace',hall:'condition-heading',machine:'replay-heading',purchasing:'journey-heading',report:'financial-heading',work:'history-heading',inbox:'context-heading',batch:'batch-source-heading',executive:'review-evidence',management:'source-heading',finance:'resolution-source-heading',methods:'inspect-heading',showcase:'showcase-heading'};
(async()=>{
 const {factoryRoutes}=await import('../../scripts/factory-routes.js');
 const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:port,BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','pipe']});
 let browser;
 try{
  await new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',code=>no(Error('Preview exited '+code)));});
  const engine=process.env.CF02_ENGINE||'chromium';assert.ok(['chromium','firefox','webkit'].includes(engine));
  browser=await playwright[engine].launch(engine==='chromium'?{args:['--no-sandbox']}:{});
  const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce',acceptDownloads:false});
  const issues=[];
  await ctx.exposeBinding('cf02MatrixCSP',(_,value)=>issues.push({kind:'csp',value}));
  await ctx.addInitScript(keys=>{
   const get=Storage.prototype.getItem,set=Storage.prototype.setItem,remove=Storage.prototype.removeItem;
   for(const key of keys)set.call(sessionStorage,key,'legacy:'+key);
   window.__cf02MatrixIdentity=Math.random();window.__cf02MatrixCalls=[];
   window.__cf02MatrixSentinels=()=>keys.map(key=>get.call(sessionStorage,key));
   for(const [name,fn] of [['getItem',get],['setItem',set],['removeItem',remove]])Storage.prototype[name]=function(key,...args){if(keys.includes(key))window.__cf02MatrixCalls.push([name,key]);return fn.call(this,key,...args);};
   document.addEventListener('securitypolicyviolation',e=>window.cf02MatrixCSP({directive:e.violatedDirective,blocked:e.blockedURI}));
  },keys);
  function monitor(page){page.on('pageerror',error=>issues.push({kind:'pageerror',value:error.message}));page.on('requestfailed',request=>issues.push({kind:'request',value:request.url()+': '+request.failure()?.errorText}));page.on('download',()=>issues.push({kind:'download'}));page.on('filechooser',()=>issues.push({kind:'filechooser'}));}
  async function ready(page,id){
   try{
    const result=await page.waitForFunction(id=>{const message=document.querySelector('.factory-session-notice [role=status]')?.textContent;return message?.startsWith('Navigation unavailable:')?message:history.state?.factoryRoute===id&&message?.startsWith('Temporary fictional simulation')?message:false;},id);
    assert.match(await result.jsonValue(),/^Temporary fictional simulation/);
    assert.deepEqual(await page.evaluate(()=>history.state),{factoryRoute:id});
    assert.equal(await page.locator('body > header.site-header').count(),1);
    assert.equal(await page.locator('main').count(),1);assert.equal(await page.locator('body > footer').count(),1);
    assert.equal(await page.locator('.factory-session-notice').count(),1);assert.equal(await page.locator('h1').count(),1);
    assert.deepEqual(await page.evaluate(()=>window.__cf02MatrixCalls),[]);
    assert.deepEqual(await page.evaluate(()=>window.__cf02MatrixSentinels()),keys.map(key=>'legacy:'+key));
   }catch(error){console.error('CF02_MATRIX_FAILURE '+JSON.stringify({id,url:page.url(),status:await page.locator('.factory-session-notice [role=status]').textContent({timeout:1000}).catch(()=>null),issues}));throw error;}
  }
  const rows=[];
  for(const [id,route] of Object.entries(factoryRoutes)){
   const page=await ctx.newPage();monitor(page);
   const suffix='#'+anchors[id],query=id==='executive'?'?role=finance':id==='report'?'?source=current&measure=paid':id==='management'?'?source=current':id==='methods'?'?source=current':'';
   await page.goto(base+route.file+query+suffix);await ready(page,id);
   assert.equal(page.url(),base+route.path+suffix);assert.equal(await page.locator('#'+anchors[id]).count(),1);
   const directTitle=await page.title(),identity=await page.evaluate(()=>window.__cf02MatrixIdentity);
   await page.locator('.factory-session-notice a').first().click();await ready(page,'overview');
   assert.equal(await page.evaluate(()=>window.__cf02MatrixIdentity),identity);
   if(id!=='overview'){
    await page.goBack();await ready(page,id);assert.equal(await page.title(),directTitle);assert.equal(page.url(),base+route.path+suffix);
    assert.equal(await page.evaluate(()=>window.__cf02MatrixIdentity),identity);
    await page.goForward();await ready(page,'overview');
   }
   rows.push({id,path:route.path,alias:route.file!==route.path,fragment:anchors[id],title:directTitle,sameDocument:true,history:id!=='overview'});
   console.log('CF02_MATRIX_ROUTE '+JSON.stringify(rows.at(-1)));await page.close();
  }
  assert.deepEqual(issues,[]);assert.equal(rows.length,15);console.log('CF02_CANONICAL_MATRIX_PASS '+JSON.stringify({engine,version:browser.version(),routes:rows.length,legacyCalls:0,legacySentinels:6,issues,rows}));
  await ctx.close();
 }finally{await browser?.close();server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
