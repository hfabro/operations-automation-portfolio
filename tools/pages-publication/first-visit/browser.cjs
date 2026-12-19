const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {readFileSync} = require('node:fs');
const {createHash} = require('node:crypto');
const {resolve,join} = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
assert.equal(process.argv.length,4,'Pass the built candidate and current-release package directories');
const [candidate,rollback] = process.argv.slice(2).map(dir=>resolve(dir));
const mount='/operations-automation-portfolio/';
const path='enterprise/production-pilot/';
const risk=path+'delivery-risk/', ship=path+'customer-delivery/';
const label='Try the production demo';
const handoff='Decide what to ship when the order is short';
const link=(p,name)=>p.getByRole('link',{name,exact:true});
const mini = (node)=>node.replace(/\s+/g,' ').trim();
const origin=[];
const position=(p)=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
async function server(dir){
 const c=spawn(process.execPath,[join(__dirname,'../serve.mjs'),dir]);
 origin.push(c);
 return new URL((await once(c.stdout,'data'))[0].toString().trim()).origin;
}
async function run(){
 const current=await server(rollback), next=await server(candidate);
 let side=next;
 const requests=[];
 const proxy=createServer(async(req,res)=>{
  try {
   const url=new URL(req.url,side), result=await fetch(url,{redirect:'manual'});
   const headers=Object.fromEntries(result.headers);delete headers['content-length'];delete headers['content-encoding'];
   if(/\.(m?js|css)$/.test(url.pathname)) headers['cache-control']='private, max-age=600';
   else if(result.status===200) headers['cache-control']='private, max-age=3';
   requests.push([side,url.pathname+url.search,result.status]);
   res.writeHead(result.status,headers).end(Buffer.from(await result.arrayBuffer()));
  } catch(e) { res.writeHead(502).end(); }
 });
 proxy.listen(0,'127.0.0.1');await once(proxy,'listening');
 const base='http://127.0.0.1:'+proxy.address().port+mount;
 const liveTime=()=>new Promise(r=>setTimeout(r,3250));
 const browser=await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {});
 try {
  console.log(browser.version());
  const clean=async opts=>{const c=await browser.newContext(opts);const p=await c.newPage();const errors=[];p.on('pageerror',error=>errors.push(error.message));return{p,c,errors};};
  const goto=async(p,url)=>assert.equal((await p.goto(base+url,{waitUntil:'domcontentloaded'})).status(),200);
  const alreadyAt=async(p,url)=>p.waitForURL(base+url);
  const mounted=async(p)=>p.waitForFunction(()=>history.state?.factoryRoute==='overview');
  const tabActivate=async(p,a)=>{await a.focus();await p.keyboard.press('Enter');};
  const action=async(p,name,touch=false)=>{
   const a=p.locator('button[data-action="'+name+'"]:visible');
   await a.waitFor();
   if(touch) await a.tap(); else await tabActivate(p,a);
  };
  const journey={'Plan a shift':path+'#plan-a-shift','Recover from a disruption':path+'disruption/','Protect the deadline':risk,'Decide what ships':ship};
  for(const width of [1440,320,390]){
   const touch=width!==1440;
   const {p,c,errors}=await clean({viewport:{width,height:850},hasTouch:touch});
   for (const page of ['', 'work/', 'demos/']){
    await goto(p,page);
    assert.ok(await position(p),page+' overflow '+width);
    assert.equal(await link(p,label).count(),1);
    assert.equal(new URL(await link(p,'Read the Aster Works overview').getAttribute('href'),p.url()).href,base+'enterprise/');
    if (page==='demos/') assert.equal(await link(p,'Browse challenges').getAttribute('href'),'#demo-library');
    if (page==='' && !touch) {
     const wanted=['Try the service decision','Explore the 3D facility','View résumé',label,'Read the Aster Works overview'];
     const found=[];
     for(let i=0;i<45 && found.length<wanted.length;i++){
      await p.keyboard.press('Tab');
      const active=mini(await p.evaluate(()=>document.activeElement.textContent));
      if (wanted.includes(active)) found.push(active);
     }
     assert.deepEqual(found,wanted);
     await link(p,label).focus();
     await p.keyboard.press('Tab');
     assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Read the Aster Works overview');
     await p.keyboard.press('Shift+Tab');
     assert.equal(await p.evaluate(()=>document.activeElement.textContent),label);
     await p.keyboard.press('Enter');
    } else if(touch) await link(p,label).tap(); else await tabActivate(p,link(p,label));
    await alreadyAt(p,path);
    await p.locator('#pilot').waitFor();
    assert.ok(await position(p));
   }
   await goto(p,'');
   for(const [name,target] of [['Try the service decision','business-intelligence/aster-hall-service.html'],['Explore the 3D facility','work/industrial-facility/#workbench'],['View résumé','resume/']]){
    assert.equal(await link(p,name).first().getAttribute('href'),target);
   }
   assert.ok(await p.locator('.home-quick-links a[href="#contact"]').isVisible());
   for(const [name,dest] of Object.entries(journey)){
    await goto(p,path);
    const item=link(p,name);
    if(touch) await item.tap(); else await tabActivate(p,item);
    await alreadyAt(p,dest);
    if(name==='Plan a shift') assert.equal(await p.evaluate(()=>document.activeElement.id),'plan-a-shift');
    assert.ok(await position(p));
   }
   for(const choice of ['wait','move']){
    await goto(p,risk);
    assert.equal(await link(p,handoff).count(),0);
    for(const key of ['release','interrupt','report','learn',choice,'approve',...(choice==='move'?['ready']:[]),'to360','restore','resume','finish']) await action(p,key,touch);
    assert.match(await p.locator('#balance').textContent(), choice==='wait'?/^18 available/:/^24 available/);
    assert.equal(await p.evaluate(()=>document.activeElement.id),'record-title');
    assert.equal(await p.locator('#balance + #shipment-exercise a').isVisible(),true);
    if(touch) await link(p,handoff).tap();
    else {await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.textContent),handoff);await p.keyboard.press('Enter');}
    await alreadyAt(p,ship);
    assert.match(await p.locator('#scenario').textContent(),/18 accepted units, six still in assembly, and zero shipped/);
    assert.match(await p.locator('#balance').textContent(),/18 available to ship · 0 shipped/);
    const partial=choice==='wait';
    await action(p,partial?'partial':'hold',touch);
    await action(p,'confirm',touch);
    assert.match(await p.locator('#status').textContent(),partial?/^18 ready to dispatch · 0 shipped/:/^0 shipped · 18 reserved/);
    assert.match(await p.locator('#shipment').textContent(),/^No shipment recorded/);
    if(partial){
     await action(p,'dispatch',touch);
     assert.match(await p.locator('#status').textContent(),/^18 shipped · 6 backordered/);
     assert.equal(await p.locator('#balance li').first().textContent(),'18 shipped · 6 backordered');
     assert.equal(await p.locator('[data-action="dispatch"]').isVisible(),false);
     await p.keyboard.press('Enter');
     assert.match(await p.locator('#shipment').textContent(),/-SHIP-01 · 18 units/);
    } else {
     assert.match(await p.locator('#balance').textContent(),/0 shipped · 24 open to fulfill/);
     assert.equal(await p.locator('[data-action="dispatch"]').isVisible(),false);
    }
    await p.locator('#reset').click();
    assert.match(await p.locator('#status').textContent(),/^Choose what to do/);
    assert.ok(await position(p),width+' exercise overflow');
   }
   await goto(p,'enterprise/');
   await mounted(p);
   assert.equal(await link(p,label).count(),1);
   await tabActivate(p,link(p,label)); await alreadyAt(p,path); await p.locator('#pilot').waitFor();
   assert.deepEqual(errors,[]);
   await c.close(); console.log('Entry, journey, both recoveries, dispatch and hold:',width);
  }
  const {p: no,c: noCtx}=await clean({javaScriptEnabled:false,viewport:{width:390,height:850}});
  await goto(no,'');
  await link(no,label).click();await alreadyAt(no,path);
  await link(no,'Plan a shift').click();await alreadyAt(no,path+'#plan-a-shift');
  await link(no,'Recover from a disruption').click();await alreadyAt(no,path+'disruption/');
  await link(no,'Compare options when delivery is at risk').click();await alreadyAt(no,risk);
  await link(no,handoff).click();await alreadyAt(no,ship);
  assert.equal(await no.locator('#session').isVisible(),false);
  await link(no,'Back to the delivery-risk exercise').click();await alreadyAt(no,risk);
  await link(no,'Back to the disruption exercise').click();await alreadyAt(no,path+'disruption/');
  await link(no,'Back to the Aster Works production pilot').click();await alreadyAt(no,path);
  await noCtx.close(); console.log('No-JavaScript entry and return passed.');
  const warm=await clean({viewport:{width:390,height:850}});
  const checkWarm=async(pkg,expect,labelName)=>{
   side=pkg;
   await warm.p.goto('about:blank');await goto(warm.p,'enterprise/');await mounted(warm.p);
   assert.equal(await link(warm.p,labelName).count(),1);
   const seen=requests.filter(r=>r[0]===pkg && r[2]===200);
   for(const [resource,ref] of expect){
    assert.ok(seen.some(r=>r[1]===mount+resource+'?v='+ref),resource+' not requested from expected package');
   }
  };
  const hashes=(dir)=>['scripts/factory-bootstrap.js','scripts/factory-views/overview.js'].map(resource=>
    [resource,createHash('sha256').update(readFileSync(dir+'/site/'+resource)).digest('hex').slice(0,16)]);
  const old=hashes(rollback), fresh=hashes(candidate);
  assert.notDeepEqual(old,fresh);
  await checkWarm(current,old,'Try production planning at Aster Works');
  await goto(warm.p,risk); // prime old, unversioned delivery module
  await goto(warm.p,ship); // prime old, unversioned shipment module
  await liveTime();
  await checkWarm(next,fresh,label);
  await goto(warm.p,risk);await warm.p.locator('#session').waitFor();
  assert.equal(await link(warm.p,handoff).count(),0);
  await goto(warm.p,ship);await action(warm.p,'partial');await action(warm.p,'confirm');
  assert.match(await warm.p.locator('#status').textContent(),/18 ready to dispatch · 0 shipped/);
  for(const route of [risk,ship]){
   const resource=route+'view.mjs',version=createHash('sha256').update(readFileSync(join(candidate,'site',resource))).digest('hex').slice(0,16);
   assert.ok(requests.some(r=>r[0]===next && r[1]===mount+resource+'?v='+version && r[2]===200));
  }
  await liveTime();
  await checkWarm(current,old,'Try production planning at Aster Works');
  assert.deepEqual(warm.errors,[]);
  await warm.c.close(); console.log('Retained cache: prior release, candidate mounted overview and both versioned views, then rollback.');
 } finally {await browser.close();proxy.close();for(const c of origin)c.kill();}
}
run().catch(e=>{console.error(e);for(const c of origin)c.kill();process.exit(1);});
