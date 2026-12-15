'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn,execFileSync}=require('node:child_process'),{once}=require('node:events'),{randomInt}=require('node:crypto');
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),sha='1b66281b7760702d504e19bb0ed142906dfaa336',mount='/operations-automation-portfolio',port=randomInt(7300,7600),origin='http://127.0.0.1:'+port+mount+'/';
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const entries=['','work/','demos/','leadership/','business-intelligence/'];
const tasks=[
 {id:'qualifications',label:'Professional qualifications',paths:['resume/']},
 {id:'credentials',label:'Education and credentials',paths:['about/#credentials']},
 {id:'executive',label:'Executive evidence',paths:['enterprise/executive/']},
 {id:'financial-review',label:'Guided management review',paths:['business-intelligence/management-overview.html?review=1#management-review-guide']},
 {id:'facility',label:'Facility explorer',paths:['work/industrial-facility/#workbench']},
 {id:'maintenance',label:'CMMS lifecycle',paths:['demos/cmms-lifecycle/']},
 {id:'workplace',label:'Workplace planning studio',paths:['demos/','work/workplace-planning/studio.html#workspace']},
 {id:'methods',label:'BI methods',paths:['business-intelligence/data-and-methods.html']}
];
const storage=page=>page.evaluate(()=>({local:{...localStorage},session:{...sessionStorage}}));
const profiles=[{width:390,height:844,hasTouch:true},{width:1440,height:900,hasTouch:false}];
const fit=page=>page.evaluate(()=>({viewport:innerWidth,documentWidth:document.documentElement.scrollWidth}));
async function open(page,route){const res=await page.goto(origin+route,{waitUntil:'domcontentloaded',timeout:30000});assert.equal(res.status(),200,route);await page.locator('main').first().waitFor({state:'visible'});}
async function inventory(page,route,profile){
 await open(page,route);await page.evaluate(()=>document.fonts.ready);
 const data=await page.evaluate(prefix=>{
  const visible=e=>{const q=e.getBoundingClientRect();return q.width>0&&q.height>0&&e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});};
  const links=[...document.querySelectorAll('a[href]')].flatMap(a=>{const u=new URL(a.href);if(!u.href.startsWith(prefix))return [];const q=a.getBoundingClientRect(),v=visible(a);return [{target:u.href.slice(prefix.length),label:(a.getAttribute('aria-label')||a.innerText||a.textContent||'').replace(/\s+/g,' ').trim(),visible:v,inViewport:v&&q.top>=0&&q.bottom<=innerHeight&&q.left>=0&&q.right<=innerWidth,inPrimaryNav:!!a.closest('[data-nav]')}];});
  const search=[...document.querySelectorAll('input[type=search], [data-work-search], [data-demo-search], [data-site-search]')].map(e=>({visible:visible(e),id:e.id,placeholder:e.placeholder||''}));
  const menu=document.querySelector('[data-nav-toggle]');
  return {title:document.title,heading:document.querySelector('h1')?.innerText,links,search,menu:menu?{visible:visible(menu),expanded:menu.getAttribute('aria-expanded')}:null,scrollHeight:document.documentElement.scrollHeight,viewportHeight:innerHeight};
 },origin);
 data.geometry=await fit(page);data.route=route;data.width=profile.width;data.counts={internalLinks:data.links.length,visibleLinks:data.links.filter(x=>x.visible).length,openingViewportLinks:data.links.filter(x=>x.inViewport).length,visibleSearch:data.search.filter(x=>x.visible).length};
 if(['','work/','demos/'].includes(route)){const name=(route||'home').replace(/\//g,'')+'-'+profile.width+'.png';await page.screenshot({path:path.join(out,name),animations:'disabled',timeout:30000});data.capture=name;}
 return data;
}
async function walk(browser,task,profile,javaScriptEnabled=true){
 const ctx=await browser.newContext({viewport:{width:profile.width,height:profile.height},hasTouch:profile.hasTouch,reducedMotion:'reduce',colorScheme:'light',javaScriptEnabled});
 const page=await ctx.newPage(),errors=[],steps=[];page.on('pageerror',e=>errors.push(e.message));
 try{await open(page,'');const initial=javaScriptEnabled?await storage(page):null;
 for(const route of task.paths){const want=origin+route;
  const links=page.locator('a[href]').filter({visible:true});let chosen=null;
  for(const l of await links.all()){if(await l.evaluate(a=>a.href)===want){chosen=l;break;}}
  assert.ok(chosen,task.id+' missing visible '+route);
  const detail=await chosen.evaluate(a=>{const b=a.getBoundingClientRect();return {label:(a.getAttribute('aria-label')||a.innerText||a.textContent).trim().replace(/\s+/g,' '),openingViewport:b.top>=0&&b.bottom<=innerHeight&&b.left>=0&&b.right<=innerWidth,top:Math.round(b.top)};});
  await Promise.all([page.waitForURL(want,{timeout:30000}),chosen.click({timeout:30000})]);
  await page.locator('main').first().waitFor({state:'visible'});
  const heading=await page.locator('h1').first().textContent();assert.ok(heading?.trim(),route);
  const hash=new URL(want).hash;const fragmentPresent=hash?await page.locator('[id='+JSON.stringify(decodeURIComponent(hash.slice(1)))+']').count()>0:null;
  if(hash)assert.equal(fragmentPresent,true,route+' missing fragment');
  steps.push({...detail,route,heading:heading.trim(),fragmentPresent});
 }
 const after=javaScriptEnabled?await storage(page):null;
 for(let i=0;i<task.paths.length;i++)await page.goBack({waitUntil:'domcontentloaded'});
 assert.equal(page.url(),origin,task.id+' history return');
 const returned=javaScriptEnabled?await storage(page):null;
 return {id:task.id,width:profile.width,javaScriptEnabled,completed:true,navigationActivations:steps.length,steps,historyReturn:true,storageUnchanged:javaScriptEnabled?JSON.stringify(initial)===JSON.stringify(after)&&JSON.stringify(initial)===JSON.stringify(returned):null,errors};
 }catch(error){return {id:task.id,width:profile.width,javaScriptEnabled,completed:false,steps,error:String(error.message).slice(0,600),errors};}finally{await ctx.close();}
}
(async()=>{
 assert.equal(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),sha);
 assert.equal(execFileSync('git',['-C',root,'rev-parse','HEAD^{tree}'],{encoding:'utf8'}).trim(),'f9eba5853d9ca296fde2e3a81089317828a93516');
 fs.mkdirSync(out,{recursive:true});
 const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
 try{await once(server.stdout,'data');const browser=await playwright.chromium.launch();const inventories=[],journeys=[];
 try{for(const profile of profiles){const ctx=await browser.newContext({viewport:{width:profile.width,height:profile.height},hasTouch:profile.hasTouch,colorScheme:'light',reducedMotion:'reduce'});try{const page=await ctx.newPage();for(const route of entries)inventories.push(await inventory(page,route,profile));}finally{await ctx.close();}
 for(const task of tasks)journeys.push(await walk(browser,task,profile));}
 for(const task of tasks.filter(t=>['qualifications','credentials','executive','maintenance'].includes(t.id)))journeys.push(await walk(browser,task,profiles[0],false));
 }finally{await browser.close();}
 const catalog=JSON.parse(fs.readFileSync(path.join(root,'enterprise/catalog-v1.json'),'utf8')),bi=JSON.parse(fs.readFileSync(path.join(root,'tools/bi-public-manifest.json'),'utf8'));
 const report={version:1,kind:'rendered-discovery-baseline',sha,profiles,inventory:inventories,journeys,metadata:{enterpriseCatalogVersion:catalog.version,enterpriseRoutes:catalog.routes.length,biManifestVersion:bi.version,biPages:bi.pages.length,sourceOwners:['tools/aster-enterprise/catalog.mjs','enterprise/catalog-v1.json','tools/bi-public-manifest.json']},limitations:['Chromium hosted local preview, not live production or human task study','Scripted known-target navigation does not measure findability, comprehension, timing, physical touch or native AT','Visible link counts are DOM/layout observations, not accessible-name or WCAG certification','No candidate or UI change; record failures rather than weakening checks']};
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('BASELINE '+inventories.length+' page/viewport inventories; '+journeys.filter(x=>x.completed).length+'/'+journeys.length+' scripted journeys completed; '+journeys.filter(x=>x.storageUnchanged===false).length+' observed storage changes; '+journeys.reduce((n,x)=>n+x.errors.length,0)+' page errors. Review results; workflow success denotes evidence collection, not acceptance.');
 }finally{server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1});
