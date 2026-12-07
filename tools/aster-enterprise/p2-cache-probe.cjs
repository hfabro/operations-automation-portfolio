// Read-only exact predecessor/successor browser-cache rehearsal.
'use strict';
const assert=require('node:assert/strict'),{execFileSync,spawn}=require('node:child_process'),{readFileSync}=require('node:fs'),{createServer}=require('node:http'),{once}=require('node:events'),{join}=require('node:path'),{randomInt}=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const oldRevision='699cb70198f010c169de961d12db543548269035',candidate='293258063c62429e0fd741925e55bca2ddd88a81',tree='9a99d4541c89eef1e6affd3ecca0dbdeb3e34ad7',root=join(__dirname,'../..'),mount='/operations-automation-portfolio',port=randomInt(9200,9400),origin='http://127.0.0.1:'+port;
const study='work/industrial-planning/',exec='enterprise/executive/';
const studyFiles=['index.html','study.css','studio.js','study.js','capacity.js','constraints.js','economics.js','fixture.js','plan-source.js'],execFiles=['index.html','executive.js','evidence.js','planning.js'];
const paths=[...studyFiles.map(x=>study+x),...execFiles.map(x=>exec+x),'enterprise/index.html','enterprise/catalog-v1.json'];
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
assert.equal(git('rev-parse',candidate+'^{tree}'),tree);
const old=Object.fromEntries(paths.map(path=>[path,execFileSync('git',['show',oldRevision+':'+path],{cwd:root,maxBuffer:4*1024*1024})]));
const next=Object.fromEntries(paths.map(path=>[path,execFileSync('git',['show',candidate+':'+path],{cwd:root,maxBuffer:4*1024*1024})]));
let stage='old',hits=[];
const proxy=createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,origin),path=u.pathname.slice(mount.length+1),file=path.endsWith('/')?path+'index.html':path;
  hits.push({stage,file,search:u.search});
  let bytes,type,status;
  if(Object.hasOwn(old,file)){bytes=(stage==='old'?old:next)[file];status=200;type=file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':file.endsWith('.json')?'application/json; charset=utf-8':'text/html; charset=utf-8';}
  else {const response=await fetch(origin+u.pathname+u.search);bytes=Buffer.from(await response.arrayBuffer());status=response.status;type=response.headers.get('content-type');}
  res.writeHead(status,{'Content-Type':type||'text/plain','Cache-Control':/\.(js|css)$/.test(file)&&status===200?'public, max-age=3600, immutable':'no-store','X-Content-Type-Options':'nosniff'});res.end(bytes);
 }catch(e){res.writeHead(500);res.end('Preview failure');}
});
(async()=>{
 const server=spawn(process.execPath,[join(root,'tools/serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
 let browser;
 try{
  await once(server.stdout,'data');proxy.listen(0,'127.0.0.1');await once(proxy,'listening');
  const url='http://127.0.0.1:'+proxy.address().port+mount+'/';
  browser=await chromium.launch();
  for(const width of [390,1440]){
   stage='old';hits=[];
   const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',acceptDownloads:true}),p=await context.newPage(),e=await context.newPage(),errors=[];
   for(const page of [p,e])page.on('pageerror',err=>errors.push(err.message));
   const navigate=async(page,path,expected,suffix='')=>{const response=await page.goto(url+path+suffix);assert.equal(response.status(),200);assert.deepEqual(await response.body(),expected[path+'index.html']);};
   const executive=async(page,amount)=>{await page.locator('#exec-app').waitFor();await page.getByText('Industrial capacity and investment screening',{exact:true}).click();assert.match(await page.locator('#industrial-evidence').innerText(),amount);};
   await navigate(p,study,old);await p.locator('#study-app').waitFor();assert.match(await p.locator('#study-headline').innerText(),/1,530[\s\S]+1,444\.47[\s\S]+85\.53/);
   await navigate(e,exec,old);await executive(e,/\$123,606\.01/);
   for(const path of [study+'studio.js',study+'fixture.js',study+'study.css',exec+'executive.js',exec+'evidence.js'])assert.ok(hits.some(h=>h.stage==='old'&&h.file===path&&h.search===''),path);
   const saved=await Promise.all([p,e].map(page=>page.evaluate(()=>{sessionStorage.setItem('p2-cache-sentinel','preserve');return [Object.entries(localStorage),Object.entries(sessionStorage)];})));
   stage='new';
   await navigate(p,study,next,'?return=1');await p.locator('#study-app').waitFor();assert.match(await p.locator('#study-headline').innerText(),/1,220[\s\S]+1,150\.19[\s\S]+69\.81/);assert.match(await p.locator('#source-note').innerText(),/aster-p2-study-r2/);
   await p.locator('#scenario').selectOption('S01');assert.match(await p.locator('#study-headline').innerText(),/1,220[\s\S]+1,220[\s\S]+0/);
   await navigate(e,exec,next,'?return=1');await executive(e,/\$106,191\.64/);await e.locator('#industrial-case').selectOption('S07');assert.match(await e.locator('#industrial-evidence').innerText(),/Blocked/);
   for(const path of [...studyFiles.filter(x=>x.endsWith('.js')).map(x=>study+x),...execFiles.filter(x=>x.endsWith('.js')).map(x=>exec+x)]){
    assert.ok(hits.some(h=>h.stage==='new'&&h.file===path&&h.search==='?v=20261207.p2r2'),path);assert.ok(!hits.some(h=>h.stage==='new'&&h.file===path&&h.search!=='?v=20261207.p2r2'),path);
   }
   assert.ok(hits.some(h=>h.stage==='new'&&h.file===study+'study.css'&&h.search==='?v=20261207.p2r2a'));
   const timings=await p.evaluate(()=>performance.getEntriesByType('resource').map(({name,transferSize,decodedBodySize})=>({name,transferSize,decodedBodySize})));
   assert.ok(timings.some(t=>new URL(t.name).pathname.endsWith('/allocation.js')&&t.transferSize===0&&t.decodedBodySize>0),'unchanged allocation solver must actually reuse HTTP cache');
   assert.ok(!hits.some(h=>h.stage==='new'&&h.file===study+'allocation.js'),'unchanged solver requested again');
   assert.deepEqual(await Promise.all([p,e].map(page=>page.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]))),saved);assert.deepEqual(errors,[]);
   console.log(width+'px PASS retained cache: old exact P2 and executive; new exact HTML and economics, 10 versioned modules, new CSS, unchanged solver cached; no journal writes/errors.');
   await context.close();
  }
 }finally{await browser?.close();proxy.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
