'use strict';
// D30 baseline measurements. Reproducing a defect is not a passing product result.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawn,execFileSync}=require('node:child_process'),{randomInt}=require('node:crypto'),{pathToFileURL}=require('node:url');
const root=path.resolve(process.argv[2]),task=process.argv[3],out=process.env.D30_OUTPUT,engine=process.env.BROWSER_ENGINE;
const pw=require(process.env.PLAYWRIGHT_MODULE),port=randomInt(7400,7900),mount='/operations-automation-portfolio/',base='http://127.0.0.1:'+port+mount;
const report={task,engine,platform:os.platform(),release:os.release(),source:execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),scope:'Baseline diagnostic observations, not human, Windows, device or accessibility acceptance',rows:[]};
fs.mkdirSync(out,{recursive:true});
const server=spawn(process.execPath,['tools/serve.mjs'],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount.slice(0,-1)},stdio:'ignore'});
let browser;
const compact=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,200);
const write=()=>fs.writeFileSync(path.join(out,'observations.json'),JSON.stringify(report,null,2)+'\n');
async function ready(){for(let i=0;i<80;i++){try{if((await fetch(base)).ok)return;}catch{}await new Promise(r=>setTimeout(r,125));}throw Error('preview unavailable');}
async function pageFor(width,height,extra={}){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',...extra});
 const page=await context.newPage();page.setDefaultTimeout(8000);page.setDefaultNavigationTimeout(15000);
 return {page,context};
}
async function loaded(page,url=base){
 const response=await page.goto(url,{waitUntil:'load'});
 for(let i=0;i<40;i++){if(await page.evaluate(()=>document.fonts.status)==='loaded')break;await new Promise(r=>setTimeout(r,100));}
 return response;
}
function runtimeErrors(page,row){
 row.errors=[];page.on('pageerror',e=>row.errors.push(compact(e.message)));
 page.on('console',m=>{if(m.type()==='error'&&/content security policy|violates the following/i.test(m.text()))row.errors.push('CSP '+compact(m.text()));});
}
async function geometry(width,height,scale){
 const {page,context}=await pageFor(width,height);
 const row={kind:'geometry',width,height,scale};report.rows.push(row);runtimeErrors(page,row);
 try{
  await loaded(page);
  if(scale!==100)await page.evaluate(s=>document.documentElement.style.fontSize=s+'%',scale);
  for(let i=0;i<40;i++){if(await page.evaluate(()=>document.fonts.status)==='loaded')break;await new Promise(r=>setTimeout(r,100));}
  Object.assign(row,await page.evaluate(()=>{
   const width=document.documentElement.clientWidth;
   const rect=e=>{const r=e.getBoundingClientRect();return {x:+r.x.toFixed(2),y:+(r.y+scrollY).toFixed(2),w:+r.width.toFixed(2),h:+r.height.toFixed(2),right:+r.right.toFixed(2)};};
   const label=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className.trim()?'.'+e.className.trim().split(/\s+/).slice(0,4).join('.'):'');
   const info=e=>{const s=getComputedStyle(e);return {selector:label(e),...rect(e),scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,display:s.display,minWidth:s.minWidth,maxWidth:s.maxWidth,whiteSpace:s.whiteSpace,overflowX:s.overflowX,overflowWrap:s.overflowWrap,wordBreak:s.wordBreak,grid:s.gridTemplateColumns,font:s.fontFamily,fontSize:s.fontSize,weight:s.fontWeight};};
   const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none';};
   const bad=[];
   for(const e of document.querySelectorAll('body *')){
    if(!visible(e)||e.closest('[aria-hidden=true]')&&e.tagName==='path')continue;
    const r=e.getBoundingClientRect(),s=getComputedStyle(e),texts=[];
    for(const n of e.childNodes){if(n.nodeType!==3||!n.textContent.trim())continue;const range=document.createRange();range.selectNodeContents(n);for(const box of range.getClientRects()){if(box.right>width+1||box.left<-1||box.right>r.right+1&&s.overflowX!=='visible')texts.push({text:n.textContent.trim().slice(0,140),left:box.left,right:box.right});}}
    if(r.right>width+1||r.left<-1||e.scrollWidth>e.clientWidth+1||texts.length){
     const ancestors=[];for(let a=e.parentElement;a&&ancestors.length<8;a=a.parentElement)ancestors.push(info(a));
     bad.push({...info(e),text:(e.innerText||'').trim().replace(/\s+/g,' ').slice(0,140),texts,ancestors});
    }
   }
   bad.sort((a,b)=>Math.max(b.right-width,b.scrollWidth-b.clientWidth,-b.x)-Math.max(a.right-width,a.scrollWidth-a.clientWidth,-a.x));
   const targets=[...document.querySelectorAll('h1,h2,h3,.home-machine-proof time,.home-machine-proof,.home-position,.home-decision-links,.home-factory-entry,.home-decision-entry')].filter(visible).slice(0,80).map(e=>({...info(e),text:(e.innerText||'').trim().replace(/\s+/g,' ').slice(0,140)}));
   const uncontained=bad.filter(x=>!x.ancestors.some(a=>/^(auto|scroll|hidden|clip)$/.test(a.overflowX))&&!/\.sr-only|\.visually-hidden|\.component-radio|\.bright-radio/.test(x.selector));
   const relevant=uncontained.filter(x=>x.right>width+1||x.x<-1||x.texts.some(t=>t.right>width+1||t.left<-1)||x.scrollWidth>x.clientWidth+1);
   return {docWidth:document.documentElement.scrollWidth,bodyWidth:document.body.scrollWidth,clientWidth:width,rootFont:getComputedStyle(document.documentElement).fontSize,fonts:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight})),overflowCount:bad.length,overflow:bad.slice(0,45),uncontainedCount:relevant.length,uncontained:relevant.slice(0,80),targets};
  }));
  if(engine==='chromium'&&(width===320||width===720)&&scale===200){
   const cdp=await context.newCDPSession(page);
   try{await cdp.send('DOM.enable');await cdp.send('CSS.enable');const {root:doc}=await cdp.send('DOM.getDocument');
    row.platformFonts=[];for(const selector of ['h1','h2','.home-machine-proof','.home-position','.home-decision-links','.home-machine-proof time']){const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:doc.nodeId,selector});if(nodeId){const fonts=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});row.platformFonts.push({selector,fonts:fonts.fonts});}}
   }catch(e){row.platformFontLimit=compact(e.message);}finally{await cdp.detach();}
  }
  console.log('D30 geometry',engine,width,height,scale,'document',row.docWidth,'overflow',row.overflowCount);
 }catch(e){row.failure=compact(e.message);}finally{await context.close();write();}
}
async function keyboard(kind,scriptEnabled,direction){
 const {page,context}=await pageFor(390,844,{javaScriptEnabled:scriptEnabled,hasTouch:true});
 const row={kind:'keyboard',fixture:kind,scriptEnabled,direction,sequence:[]};report.rows.push(row);runtimeErrors(page,row);
 try{
  if(kind==='fixture')await page.setContent('<!doctype html><html lang="en"><meta charset="utf-8"><title>Native keyboard fixture</title><main><a href="#target">Anchor one</a><button type="button">Button one</button><a href="#target">Anchor two</a><button type="button">Button two</button><p id="target">Target</p></main></html>');
  else await loaded(page);
  const active=()=>page.evaluate(()=>{const e=document.activeElement,r=e.getBoundingClientRect();return {tag:e.tagName,id:e.id,text:(e.innerText||'').trim().replace(/\s+/g,' ').slice(0,120),href:e.getAttribute('href'),visible:r.width>0&&r.height>0,inView:r.top>=0&&r.bottom<=innerHeight,covered:!e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};});
  for(let k=0;k<(kind==='fixture'?10:45);k++){await page.keyboard.press(direction==='reverse'?'Shift+Tab':'Tab');row.sequence.push(await active());}
  const first=page.getByRole('link',{name:kind==='fixture'?'Anchor one':'Review business performance',exact:true});
  if(await first.count()===1){
   const href=await first.evaluate(e=>e.href);
   if(kind==='home'){
    await Promise.all([page.waitForURL(href,{waitUntil:'load'}),first.tap({timeout:8000})]);
   }else{await first.tap({timeout:8000});await page.waitForURL(href);}
   row.touch={url:page.url(),active:await active()};
  }
  console.log('D30 keyboard',engine,kind,scriptEnabled,direction,'anchors',row.sequence.filter(x=>x.tag==='A').length);
 }catch(e){row.failure=compact(e.message);}finally{await context.close();write();}
}
async function inventory(){
 const {catalog}=await import(pathToFileURL(path.join(root,'tools/aster-enterprise/catalog.mjs')).href);
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'tools/bi-public-manifest.json'),'utf8'));
 const files=execFileSync('git',['ls-files'],{cwd:root,encoding:'utf8'}).trim().split('\n').filter(s=>s.endsWith('.html')&&!s.startsWith('tools/'));
 const fileFor=u=>u===''?'index.html':u.endsWith('/')?u+'index.html':u;
 const fileToRoute=f=>f==='index.html'?'':f.endsWith('/index.html')?f.slice(0,-'index.html'.length):f;
 const catFiles=catalog.routes.map(x=>fileFor(x.url));
 const manifestFiles=manifest.pages.map(x=>'business-intelligence/'+x.output);
 report.inventory={files,catalogRoutes:catalog.routes,manifestPages:manifest.pages,missingFromCatalog:files.filter(f=>!catFiles.includes(f)),missingFromFiles:catFiles.filter(f=>!files.includes(f)),duplicateCatalogFiles:catFiles.filter((x,i)=>catFiles.indexOf(x)!==i),unmappedBI:manifestFiles.filter(f=>!catFiles.includes(f)),families:catalog.families.map(f=>({id:f.id,name:f.name,scope:f.scope,authority:f.authority,controls:f.controls,measures:f.measures}))};
 const graph={};
 for(const f of files){
  const {page,context}=await pageFor(390,844);
  const row={file:f,route:fileToRoute(f),family:catalog.routes.find(x=>fileFor(x.url)===f)?.family||null};report.rows.push(row);runtimeErrors(page,row);
  try{
   const response=await loaded(page,base+row.route);row.status=response?.status();
   Object.assign(row,await page.evaluate(()=>{
    const norm=s=>String(s||'').trim().replace(/\s+/g,' ').slice(0,220);
    const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none';};
    const m=document.querySelector('main')||document.body;
    const label=e=>norm(e.getAttribute('aria-label')||e.innerText||e.value||e.getAttribute('title'));
    return {title:document.title,heading:[...m.querySelectorAll('h1,h2')].filter(vis).slice(0,12).map(label),opening:[...m.querySelectorAll('p,button,a,summary,h1,h2,legend')].filter(e=>vis(e)&&e.getBoundingClientRect().top<innerHeight).slice(0,35).map(e=>({tag:e.tagName,text:label(e),href:e.getAttribute('href')})),actions:[...m.querySelectorAll('button,a[href],summary,input,select')].filter(vis).slice(0,40).map(e=>({tag:e.tagName,text:label(e),href:e.getAttribute('href'),disabled:e.disabled||e.getAttribute('aria-disabled')==='true'})),links:[...document.querySelectorAll('a[href]')].map(e=>({label:label(e),href:e.href})).filter(x=>x.href.startsWith(location.origin+'/operations-automation-portfolio/')),documentWidth:document.documentElement.scrollWidth};
   }));
   graph[f]=row.links.map(x=>{const u=new URL(x.href);return fileFor(decodeURIComponent(u.pathname.slice(mount.length)));}).filter(x=>files.includes(x));
   console.log('D30 inventory',f,row.status,'family',row.family,'links',graph[f].length);
  }catch(e){row.failure=compact(e.message);}finally{await context.close();write();}
 }
 const reachable=new Set(['index.html']),queue=['index.html'];while(queue.length){for(const f of graph[queue.shift()]||[]){if(!reachable.has(f)){reachable.add(f);queue.push(f);}}}
 report.inventory.anchorReachable=[...reachable].sort();report.inventory.notAnchorReachable=files.filter(f=>!reachable.has(f));report.inventory.reachabilityLimit='Resolved same-origin anchors present in fresh scripted DOM; not proof of actual activation, conditional routes, terminal outcomes or absence of dead ends.';
 console.log('D30 inventory reconciliation',JSON.stringify({files:files.length,catalog:catFiles.length,bi:manifestFiles.length,anchorReachable:reachable.size,unreachable:report.inventory.notAnchorReachable,missing:report.inventory.missingFromCatalog}));
}


async function cacheRuntime(){
 const http=require('node:http'),{createHash}=require('node:crypto');
 const baseline=path.resolve(process.env.D31_BASE_ROOT),rootOld=baseline;
 const oldPort=port+1000,proxyPort=port+2000,proxyBase='http://127.0.0.1:'+proxyPort+mount;
 const oldServer=spawn(process.execPath,['tools/serve.mjs'],{cwd:baseline,env:{...process.env,PORT:String(oldPort),BASE_PATH:mount.slice(0,-1)},stdio:'ignore'});
 let selected='new',serverRequests=[],proxy;
 const digest=b=>createHash('sha256').update(b).digest('hex');
 const paths=['assets/home.css','assets/bright-home.css','assets/showcase.css','assets/component-explorer.css','scripts/factory-bootstrap.js','scripts/factory-mounted-routes.js','scripts/factory-views/hall.js','business-intelligence/aster-hall-service.css','business-intelligence/aster-hall-controller.js'];
 const oldVersions=['20261217.ux02','20261217.ux02','20261217.ux01','20261217.ux01','aef87a48767f10a1',null,null,null,null];
 const newVersions=['20261217.d31b','20261217.d31','20261217.d31','20261217.d31','66abe2f9a461c89c','55c6d05a31152a11','1c0c7dfa7ab9e00e','c66b5a0ec75540c0','707f8f0da3b357a7'];
 const graph={old:paths.map((p,i)=>({path:p,version:oldVersions[i],sha:digest(fs.readFileSync(path.join(rootOld,p)))})),new:paths.map((p,i)=>({path:p,version:newVersions[i],sha:digest(fs.readFileSync(path.join(root,p)))}))};
 for(const row of graph.new.slice(4))assert.equal(row.sha.slice(0,16),row.version);
 const identify=u=>{const url=new URL(u);if(!url.pathname.startsWith(mount))return null;const p=url.pathname.slice(mount.length);return paths.includes(p)?{path:p,version:url.searchParams.get('v'),query:url.search,legacyShared:p==='assets/showcase.css'&&url.searchParams.get('v')==='20261203.4'}:null;};
 const allTracked=new Set(paths);
 try{
  for(let i=0;i<80;i++){try{if((await fetch('http://127.0.0.1:'+oldPort+mount)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  proxy=http.createServer(async(req,res)=>{
   const entry=selected,upstream=entry==='old'?oldPort:port;
   try{
    const got=await fetch('http://127.0.0.1:'+upstream+req.url);
    const bytes=Buffer.from(await got.arrayBuffer()),type=got.headers.get('content-type')||'text/plain',identity=identify(proxyBase+req.url.slice(mount.length));
    // HTML always revalidated; scoped CSS/JS genuinely cacheable, all other assets remain no-store.
    const headers={'Content-Type':type,'Cache-Control':identity&&got.ok?'public, max-age=3600':'no-store','X-Content-Type-Options':'nosniff'};
    if(identity)serverRequests.push({entry,...identity,sha:digest(bytes),status:got.status});
    res.writeHead(got.status,headers);res.end(bytes);
   }catch(e){res.writeHead(502);res.end('Preview unavailable');}
  });
  await new Promise((resolve,reject)=>{proxy.once('error',reject);proxy.listen(proxyPort,'127.0.0.1',resolve);});
  async function stage(context,label,version,{home=true,mounted=false,reload=false,page:existing=null}={}){
   selected=version;const start=serverRequests.length,page=existing||await context.newPage(),row={kind:'cache',label,version,mounted,reload,observations:[],bodyUnavailable:[],errors:[],requests:[]};report.rows.push(row);
   const pending=[],observed=new Set(),expected=graph[version],tracked=p=>expected.find(x=>x.path===p);
   function onResponse(response){const id=identify(response.url());if(!id)return;observed.add(id.path);pending.push((async()=>{try{const body=await response.body();row.observations.push({...id,sha:digest(body),status:response.status()});}catch(e){row.bodyUnavailable.push({...id,error:compact(e.message)});}})());}
   const onError=e=>row.errors.push(compact(e.message));const onConsole=m=>{if(m.type()==='error'&&/content security policy|violates the following/i.test(m.text()))row.errors.push('CSP '+compact(m.text()));};
   page.on('response',onResponse);page.on('pageerror',onError);page.on('console',onConsole);
   try{
    if(home&&!reload){await loaded(page,proxyBase);assert.equal(await page.locator('main').count(),1);}
    if(reload)await page.reload({waitUntil:'load'});
    else if(mounted){await loaded(page,proxyBase+'enterprise/');await page.waitForFunction(()=>history.state?.factoryRoute==='overview');await page.locator('.enterprise-opening-actions a').first().click();}
    else await loaded(page,proxyBase+'business-intelligence/aster-hall-service.html');
    await page.waitForFunction(()=>history.state?.factoryRoute==='hall'&&document.querySelector('[data-action="monitor"]')&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
    assert.equal(await page.locator('.factory-session-notice').count(),1);assert.equal(await page.locator('main').count(),1);assert.equal(await page.locator('#hall-step-actions [data-action="monitor"]').count(),1);
    assert.equal(await page.locator('#hall-decision-coach').count(),version==='new'?1:0);
    const before=await page.locator('#hall-status').innerText();await page.locator('[data-action="monitor"]').click();await page.locator('#hall-preview').waitFor({state:'visible'});assert.equal(await page.locator('#hall-status').innerText(),before);await page.locator('#hall-cancel').click();await page.locator('#hall-preview').waitFor({state:'hidden'});assert.equal(await page.locator('#hall-status').innerText(),before);
    await new Promise(r=>setTimeout(r,250));await Promise.all(pending);
    row.requests=serverRequests.slice(start);row.document=await page.evaluate(()=>({url:location.href,route:history.state?.factoryRoute,notice:document.querySelector('.factory-session-notice [role=status]').textContent,styles:[...document.querySelectorAll('link[rel=stylesheet]')].map(e=>e.href),entries:[...document.querySelectorAll('script[type=module][src]')].map(e=>e.src),resources:performance.getEntriesByType('resource').map(e=>({url:e.name,transferSize:e.transferSize,encodedBodySize:e.encodedBodySize}))}));
    for(const o of [...row.observations,...row.requests]){const exp=tracked(o.path);assert.equal(o.status,200,'Asset HTTP status '+o.path);if(o.legacyShared){assert.ok([graph.old,graph.new].some(g=>g.find(x=>x.path===o.path).sha===o.sha),'Unexpected bytes of unchanged non-home reference');continue;}assert.equal(o.version,exp.version,'Wrong cache identity '+o.path);assert.equal(o.sha,exp.sha,'Wrong served bytes '+o.path);}
    for(const o of row.bodyUnavailable){const exp=tracked(o.path);if(!o.legacyShared)assert.equal(o.version,exp.version,'Wrong identity with unavailable body '+o.path);}
    const required=paths.slice(home&&!reload?0:4);
    const coverage=new Set([...row.observations,...row.requests].filter(x=>!x.legacyShared).map(x=>x.path));
    row.missingByteEvidence=required.filter(p=>!coverage.has(p));
    // A warm browser may supply cached modules without an observable response body; report, do not fabricate byte proof.
    if(label.startsWith('fresh'))assert.deepEqual(row.missingByteEvidence,[],'Missing fresh byte evidence');
    assert.deepEqual(row.errors,[]);
    console.log('D31_CACHE_RUNTIME '+JSON.stringify({label,version,mounted,reload,bodyCount:row.observations.length,originCount:row.requests.length,missingByteEvidence:row.missingByteEvidence,bodyUnavailable:row.bodyUnavailable.length,route:row.document.route}));
    return page;
   }catch(e){row.failure=compact(e.message);row.requests=serverRequests.slice(start);console.log('D31_CACHE_RUNTIME_ERROR '+JSON.stringify({label,failure:row.failure,observations:row.observations,requests:row.requests}));throw e;}
   finally{page.off('response',onResponse);page.off('pageerror',onError);page.off('console',onConsole);write();}
  }
  const fresh=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  try{const p=await stage(fresh,'fresh-direct','new');await stage(fresh,'reload-new','new',{home:false,reload:true,page:p});await p.close();}finally{await fresh.close();}
  const warm=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  try{
   await (await stage(warm,'prime-old','old')).close();
   await (await stage(warm,'warm-upgrade-direct','new')).close();
   await (await stage(warm,'mixed-old-cache-mounted','new',{mounted:true})).close();
   await (await stage(warm,'reverse-to-old','old')).close();
  }finally{await warm.close();}
  const mixed=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  try{
   await (await stage(mixed,'prime-old-hall-only','old',{home:false})).close();
   await (await stage(mixed,'mixed-partial-cache-mounted','new',{mounted:true})).close();
   await (await stage(mixed,'fresh-version-reload-direct','new',{home:false})).close();
  }finally{await mixed.close();}
  report.cacheGraph=graph;report.cacheOriginRequests=serverRequests;write();
 }finally{if(proxy)await new Promise(resolve=>proxy.close(resolve));oldServer.kill();}
}


async function captureDiagnosis(){
 for(const width of [390,1440]){
  const {page,context}=await pageFor(width,width===390?844:900);
  const row={kind:'capture-diagnosis',width,engine,source:execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),events:[],console:[],errors:[],captures:[]};report.rows.push(row);
  let phase='load';
  page.on('console',m=>{if(m.type()==='error')row.console.push({phase,text:m.text(),location:m.location()});});
  page.on('pageerror',e=>row.errors.push({phase,message:e.message}));
  await page.addInitScript(()=>{window.__d31Csp=[];document.addEventListener('securitypolicyviolation',e=>window.__d31Csp.push({directive:e.effectiveDirective,blocked:e.blockedURI,source:e.sourceFile,line:e.lineNumber,column:e.columnNumber,disposition:e.disposition}));});
  try{
   await loaded(page,base+'business-intelligence/aster-hall-service.html');
   await page.waitForFunction(()=>history.state?.factoryRoute==='hall'&&document.querySelector('[data-action="monitor"]'));
   const before=await page.evaluate(()=>({events:window.__d31Csp.slice(),heading:document.querySelector('#hall-step-heading').innerText,status:document.querySelector('#hall-status').innerText,notice:document.querySelector('.factory-session-notice').innerText}));
   row.before=before;assert.deepEqual(row.errors,[]);assert.deepEqual(before.events,[]);assert.deepEqual(row.console.filter(e=>/content security policy|violates the following/i.test(e.text)),[]);
   phase='screenshot';
   const file='opening-'+width+'.png';await page.screenshot({path:path.join(out,file)});row.captures.push(file);
   await new Promise(r=>setTimeout(r,250));
   row.after=await page.evaluate(()=>({events:window.__d31Csp.slice(),heading:document.querySelector('#hall-step-heading').innerText,status:document.querySelector('#hall-status').innerText,notice:document.querySelector('.factory-session-notice').innerText}));
   assert.equal(row.after.heading,before.heading);assert.equal(row.after.status,before.status);assert.equal(row.after.notice,before.notice);
   assert.deepEqual(row.errors,[]);
   // Deliberate diagnostic, not a clean-capture acceptance gate: record exact screenshot-phase violations without disabling CSP.
   console.log('D31_CAPTURE_DIAG '+JSON.stringify({source:row.source,width,before:before.events,after:row.after.events,console:row.console}));
  }catch(e){row.failure=compact(e.message);console.log('D31_CAPTURE_DIAG_ERROR '+JSON.stringify({width,source:row.source,failure:row.failure}));}finally{await context.close();write();}
 }
}

async function guidedComparison(){
 const stageTest=task==='stage-guide-C',visual=task.startsWith('visual-guide-'),variant=task==='combined-guide'||stageTest?'C':visual?task.slice(13):task.slice(6),control=variant==='control';
 for(const [width,height] of [[390,844],[1440,900]])for(const outcome of (stageTest?['monitor','release','unresolved']:['monitor','release'])){
  const {page,context}=await pageFor(width,height);
  const row={kind:'guide',variant,width,height,outcome,trace:[],coaching:[]};report.rows.push(row);runtimeErrors(page,row);
  try{
   await loaded(page,base+'business-intelligence/aster-hall-service.html');
   await page.waitForFunction(()=>history.state?.factoryRoute==='hall'&&document.querySelector('[data-action="monitor"]'));
   const snap=()=>page.evaluate(()=>({status:document.querySelector('#hall-status').textContent,heading:document.querySelector('#hall-step-heading').textContent,actions:[...document.querySelectorAll('#hall-step-actions [data-action]')].map(e=>e.dataset.action),evidence:document.querySelector('#hall-step-evidence').innerText,progress:[...document.querySelectorAll('#hall-progress li')].map(e=>[e.textContent,e.dataset.state]),report:document.querySelector('#hall-outcome-report').textContent,url:location.href.slice(location.origin.length)}));
   const cap=async label=>{if(visual)await page.screenshot({path:path.join(out,variant+'-'+width+'-'+outcome+'-'+label+'.png')});};
   const coach=page.locator('#hall-decision-coach'),summary=coach.locator('summary');
   assert.equal(await coach.count(),control?0:1);
   row.initial=await snap();row.actionGeometry=await page.locator('[data-action="monitor"]').boundingBox();await cap('opening');
   if(stageTest)assert.equal(await coach.evaluate(e=>e.open),false,'Optional coaching starts collapsed');
   const stageMap={monitor:'condition',release:'condition',stage:'purchase',approve:'purchase','receive-first':'receipt',invoice:'receipt','receive-second':'receipt',post:'receipt',authorize:'settlement',pay:'settlement',perform:'work',verify:'work',return:'work'};
   const stageMeaning={condition:/both readings.*source conditions.*reference duty/i,purchase:/request identity.*quantity.*approval evidence/i,receipt:/accepted quantity.*invoiced quantity.*match reason/i,settlement:/posted, unpaid and paid.*not evidence.*verified/i,work:/work version.*comparable readings.*preserves its evidence/i,outcome:/disposition.*reconciliation.*Completion is not necessarily resolution/i};
   const coachEvidence=async()=>{
    const state=await snap(),expected=stageMap[state.actions[0]]||'outcome',actual=await page.locator('#hall-step-evidence').getAttribute('data-stage');
    assert.equal(actual,expected,'Stage follows native eligible action');
    assert.ok(await coach.isVisible(),'Optional coaching available');
    assert.ok(await page.locator('#hall-step-evidence').isVisible(),'Operational evidence visible before commitment');
    assert.ok(state.evidence.trim().length>0,'Native evidence not empty');
    const copy=await page.locator('#hall-decision-coach-copy').textContent();
    assert.match(copy,stageMeaning[expected],'Stage-specific coaching meaning');
    if(expected==='condition'){assert.match(copy,/Monitor records.*without initiating purchasing or work.*Release opens.*does not approve a purchase or verify a repair/i);assert.match(await page.locator('#hall-step-copy').textContent(),/Review the two readings/);}
    await toggle();assert.deepEqual(await snap(),state);
    row.coaching.push({stage:actual,action:state.actions[0]||null,copy,evidence:state.evidence,opening:state.heading});
   };
   async function toggle(){
    if(control)return;
    const before=await snap();const open=await coach.evaluate(e=>e.open);
    await summary.click();assert.equal(await coach.evaluate(e=>e.open),!open);assert.deepEqual(await snap(),before,'Disclosure must not change native state or location');
    await summary.click();assert.equal(await coach.evaluate(e=>e.open),open);assert.deepEqual(await snap(),before);
   }
   if(stageTest)await coachEvidence();else await toggle();
   async function decision(action, cancel=false){
    const trigger=page.locator('[data-action="'+action+'"]'),before=await snap();
    await trigger.click();await page.locator('#hall-preview').waitFor({state:'visible'});
    assert.deepEqual(await snap(),before,'Preview must not commit');
    if(cancel){await cap('preview');await page.locator('#hall-cancel').click();await page.locator('#hall-preview').waitFor({state:'hidden'});assert.deepEqual(await snap(),before);return;}
    await page.locator('#hall-confirm').click();await page.locator('#hall-preview').waitFor({state:'hidden'});
    const after=await snap();row.trace.push({action,...after});assert.notEqual(after.status,before.status);
   }
   await decision(outcome==='unresolved'?'release':outcome,true);
   const actions=outcome==='monitor'?['monitor']:['release','stage','approve','receive-first','invoice','receive-second','post','authorize','pay','perform',...(outcome==='unresolved'?['return','perform','return']:['verify'])];
   for(const action of actions){await decision(action);if(stageTest)await coachEvidence();if(action==='invoice'){await cap('exception');if(!stageTest)await toggle();}}
   row.final=await snap();await cap('outcome');
   assert.match(row.final.report,outcome==='monitor'?/Paid\$0\.00/:/Paid\$480\.00/);
   assert.match(row.final.report,outcome==='release'?/Latest verifiedYes/:/Latest verifiedNo/);
   if(stageTest){assert.deepEqual([...new Set(row.coaching.map(x=>x.stage))],outcome==='monitor'?['condition','outcome']:['condition','purchase','receipt','settlement','work','outcome']);assert.equal(row.final.actions.length,0);if(outcome==='unresolved')assert.match(row.final.heading,/Work remains unresolved/);console.log('D31_STAGE_COACH '+JSON.stringify({engine,width,outcome,stages:row.coaching.map(x=>x.stage),actions:row.trace.map(x=>x.action),final:row.final.report}));}else await toggle();
   assert.deepEqual(row.errors,[]);
   console.log('D30_GUIDE '+JSON.stringify({variant,width,outcome,initial:row.initial,actionGeometry:row.actionGeometry,trace:row.trace,final:row.final}));
  }catch(e){row.failure=compact(e.message);console.log('D30_GUIDE_ERROR '+JSON.stringify({variant,width,outcome,failure:row.failure}));}finally{await context.close();write();}
 }
}

async function residual(){
 const group=task.slice(9);
 for(const font of ['default','sans-serif','serif','monospace'])for(const width of [320,390,720,768,1440]){
  const {page,context}=await pageFor(width,width<500?844:900);
  const row={kind:'fallback',group,font,width,scale:200};report.rows.push(row);runtimeErrors(page,row);
  try{
   await loaded(page);
   // Deliberate broad user-font stress, not Windows font or browser zoom emulation.
   await page.evaluate(font=>{
    document.documentElement.style.fontSize='200%';
    if(font!=='default')for(const e of document.querySelectorAll('body,body *')){
     if(e instanceof HTMLElement&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))e.style.fontFamily=font;
    }
   },font);
   await page.evaluate(()=>document.fonts.ready);
   Object.assign(row,await page.evaluate(()=>{
    const selectors=['.component-heading h2','.component-views > label','.home-background h2','.home-evidence h2','.machine-times > span','.machine-readout > *','.home-feature-top > span','.home-index a','.home-method-path li','.home-decision-actions a','.bright-product figcaption','.header-inner .brand-copy strong','.nav-toggle','.theme-toggle'];
    const labels=[];for(const e of document.querySelectorAll(selectors.join(','))){
     const b=e.getBoundingClientRect(),s=getComputedStyle(e);if(!b.width||!b.height||s.visibility==='hidden')continue;
     const boxes=[];for(const n of e.childNodes){if(n.nodeType!==3||!n.textContent.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const t of r.getClientRects())boxes.push({left:t.left,right:t.right,top:t.top,bottom:t.bottom});}
     const clipped=boxes.some(t=>t.left<b.left-1||t.right>b.right+1||t.top<b.top-1||t.bottom>b.bottom+1);
     labels.push({tag:e.tagName,id:e.id,cls:typeof e.className==='string'?e.className:'',text:(e.innerText||'').trim().slice(0,100),font:s.fontFamily,fontSize:s.fontSize,client:e.clientWidth,scroll:e.scrollWidth,clipped,box:[b.x,b.y,b.width,b.height]});
    }
    return {docWidth:document.documentElement.scrollWidth,rootFont:getComputedStyle(document.documentElement).fontSize,labels};
   }));
   if(engine==='chromium'&&width===320){
    const cdp=await context.newCDPSession(page);
    try{await cdp.send('DOM.enable');await cdp.send('CSS.enable');const {root:doc}=await cdp.send('DOM.getDocument');row.actualFonts=[];for(const selector of ['h1','.component-heading h2','.home-background h2','.machine-times span']){const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:doc.nodeId,selector});if(nodeId)row.actualFonts.push({selector,fonts:(await cdp.send('CSS.getPlatformFontsForNode',{nodeId})).fonts});}}finally{await cdp.detach();}
   }
   assert.deepEqual(row.errors,[]);
   console.log('D30_STRESS '+JSON.stringify({group,engine,font,width,doc:row.docWidth,root:row.rootFont,labels:row.labels.length,clipped:row.labels.filter(x=>x.clipped).map(x=>[x.id||x.cls||x.tag,x.text,x.client,x.scroll]),actualFonts:row.actualFonts}));
  }catch(e){row.failure=compact(e.message);}finally{await context.close();write();}
 }
 for(const kind of ['fixture','home'])for(const script of [true,false])for(const direction of ['forward','reverse'])await keyboard(kind,script,direction);
 for(const row of report.rows.filter(x=>x.kind==='keyboard')){
  console.log('D30_FINAL_KEYBOARD '+JSON.stringify({group,engine,fixture:row.fixture,script:row.scriptEnabled,direction:row.direction,anchors:row.sequence.filter(x=>x.tag==='A').length,distinct: [...new Set(row.sequence.filter(x=>x.tag==='A').map(x=>x.href))].length,covered:row.sequence.filter(x=>x.visible&&x.inView&&x.covered).map(x=>[x.tag,x.text,x.href]),touch:row.touch,failure:row.failure}));
 }
}

async function detail(){
 const group=task.slice(7),tablet=group.startsWith('tablet-');
 for(const font of (tablet?[]:['default','sans-serif','monospace'])){
  const {page,context}=await pageFor(320,844);
  const row={kind:'detail-font',group,font};report.rows.push(row);runtimeErrors(page,row);
  try{
   await loaded(page);await page.evaluate(font=>{document.documentElement.style.fontSize='200%';if(font!=='default')for(const e of document.querySelectorAll('body,body *'))if(e instanceof HTMLElement&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))e.style.fontFamily=font;},font);
   await page.evaluate(()=>document.fonts.ready);
   Object.assign(row,await page.evaluate(()=>{
    const width=document.documentElement.clientWidth;
    const label=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className.trim()?'.'+e.className.trim().replace(/\s+/g,'.'):'');
    const info=e=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e);return {selector:label(e),box:[b.left,b.top+scrollY,b.right,b.bottom+scrollY],sw:e.scrollWidth,cw:e.clientWidth,overflowX:s.overflowX,overflowY:s.overflowY,position:s.position,display:s.display,font:s.fontFamily,whiteSpace:s.whiteSpace,wrap:s.overflowWrap,minWidth:s.minWidth,padding:s.padding};};
    const protrusions=[],clippedText=[],verticalOnly=[];
    for(const e of document.querySelectorAll('body *')){
     if(!(e instanceof HTMLElement)||!e.getClientRects().length||getComputedStyle(e).visibility==='hidden'||e.closest('.sr-only,.visually-hidden,.component-radio,.bright-radio'))continue;
     const b=e.getBoundingClientRect();if(!b.width||!b.height)continue;
     const anc=[];for(let p=e.parentElement;p;p=p.parentElement)anc.push(info(p));
     const clip=anc.find(a=>/^(auto|scroll|hidden|clip)$/.test(a.overflowX));
     const boxes=[];for(const n of e.childNodes){if(n.nodeType!==3||!n.textContent.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const t of r.getClientRects())boxes.push([t.left,t.top+scrollY,t.right,t.bottom+scrollY]);}
     const data={...info(e),text:(e.innerText||'').trim().replace(/\s+/g,' ').slice(0,80),boxes,ancestors:anc.slice(0,5)};
     if(!clip&&(b.right>width+.25||boxes.some(t=>t[2]>width+.25)||e.scrollWidth>e.clientWidth+.5&&b.left+e.scrollWidth>width+.25))protrusions.push(data);
     const self=info(e),clipAnc=[self,...anc].filter(a=>/^(auto|scroll|hidden|clip)$/.test(a.overflowX)||/^(hidden|clip)$/.test(a.overflowY));
     const blocked=boxes.some(t=>clipAnc.some(a=>(/^(hidden|clip)$/.test(a.overflowX)&&(t[0]<a.box[0]-1||t[2]>a.box[2]+1))||(/^(hidden|clip)$/.test(a.overflowY)&&(t[1]<a.box[1]-1||t[3]>a.box[3]+1))));
     if(blocked)clippedText.push(data);
     else if(boxes.some(t=>t[1]<b.top+scrollY-1||t[3]>b.bottom+scrollY+1)&&boxes.every(t=>t[0]>=b.left-1&&t[2]<=b.right+1))verticalOnly.push({selector:label(e),text:data.text});
    }
    return {width,doc:document.documentElement.scrollWidth,protrusions:protrusions.sort((a,b)=>Math.max(b.box[2],b.box[0]+b.sw,...b.boxes.map(x=>x[2]))-Math.max(a.box[2],a.box[0]+a.sw,...a.boxes.map(x=>x[2]))).slice(0,30),clippedText:clippedText.slice(0,30),verticalOnly:verticalOnly.slice(0,30)};
   }));
   assert.deepEqual(row.errors,[]);
   console.log('D30_DETAIL_FONT '+JSON.stringify({group,engine,font,width:row.width,doc:row.doc,protrusions:row.protrusions.slice(0,12).map(x=>[x.selector,x.text,x.box,x.sw,x.cw,x.boxes,x.ancestors.slice(0,2).map(a=>[a.selector,a.box,a.overflowX])]),clipped:row.clippedText.map(x=>[x.selector,x.text,x.ancestors.slice(0,3).map(a=>[a.selector,a.overflowX,a.overflowY])]),verticalOnly:row.verticalOnly}));
  }catch(e){row.failure=compact(e.message);console.log('D30_DETAIL_ERROR '+JSON.stringify({group,engine,kind:row.kind,font:row.font,script:row.script,direction:row.direction,failure:row.failure}));}finally{await context.close();write();}
 }
 for(const [width,height] of (tablet?[[720,900],[701,900],[768,900],[900,900]]:[[390,844],[320,844],[720,900]]))for(const script of [true,false])for(const direction of ['forward','reverse']){
  const {page,context}=await pageFor(width,height,{javaScriptEnabled:script,hasTouch:true});
  const row={kind:'focus-detail',group,width,height,script,direction,steps:[],captures:[]};report.rows.push(row);runtimeErrors(page,row);
  try{
   await loaded(page);
   for(let k=0;k<55;k++){
    const capturePair=(tablet&&engine==='firefox'&&width===720&&script&&direction==='reverse'&&k===47)||(engine==='chromium'&&width===390&&((!script&&((direction==='forward'&&k===20)||(direction==='reverse'&&[9,12,13,14,16,19].includes(k))))||(script&&direction==='forward'&&k===30)))||(engine==='firefox'&&width===320&&script&&direction==='reverse'&&k===22);
    if(capturePair){const file='before-'+group+'-'+direction+'-'+k+'.png';try{await page.screenshot({path:path.join(out,file),timeout:3500});row.captures.push({file,step:k,phase:'before'});}catch(e){row.captures.push({step:k,phase:'before',error:compact(e.message)});}}
    await page.keyboard.press(direction==='reverse'?'Shift+Tab':'Tab');
    // Bounded synchronous geometry stabilization; no animation frame dependency in no-script contexts.
    let last='',settled=false;
    for(let poll=0;poll<6;poll++){await new Promise(resolve=>setTimeout(resolve,50));const now=await page.evaluate(()=>{const e=document.activeElement,p=e instanceof HTMLInputElement&&e.type==='radio'&&e.labels?.length?e.labels[0]:e,r=p.getBoundingClientRect();return JSON.stringify([scrollX,scrollY,r.x,r.y,r.width,r.height]);});if(now===last){settled=true;break;}last=now;}
    const step=await page.evaluate(()=>{
     const e=document.activeElement,proxy=e instanceof HTMLInputElement&&e.type==='radio'&&e.labels?.length?e.labels[0]:e,b=proxy.getBoundingClientRect();
     const name=x=>x?(x.tagName.toLowerCase()+(x.id?'#'+x.id:'')+(typeof x.className==='string'&&x.className.trim()?'.'+x.className.trim().replace(/\s+/g,'.'):'')):null;
     let x1=Math.max(0,b.left),x2=Math.min(innerWidth,b.right),y1=Math.max(0,b.top),y2=Math.min(innerHeight,b.bottom);
     const ancestors=[];for(let a=proxy.parentElement;a;a=a.parentElement){const s=getComputedStyle(a),r=a.getBoundingClientRect();if(/^(auto|scroll|hidden|clip)$/.test(s.overflowX)){x1=Math.max(x1,r.left);x2=Math.min(x2,r.right);}if(/^(auto|scroll|hidden|clip)$/.test(s.overflowY)){y1=Math.max(y1,r.top);y2=Math.min(y2,r.bottom);}if(/^(auto|scroll|hidden|clip)$/.test(s.overflowX)||/^(auto|scroll|hidden|clip)$/.test(s.overflowY))ancestors.push([name(a),s.overflowX,s.overflowY,a.scrollLeft,a.scrollTop]);}
     const points=[];if(x2>x1&&y2>y1)for(const x of [.08,.25,.5,.75,.92])for(const y of [.08,.25,.5,.75,.92]){const hit=document.elementFromPoint(x1+(x2-x1)*x,y1+(y2-y1)*y);points.push({hit:name(hit),hitHref:hit?.closest('a')?.getAttribute('href')||null,hitText:(hit?.innerText||'').trim().replace(/\s+/g,' ').slice(0,70),own:!!hit&&proxy.contains(hit)});}
     const sticky=[...document.querySelectorAll('header.site-header,nav.home-contents')].map(a=>{const r=a.getBoundingClientRect(),s=getComputedStyle(a);return {target:name(a),position:s.position,box:[r.left,r.top,r.right,r.bottom],z:s.zIndex};});
     const cs=getComputedStyle(proxy);return {sticky,target:name(e),proxy:name(proxy),text:(e.innerText||'').trim().replace(/\s+/g,' ').slice(0,80),href:e.getAttribute('href'),focusVisible:e.matches(':focus-visible'),box:[b.left,b.top,b.right,b.bottom],intersection:[x1,y1,x2,y2],outline:[cs.outlineStyle,cs.outlineWidth,cs.outlineOffset],points,ancestors,scrollY,visible:points.some(p=>p.own)};
    });
    step.index=k;step.settled=settled;step.classification=step.visible?(step.points.every(p=>p.own)?'clear':'partial'):(step.intersection[2]<=step.intersection[0]||step.intersection[3]<=step.intersection[1]?'outside-or-clipped':'covered-or-sampling');
    row.steps.push(step);
    // Screenshot capture is diagnostic only and isolated to Chromium, due to prior WebKit CSP instrumentation failures.
    if(capturePair||(engine==='chromium'&&width===390&&step.target!=='body'&&step.target!=='html'&&(!step.visible||step.points.some(p=>!p.own))&&row.captures.length<16)){
     const file=`focus-${group}-${script?'script':'noscript'}-${direction}-${k}.png`;try{await page.screenshot({path:path.join(out,file),timeout:3500});row.captures.push({file,step:k,target:step.target,text:step.text,classification:step.classification});}catch(e){row.captures.push({step:k,error:compact(e.message)});}
    }
   }
   const relevant=row.steps.filter(x=>x.target!=='body'&&x.target!=='html'&&x.box[2]>x.box[0]&&x.box[3]>x.box[1]);
   console.log('D30_DETAIL_FOCUS '+JSON.stringify({group,engine,width,height,script,direction,steps:relevant.length,anchors:relevant.filter(x=>x.target?.startsWith('a')).length,zeroVisible:relevant.filter(x=>!x.visible).map(x=>({target:x.target,text:x.text,box:x.box,intersection:x.intersection,hits:[...new Set(x.points.map(p=>[p.hit,p.hitHref,p.hitText].join('|')))],ancestors:x.ancestors,sticky:x.sticky,settled:x.settled,classification:x.classification})),partial:relevant.filter(x=>x.visible&&x.points.some(p=>!p.own)).map(x=>[x.target,x.text,[...new Set(x.points.filter(p=>!p.own).map(p=>p.hit))]])}));
   assert.deepEqual(row.errors,[]);
  }catch(e){row.failure=compact(e.message);console.log('D30_DETAIL_ERROR '+JSON.stringify({group,engine,kind:row.kind,width,height,font:row.font,script:row.script,direction:row.direction,failure:row.failure}));}finally{await context.close();write();}
 }
 if(group==='refined')for(const script of [true,false])for(const width of [390,720]){
  const {page,context}=await pageFor(width,844,{javaScriptEnabled:script,hasTouch:true});
  const row={kind:'keyboard-navigation',group,width,script,steps:[]};report.rows.push(row);runtimeErrors(page,row);
  try{
   await loaded(page);
   const state=()=>page.evaluate(()=>{const e=document.activeElement,n=document.querySelector('.home-index');return {target:e.tagName.toLowerCase(),text:(e.innerText||'').trim().slice(0,80),href:e.getAttribute('href'),open:n.open,hash:location.hash,scrollY,header:document.querySelector('[data-header]').getBoundingClientRect().bottom};});
   const snap=async label=>{await new Promise(r=>setTimeout(r,140));const current=await state();row.steps.push({label,...current});return current;};
   const until=async selector=>{for(let i=0;i<85;i++){await page.keyboard.press('Tab');if(await page.evaluate(q=>document.activeElement.matches(q),selector))return;}throw Error('Native Tab target unavailable '+selector);};
   if(width===390){
    await until('.home-index summary');
    const initial=await snap('summary-focused');
    await page.keyboard.press('Enter');const toggled=await snap('enter-toggle');assert.notEqual(toggled.open,initial.open);
    if(!toggled.open){await page.keyboard.press('Enter');assert.equal((await snap('enter-reopen')).open,true);}
    await page.keyboard.press('Escape');const escaped=await snap('escape');
    if(script){assert.equal(escaped.open,false);assert.equal(escaped.target,'summary');}
    if(!escaped.open){await page.keyboard.press('Enter');assert.equal((await snap('enter-reopen-after-escape')).open,true);}
   }
   await until('.home-index a[href="#review-paths"]');const before=await snap('review-link-focused');assert.equal(before.href,'#review-paths');
   if(engine==='chromium')await page.screenshot({path:path.join(out,'fragment-before-'+width+'-'+script+'.png')});
   await page.keyboard.press('Enter');await page.waitForURL('**/#review-paths');const landing=await snap('fragment-landing');assert.equal(landing.hash,'#review-paths');
   const heading=await page.locator('#review-title').boundingBox();row.landing={heading,headerBottom:landing.header};
   if(engine==='chromium')await page.screenshot({path:path.join(out,'fragment-landing-'+width+'-'+script+'.png')});
   await page.goBack();await page.waitForURL(base);const back=await snap('history-return');assert.equal(back.hash,'');
   await page.keyboard.press('Shift+Tab');await snap('reverse-after-return');
   assert.deepEqual(row.errors,[]);console.log('D31_KEYBOARD_NAV '+JSON.stringify({engine,width,script,steps:row.steps,landing:row.landing}));
  }catch(e){row.failure=compact(e.message);console.log('D31_KEYBOARD_NAV_ERROR '+JSON.stringify({engine,width,script,steps:row.steps,failure:row.failure}));}finally{await context.close();write();}
 }
 if(tablet)return;
 // Orientation is a viewport simulation, not a physical sensor test.
 const {page,context}=await pageFor(390,844,{hasTouch:true});
 const row={kind:'orientation',group};report.rows.push(row);runtimeErrors(page,row);
 try{
  await loaded(page,base+'business-intelligence/aster-hall-service.html');
  await page.waitForFunction(()=>history.state?.factoryRoute==='hall'&&document.querySelector('[data-action="monitor"]'));
  const snap=()=>page.evaluate(()=>({status:document.querySelector('#hall-status').textContent,report:document.querySelector('#hall-outcome-report').textContent,url:location.href,actions:[...document.querySelectorAll('#hall-step-actions [data-action]')].map(x=>x.dataset.action)}));
  const before=await snap();
  await page.locator('[data-action="release"]').tap();await page.locator('#hall-preview').waitFor({state:'visible'});
  row.sizes=[];
  for(const [width,height] of [[844,390],[390,844]]){
   await page.setViewportSize({width,height});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.deepEqual(await snap(),before);
   assert.ok(await page.locator('#hall-preview').isVisible());
   row.sizes.push({width,height,doc:await page.evaluate(()=>document.documentElement.scrollWidth),cancel:await page.locator('#hall-cancel').boundingBox()});
  }
  await page.locator('#hall-cancel').tap();await page.locator('#hall-preview').waitFor({state:'hidden'});assert.deepEqual(await snap(),before);
  assert.deepEqual(row.errors,[]);console.log('D30_ORIENTATION '+JSON.stringify({group,engine,sizes:row.sizes,cancelParity:true}));
 }catch(e){row.failure=compact(e.message);console.log('D30_DETAIL_ERROR '+JSON.stringify({group,engine,kind:row.kind,font:row.font,script:row.script,direction:row.direction,failure:row.failure}));}finally{await context.close();write();}
}

(async()=>{try{
 await ready();browser=await pw[engine].launch({headless:true});report.browserVersion=browser.version();report.platformFontLimit='Chromium CDP reports actual platform glyph fonts for sampled selectors only; other engines expose computed family and loaded FontFace status, not actual glyph-font identity. Linux runner is not Windows; supported Windows keyboard settings remain untested.';
 if(task==='accessibility'){
  for(const [w,h] of [[319,844],[320,844],[321,844],[375,844],[390,844],[390,650],[599,844],[600,844],[601,844],[719,844],[720,844],[721,844],[768,900],[1440,900]])await geometry(w,h,200);
  for(const [w,h] of [[320,844],[390,844],[720,844],[1440,900]])await geometry(w,h,100);
  for(const kind of ['fixture','home'])for(const script of [true,false])for(const direction of ['forward','reverse'])await keyboard(kind,script,direction);
 }else if(task==='diagnosis'){
  for(const w of [320,720])await geometry(w,844,200);
  for(const row of report.rows){console.log('D30_OFFENDERS '+JSON.stringify({width:row.width,docWidth:row.docWidth,fonts:row.platformFonts||row.fonts,root:row.rootFont,offenders:row.uncontained?.slice(0,24).map(x=>({selector:x.selector,text:x.text,right:x.right,clientWidth:x.clientWidth,scrollWidth:x.scrollWidth,whiteSpace:x.whiteSpace,overflowWrap:x.overflowWrap,grid:x.grid,ancestors:x.ancestors.slice(0,4).map(a=>({selector:a.selector,right:a.right,clientWidth:a.clientWidth,scrollWidth:a.scrollWidth,grid:a.grid,minWidth:a.minWidth,overflowX:a.overflowX}))}))}));}
  if(engine==='chromium')for(const script of [true,false])for(const direction of ['forward','reverse'])await keyboard('home',script,direction);
  for(const row of report.rows.filter(x=>x.kind==='keyboard'))console.log('D30_KEYBOARD_DETAIL '+JSON.stringify({fixture:row.fixture,script:row.scriptEnabled,direction:row.direction,failure:row.failure,anchors:row.sequence.filter(x=>x.tag==='A').length,last:row.sequence.at(-1),touch:row.touch}));
 }else if(task.startsWith('reflow-')){
  const group=task.slice(7);
  const sizes=group==='all'||group==='control'||group==='final'?[[319,844],[320,844],[321,844],[375,844],[390,844],[390,650],[599,844],[600,844],[601,844],[679,844],[680,844],[681,844],[719,844],[720,844],[721,844],[768,900],[1440,900]]:[[320,844],[720,844]];
  for(const [w,h] of sizes)await geometry(w,h,200);
  if(group==='all'||group==='control'||group==='final')for(const [w,h] of [[320,844],[390,844],[720,844],[1440,900]])await geometry(w,h,100);
  for(const row of report.rows){
   const sections=row.uncontained?.filter(x=>/component-heading|home-background-grid|home-evidence-grid|machine-times|machine-readout|home-index|home-method-path|home-position|home-decision-actions/.test(x.selector)).map(x=>({selector:x.selector,right:x.right,client:x.clientWidth,scroll:x.scrollWidth}));
   console.log('D30_REFLOW '+JSON.stringify({group,engine,width:row.width,height:row.height,scale:row.scale,doc:row.docWidth,sections,beyond:row.uncontained?.filter(x=>x.right>row.width+1&&!/showcase-projects/.test(x.selector)).slice(0,8).map(x=>[x.selector,x.text,x.right]),failure:row.failure}));
  }
  if(group==='final'){for(const row of report.rows)assert.ok(row.docWidth<=row.width,'Combined reflow at '+row.width+' / '+row.scale);}
 }else if(task.startsWith('visual-reflow-')){
  const group=task.slice(14);
  for(const width of [320,720]) {
   const {page,context}=await pageFor(width,844);
   const row={kind:'visual-reflow',group,width};report.rows.push(row);runtimeErrors(page,row);
   try{
    await loaded(page);await page.evaluate(()=>{document.documentElement.style.fontSize='200%';});
    await page.evaluate(()=>document.fonts.ready);
    for(const [label,selector] of [['index','.home-contents'],['component','.component-heading'],['machine','.home-machine-proof'],['evidence','.home-evidence-grid'],['background','.home-background-grid'],['methods','.home-method-path']]){
     await page.locator(selector).evaluate(e=>e.scrollIntoView({block:'start'}));
     await page.screenshot({path:path.join(out,width+'-'+label+'.png')});
    }
    row.docWidth=await page.evaluate(()=>document.documentElement.scrollWidth);
    assert.deepEqual(row.errors,[]);
   }catch(e){row.failure=compact(e.message);}finally{await context.close();write();}
  }
 }else if(task==='visual-sheets'){
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  function sheet(name,heading,cells,width){
   for(const cell of cells)assert.ok(fs.existsSync(path.join(out,cell.file)),cell.file);
   const html='<!doctype html><html lang="en"><meta charset="utf-8"><title>'+esc(heading)+'</title><style>body{font:16px system-ui;margin:24px;background:#eef2f6;color:#152b42}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}figure{margin:0;background:white;padding:12px;border:1px solid #486074}figcaption{font-weight:bold;margin-bottom:8px}img{display:block;width:100%;height:auto;max-width:'+width+'px}</style><h1>'+esc(heading)+'</h1><p>Actual captures at matched viewport; fictional data; not independent visual acceptance.</p><main>'+cells.map(c=>'<figure><figcaption>'+esc(c.label)+'</figcaption><img src="'+esc(c.file)+'" alt="'+esc(c.label)+' actual browser capture"></figure>').join('')+'</main></html>';
   fs.writeFileSync(path.join(out,name+'.html'),html);report.rows.push({kind:'sheet',name,cells:cells.length});
  }
  for(const width of [390,1440])for(const [label,outcome] of [['opening','release'],['preview','release'],['exception','release'],['outcome','release']]){
   sheet('guide-'+width+'-'+label,'CA-01 '+width+'px · '+label,['control','A','B','C'].map(v=>({label:v,file:v+'/'+v+'-'+width+'-'+outcome+'-'+label+'.png'})),width);
  }
  for(const width of [320,720])for(const label of ['index','component','machine','evidence','background','methods']){
   sheet('reflow-'+width+'-'+label,'200% root text · '+width+'px · '+label,['before','after'].map(v=>({label:v,file:v+'/'+width+'-'+label+'.png'})),width);
  }
 }else if(task==='capture-diagnosis')await captureDiagnosis();else if(task==='cache-runtime')await cacheRuntime();else if(task.startsWith('detail-')){await detail();if(['detail-combined','detail-trial','detail-refined'].includes(task))for(const row of report.rows.filter(x=>x.kind==='detail-font'))assert.equal(row.doc,row.width,'Narrow substituted-font document fit');}else if(task.startsWith('residual-'))await residual();else if(task==='inventory')await inventory();else if(task.startsWith('guide-')||task.startsWith('visual-guide-')||task==='combined-guide'||task==='stage-guide-C')await guidedComparison();else throw Error('unknown task');
 report.collectionFailures=report.rows.filter(x=>x.failure).length;
 assert.ok(report.rows.length>0);assert.equal(report.collectionFailures,0,'Incomplete baseline collection; inspect retained evidence');
 }catch(e){report.failure=compact(e.message);console.error(e);process.exitCode=1;}finally{write();if(browser)await browser.close();server.kill();}
})();
