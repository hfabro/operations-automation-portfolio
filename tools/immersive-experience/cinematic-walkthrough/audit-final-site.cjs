const {chromium}=require('playwright');const fs=require('node:fs');const path=require('node:path');const http=require('node:http');const assert=require('node:assert/strict');const crypto=require('node:crypto');
const [candidateDir,rollbackDir,out,mode]=process.argv.slice(2);
const manifest=JSON.parse(fs.readFileSync(path.join(candidateDir,'manifest.json'),'utf8'));const candidate=path.join(candidateDir,'site'),rollback=path.join(rollbackDir,'site');fs.mkdirSync(out,{recursive:true});
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const mimes={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4','.woff2':'font/woff2','.txt':'text/plain','.xml':'application/xml','.csv':'text/csv'};
let active=candidate,requests=[];const prefix='/operations-automation-portfolio/';
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://127.0.0.1');if(!u.pathname.startsWith(prefix)){res.writeHead(404).end();return;}
 let file=path.resolve(active,decodeURIComponent(u.pathname.slice(prefix.length)));if(!file.startsWith(path.resolve(active)+path.sep)&&file!==path.resolve(active)){res.writeHead(403).end();return;}if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
 requests.push({phase:active===candidate?'candidate':'rollback',url:req.url});const data=fs.readFileSync(file),mime=mimes[path.extname(file)]||'application/octet-stream';res.writeHead(200,{'Content-Type':mime,'Cache-Control':u.searchParams.has('v')?'private,max-age=600':'no-store','Content-Length':data.length});res.end(data);
});
const routeUrl=p=>p.endsWith('/index.html')?p.slice(0,-10):p==='index.html'?'':p;
(async()=>{await new Promise(res=>server.listen(0,'127.0.0.1',res));const base='http://127.0.0.1:'+server.address().port+prefix;const browser=await chromium.launch({channel:'chrome',args:['--disable-webgl']});let results=[];let warm={};try{
 const pages=manifest.files.filter(x=>x.path.endsWith('.html')).map(x=>x.path);assert.equal(pages.length,64);
 const jobs=pages.flatMap(file=>[[390,844],[1440,900]].map(([width,height])=>({file,width,height})));let cursor=0;
 async function worker(){while(cursor<jobs.length){const job=jobs[cursor++];let {file,width,height}=job;const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',colorScheme:'light'});const pg=await ctx.newPage(),errors=[],missing=[],policy=[];pg.on('pageerror',e=>errors.push(String(e)));pg.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))missing.push([r.status(),r.url().split(prefix).at(-1)]);});await pg.exposeFunction('auditCSP',e=>policy.push(e));await pg.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>window.auditCSP({directive:e.violatedDirective,blocked:e.blockedURI})));let failure=null,details={};try{
 let r=await pg.goto(base+routeUrl(file),{waitUntil:'domcontentloaded',timeout:20000});if(r.status()!==200)throw Error('document '+r.status());
 await pg.waitForTimeout(300);
 const mounted=await pg.locator('script[src*="factory-bootstrap.js"]').count()>0;if(mounted){await pg.waitForFunction(()=>history.state?.factoryRoute&&document.querySelector('.factory-session-notice [role=status]'),{},{timeout:8000});}
 await pg.waitForTimeout(120);
 details=await pg.evaluate(()=>({headingCount:document.querySelectorAll('h1').length,mainCount:document.querySelectorAll('main').length,overflow:document.documentElement.scrollWidth>innerWidth,docWidth:document.documentElement.scrollWidth,title:document.title}));
 if(details.overflow||errors.length||missing.length||policy.length||details.headingCount!==1||details.mainCount!==1){await pg.screenshot({path:path.join(out,file.replace(/[^a-z0-9]/gi,'-')+'-'+width+'.png')});}
 }catch(e){failure=String(e);}results.push({...job,...details,errors,missing,policy,failure});await ctx.close();}
 }
 if(mode!=='warm-only')await Promise.all(Array.from({length:4},worker));
 // Reuse a browser session and same origin across an ordinary cache transition.
 const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const pg=await ctx.newPage();let err=[];pg.on('pageerror',e=>err.push(String(e)));
 const ready=route=>pg.waitForFunction(r=>history.state?.factoryRoute===r&&document.querySelector('.factory-session-notice [role=status]'),route,{timeout:15000});
 active=rollback;await pg.goto(base+'business-intelligence/',{waitUntil:'domcontentloaded'});await ready('showcase');
 await pg.waitForFunction(()=>document.querySelectorAll('.route-bi-visual').length===0,{},{timeout:10000});const oldVisual=await pg.locator('.route-bi-visual').count();
 active=candidate;await pg.goto(base+'business-intelligence/',{waitUntil:'domcontentloaded'});await ready('showcase');
 assert.equal(await pg.locator('.route-bi-visual img').count(),1);assert(await pg.locator('.route-bi-visual img').evaluate(i=>i.complete&&i.naturalWidth>0));
 const id=await pg.evaluate(()=>{window.__auditIdentity='same-document';return window.__auditIdentity});
 await pg.locator('.showcase-starts a.review-entry').focus();await pg.keyboard.press('Enter');await ready('management');
 assert.equal(await pg.evaluate(()=>window.__auditIdentity),id);
 await pg.goBack();await ready('showcase');assert.equal(await pg.locator('.route-bi-visual img').count(),1);assert.equal(await pg.evaluate(()=>window.__auditIdentity),id);
 const version=sha(path.join(candidate,'business-intelligence/workspace.css')).slice(0,16);
 const boot=sha(path.join(candidate,'scripts/factory-bootstrap.js')).slice(0,16);
 assert(requests.some(x=>x.phase==='candidate'&&x.url.includes('workspace.css?v='+version)));
 assert(requests.some(x=>x.phase==='candidate'&&x.url.includes('factory-bootstrap.js?v='+boot)));
 active=rollback;await pg.goto(base+'business-intelligence/',{waitUntil:'domcontentloaded'});await ready('showcase');await pg.waitForFunction(n=>document.querySelectorAll('.route-bi-visual').length===n,oldVisual,{timeout:10000});assert.equal(await pg.locator('.route-bi-visual').count(),oldVisual);
 assert.equal(err.length,0,err.join(';'));
 warm={completed:true,beforeVisual:oldVisual,candidateVisual:1,rollbackVisual:oldVisual,version,boot,sameDocumentBack:true,requests:requests.filter(x=>x.url.includes('factory-bootstrap.js?v=')||x.url.includes('workspace.css?v=')).slice(-20)};await ctx.close();
 }catch(e){warm={completed:false,error:String(e),requests:requests.filter(x=>x.url.includes('factory-bootstrap.js')||x.url.includes('factory-views/showcase.js')||x.url.includes('workspace.css')).slice(-30)};}finally{await browser.close();server.close();}
 fs.writeFileSync(path.join(out,'route-checks.json'),JSON.stringify(results,null,2));fs.writeFileSync(path.join(out,'warm-cache.json'),JSON.stringify(warm,null,2));
 const problems=results.filter(r=>r.overflow||r.failure||r.errors?.length||r.missing?.length||r.policy?.length||r.headingCount!==1||r.mainCount!==1);console.log(JSON.stringify({cases:results.length,problems,warm}));if(!warm.completed)process.exitCode=1;
})().catch(e=>{console.error(e);server.close();process.exitCode=1});

