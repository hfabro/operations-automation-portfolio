// Exact predecessor/successor cache rehearsal; no production mutation.
'use strict';
const assert=require('node:assert/strict'),{execFileSync,spawn}=require('node:child_process'),{createServer}=require('node:http'),{once}=require('node:events'),{join}=require('node:path'),{randomInt}=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const predecessor='1e3b7bc61e8e7866305b411b3fddb5df596c0cd6',candidate='db08c186b018ca9e373d6ff3e340ba182f38be3e',tree='a11f8a2f1053309717af62af96d5a16e9067669d',root=join(__dirname,'../..'),mount='/operations-automation-portfolio',port=randomInt(9400,9600),origin='http://127.0.0.1:'+port;
const routes=['plant-operations-hub','toolbox-talks','ehs-control','facility-leaks','service-intake','cmms-lifecycle','compliance-workflow'];
const files=routes.map(s=>'demos/'+s+'/index.html').concat(['scripts/demo-series.js']);
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
assert.equal(git('rev-parse',candidate+'^{tree}'),tree);
const bytes=(ref,file)=>execFileSync('git',['show',ref+':'+file],{cwd:root,maxBuffer:4*1024*1024});
const old=Object.fromEntries(files.map(f=>[f,bytes(predecessor,f)])),next=Object.fromEntries(files.map(f=>[f,bytes(candidate,f)]));
for(const file of ['scripts/operations-data.js','scripts/workflow-contracts.js','scripts/workflow-recreations.js','scripts/operations-systems.js','scripts/demo-workspace.js','assets/operations-systems.css','assets/annex-guide.css','scripts/annex-guide.mjs','scripts/annex-entry.js','scripts/annex-workflows.mjs','scripts/environmental-controls.mjs','scripts/environmental-guide.mjs','scripts/environmental-entry.js'])assert.deepEqual(bytes(predecessor,file),bytes(candidate,file),file);
let stage='old',hits=[];
const proxy=createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,origin),path=u.pathname.slice(mount.length+1),file=path.endsWith('/')?path+'index.html':path;
  hits.push({stage,file,search:u.search});let content,type,status;
  if(Object.hasOwn(old,file)){content=(stage==='old'?old:next)[file];status=200;type=file.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8';}
  else{const r=await fetch(origin+u.pathname+u.search);content=Buffer.from(await r.arrayBuffer());status=r.status;type=r.headers.get('content-type')}
  res.writeHead(status,{'Content-Type':type||'text/plain','Cache-Control':/\.(?:m?js|css)$/.test(file)&&status===200?'public,max-age=3600,immutable':'no-store','X-Content-Type-Options':'nosniff'});res.end(content);
 }catch(e){res.writeHead(500);res.end('Preview failure')}
});
(async()=>{
 const server=spawn(process.execPath,[join(root,'tools/serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});let browser;
 try{
  await once(server.stdout,'data');proxy.listen(0,'127.0.0.1');await once(proxy,'listening');const url='http://127.0.0.1:'+proxy.address().port+mount+'/';browser=await chromium.launch();
  for(const width of [390,1440]){
   stage='old';hits=[];const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   const navigate=async(slug,expected,suffix='')=>{const path='demos/'+slug+'/index.html',r=await p.goto(url+'demos/'+slug+'/'+suffix);assert.equal(r.status(),200);assert.deepEqual(await r.body(),expected[path])};
   await navigate('toolbox-talks',old,'#admin');await p.getByText('LEARNING COMPLETION',{exact:true}).waitFor();await p.locator('[data-tab="0"]').click();await p.locator('#open-material').click();await p.locator('input[name="q0"]').first().check();
   await navigate('ehs-control',old,'#report');await p.locator('#report[aria-pressed=true]').waitFor();await p.evaluate(()=>sessionStorage.setItem('learning-cache-sentinel','keep'));const before=await p.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]);
   assert.ok(hits.some(x=>x.file==='scripts/operations-systems.js'));assert.ok(hits.some(x=>x.file==='scripts/demo-series.js'&&x.search==='?v=20261207.ec1'));
   stage='new';await navigate('plant-operations-hub',next,'?return=1');const link=p.locator('a[href="../toolbox-talks/"]');await link.waitFor();assert.equal(await link.locator('small').innerText(),'Bilingual reading and participation · independent guide →');
   await navigate('toolbox-talks',next,'?return=1#admin');await p.locator('#admin[aria-pressed=true]').waitFor();await p.getByText('LEARNING COMPLETION',{exact:true}).waitFor();
   await p.waitForFunction(()=>{const x=document.getElementById('admin'),b=x?.getBoundingClientRect();return x===document.activeElement&&x.matches(':target')&&scrollY>0&&b.top>=-1&&b.bottom<=innerHeight+1});
   const target=await p.locator('#admin').elementHandle(),timings=await p.evaluate(()=>performance.getEntriesByType('resource').map(({name,transferSize,decodedBodySize})=>({name,transferSize,decodedBodySize})));
   for(const css of ['operations-systems.css','annex-guide.css'])assert.ok(timings.some(t=>new URL(t.name).pathname.endsWith('/'+css)&&t.transferSize===0&&t.decodedBodySize>0),'Actual reused '+css);
   for(const [file,search] of [['scripts/learning-entry.js','?v=20261208.la1'],['scripts/learning-guide.mjs','?v=20261208.la1'],['scripts/learning-assurance.mjs','?v=20261208.la1'],['scripts/demo-series.js','?v=20261208.la1']])assert.ok(hits.some(x=>x.stage==='new'&&x.file===file&&x.search===search),file);
   assert.ok(!hits.some(x=>x.stage==='new'&&['scripts/operations-systems.js','scripts/operations-data.js','scripts/workflow-contracts.js','scripts/workflow-recreations.js'].includes(x.file)));
   await p.locator('[data-la-view=materials]').click();assert.equal(await p.locator('[data-la-answer]').count(),0);await p.locator('#la-language').selectOption('es');await p.locator('[data-la-open]').click();for(const [i,v] of [1,0,2,1,0].entries())await p.locator('[data-la-answer="'+i+'"][value="'+v+'"]').check();await p.locator('[data-la-ack]').check();await p.locator('[data-la-prepare]').click();await p.locator('[data-la-confirm]').click();assert.equal(await p.locator('#la-stage').innerText(),'Finalización registrada');await p.goBack();await p.locator('#admin[aria-pressed=true]').waitFor();assert.equal(await p.evaluate(el=>el===document.getElementById('admin'),target),true);
   assert.match(await p.locator('[data-la-freshness]').innerText(),/Stale/);assert.equal(await p.locator('.ops-kpi').nth(1).locator('strong').innerText(),'3');await p.locator('[data-la-refresh]').click();assert.equal(await p.locator('.ops-kpi').nth(1).locator('strong').innerText(),'4');assert.match(await p.locator('[data-la-freshness]').innerText(),/Current/);
   await navigate('ehs-control',next,'#report');await p.locator('#report[aria-pressed=true]').waitFor();
   await navigate('facility-leaks',next,'#admin');await p.locator('#admin[aria-pressed=true]').waitFor();
   await navigate('service-intake',next);await p.locator('[data-annex-mounted=true]').waitFor();
   await navigate('cmms-lifecycle',next);await p.locator('[data-case=routine]').waitFor();
   await navigate('compliance-workflow',next);await p.locator('[data-case=pass]').waitFor();
   assert.deepEqual(await p.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]),before);assert.deepEqual(errors,[]);console.log(width+'px PASS exact old/new learning pages, actual retained CSS, versioned modules, admin identity, Spanish receipt, snapshot refresh, neighboring routes and storage isolation');await context.close();
  }
 }finally{await browser?.close();proxy.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
