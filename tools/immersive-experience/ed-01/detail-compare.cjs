const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events'),{randomInt,createHash}=require('node:crypto');
const pw=require(process.env.PLAYWRIGHT_MODULE),out=process.env.REVIEW_OUTPUT;
const roots=process.argv.slice(2).map(x=>path.resolve(x)),mount='/operations-automation-portfolio';
const scene='#plant-scene canvas',stage='#plant-viewport';
const hash=b=>createHash('sha256').update(b).digest('hex');
const stats=async p=>p.locator(scene).evaluate(n=>{const gl=n.getContext('webgl2');return {dataset:{...n.dataset},width:n.width,height:n.height,error:gl.getError(),renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)}});
const frame=async p=>p.waitForFunction(s=>Number(document.querySelector(s)?.dataset.frames)>0,scene);
const camera=async(p,key)=>{const n=Number(await p.locator(scene).getAttribute('data-frames'));await p.locator('[data-camera="'+key+'"]').press('Enter');await p.waitForFunction(old=>Number(document.querySelector('#plant-scene canvas')?.dataset.frames)>old,n);await p.locator(stage).scrollIntoViewIfNeeded()};
(async()=>{
 const ports=[randomInt(8500,8590),randomInt(8600,8690)],servers=roots.map((r,i)=>spawn(process.execPath,[path.join(r,'tools/serve.mjs')],{cwd:r,env:{...process.env,PORT:String(ports[i]),BASE_PATH:mount},stdio:['ignore','pipe','inherit']}));
 const browser=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const report={browser:browser.version(),profiles:[],matched:[]};
 try{
  await Promise.all(servers.map(s=>Promise.race([once(s.stdout,'data'),once(s,'exit').then(([c])=>{throw Error('server exited '+c)})])));
  for(const width of [390,1440]) for(let i=0;i<2;i++){
    const mode=i?'variant':'baseline',height=width===390?844:900,base='http://127.0.0.1:'+ports[i]+mount+'/',route=base+'work/industrial-facility/';
    const p=await browser.newPage({viewport:{width,height},colorScheme:'light',reducedMotion:'reduce',hasTouch:width===390});
    const requests=[],errors=[];p.on('request',r=>requests.push(r.url()));p.on('pageerror',e=>errors.push(e.message));
    try{
      const nav=await p.goto(route);assert.equal(nav.status(),200);
      await p.locator('#plant-app:not([inert])').waitFor();
      const start=Date.now();await p.locator(stage).scrollIntoViewIfNeeded();await p.locator(scene).waitFor();await frame(p);const elapsed=Date.now()-start;
      assert.equal(await p.locator('[data-mode="scene"]').getAttribute('aria-pressed'),'true');
      const impact=await p.locator('#impact-result').innerText();assert.match(impact,/34 of 50 kWth/);
      const initial=await stats(p);assert.equal(initial.error,0);
      const captures=[];
      async function capture(name){await p.locator(stage).scrollIntoViewIfNeeded();const bytes=await p.locator(stage).screenshot({path:path.join(out,mode+'-'+width+'-'+name+'.png'),animations:'disabled'});captures.push({name,sha256:hash(bytes),bytes:bytes.length})}
      await capture('overview');
      if(width===1440)for(const asset of ['laser','compressor']){
       await p.locator('#asset-choice').selectOption('aster:'+asset);
       await camera(p,'focus');await camera(p,'in');await capture(asset);await camera(p,'reset');
      }
      await camera(p,'reset');const steady=await stats(p);assert.equal(steady.error,0);
      const old=Number(steady.dataset.frames);await p.waitForTimeout(400);assert.equal(Number(await p.locator(scene).getAttribute('data-frames')),old,'idle frame budget');
      await p.locator('[data-mode="plan"]').click();assert.equal(await p.locator(scene).count(),0);assert.equal(await p.locator('[data-mode="plan"]').getAttribute('aria-pressed'),'true');
      assert.deepEqual(errors,[]);assert.ok(requests.every(u=>u.startsWith(base)));assert.equal(requests.filter(u=>new URL(u).pathname.endsWith('/scene.bundle.js')).length,1);
      assert.deepEqual(await p.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]),[[],[]]);
      report.profiles.push({mode,width,height,elapsed,impact,initial,steady,captures});
    }finally{await p.close()}
  }
  for(const width of [390,1440]){
   const a=report.profiles.find(x=>x.width===width&&x.mode==='baseline'),b=report.profiles.find(x=>x.width===width&&x.mode==='variant');
   assert.equal(a.impact,b.impact);
   const delta=Object.fromEntries(['drawCalls','triangles','geometries','textures'].map(k=>[k,Number(b.steady.dataset[k])-Number(a.steady.dataset[k])]));
   report.matched.push({width,delta,baseline:a.steady.dataset,variant:b.steady.dataset});
   for(const k of ['drawCalls','geometries','textures'])assert.equal(delta[k],0,width+' '+k);
   assert.ok(delta.triangles>=0 && delta.triangles<=1200 && Number(b.steady.dataset.triangles)<45000,'bounded detail triangle budget');
  }
  report.passed=true;
 }finally{fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify(report,null,2));await browser.close();servers.forEach(s=>s.kill())}
})().catch(e=>{console.error(e);process.exitCode=1});
