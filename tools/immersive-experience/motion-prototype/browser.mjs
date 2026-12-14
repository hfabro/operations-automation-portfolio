import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync,writeFileSync,mkdirSync,statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve,extname,join } from 'node:path';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url),playwright=require(process.env.PLAYWRIGHT_MODULE),engine=process.env.BROWSER_ENGINE||'chromium';assert.ok(['chromium','firefox','webkit'].includes(engine));
const study=resolve(process.env.MOTION_STUDY_ROOT),repo=process.cwd(),out=resolve(process.env.MOTION_BROWSER_OUTPUT);
mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
const server=createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');const isStudy=u.pathname.startsWith('/study/');const prefix=isStudy?'/study/':'/portfolio/';
 if(!u.pathname.startsWith(prefix)){res.writeHead(404);return res.end()}
 const base=isStudy?study:repo;let p=resolve(base,decodeURIComponent(u.pathname.slice(prefix.length)));
 if(p!==base&&!p.startsWith(base+'/')){res.writeHead(403);return res.end()}
 try{if(statSync(p).isDirectory())p=join(p,'index.html');res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(readFileSync(p))}catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await playwright[engine].launch({headless:true});
const report={revision:process.env.GITHUB_SHA,engine,version:browser.version(),cases:[],captures:[],scope:'isolated browser prototype; not full portfolio or comparative acceptance'};
const axe=readFileSync(process.env.AXE_CORE_PATH,'utf8');
async function displayed(page,n){await page.waitForFunction(n=>document.querySelector('#stage-index').textContent==='VIEW '+String(n+1).padStart(2,'0')+' / 09'&&document.querySelector('#assembly').complete&&document.querySelector('#assembly').naturalWidth===900,n)}
async function select(page,n){await page.locator('#position').evaluate((el,n)=>{el.value=String(n);el.dispatchEvent(new Event('input',{bubbles:true}))},n);await displayed(page,n)}
try{
 for(const width of [320,390,768,1440])for(const theme of ['light','dark']){
  const page=await browser.newPage({viewport:{width,height:width<700?844:900},deviceScaleFactor:1,reducedMotion:'reduce',hasTouch:width<700});
  const images=new Set(),errors=[];page.on('request',r=>{if(r.url().includes('/frames/'))images.add(new URL(r.url()).pathname)});page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/study/');await displayed(page,0);assert.equal(images.size,1,'No automatic sequence preload');
  if(theme==='dark')await page.locator('#theme').click();
  assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
  const fit=await page.locator('#assembly').boundingBox();assert.ok(fit.width>=Math.min(width*.70,600),JSON.stringify(fit));
  assert.equal((await page.locator('h1').innerText()).replace(/\s+/g,' ').trim(),'Inside the assembly.');
  const opening=await page.evaluate(()=>{const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return {top:r.top,bottom:r.bottom,width:r.width,height:r.height}};return {stage:box('.stage'),range:box('#position'),buttons:box('.buttons'),viewport:innerHeight}});
  assert.ok(opening.stage.top>=0&&opening.stage.bottom<=opening.viewport&&opening.range.bottom<=opening.viewport&&opening.buttons.bottom<=opening.viewport,JSON.stringify({width,theme,opening}));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  for(const q of ['#theme','#position','#previous','#next'])assert.ok((await page.locator(q).boundingBox()).height>=44,q);
  await page.locator('#position').focus();await page.keyboard.press('End');await displayed(page,8);assert.ok(await page.locator('#next').isDisabled());
  await page.locator('#previous').click();await displayed(page,7);
  for(let n=0;n<9;n++)await select(page,n);
  assert.equal(images.size,9);
  await select(page,4);await page.evaluate(axe);
  const violations=await page.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));
  assert.deepEqual(violations,[]);assert.deepEqual(errors,[]);
  for(const a of await page.locator('.decision a').all()){const href=await a.getAttribute('href');assert.ok((await page.request.get(new URL(href,page.url()).href)).ok())}
  if(engine==='chromium'&&(width===390||width===1440)){await page.evaluate(()=>scrollTo(0,0));const file='prototype-'+width+'-'+theme+'.png';await page.screenshot({path:join(out,file),animations:'disabled'});const b=readFileSync(join(out,file));report.captures.push({file,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')})}
  report.cases.push({width,theme,initialFrames:1,states:9,violations,fit,opening});await page.close();
 }
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.route('**/motion-03.webp',route=>route.abort());await page.goto(origin+'/study/');await displayed(page,0);
 await page.locator('#position').evaluate(el=>{el.value='3';el.dispatchEvent(new Event('input',{bubbles:true}))});
 await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('could not load'));
 assert.equal(await page.locator('#position').inputValue(),'0');await displayed(page,0);
 await page.unroute('**/motion-03.webp');await select(page,3);
 // Competing selections: delay first, immediately choose another; stale result must not replace it.
 await page.route('**/motion-05.webp',async route=>{await new Promise(r=>setTimeout(r,250));await route.continue()});
 await page.locator('#position').evaluate(el=>{el.value='5';el.dispatchEvent(new Event('input',{bubbles:true}));el.value='6';el.dispatchEvent(new Event('input',{bubbles:true}))});
 await displayed(page,6);await page.waitForTimeout(350);await displayed(page,6);await page.close();
 const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(origin+'/study/');await displayed(plain,0);assert.equal(await plain.locator('#controls').isVisible(),false);assert.ok(await plain.locator('noscript').isVisible());await plain.close();
 assert.equal(report.captures.length,engine==='chromium'?4:0);report.failureRecovery=true;report.latestSelectionWins=true;report.noScript=true;report.passed=true;
}finally{await browser.close();server.close();writeFileSync(join(out,'prototype-report.json'),JSON.stringify(report,null,2)+'\n')}
