'use strict';
// D26 independent phone discovery, fallback typography and cache-selection proof.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{createServer}=require('node:http'),{randomInt,createHash}=require('node:crypto');
const pw=require(process.env.PLAYWRIGHT_MODULE),engine=process.env.BROWSER_ENGINE;
const root=path.resolve(process.argv[2]),control=path.resolve(process.argv[3]),task=process.argv[4],out=process.env.UX_OUTPUT;
const mount='/operations-automation-portfolio/',ports=[randomInt(7400,7500),randomInt(7500,7600)],base='http://127.0.0.1:'+ports[0]+mount;
const pairs=[['Try a business challenge','demos/#demo-library'],['Review business performance','business-intelligence/management-overview.html?review=1#management-review-guide']];
const digest=b=>createHash('sha256').update(b).digest('hex'),rows=[];
const report={task,engine,scope:'automated loopback browser evidence; not human/physical-device or field acceptance',rows};
fs.mkdirSync(out,{recursive:true});
const serve=(dir,p)=>spawn(process.execPath,['tools/serve.mjs'],{cwd:dir,env:{...process.env,PORT:String(p),BASE_PATH:mount.slice(0,-1)},stdio:'ignore'});
const children=[serve(root,ports[0]),serve(control,ports[1])];
let browser,proxy;
const ready=async url=>{for(let i=0;i<100;i++){try{if((await fetch(url)).ok)return;}catch{}await new Promise(r=>setTimeout(r,100));}throw Error('preview not ready');};
const nav=page=>page.getByRole('navigation',{name:'More decisions and evidence',exact:true});
const links=(page,name)=>nav(page).getByRole('link',{name,exact:true});
const geom=loc=>loc.evaluate(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el),range=document.createRange();range.selectNodeContents(el);return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom,docY:r.y+scrollY,font:s.fontFamily,weight:s.fontWeight,size:s.fontSize,lines:new Set([...range.getClientRects()].filter(r=>r.width&&r.height).map(r=>Math.round(r.top))).size};});
const pageFor=async(width,height,extra={})=>{const page=await browser.newPage({viewport:{width,height},hasTouch:width<=600,reducedMotion:'reduce',...extra});page.setDefaultTimeout(10000);return page;};
async function inspect(page,width,height){
 assert.equal(await nav(page).count(),1,'unique decision navigation');
 assert.equal(await nav(page).getByRole('link').count(),2,'exact two links');
 const result=[];
 for(const [name,href] of pairs){
  const l=links(page,name);assert.equal(await page.getByRole('link',{name,exact:true}).count(),1,'unique accessible link '+name);
  assert.equal(await l.getAttribute('href'),href,'exact target '+name);
  assert.ok(await l.isVisible(),'visible '+name);
  const g=await geom(l);assert.ok(g.h>=44&&g.w>0&&g.x>=-1&&g.x+g.w<=width+1,'target geometry '+JSON.stringify(g));
  assert.ok(g.y>=0&&g.bottom<=(width<=600?height*2:height)+1,'target beyond discovery bound '+JSON.stringify(g));
  result.push({name,href,...g});
 }
 return result;
}
async function topLoad(page,url=base){await page.goto(url,{waitUntil:'load'});await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>scrollTo(0,0));assert.equal(await page.evaluate(()=>scrollY),0);}
async function clearHit(l){
 return l.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.top>=0&&r.bottom<=innerHeight+1&&!!hit&&el.contains(hit);});
}
async function checkProfile(width,height,theme,extra={}){
 const page=await pageFor(width,height,{colorScheme:theme,forcedColors:extra.forced?'active':'none',reducedMotion:extra.motion?'no-preference':'reduce'});
 const row={width,height,theme,...extra,errors:[]};rows.push(row);
 page.on('pageerror',e=>row.errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/content security policy|violates the following/i.test(m.text()))row.errors.push('CSP');});
 try{
  await topLoad(page);
  if(extra.text)await page.evaluate(()=>document.documentElement.style.fontSize='200%');
  if(extra.heavy)await page.evaluate(()=>{for(const e of document.querySelectorAll('.home-position,.home-position a,.home-decision-links a'))e.style.fontWeight='800';});
  await page.evaluate(()=>document.fonts.ready);
  row.docWidth=await page.evaluate(()=>document.documentElement.scrollWidth);
  assert.ok(row.docWidth<=width+1,'horizontal overflow '+row.docWidth);
  row.opening=await Promise.all(['.home-decision-entry','.home-factory-entry','.home-position a[href="resume/"]'].map(s=>geom(page.locator(s))));
  row.art=await geom(page.locator('#home-assets-panel .bright-product img'));
  if(!extra.text){
   row.moved=await inspect(page,width,height);
   if(width<=600){for(const g of row.opening)assert.ok(g.y>=0&&g.bottom<=height+1&&g.h>=44,'primary opening geometry '+JSON.stringify(g));}
   if(width===390&&height===844&&!extra.heavy&&!extra.forced)assert.ok(row.art.y<=445,'artwork begins late '+row.art.y);
  }else{
   for(const [name,href] of pairs){const l=links(page,name);assert.equal(await l.count(),1);assert.equal(await l.getAttribute('href'),href);assert.ok(await l.isVisible());}
  }
  if(extra.axe){await page.evaluate(fs.readFileSync(process.env.AXE_CORE_PATH,'utf8'));const violations=await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));row.axe=violations;assert.deepEqual(violations,[]);}
  assert.deepEqual(row.errors,[]);
 }catch(e){row.failure=e.message;}finally{await page.close();}
}
async function traversal(width,height,name,href,kind){
 const page=await pageFor(width,height,{javaScriptEnabled:kind!=='no-script'});const row={width,height,name,kind};rows.push(row);
 try{
  if(kind==='no-script'){
   // Disabled page scripting in Firefox can leave promise-returning evaluation pending.
   // Poll synchronous font status from the Node runner; never await a page promise.
   await page.goto(base,{waitUntil:'load',timeout:15000});
   console.log('D26_STAGE no-script navigation loaded');
   let status;
   for(let i=0;i<40;i++){status=await page.evaluate(()=>document.fonts.status);if(status==='loaded')break;await new Promise(r=>setTimeout(r,100));}
   assert.equal(status,'loaded');
   console.log('D26_STAGE no-script fonts loaded');
   assert.equal(await page.evaluate(()=>scrollY),0);
  }else await topLoad(page);
  console.log('D26_STAGE '+kind+' loaded');const l=links(page,name);row.initial=await geom(l);
  assert.equal(await l.getAttribute('href'),href);
  assert.ok(row.initial.h>=44&&row.initial.bottom<=2*height+1);
  if(kind==='keyboard'){
   const sequence=[];
   for(let j=0;j<80;j++){await page.keyboard.press('Tab');const active=await page.evaluate(()=>({text:document.activeElement?.textContent?.trim().slice(0,100),href:document.activeElement?.getAttribute('href')}));sequence.push(active);if(active.text===name&&active.href===href)break;}
   row.sequence=sequence;assert.equal(sequence.at(-1).href,href);assert.equal(sequence.at(-1).text,name);
   assert.ok(await l.evaluate(e=>e===document.activeElement));
   assert.ok(await clearHit(l),'focused target obstructed');
   row.scroll=await page.evaluate(()=>scrollY);assert.ok(row.scroll<=height+1);
   await page.keyboard.press('Enter');
  }else{
   // Natural wheel scroll followed by an actual touchscreen activation on touch contexts.
   const target=Math.max(0,row.initial.bottom-height+8);assert.ok(target<=height+1);
   if(target>0){if(kind==='no-script'){await l.scrollIntoViewIfNeeded();}else{await page.mouse.move(width/2,height/2);await page.mouse.wheel(0,target);await page.waitForFunction(n=>scrollY>=Math.min(n-2,document.documentElement.scrollHeight-innerHeight),target);}}
   assert.ok(await clearHit(l),'scrolled target obstructed');
   row.scroll=await page.evaluate(()=>scrollY);assert.ok(row.scroll<=height+1);
   const g=await geom(l);await page.touchscreen.tap(g.x+g.w/2,g.y+g.h/2);
  }
  console.log('D26_STAGE '+kind+' activated');const expected=new URL(href,base);if(name===pairs[1][0]&&kind!=='no-script')expected.search='';
  await page.waitForURL(expected.href);
  if(name===pairs[1][0]&&kind!=='no-script')await page.waitForFunction(()=>history.state?.factoryRoute==='management'&&document.querySelector('#management-review-guide')?.open);
  row.destination=page.url().replace(base,'');console.log('D26_STAGE '+kind+' destination '+row.destination);
  await page.goBack();await page.waitForURL(base);assert.equal(await nav(page).count(),1);
  await page.goForward();await page.waitForURL(expected.href);await page.goBack();await page.waitForURL(base);console.log('D26_STAGE '+kind+' history complete');
 }catch(e){row.failure=e.message;}finally{await page.close();}
}
async function negative(){
 for(const kind of ['missing','duplicate','hidden','wrong-target','too-distant']){
  const page=await pageFor(390,844);const row={negative:kind};rows.push(row);
  try{await topLoad(page);await inspect(page,390,844);await page.evaluate(kind=>{const nav=document.querySelector('.home-decision-links'),a=nav.querySelector('a');if(kind==='missing')a.remove();if(kind==='duplicate')nav.append(a.cloneNode(true));if(kind==='hidden')a.hidden=true,a.style.display='none';if(kind==='wrong-target')a.href='resume/';if(kind==='too-distant')nav.style.marginTop='2000px';},kind);
   let rejected=false;try{await inspect(page,390,844);}catch(e){rejected=true;row.rejected=e.message;}assert.ok(rejected,'negative control did not fail');
  }catch(e){row.failure=e.message;}finally{await page.close();}
 }
 const page=await pageFor(390,844);try{await topLoad(page,'http://127.0.0.1:'+ports[1]+mount);for(const [name] of pairs)assert.equal(await page.locator('.home-position').getByRole('link',{name,exact:true}).count(),1);await topLoad(page);for(const [name] of pairs){assert.equal(await page.locator('.home-position').getByRole('link',{name,exact:true}).count(),0);assert.equal(await links(page,name).count(),1);}rows.push({oldSelector:'baseline accepted; relocation rejected'});}finally{await page.close();}
}
async function visuals(){
 for(const [width,height] of [[390,844],[390,650],[1440,900]])for(const theme of ['light','dark'])for(const [label,url] of [['control','http://127.0.0.1:'+ports[1]+mount],['candidate',base]]){
  const page=await pageFor(width,height,{colorScheme:theme});const row={visual:label,width,height,theme};rows.push(row);
  try{await topLoad(page,url);const prefix=label+'-'+width+'x'+height+'-'+theme;await page.screenshot({path:path.join(out,prefix+'-initial.png'),animations:'disabled'});await page.evaluate(()=>scrollBy(0,innerHeight));await page.screenshot({path:path.join(out,prefix+'-scrolled.png'),animations:'disabled'});}catch(e){row.failure=e.message;}finally{await page.close();}
 }
}
async function cache(){
 let phase='control';const originPort=randomInt(7600,7700),hits=[];
 proxy=createServer(async(req,res)=>{try{const p=phase==='control'?ports[1]:ports[0],u=new URL(req.url,'http://127.0.0.1:'+p);const response=await fetch(u);const bytes=Buffer.from(await response.arrayBuffer()),isCSS=/\/assets\/(?:bright-home|home)\.css$/.test(u.pathname);if(isCSS)hits.push({phase,path:u.pathname+u.search,digest:digest(bytes)});res.writeHead(response.status,{'Content-Type':response.headers.get('content-type')||'text/plain','Cache-Control':isCSS?'public, max-age=86400':'no-store','X-Content-Type-Options':'nosniff'});res.end(bytes);}catch{res.writeHead(500);res.end();}});
 await new Promise(r=>proxy.listen(originPort,'127.0.0.1',r));const url='http://127.0.0.1:'+originPort+mount;
 const warm=await pageFor(390,844);
 const verify=async(page,kind,reload=false)=>{
  const row={cache:kind,phase};rows.push(row);
  if(reload)await page.reload({waitUntil:'load'});else await topLoad(page,url);
  const style=await page.evaluate(()=>[...document.styleSheets].filter(s=>/\/assets\/(?:bright-home|home)\.css\?/.test(s.href||'')).map(s=>({href:s.href,rule:[...s.cssRules].some(r=>r.cssText.includes('.home-decision-links')||r.cssText.includes('.home-machine-proof > *'))})));
  assert.equal(style.length,2);const version=phase==='control'?'20261217.ux01':'20261217.ux02';
  for(const s of style){assert.equal(new URL(s.href).search,'?v='+version);assert.equal(s.rule,phase==='candidate');const f=new URL(s.href).pathname.slice(mount.length),expected=digest(fs.readFileSync(path.join(phase==='control'?control:root,f)));assert.ok(hits.some(h=>h.path===new URL(s.href).pathname+'?v='+version&&h.digest===expected),'exact stylesheet response bytes');}
  row.styles=style.map(x=>({path:new URL(x.href).pathname+new URL(x.href).search,rule:x.rule}));row.network=hits.slice();assert.equal(await nav(page).count(),phase==='candidate'?1:0);
 };
 try{await verify(warm,'baseline warm');phase='candidate';await verify(warm,'upgrade');await verify(warm,'reload',true);const cold=await pageFor(390,844);try{await verify(cold,'candidate cold');}finally{await cold.close();}phase='control';await verify(warm,'reverse');await verify(warm,'reverse reload',true);}finally{await warm.close();}
}

const bounded=async(label,fn,ms=40000)=>{
 console.log('D26_BEGIN '+label);
 let timer;
 try{const result=await Promise.race([fn(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('watchdog '+label)),ms);})]);console.log('D26_END '+label);return result;}
 finally{clearTimeout(timer);}
};
async function fontProof(){
 const sel=['.home-position h1','.home-intro-lead','.home-decision-entry','.home-factory-entry','.home-position a[href="resume/"]','.home-feature figcaption a'];
 for(const [label,url] of [['control','http://127.0.0.1:'+ports[1]+mount],['candidate',base]])for(const [width,height,style] of [[390,844,'normal'],[390,844,'double'],[390,844,'heavy'],[390,844,'fallback'],[1440,900,'normal'],[1440,900,'double']]){
  const page=await pageFor(width,height);const row={fontProof:label,width,height,style,fonts:[]};rows.push(row);
  try{
   await topLoad(page,url);
   if(style==='double')await page.evaluate(()=>document.documentElement.style.fontSize='200%');
   if(style==='heavy'||style==='fallback')await page.evaluate(style=>{for(const el of document.querySelectorAll('.home-position,.home-position a,.home-decision-links a,.home-machine-proof')){if(style==='heavy')el.style.fontWeight='800';else el.style.fontFamily='system-ui, sans-serif';}},style);
   await page.evaluate(()=>document.fonts.ready);
   const cdp=await page.context().newCDPSession(page);await cdp.send('DOM.enable');await cdp.send('CSS.enable');const {root:doc}=await cdp.send('DOM.getDocument');
   for(const selector of sel){
    const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:doc.nodeId,selector});assert.ok(nodeId,selector);
    const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});assert.ok(fonts.length,selector);
    const l=page.locator(selector);const g=await geom(l);assert.ok(g.w>0&&g.h>0&&g.lines>0,selector);
    const wrapping=await l.evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);return [...r.getClientRects()].filter(r=>r.width&&r.height).every(r=>r.left>=-1&&r.right<=innerWidth+1);});
    row.fonts.push({selector,fonts,geometry:g,wrapping});
    if(label==='candidate')assert.ok(wrapping,'label exceeds viewport '+selector);
   }
   row.scrollWidth=await page.evaluate(()=>document.documentElement.scrollWidth);
   if(label==='candidate'){assert.ok(row.scrollWidth<=width+1);for(const [name,href] of pairs){const l=links(page,name);assert.equal(await l.getAttribute('href'),href);assert.ok(await l.isVisible());}}
   await cdp.detach();
   console.log('D26_FONT '+JSON.stringify(row));
  }catch(e){row.failure=e.message;console.log('D26_FONT '+JSON.stringify(row));}finally{await page.close();}
 }
}
async function zoomProof(){
 // Chromium's actual tab zoom API, not CSS zoom, pinch zoom, or device scale emulation.
 // Ephemeral local extension generated under the runner temp, no network or host permissions.
 const ext=path.join(out,'zoom-fixture'),profile=path.join(process.env.RUNNER_TEMP,'d26-zoom-profile');
 fs.mkdirSync(ext,{recursive:true});
 fs.writeFileSync(path.join(ext,'manifest.json'),JSON.stringify({manifest_version:3,name:'Local tab zoom diagnostic',version:'1.0.0',background:{service_worker:'worker.js'}}));
 fs.writeFileSync(path.join(ext,'worker.js'),'chrome.runtime.onInstalled.addListener(()=>{});');
 let ctx;
 const row={zoom:'Chromium tabs.setZoom',checks:[]};rows.push(row);
 try{
  ctx=await pw.chromium.launchPersistentContext(profile,{channel:'chromium',headless:true,viewport:null,args:['--window-size=800,900','--disable-extensions-except='+ext,'--load-extension='+ext]});
  const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:10000});
  const page=ctx.pages()[0]||await ctx.newPage();await topLoad(page);
  const apply=async(factor)=>worker.evaluate(async factor=>{const tabs=await chrome.tabs.query({active:true,currentWindow:true});if(tabs.length!==1)throw Error('active tab ambiguous');await chrome.tabs.setZoom(tabs[0].id,factor);return chrome.tabs.getZoom(tabs[0].id);},factor);
  const metrics=()=>page.evaluate(()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,scrollWidth:document.documentElement.scrollWidth,visualScale:visualViewport.scale}));
  assert.equal(await apply(1),1);const initial=await metrics();row.checks.push({factor:1,...initial});
  assert.equal(await apply(2),2);await page.waitForFunction(w=>innerWidth<=w*.55,initial.width,{timeout:8000});const doubled=await metrics();row.checks.push({factor:2,...doubled});
  assert.ok(doubled.width>=initial.width*.45&&doubled.width<=initial.width*.55,'actual tab reflow');
  assert.ok(doubled.scrollWidth<=doubled.width+1,'zoom overflow');
  for(const [name,href] of pairs){const l=links(page,name);assert.equal(await l.getAttribute('href'),href);assert.ok(await l.isVisible());}
  for(const selector of ['.home-decision-entry','.home-factory-entry','.home-position a[href="resume/"]']){const l=page.locator(selector);assert.ok(await l.isVisible());const g=await geom(l);assert.ok(g.w>0&&g.h>=44&&g.x>=0&&g.x+g.w<=doubled.width+1);}
  await page.screenshot({path:path.join(out,'actual-tab-zoom-200.png')});
  assert.equal(await apply(1),1);await page.waitForFunction(w=>Math.abs(innerWidth-w)<=1,initial.width,{timeout:8000});
  row.restored=await metrics();
 }catch(e){row.failure=e.message;}
 finally{if(ctx)await ctx.close();fs.rmSync(ext,{recursive:true,force:true});fs.rmSync(profile,{recursive:true,force:true});console.log('D26_ZOOM '+JSON.stringify(row));}
}

(async()=>{try{
 await ready(base);await ready('http://127.0.0.1:'+ports[1]+mount);if(task!=='zoom')browser=await pw[engine].launch();
 if(task==='fonts')await bounded('font-proof',fontProof,180000);
 else if(task==='zoom')await bounded('tab-zoom',zoomProof,90000);
 else if(task==='ff-profiles'){
  for(const [w,h] of [[320,844],[375,844],[390,844],[390,650],[720,900],[768,900],[1440,900]])for(const theme of ['light','dark'])await bounded('profile '+w+'x'+h+' '+theme,()=>checkProfile(w,h,theme,{axe:w===390&&h===844}));
  for(const extra of [{text:true},{heavy:true},{forced:true},{motion:true}])await bounded('profile '+JSON.stringify(extra),()=>checkProfile(390,844,'light',extra));
 }else if(['ff-keyboard','ff-touch','ff-noscript'].includes(task)){
  const kind={'ff-keyboard':'keyboard','ff-touch':'touch','ff-noscript':'no-script'}[task];
  for(const [w,h] of [[320,844],[375,844],[390,844],[390,650]])for(const [name,href] of pairs)await bounded(kind+' '+w+'x'+h+' '+name,()=>traversal(w,h,name,href,kind),60000);
 }else if(task==='ff-negative')await bounded('negative controls',negative,90000);
 else if(task==='layout'){
  for(const [w,h] of [[320,844],[375,844],[390,844],[390,650],[720,900],[768,900],[1440,900]])for(const theme of ['light','dark'])await checkProfile(w,h,theme,{axe:w===390&&h===844});
  for(const extra of [{text:true},{heavy:true},{forced:true},{motion:true}])await checkProfile(390,844,'light',extra);
  for(const [w,h] of [[320,844],[375,844],[390,844],[390,650]])for(const [name,href] of pairs)for(const kind of ['keyboard','touch','no-script'])await traversal(w,h,name,href,kind);
  await negative();
 }else if(task==='visual')await visuals();else if(task==='cache')await cache();else throw Error('unknown task');
 const failures=rows.filter(r=>r.failure);console.log(JSON.stringify({task,engine,rows:rows.length,failures}));assert.deepEqual(failures,[]);
 }finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');for(const child of children)child.kill();if(proxy)proxy.close();if(browser)await bounded('browser close',()=>browser.close(),15000);}
})().catch(e=>{console.error(e);process.exit(1);});
