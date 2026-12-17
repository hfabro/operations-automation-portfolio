'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {spawn,execFileSync}=require('node:child_process');
const {randomInt,createHash}=require('node:crypto');
const pw=require(process.env.PLAYWRIGHT_MODULE);
const root=path.resolve(process.argv[2]);
const task=process.argv[3];
const engine=process.env.BROWSER_ENGINE;
const out=process.env.UX_OUTPUT;
const mount='/operations-automation-portfolio';
const port=randomInt(7600,8900);
const base='http://127.0.0.1:'+port+mount+'/';
fs.mkdirSync(out,{recursive:true});
const report={task,engine,variant:process.env.VARIANT,source:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),tree:execFileSync('git',['rev-parse','HEAD^{tree}'],{cwd:root,encoding:'utf8'}).trim(),boundary:'Cold loopback study; automated layout observations, not human or field performance.',rows:[]};
const server=spawn(process.execPath,['tools/serve.mjs'],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:'ignore'});
let browser;
function save(){fs.writeFileSync(path.join(out,'observations.json'),JSON.stringify(report,null,2)+'\n');}
async function ready(){for(let j=0;j<100;j++){if(server.exitCode!==null)throw Error('preview exited');try{if((await fetch(base)).ok)return;}catch{}await new Promise(r=>setTimeout(r,100));}throw Error('preview timeout');}
async function observe(route,profile,capture=false){
 const row={route,...profile,errors:[],cspEvents:[],consoleCsp:[]};let phase='initial';report.rows.push(row);
 const {width,height,theme,js=true,forcedColors='none',mediaFailure=false,textScale=false}=profile;
 const context=await browser.newContext({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce',forcedColors,javaScriptEnabled:js,deviceScaleFactor:1,hasTouch:width<500});
 try{
 const page=await context.newPage();
 await page.addInitScript(()=>{window.__d24Csp=[];document.addEventListener('securitypolicyviolation',e=>{const clean=v=>String(v||'').replace(/http:\/\/127\.0\.0\.1:\d+/g,'[loopback]');window.__d24Csp.push({directive:e.effectiveDirective,blocked:clean(e.blockedURI),source:clean(e.sourceFile),line:e.lineNumber,column:e.columnNumber,disposition:e.disposition});});});
 if(js)await page.addInitScript(()=>{window.__d24Lab={lcp:null,cls:0};try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.__d24Lab.lcp=e.startTime;}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__d24Lab.cls+=e.value;}).observe({type:'layout-shift',buffered:true});}catch{}});
 page.on('pageerror',()=>row.errors.push('pageerror'));
 page.on('response',r=>{if(r.status()>=400)row.errors.push('HTTP '+r.status()+' '+new URL(r.url()).pathname)});
 page.on('console',m=>{if(m.type()==='error'&&/content security policy|violates the following/i.test(m.text())){row.errors.push('CSP violation');row.consoleCsp.push({phase,message:m.text().replace(/http:\/\/127\.0\.0\.1:\d+/g,'[loopback]').slice(0,500)});}});
 if(mediaFailure)await page.route('**/*',r=>r.request().resourceType()==='image'?r.abort():r.continue());
 phase='navigation';const response=await page.goto(new URL(route,base).href,{waitUntil:'load',timeout:25000});
 row.http=response.status();
 if(js&&route.includes('aster-hall-service.html'))await page.locator('#hall-step-actions [data-action]').first().waitFor({timeout:12000});
 if(textScale)await page.evaluate(()=>document.documentElement.style.fontSize='200%');
 if(profile.heavy)await page.evaluate(()=>{for(const e of document.querySelectorAll('.home-position,.home-position a,.d25-other-paths a'))e.style.fontWeight='800';});
 await page.evaluate(()=>document.fonts.ready);
 row.layout=await page.evaluate(()=>{
 const rect=e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y+scrollY),w:Math.round(r.width),h:Math.round(r.height)}};
 const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
 const describe=e=>{
 const r=document.createRange();r.selectNodeContents(e);
 const lines=new Set(Array.from(r.getClientRects()).filter(v=>v.width>0&&v.height>0).map(v=>Math.round(v.top)));
 return {text:(e.innerText||e.textContent||'').trim().slice(0,160),href:e.getAttribute('href'),...rect(e),lines:lines.size,aboveFold:e.getBoundingClientRect().bottom<=innerHeight&&e.getBoundingClientRect().top>=0};
 };
 const main=document.querySelector('main');
 const actions=Array.from(document.querySelectorAll('.home-decision-actions a,.d24-more a,.d25-other-paths a,.home-quick-links a,.bright-exhibit>label,#hall-step-actions button')).filter(visible).map(describe);
 const first=main&&Array.from(main.querySelectorAll('a[href],button,summary')).filter(visible).slice(0,8).map(describe);
 const image=document.querySelector('#home-assets-panel .bright-product img');
 const evidence=document.querySelector('#hall-step-evidence');
 const overflowElements=document.documentElement.scrollWidth>innerWidth?Array.from(document.querySelectorAll('body *')).filter(e=>visible(e)&&e.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(e=>({tag:e.tagName,id:e.id||null,cl:typeof e.className==='string'?e.className.slice(0,80):null,right:Math.round(e.getBoundingClientRect().right)})):[];
 const metrics=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return {tag:e.tagName,id:e.id,cl:typeof e.className==='string'?e.className:null,w:Math.round(r.width),right:Math.round(r.right),client:e.clientWidth,scroll:e.scrollWidth,overflow:s.overflowX,minWidth:s.minWidth,maxWidth:s.maxWidth,display:s.display,font:s.fontFamily,weight:s.fontWeight,fontSize:s.fontSize};};
 const project=Array.from(document.querySelectorAll('.home-work,#selected-demos,.showcase-filter,.showcase-filter > [role="group"],.gallery-navigation,.showcase-projects,.home-project:first-of-type,.home-project:first-of-type .showcase-project-copy,.home-project:first-of-type img')).map(metrics);
 const externalOverflow=Array.from(document.querySelectorAll('body *')).filter(e=>visible(e)&&e.getBoundingClientRect().right>innerWidth+1&&!e.closest('.showcase-projects')).slice(0,20).map(metrics);
 const typography=Array.from(document.querySelectorAll('.home-position h1,.home-position .home-intro-lead,.home-position a,.d25-other-paths a')).map(e=>({...metrics(e),text:e.textContent.trim().slice(0,100)}));
 const fonts=Array.from(document.fonts).map(f=>({family:f.family,status:f.status,weight:f.weight}));
 return {project,externalOverflow,typography,fonts,lab:window.__d24Lab||null,overflowElements,viewport:{width:innerWidth,height:innerHeight},scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,title:document.title,heading:document.querySelector('h1')?.innerText||null,first,actions,illustration:image?rect(image):null,evidence:evidence?rect(evidence):null,bodyClass:document.body.className,navLinks:Array.from(document.querySelectorAll('header a[href]')).map(e=>e.getAttribute('href')),guide:document.querySelector('#hall-step-heading')?.innerText||null};
 });
 if(task==='font-proof'){
 const cdp=await context.newCDPSession(page);
 try{
  await cdp.send('DOM.enable');await cdp.send('CSS.enable');const {root:doc}=await cdp.send('DOM.getDocument');
  row.platformFonts=[];
  for(const selector of ['.home-position h1','.home-intro-lead','.home-decision-entry','.home-position a[href="resume/"]','.home-feature figcaption a']){
   const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:doc.nodeId,selector});assert.ok(nodeId,selector);
   const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});assert.ok(fonts.length,selector);
   const layout=await page.locator(selector).evaluate(e=>{const s=getComputedStyle(e),r=document.createRange();r.selectNodeContents(e);return {fontFamily:s.fontFamily,fontWeight:s.fontWeight,fontSize:s.fontSize,lines:new Set([...r.getClientRects()].filter(x=>x.width>0&&x.height>0).map(x=>Math.round(x.top))).size}});
   row.platformFonts.push({selector,fonts,...layout});
  }
  console.log('D25_PLATFORM_FONTS '+JSON.stringify({variant:process.env.VARIANT,width,height,theme,heavy:!!profile.heavy,textScale:!!textScale,platformFonts:row.platformFonts}));
 }finally{await cdp.detach()}
 }
 phase='pre-capture';row.cspBefore=await page.evaluate(()=>window.__d24Csp||[]);if(capture&&task!=='diagnostic'){phase='capture';const slug=route==='./'?'home':'hall';const id=[slug,width,height,theme,js?'js':'nojs',forcedColors,mediaFailure?'missing':'normal',textScale?'large':profile.heavy?'heavy':'default'].join('-');try{await page.screenshot({path:path.join(out,id+'.png'),timeout:15000});await page.evaluate(()=>scrollBy(0,innerHeight));await page.screenshot({path:path.join(out,id+'-scrolled.png'),timeout:15000});}catch(e){row.captureFailure=String(e.message).split('\n')[0].slice(0,300);}}
 if(task==='sheet-guide'&&capture&&js){
  phase='capture';const summary=page.locator('#hall-case-record > summary');await summary.click();await summary.scrollIntoViewIfNeeded();
  await page.screenshot({path:path.join(out,['hall',width,height,theme,'open'].join('-')+'.png'),timeout:15000});
  assert.ok(await summary.evaluate(e=>e.parentElement.open));await summary.click();
 }
 phase='post-capture';row.cspAfter=await page.evaluate(()=>window.__d24Csp||[]);if((task==='guide'||task==='csp-guide')&&js&&width===390&&theme==='light'){phase='disclosure';
 const summary=page.locator('#hall-case-record > summary');
 const snapshot=()=>page.evaluate(()=>({actions:Array.from(document.querySelectorAll('#hall-step-actions [data-action]')).map(x=>x.dataset.action),heading:document.querySelector('#hall-step-heading')?.textContent,evidence:document.querySelector('#hall-step-evidence')?.textContent,progress:document.querySelector('#hall-progress')?.textContent}));
 const before=await snapshot();
 await summary.click();
 assert.ok(await page.locator('#hall-condition-help').isVisible());
 assert.deepEqual(await snapshot(),before);
 await page.setViewportSize({width:768,height:900});
 assert.deepEqual(await snapshot(),before);
 await summary.click();assert.deepEqual(await snapshot(),before);
 await page.locator('[data-action="release"]').click();
 await page.getByRole('dialog').waitFor();
 await page.getByRole('button',{name:'Cancel',exact:true}).click();
 assert.deepEqual(await snapshot(),before);
 row.disclosureReadOnly=true;
 if((process.env.VARIANT?.startsWith('G2')||process.env.VARIANT==='paired-reflow2')) {
   await summary.click();assert.ok(await page.locator('#hall-condition-help').isVisible());
   const button=page.locator('[data-action="monitor"]');await button.click();await page.getByRole('dialog').waitFor();await page.locator('#hall-confirm').click();await page.getByRole('dialog').waitFor({state:'hidden'});
   assert.equal(await page.locator('#hall-condition-help').isVisible(),false);
   assert.ok(await page.locator('#hall-outcome').isVisible());
   row.monitorHelpHidden=true;
 }
 row.cspAfterInteraction=await page.evaluate(()=>window.__d24Csp||[]);
 }
 }catch(e){row.failure=String(e.message).split('\n')[0].slice(0,300);}
 finally{await context.close();save();}
}
(async()=>{try{
 await ready();browser=await pw[engine].launch({timeout:30000});report.browser=browser.version();
 if(task==='font-proof'){
 for(const profile of [{width:390,height:844,theme:'light'},{width:390,height:650,theme:'light'},{width:390,height:844,theme:'dark'},{width:390,height:844,theme:'light',heavy:true},{width:390,height:844,theme:'light',textScale:true},{width:1440,height:900,theme:'light'}])await observe('./',profile,false);
 }else if(task==='sheet-home'||task==='sheet-guide'){
 for(const [width,height] of [[390,844],[1440,900]])for(const theme of ['light','dark'])await observe(task==='sheet-home'?'./':'business-intelligence/aster-hall-service.html',{width,height,theme},true);
 if(task==='sheet-home')await observe('./',{width:390,height:844,theme:'light',textScale:true},true);
 }else if(task==='csp-control'||task==='csp-guide'){
 for(const [width,height] of [[390,844],[1440,900]])for(const theme of ['light','dark'])for(const capture of [engine!=='webkit'])await observe('business-intelligence/aster-hall-service.html',{width,height,theme,captureTrial:capture},capture);
}else if(task==='routes'){
 const indexed=Array.from(fs.readFileSync(path.join(root,'sitemap.xml'),'utf8').matchAll(/<loc>([^<]+)<\/loc>/g),m=>new URL(m[1]).pathname.slice(mount.length+1)||'./');
 const tracked=execFileSync('git',['ls-files','-z','--','*.html'],{cwd:root,encoding:'utf8'}).split('\0').filter(f=>f&&!/^(tools|references-private|tmp|\.)\//.test(f)).map(f=>f==='index.html'?'./':f.replace(/\/index\.html$/,'/'));
 const routes=[...new Set([...indexed,...tracked])].sort();report.indexedRoutes=indexed.length;report.trackedRoutes=tracked.length;
 for(const route of routes)for(const width of [390,1440])await observe(route,{width,height:width===390?844:900,theme:'light'});
 }else{
 const profiles=task==='diagnostic'?[[390,844],[390,650],[1440,900]]:engine==='chromium'?[[320,844],[375,844],[390,844],[390,650],[720,900],[768,900],[1440,900]]:[[390,844],[1440,900]];
 for(const [width,height] of profiles)for(const theme of ['light','dark']){
 const profile={width,height,theme};if(task!=='guide')await observe('./',profile,true);if(task==='guide'&&(width===390&&height===844||width===1440)||!['compare','guide'].includes(task)&&(width===390&&height===844||width===1440))await observe('business-intelligence/aster-hall-service.html',profile,true);
 }
 if(task==='compare'&&engine!=='chromium')await observe('./',{width:390,height:844,theme:'light',textScale:true},true);
 if(engine==='chromium'&&task!=='guide')for(const extra of [{js:false},{forcedColors:'active'},{mediaFailure:true},{textScale:true},{heavy:true}])await observe('./',{width:390,height:844,theme:'light',...extra},true);
 }
 assert.ok(report.rows.length>0);const failures=report.rows.filter(x=>x.failure||x.http!==200||x.errors.length);report.failures=failures.length;report.captureFailures=report.rows.filter(x=>x.captureFailure).length;report.overflow=report.rows.filter(x=>x.layout&&x.layout.scrollWidth>x.width).map(x=>({route:x.route,width:x.width,scrollWidth:x.layout.scrollWidth}));save();
 console.log(JSON.stringify({task,engine,observations:report.rows.length,failures:report.failures,captureFailures:report.captureFailures,overflow:report.overflow.length}));
 if(['diagnostic','compare','guide','csp-control','csp-guide'].includes(task))for(const x of report.rows){const l=x.layout;console.log('D24_OBSERVATION '+JSON.stringify({variant:report.variant,route:x.route,width:x.width,height:x.height,theme:x.theme,js:x.js!==false,forcedColors:x.forcedColors||'none',mediaFailure:!!x.mediaFailure,textScale:!!x.textScale,http:x.http,failure:x.failure,errors:x.errors,consoleCsp:x.consoleCsp,cspBefore:x.cspBefore,cspAfter:x.cspAfter,cspAfterInteraction:x.cspAfterInteraction,captureTrial:x.captureTrial,captureFailure:x.captureFailure,disclosureReadOnly:x.disclosureReadOnly,monitorHelpHidden:x.monitorHelpHidden,scrollWidth:l?.scrollWidth,overflowElements:l?.overflowElements,project:x.textScale?l?.project:undefined,externalOverflow:x.textScale?l?.externalOverflow:undefined,typography:x.width===390&&x.theme==='light'?l?.typography:undefined,fonts:x.width===390&&x.theme==='light'?l?.fonts:undefined,lab:l?.lab,actions:l?.actions,illustration:l?.illustration,evidence:l?.evidence,guide:l?.guide}));}
 assert.equal(failures.length,0,'runtime or interaction failures retained');assert.equal(report.captureFailures,0,'capture failures retained separately');
 }finally{if(browser)await browser.close();server.kill();save();const files=fs.readdirSync(out).filter(x=>x!=='SHA256SUMS').sort();fs.writeFileSync(path.join(out,'SHA256SUMS'),files.map(f=>createHash('sha256').update(fs.readFileSync(path.join(out,f))).digest('hex')+'  '+f).join('\n')+'\n');}})().catch(e=>{console.error(e.message);process.exitCode=1;});
