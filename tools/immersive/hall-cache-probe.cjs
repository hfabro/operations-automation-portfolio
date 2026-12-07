// Temporary exact predecessor-to-candidate HTTP-cache rehearsal. No external requests.
const assert=require('node:assert/strict');
const {execFileSync,spawn}=require('node:child_process');
const {readFileSync}=require('node:fs');
const {createServer}=require('node:http');
const {randomInt,createHash}=require('node:crypto');
const {once}=require('node:events');
const {join}=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const mount='/operations-automation-portfolio',hall='/work/industrial-facility/',oldRevision='4ffeb2866daa676432a35e99a721d22d03432933';
const root=join(__dirname,'../..'),originPort=randomInt(9200,9400),origin='http://127.0.0.1:'+originPort;
const sha=b=>createHash('sha256').update(b).digest('hex');
const files=['index.html','plant.js','model.js','services.js','plan.js','evidence.js','scene.bundle.js','plant.css'];
const old=Object.fromEntries(files.map(name=>[name,execFileSync('git',['show',oldRevision+':work/industrial-facility/'+name],{cwd:root,maxBuffer:4*1024*1024})]));
const newHtml=readFileSync(join(root,'work/industrial-facility/index.html'));
let stage='old',hits=[];
const proxy=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,origin);
    hits.push({stage,path:url.pathname,search:url.search});
    const file=url.pathname.startsWith(mount+hall)?url.pathname.slice((mount+hall).length)||'index.html':null;
    let bytes,type,status;
    if(stage==='old'&&file&&Object.hasOwn(old,file)){
      bytes=old[file];status=200;type=file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8';
    }else{
      const response=await fetch(origin+url.pathname+url.search);
      bytes=Buffer.from(await response.arrayBuffer());status=response.status;type=response.headers.get('content-type');
    }
    res.writeHead(status,{'Content-Type':type||'text/plain','Cache-Control':/\.(js|css)$/.test(url.pathname)&&status===200?'public, max-age=3600, immutable':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(bytes);
  }catch(e){res.writeHead(500);res.end('Preview failure');}
});
(async()=>{
  const server=spawn(process.execPath,[join(__dirname,'../serve.mjs')],{env:{...process.env,PORT:String(originPort),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
  let browser;
  try{
    await once(server.stdout,'data');
    proxy.listen(0,'127.0.0.1');await once(proxy,'listening');
    const base='http://127.0.0.1:'+proxy.address().port+mount+hall;
    browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    for(const width of [390,1440]){
      stage='old';hits=[];
      const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
      const errors=[];page.on('pageerror',error=>errors.push(error.message));
      let response=await page.goto(base);
      assert.equal(sha(await response.body()),sha(old['index.html']));
      await page.locator('#plant-app:not([inert])').waitFor();
      assert.match(await page.locator('#impact-result').innerText(),/50 of 74 kWth/);
      await page.locator('[data-mode=scene]').click();
      await page.locator('canvas[data-frames]').waitFor();
      assert.ok(hits.some(h=>h.stage==='old'&&h.path.endsWith('/scene.bundle.js')&&h.search===''));
      assert.ok(hits.some(h=>h.stage==='old'&&h.path.endsWith('/model.js')&&h.search===''));
      const saved=await page.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]);
      stage='new';
      response=await page.goto(base+'?asset=aster%3Acell&outage=machining#workbench');
      assert.equal(sha(await response.body()),sha(newHtml));
      await page.locator('#plant-app:not([inert])').waitFor();
      assert.match(await page.locator('#impact-result').innerText(),/34 of 50 kWth/);
      assert.equal(await page.locator('#asset-choice').inputValue(),'aster:laser');
      assert.match(await page.locator('#hall-migration').innerText(),/navigation only/);
      const timings=await page.evaluate(()=>performance.getEntriesByType('resource').map(({name,transferSize,decodedBodySize})=>({name,transferSize,decodedBodySize})));
      const cached=timings.filter(t=>new URL(t.name).pathname.endsWith('/plant.css')&&t.transferSize===0&&t.decodedBodySize>0);
      assert.equal(cached.length,1,'Retained CSS must actually be reused from HTTP cache');
      assert.ok(!hits.some(h=>h.stage==='new'&&h.path.endsWith('/plant.css')),'Retained CSS must not be requested again');
      for(const name of ['plant.js','model.js','services.js','plan.js','evidence.js']){
        assert.ok(hits.some(h=>h.stage==='new'&&h.path.endsWith('/'+name)&&h.search==='?v=20261207.hallr2'),name);
        assert.ok(!hits.some(h=>h.stage==='new'&&h.path.endsWith('/'+name)&&h.search!=='?v=20261207.hallr2'),name);
      }
      assert.equal(hits.filter(h=>h.stage==='new'&&h.path.endsWith('/scene.bundle.js')).length,0);
      await page.locator('[data-mode=scene]').click();
      await page.locator('canvas[data-frames]').waitFor();
      assert.ok(hits.some(h=>h.stage==='new'&&h.path.endsWith('/scene.bundle.js')&&h.search==='?v=20261207.hallr2'));
      assert.deepEqual(await page.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]),saved);
      assert.deepEqual(errors,[]);
      console.log(width+' px: actual cached CSS retained; exact new HTML, all five versioned modules and lazy new scene requested; old link migration and actual 3D passed; no journal writes/errors.');
      await page.close();
    }
  }finally{await browser?.close();proxy.close();server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
