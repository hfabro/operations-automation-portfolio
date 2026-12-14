// Read-only mixed-cache compatibility probe for the exact versioned repair.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn,execFileSync}=require('node:child_process'),{once}=require('node:events'),{randomInt,createHash}=require('node:crypto');
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright'),editor=require('./editor-browser.cjs');
const baseline='8830a4b9f4046ce3e92265eb94289c60b7abf012',version='20261214.frame1',port=randomInt(8700,9000),mount='/operations-automation-portfolio',prefix='/work/workplace-planning/',url='http://127.0.0.1:'+port+mount+prefix+'studio.html';
const root=path.resolve(__dirname,'../..'),out=process.env.CACHE_OUTPUT;
const names=['studio.html','studio.js','editor.js','scene.bundle.js'];
const hash=x=>createHash('sha256').update(x).digest('hex');
const old=Object.fromEntries(names.map(name=>[name,execFileSync('git',['-c','safe.directory='+root,'-C',root,'show',baseline+':work/workplace-planning/'+name],{maxBuffer:4*1024*1024})]));
const current=Object.fromEntries(names.map(name=>[name,fs.readFileSync(path.join(root,'work/workplace-planning',name))]));
const cases=[{name:'fresh',stale:[],expected:[version,version,version]},{name:'old-html',stale:['studio.html'],expected:['',version,version]},{name:'old-html-studio',stale:['studio.html','studio.js'],expected:['','',version]},{name:'old-html-studio-editor',stale:['studio.html','studio.js','editor.js'],expected:['','','']},{name:'fully-old-then-refresh',stale:names,expected:['','','']}];
const report={candidate:'69d8b0218482ca226f26728287b47e7ae12ad1db',baseline,version,scope:'Chromium loopback simulated mixed-cache HTTP responses; not an external CDN or actual device cache test',profiles:[]};
async function profile(browser,config){
 const page=await browser.newPage({viewport:{width:1440,height:900},colorScheme:'light',reducedMotion:'reduce'}),requests=[],served=[],errors=[];
 let stale=new Set(config.stale);
 const resource=u=>names.find(n=>u.pathname===mount+prefix+n);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{const u=new URL(r.url());if(resource(u))requests.push({name:resource(u),version:u.searchParams.get('v')||''})});
 await page.route(u=>!!resource(u),async route=>{
  const u=new URL(route.request().url()),name=resource(u),prior=stale.has(name)&&!u.searchParams.has('v');
  const body=prior?old[name]:current[name];
  served.push({name,version:u.searchParams.get('v')||'',source:prior?'baseline':'candidate',sha256:hash(body)});
  await route.fulfill({status:200,contentType:name.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8',body});
 });
 const verify=async(expected)=>{
  const offset=served.length,requestOffset=requests.length;
  await page.goto(url);await page.locator('#studio-results').waitFor();
  assert.equal(requests.slice(requestOffset).filter(q=>q.name==='scene.bundle.js').length,0,'Plan must not fetch scene');
  const gl=await editor.activate(page,true);assert.ok(gl);
  assert.equal(gl.gpuError,0);assert.ok(Number(gl.drawCalls)>0);
  for(const camera of ['top','angled']){
   await page.locator('#spatial-canvas canvas').scrollIntoViewIfNeeded();
   await editor.nextFrame(page,async()=>{await page.locator('[data-camera="'+camera+'"]').click();await page.locator('#spatial-canvas canvas').scrollIntoViewIfNeeded()});
  }
  const evidence=served.slice(offset),chain=names.slice(1).map(name=>{
   const items=evidence.filter(q=>q.name===name);assert.equal(items.length,1,name);return items[0];
  });
  assert.deepEqual(chain.map(q=>q.version),expected);
  for(const item of evidence)assert.equal(item.sha256,hash(item.source==='baseline'?old[item.name]:current[item.name]));
  const state=await page.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]);
  assert.deepEqual(state,[[],[]]);assert.deepEqual(errors,[]);
  return {chain,evidence,frameCount:Number(await page.locator('#spatial-canvas canvas').getAttribute('data-frames')),planSceneRequests:0};
 };
 try{
  const evidence=await verify(config.expected);
  if(config.name==='fully-old-then-refresh'){
   assert.equal(evidence.chain[2].source,'baseline');
   stale=new Set();
   const refreshed=await verify([version,version,version]);
   assert.equal(refreshed.chain[2].source,'candidate');
   return {...config,initial:evidence,refreshed};
  }
  assert.equal(evidence.chain[2].source,'candidate');
  return {...config,evidence};
 }finally{await page.close()}
}
(async()=>{
 const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
 try{
  await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('Preview exited '+code)})]);
  const browser=await playwright.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  report.browser=browser.version();
  try{for(const config of cases){const result=await profile(browser,config);report.profiles.push(result);console.log('CACHE_PROFILE_PASS '+config.name);}}finally{await browser.close()}
  report.passed=true;
 }finally{server.kill()}
})().catch(e=>{report.failure=String(e);console.error(e);process.exitCode=1}).finally(()=>{fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n')});
