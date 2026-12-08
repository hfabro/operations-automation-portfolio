// Rehearse retained HTTP cache across exact predecessor and candidate, no deployment.
'use strict';
const assert=require('node:assert/strict'),{execFileSync,spawn}=require('node:child_process'),{createServer}=require('node:http'),{once}=require('node:events'),{join}=require('node:path'),{randomInt}=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const predecessor='02af2aa3b50505b76ce886b47b02df152419c0bb',candidate='cd3db58af02bfd073c989c27e572f4964d36e9d9',tree='d5e1805a870567ac47f04fc13e2aacfa2750a02f',root=join(__dirname,'../..'),mount='/operations-automation-portfolio',port=randomInt(9200,9400),origin='http://127.0.0.1:'+port;
const routes=['plant-operations-hub','service-intake','facility-leaks','cmms-lifecycle','compliance-workflow'];
const files=routes.map(slug=>'demos/'+slug+'/index.html').concat(['scripts/demo-series.js']);
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
assert.equal(git('rev-parse',candidate+'^{tree}'),tree);
const bytes=(ref,file)=>execFileSync('git',['show',ref+':'+file],{cwd:root,maxBuffer:4*1024*1024});
const old=Object.fromEntries(files.map(file=>[file,bytes(predecessor,file)])),next=Object.fromEntries(files.map(file=>[file,bytes(candidate,file)]));
for(const path of ['scripts/operations-data.js','scripts/workflow-contracts.js','scripts/workflow-recreations.js','scripts/operations-systems.js','scripts/demo-workspace.js','assets/operations-systems.css'])assert.deepEqual(bytes(predecessor,path),bytes(candidate,path),path);
let stage='old',hits=[];
const proxy=createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,origin),path=u.pathname.slice(mount.length+1),file=path.endsWith('/')?path+'index.html':path;
  hits.push({stage,file,search:u.search});
  let content,type,status;
  if(Object.hasOwn(old,file)){content=(stage==='old'?old:next)[file];status=200;type=file.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8';}
  else {const response=await fetch(origin+u.pathname+u.search);content=Buffer.from(await response.arrayBuffer());status=response.status;type=response.headers.get('content-type');}
  res.writeHead(status,{'Content-Type':type||'text/plain','Cache-Control':/\.(?:m?js|css)$/.test(file)&&status===200?'public,max-age=3600,immutable':'no-store','X-Content-Type-Options':'nosniff'});res.end(content);
 }catch(error){res.writeHead(500);res.end('Preview failure');}
});
(async()=>{
 const server=spawn(process.execPath,[join(root,'tools/serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});let browser;
 try{
  await once(server.stdout,'data');proxy.listen(0,'127.0.0.1');await once(proxy,'listening');const url='http://127.0.0.1:'+proxy.address().port+mount+'/';
  browser=await chromium.launch();
  for(const width of [390,1440]){
   stage='old';hits=[];
   const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
   const navigate=async(slug,expected,suffix='')=>{const path='demos/'+slug+'/index.html',response=await page.goto(url+'demos/'+slug+'/'+suffix);assert.equal(response.status(),200);assert.deepEqual(await response.body(),expected[path]);await page.locator('.demo-series-nav').waitFor({state:'attached'}).catch(error=>{if(slug!=='service-intake')throw error});};
   await navigate('plant-operations-hub',old);await page.locator('.demo-series-center').getByText('Implemented recreation',{exact:true}).waitFor();
   // Intake is intentionally outside the 14-entry series; wait for the actual old form instead.
   const response=await page.goto(url+'demos/service-intake/');assert.deepEqual(await response.body(),old['demos/service-intake/index.html']);await page.getByRole('textbox',{name:'Description *',exact:true}).fill('Fictional cache draft');
   await navigate('facility-leaks',old,'#admin');await page.getByRole('button',{name:'Facilities queue',exact:true}).waitFor();
   assert.ok(hits.some(x=>x.file==='scripts/demo-series.js'&&x.search==='?v=20261112.2'));
   assert.ok(hits.some(x=>x.file==='scripts/operations-systems.js'));
   await page.evaluate(()=>sessionStorage.setItem('annex-cache-sentinel','keep'));const before=await page.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]);
   stage='new';
   await navigate('plant-operations-hub',next,'?return=1');await page.locator('.demo-series-center').getByText('Independent decision directory',{exact:true}).waitFor();
   assert.equal(await page.getByRole('button',{name:'Restart demo',exact:true}).count(),0);
   const successor=await page.goto(url+'demos/service-intake/?return=1');assert.deepEqual(await successor.body(),next['demos/service-intake/index.html']);
   await page.locator('[data-annex-mounted=true]').waitFor();assert.equal(await page.locator('#annex-case-title').innerText(),'Not submitted');assert.equal(await page.locator('[data-annex-field=observed]').isChecked(),false);
   await page.locator('[data-annex-field=observed]').check();await page.locator('[data-annex-field=route]').selectOption('receiving-lead');await page.locator('[data-annex-prepare]').click();await page.locator('[data-annex-confirm]').click();assert.match(await page.locator('.annex-decision').innerText(),/REQ-SR-FX-01/);
   await navigate('facility-leaks',next,'?return=1#admin');await page.locator('#admin[aria-pressed=true]').waitFor();assert.equal(await page.locator('#annex-case-title').innerText(),'Awaiting owner');await page.waitForFunction(()=>{const x=document.getElementById('admin'),b=x?.getBoundingClientRect();return x===document.activeElement&&x.matches(':target')&&scrollY>0&&b.top>=-1&&b.bottom<=innerHeight+1});
   const target=await page.locator('#admin').elementHandle();await page.locator('[data-annex-view=observe]').click();await page.goBack();await page.waitForFunction(()=>document.getElementById('admin')?.getAttribute('aria-pressed')==='true');assert.equal(await page.evaluate(el=>el===document.getElementById('admin'),target),true);
   for(const [file,search] of [['scripts/annex-entry.js','?v=20261207.annexr4'],['scripts/annex-guide.mjs','?v=20261207.annexr4'],['scripts/annex-workflows.mjs','?v=20261207.annexr2'],['assets/annex-guide.css','?v=20261207.annexr2'],['scripts/demo-series.js','?v=20261207.annexr2']])assert.ok(hits.some(x=>x.stage==='new'&&x.file===file&&x.search===search),file);
   const timings=await page.evaluate(()=>performance.getEntriesByType('resource').map(({name,transferSize,decodedBodySize})=>({name,transferSize,decodedBodySize})));assert.ok(timings.some(t=>new URL(t.name).pathname.endsWith('/operations-systems.css')&&t.transferSize===0&&t.decodedBodySize>0),'Actual reused style cache');
   assert.ok(!hits.some(x=>x.stage==='new'&&['scripts/operations-systems.js','scripts/operations-data.js','scripts/workflow-contracts.js','scripts/workflow-recreations.js'].includes(x.file)));
   await navigate('cmms-lifecycle',next);await page.locator('[data-case=routine]').waitFor();
   await navigate('compliance-workflow',next);await page.locator('[data-case=pass]').waitFor();
   assert.deepEqual(await page.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]),before);assert.deepEqual(errors,[]);
   console.log(width+'px PASS exact old/new annex pages, retained shared CSS, versioned entry/guide/model/series, no retired script requests, scoped receipt, #admin, unchanged CMMS/QA controls and storage isolation');await context.close();
  }
 }finally{await browser?.close();proxy.close();server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
