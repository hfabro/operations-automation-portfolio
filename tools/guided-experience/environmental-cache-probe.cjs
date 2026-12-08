// Exact predecessor and successor cache rehearsal; no deployment.
'use strict';
const assert=require('node:assert/strict'),{execFileSync,spawn}=require('node:child_process'),{createServer}=require('node:http'),{once}=require('node:events'),{join}=require('node:path'),{randomInt}=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const predecessor='93049929efcc9e273edbae03ab9c3ecec09e4fc9',candidate='2e51130607f4f46800a930d81a7db74982fabc70',tree='6a8daca15a5fc12de9daa3cee2cab307c0f5d232',root=join(__dirname,'../..'),mount='/operations-automation-portfolio',port=randomInt(9200,9400),origin='http://127.0.0.1:'+port;
const routes=['plant-operations-hub','ehs-control','facility-leaks','service-intake','cmms-lifecycle','compliance-workflow','toolbox-talks'];
const files=routes.map(s=>'demos/'+s+'/index.html').concat(['scripts/demo-series.js']);
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
assert.equal(git('rev-parse',candidate+'^{tree}'),tree);
const bytes=(ref,file)=>execFileSync('git',['show',ref+':'+file],{cwd:root,maxBuffer:4*1024*1024});
const old=Object.fromEntries(files.map(f=>[f,bytes(predecessor,f)])),next=Object.fromEntries(files.map(f=>[f,bytes(candidate,f)]));
for(const file of ['scripts/operations-data.js','scripts/workflow-contracts.js','scripts/workflow-recreations.js','scripts/operations-systems.js','scripts/demo-workspace.js','assets/operations-systems.css','assets/annex-guide.css','scripts/annex-guide.mjs','scripts/annex-entry.js','scripts/annex-workflows.mjs'])assert.deepEqual(bytes(predecessor,file),bytes(candidate,file),file);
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
   await navigate('ehs-control',old,'#report');await p.getByText('REQUIREMENT MANAGEMENT',{exact:true}).waitFor();await p.locator('[data-tab="2"]').click();await p.locator('#task-note').fill('Fictional draft in prior route');
   await navigate('facility-leaks',old,'#admin');await p.locator('#admin[aria-pressed=true]').waitFor();await p.evaluate(()=>sessionStorage.setItem('environmental-cache-sentinel','keep'));const before=await p.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]);
   assert.ok(hits.some(x=>x.file==='scripts/operations-systems.js'));assert.ok(hits.some(x=>x.file==='scripts/demo-series.js'&&x.search==='?v=20261207.annexr2'));
   stage='new';await navigate('plant-operations-hub',next,'?return=1');const directoryLink=p.locator('a[href="../ehs-control/"]');await directoryLink.waitFor();assert.equal(await directoryLink.locator('small').innerText(),'Requirements and evidence · independent guide →');
   await navigate('ehs-control',next,'?return=1#report');await p.locator('#report[aria-pressed=true]').waitFor();await p.getByText('ENVIRONMENTAL CONTROL EVIDENCE',{exact:true}).waitFor();
   await p.waitForFunction(()=>{const x=document.getElementById('report'),b=x?.getBoundingClientRect();return x===document.activeElement&&x.matches(':target')&&scrollY>0&&b.top>=-1&&b.bottom<=innerHeight+1});
   const target=await p.locator('#report').elementHandle(),timings=await p.evaluate(()=>performance.getEntriesByType('resource').map(({name,transferSize,decodedBodySize})=>({name,transferSize,decodedBodySize})));
   for(const css of ['operations-systems.css','annex-guide.css'])assert.ok(timings.some(t=>new URL(t.name).pathname.endsWith('/'+css)&&t.transferSize===0&&t.decodedBodySize>0),'Actual reused '+css);
   for(const [file,search] of [['scripts/environmental-entry.js','?v=20261207.ec1'],['scripts/environmental-guide.mjs','?v=20261207.ec1'],['scripts/environmental-controls.mjs','?v=20261207.ec1'],['scripts/demo-series.js','?v=20261207.ec1']])assert.ok(hits.some(x=>x.stage==='new'&&x.file===file&&x.search===search),file);
   assert.ok(!hits.some(x=>x.stage==='new'&&['scripts/operations-systems.js','scripts/operations-data.js','scripts/workflow-contracts.js','scripts/workflow-recreations.js'].includes(x.file)));
   await p.locator('#execution').click();await p.locator('[value="return-marker-confirmed"]').check();await p.locator('[data-ec-prepare]').click();await p.locator('[data-ec-confirm]').click();assert.equal(await p.locator('#ec-heading').innerText(),'Independent review required');await p.goBack();await p.locator('#report[aria-pressed=true]').waitFor();assert.equal(await p.evaluate(el=>el===document.getElementById('report'),target),true);
   assert.match(await p.locator('[data-ec-freshness]').innerText(),/Stale/);await p.locator('[data-ec-refresh]').click();assert.match(await p.locator('[data-ec-freshness]').innerText(),/Current/);
   await navigate('facility-leaks',next,'#admin');await p.locator('#admin[aria-pressed=true]').waitFor();
   await navigate('service-intake',next);await p.locator('[data-annex-mounted=true]').waitFor();
   await navigate('cmms-lifecycle',next);await p.locator('[data-case=routine]').waitFor();
   await navigate('compliance-workflow',next);await p.locator('[data-case=pass]').waitFor();
   await navigate('toolbox-talks',next,'#admin');await p.getByText('LEARNING COMPLETION',{exact:true}).waitFor();
   assert.deepEqual(await p.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]),before);assert.deepEqual(errors,[]);console.log(width+'px PASS exact old/new environmental pages, actual retained CSS, versioned modules, report identity, snapshot refresh, neighboring routes and storage isolation');await context.close();
  }
 }finally{await browser?.close();proxy.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
