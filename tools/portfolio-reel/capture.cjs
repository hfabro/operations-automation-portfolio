'use strict';
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {mkdir}=require('node:fs/promises');
const {resolve}=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=resolve(process.argv[2]);
const port=Number(process.env.REEL_PORT||7346), base='http://127.0.0.1:'+port+'/';
(async()=>{
 await mkdir(out,{recursive:true});
 const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','inherit']});
 let browser;
 try{
 await new Promise((done,fail)=>{server.stdout.once('data',done);server.once('error',fail);server.once('exit',()=>fail(Error('Preview server exited')));});
 browser=await chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL||'chrome',args:['--disable-webgl']});
 const page=await browser.newPage({viewport:{width:1000,height:540},deviceScaleFactor:1,reducedMotion:'reduce'});
 const shot=async(name)=>{await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:resolve(out,name+'.png'),animations:'disabled'});};
 const go=async(path)=>assert.equal((await page.goto(base+path)).status(),200);
 const align=async()=>page.evaluate(()=>{const h=document.querySelector('header.site-header'); if(h) h.style.visibility='hidden';});
 const position=async(l,y=140)=>{await l.scrollIntoViewIfNeeded();await l.evaluate((el,top)=>window.scrollBy(0,el.getBoundingClientRect().top-top),y);};
 const cursor=async(x,y,active)=>page.evaluate(({x,y,active})=>{
  let node=document.getElementById('reel-pointer');
  if(!node){
   node=document.createElement('span');node.id='reel-pointer';node.setAttribute('aria-hidden','true');
   node.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 34 34"><circle cx="13" cy="13" r="11" fill="none" stroke="#2897df" stroke-width="3"/><path d="M13 12L14 28L18 23L22 31L25 29L21 21L28 20Z" stroke="#fff" stroke-width="2" fill="#102639" stroke-linejoin="round"/></svg>';
   Object.assign(node.style,{position:'fixed',pointerEvents:'none',zIndex:2147483647,display:'block'});document.body.append(node);
  }
  Object.assign(node.style,{left:(x-13)+'px',top:(y-12)+'px'});
  node.querySelector('circle').style.opacity=active?'1':'0';
 },{x,y,active});
 const record=async(name,target,confirm,result)=>{
  await target.scrollIntoViewIfNeeded();await align();
  const r=await target.boundingBox();assert(r&&r.y>=0&&r.y+r.height<=540,'click target must be visible: '+name);
  const x=r.x+r.width*.5,y=r.y+r.height*.5, sx=Math.max(28,x-165),sy=Math.min(480,y+84);
  await cursor(sx,sy,false);await shot(name+'-start');
  for(let i=1;i<=38;i++){
   const q=1-Math.pow(1-i/38,3);
   await cursor(sx+(x-sx)*q,sy+(y-sy)*q,false);
   await shot(name+'-move-'+i);
  }
  await cursor(x,y,true);await shot(name+'-click');
  await page.mouse.click(x,y);await confirm();await align();
  await page.evaluate(()=>document.getElementById('reel-pointer')?.remove());
  if(result)await position(result,115);
  await shot(name+'-result');
  console.log(name+': real click and checked result');
 };
 await go('enterprise/living-plant/?start=guided');
 await page.getByRole('region',{name:'Leadership attention',exact:true}).getByRole('button',{name:'Open Aster Hall',exact:true}).click();
 const move=page.getByRole('button',{name:/^Move Batch 4/});
 await position(move,175);
 const journal=page.getByRole('region',{name:'Shift journal',exact:true}).getByText('You approved Batch 4 for the alternate, after setup and qualification.',{exact:true});
 await record('decision',move,()=>journal.waitFor(),page.locator('#journal-heading'));
 await go('business-intelligence/management-overview.html?review=1#management-review-guide');
 await page.locator('#management-example').click();
 const paid=page.locator('#management-finance').getByRole('button',{name:/Cash paid/});
 await position(paid,240);
 await record('bi',paid,()=>page.waitForFunction(()=>/Cash paid/.test(document.querySelector('#management-selected').textContent)),page.locator('#management-evidence-heading'));
 await page.setViewportSize({width:430,height:540});
 await go('demos/digital-kanban/#kanban-console');
 await page.locator('[data-kb-mounted=true]').waitFor();
 await page.locator('#kb-point').selectOption('KB-FX-43');
 const scan=page.locator('[data-kb-scan]');
 await position(scan,245);
 await record('kanban',scan,()=>page.getByText('Direct replenishment',{exact:true}).waitFor());
 await go('demos/ladder-inspection/#demo');
 await page.locator('[data-lq-mounted=true]').waitFor();
 const tag=page.locator('[data-lq-qr]');
 await position(tag,245);
 await record('ladder',tag,()=>page.locator('#lq-stage').getByText('Record fictional observations',{exact:true}).waitFor());
 } finally{if(browser)await browser.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
