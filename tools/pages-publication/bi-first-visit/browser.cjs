const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{once}=require('node:events'),{createServer}=require('node:http');
const {join,resolve}=require('node:path'),{readFileSync}=require('node:fs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
assert.equal(process.argv.length,4,'Pass candidate and rollback package paths');
const [candidate,rollback]=process.argv.slice(2).map(dir=>resolve(dir));
const axe=process.env.AXE_CORE_PATH?readFileSync(process.env.AXE_CORE_PATH,'utf8'):null;
const bi='business-intelligence/', guide='#management-review-guide';
const labels=['Start the machine-to-business workflow','View a completed example','Review this session'];
const paths=['machine-intelligence.html','management-overview.html?review=1'+guide,'management-overview.html?source=current&review=1'+guide];
const old='Open the guided management review';
const programs=[];
async function serve(dir){const c=spawn(process.execPath,[join(__dirname,'../serve.mjs'),dir]);programs.push(c);return new URL((await once(c.stdout,'data'))[0].toString().trim()).origin;}
(async()=>{let browser, proxy;
try{
 const prev=await serve(rollback),next=await serve(candidate);let serveFrom=next;const requests=[];
 proxy=createServer(async(req,res)=>{try{const r=await fetch(new URL(req.url,serveFrom),{redirect:'manual'});const h=Object.fromEntries(r.headers);delete h['content-length'];delete h['content-encoding'];h['cache-control']=/\.js\?v=/.test(req.url)?'private, max-age=600':'no-store';requests.push([serveFrom,req.url]);res.writeHead(r.status,h).end(Buffer.from(await r.arrayBuffer()));}catch{res.writeHead(502).end();}});
 await new Promise(r=>proxy.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+proxy.address().port+'/operations-automation-portfolio/';
 browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
 const open=(p)=>p.goto(base+bi);
 const ready=(p,r)=>p.waitForFunction(r=>history.state?.factoryRoute===r&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'),r);
 const group=p=>p.getByRole('navigation',{name:'Ways to start',exact:true});
 const link=(p,i)=>group(p).getByRole('link',{name:labels[i],exact:true});
 for(const width of [320,390,1440]){
  const touch=width!==1440, c=await browser.newContext({viewport:{width,height:900},hasTouch:touch});
  const p=await c.newPage(), errors=[];p.on('pageerror',e=>errors.push(e.message));
  const activate=async i=>{const a=link(p,i);assert.equal(new URL(await a.getAttribute('href'),p.url()).href,base+bi+paths[i]);if(touch)await a.tap();else await a.press('Enter');};
  await open(p);await ready(p,'showcase');
  assert.equal(await p.locator('#showcase-entry-status').innerText(),'No records yet.');
  assert.deepEqual(await group(p).getByRole('link').allTextContents(),labels);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(axe){
   await p.evaluate(axe);
   const issues=await p.evaluate(async()=> (await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
   assert.deepEqual(issues,[],'BI landing accessibility at '+width);
  }
  if(!touch){await link(p,0).focus();for(let i=0;i<3;i++){assert.equal(await link(p,i).evaluate(x=>x===document.activeElement),true);if(i<2)await p.keyboard.press('Tab');}}
  await activate(2);await ready(p,'management');
  assert.equal(new URL(p.url()).hash,guide);
  assert.match(await p.locator('#management-review-scope').innerText(),/current session/);
  assert.match(await p.locator('#management-sources').innerText(),/No activity in this session/);
  const back=async()=>{await p.locator('footer').getByRole('link',{name:'All BI demonstrations',exact:true}).click();await ready(p,'showcase');};
  await back();await activate(1);await ready(p,'management');assert.equal(new URL(p.url()).hash,guide);
  assert.match(await p.locator('#management-review-scope').innerText(),/guided snapshot SYN-MANAGEMENT-1/);
  await back();assert.equal(await p.locator('#showcase-entry-status').innerText(),'No records yet.');
  await activate(0);await ready(p,'machine');
  p.once('dialog',d=>d.accept());await p.locator('#release-maintenance').click();
  await back();assert.equal(await p.locator('#showcase-entry-status').innerText(),'This session has records.');
  await activate(2);await ready(p,'management');
  const review=await p.locator('#management-sources').innerText(); assert.match(review,/Validated journal · revision 1/);
  await back();await activate(1);await ready(p,'management');assert.match(await p.locator('#management-review-scope').innerText(),/guided snapshot/);
  await back();await activate(2);await ready(p,'management');assert.equal(await p.locator('#management-sources').innerText(),review);
  await p.reload();await ready(p,'management');await back();
  assert.equal(await p.locator('#showcase-entry-status').innerText(),'No records yet.');
  assert.deepEqual(errors,[]);await c.close();console.log('All entries; empty, populated, example unchanged, reload:',width);
 }
 const plain=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:850}});const p=await plain.newPage();
 for(let i=0;i<3;i++){await open(p);assert.equal(await p.locator('#showcase-entry-status').isVisible(),false);assert.match(await group(p).locator('noscript').innerText(),/live session status/);await link(p,i).click();await p.waitForURL(base+bi+paths[i]);}
 await plain.close();console.log('No JavaScript: all exact paths, queries and state disclaimer.');
 const warm=await browser.newPage({viewport:{width:390,height:850}});
 const visit=async(side)=>{serveFrom=side;await warm.goto('about:blank');await open(warm);await ready(warm,'showcase');};
 await visit(prev);assert.match(await group(warm).innerText(),new RegExp(old));
 await visit(next);assert.equal(await warm.locator('#showcase-entry-status').innerText(),'No records yet.');
 for(const frag of ['/factory-bootstrap.js?v=','/factory-mounted-routes.js?v=','/factory-views/showcase.js?v=','/showcase-controller.js?v='])assert.ok(requests.some(([from,path])=>from===next&&path.includes(frag)),frag);
 await visit(prev);assert.match(await group(warm).innerText(),new RegExp(old));
 console.log('Warm cache: previous → candidate versioned assets → previous without clearing cache.');
 }finally{await browser?.close();proxy?.close();programs.forEach(c=>c.kill());}
})().catch(e=>{console.error(e);process.exitCode=1;});
