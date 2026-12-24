'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{randomInt}=require('node:crypto'),{join}=require('node:path'),{readFile,mkdir}=require('node:fs/promises'),{pathToFileURL}=require('node:url');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright'),port=randomInt(9401,9599),base='http://127.0.0.1:'+port+'/operations-automation-portfolio',route='/demos/forklift-fleet/';
(async()=>{const model=await import('../../scripts/fleet-assurance.mjs'),server=spawn(process.execPath,[join(__dirname,'../serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','inherit']});let browser;
const card=(p,id)=>p.locator('.fa-vehicle[data-fa-asset="'+id+'"]'),filter=p=>p.locator('#fleet-truck'),jump=(p,v)=>p.locator('[data-fa-jump="'+v+'"]'),select=(p,id)=>card(p,id).press('Enter'),all=p=>p.locator('[data-fa-asset="All"]').press('Enter');
const audit=async p=>{assert.ok(process.env.AXE_CORE_PATH);await p.evaluate(await readFile(process.env.AXE_CORE_PATH,'utf8'));const result=await p.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));assert.deepEqual(result,[])};
const checkPlan=async(p,asset)=>{const data=model.project({...model.defaults,asset});for(const key of ['immediate','staggered']){const a=data[key],row=p.locator('[data-fa-plan="'+key+'"]');assert.match(await row.locator('[data-fa-unmet]').innerText(),new RegExp((a.unmetGridWh/1000).toLocaleString('en-US',{maximumFractionDigits:3}).replace('.','\\.')+' kWh unmet'));assert.equal(await row.getAttribute('data-fa-unmet-state'),a.unmetGridWh>0?'yes':'no');const expected=a.requestedGridWh?a.allocatedGridWh/a.requestedGridWh*100:0;assert.ok(Math.abs(await row.locator('.fa-delivery-track span').evaluate(e=>parseFloat(e.style.width))-expected)<.001)}};
const journey=async(p,width,out=null,portable=false)=>{
 await p.locator('[data-fa-mounted=true]').waitFor();assert.equal(await p.locator('.fa-vehicle').count(),8);assert.equal(await p.locator('.fa-vehicle[data-fa-readiness=held]').count(),3);
 const image=p.locator('.fa-dispatch-photo img');await image.evaluate(e=>e.decode());assert.ok(await image.evaluate(e=>e.naturalWidth>0));assert.match(await image.evaluate(e=>e.currentSrc),portable?/^data:image\/webp;base64,/:width<=650?/fleet-staging-phone\.webp$/:/fleet-staging-desktop\.webp$/);
 assert.match(await card(p,'FA-V52').innerText(),/0%/);assert.match(await card(p,'FA-V88').innerText(),/Not available/);
 assert.match(await card(p,'FA-V46').innerText(),/Working; not confirmed parked/);assert.equal(await card(p,'FA-V52').getAttribute('data-fa-soc'),'known');assert.equal(await card(p,'FA-V88').getAttribute('data-fa-soc'),'missing');
 if(out)await p.locator('.fa-dispatch').screenshot({path:join(out,'fleet-board-'+width+'.png')});
 if(!portable)await audit(p);
 for(const id of ['FA-V64','FA-V88','FA-V17','FA-V46','FA-V23']){
 await select(p,id);assert.equal(await filter(p).inputValue(),id);assert.equal(await p.locator('.fa-vehicle').count(),1);assert.equal(await card(p,id).getAttribute('aria-pressed'),'true');assert.ok(await card(p,id).evaluate(e=>e===document.activeElement));await all(p);assert.equal(await filter(p).inputValue(),'All');assert.equal(await p.locator('.fa-vehicle').count(),8);
 }
 await jump(p,'energy').press('Enter');await p.locator('.fa-delivery').waitFor();await checkPlan(p,'All');assert.equal(await p.locator('[data-fa-kpi=peak-delta] strong').innerText(),'4 kW');
 if(out&&width===1440)await p.locator('.fa-delivery').screenshot({path:join(out,'fleet-energy-'+width+'.png')});
 await jump(p,'pilot').click();assert.match(await p.locator('[data-fa-disposition]').innerText(),/Evaluate guardrails before/);await p.locator('[data-fa-evaluate]').press('Enter');assert.match(await p.locator('[data-fa-disposition]').innerText(),/Guardrail fails: evidence holds/);
 await p.locator('#overview').click();await select(p,'FA-V52');await jump(p,'energy').click();await checkPlan(p,'FA-V52');await jump(p,'pilot').click();await p.locator('[data-fa-evaluate]').click();assert.match(await p.locator('[data-fa-disposition]').innerText(),/Eligible for controlled human review only/);
 if(out&&width===1440)await p.locator('.fa-report').screenshot({path:join(out,'fleet-pilot-'+width+'.png')});
 await p.locator('#fleet-target').fill('100');await p.locator('#fleet-target').press('Tab');assert.match(await p.locator('[data-fa-disposition]').innerText(),/Evaluate guardrails before/);
 await p.locator('[data-fa-reset]').click();await p.locator('#readiness').click();await p.locator('[data-fa-inspect]').click();assert.equal(JSON.parse(await p.locator('[data-fa-json]').textContent()).assumptions.operatingApproval,false);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
};
try{await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',c=>no(Error('server '+c)))});
const out=process.env.FLEET_CAPTURE;if(out)await mkdir(out,{recursive:true});
for(const engine of ['chromium','firefox','webkit']){
browser=await pw[engine].launch(engine==='chromium'&&process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{});
for(const width of [320,390,768,1440])for(const colorScheme of ['light','dark']){
 const c=await browser.newContext({viewport:{width,height:900},colorScheme,reducedMotion:'reduce',hasTouch:width<768}),p=await c.newPage(),errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));await p.goto(base+route);await journey(p,width,out&&engine==='chromium'&&colorScheme==='light'&&[390,1440].includes(width)?out:null);assert.deepEqual(errors,[]);assert.ok(requests.every(u=>u.startsWith(base+'/')));await p.reload();assert.equal(await filter(p).inputValue(),'All');console.log('FLEET_DISPATCH_PASS '+engine+' '+width+' '+colorScheme);await c.close();
}
if(engine==='chromium'&&process.env.FLEET_PORTABLE){const c=await browser.newContext({offline:true,viewport:{width:390,height:844}}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(process.env.FLEET_PORTABLE).href);await journey(p,390,null,true);assert.deepEqual(errors,[]);await c.close();console.log('FLEET_DISPATCH_OFFLINE_PASS')}
await browser.close();browser=null;
}
}finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});

