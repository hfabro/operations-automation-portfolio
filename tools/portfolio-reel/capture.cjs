'use strict';
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {mkdir}=require('node:fs/promises');
const {resolve}=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=resolve(process.argv[2]);
const port=Number(process.env.REEL_PORT||7346);
const base='http://127.0.0.1:'+port+'/';
(async()=>{
 await mkdir(out,{recursive:true});
 const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','inherit']});
 let browser;
 try{
 await new Promise((done,fail)=>{server.stdout.once('data',done);server.once('error',fail);server.once('exit',()=>fail(Error('Preview server exited')));});
 browser=await chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL||'chrome'});
 const page=await browser.newPage({viewport:{width:1050,height:630},deviceScaleFactor:1,reducedMotion:'reduce'});
 const shot=async(name)=>{await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:resolve(out,name+'.png'),animations:'disabled'});};
 const go=async(path)=>assert.equal((await page.goto(base+path)).status(),200);
 await go('business-intelligence/management-overview.html?review=1#management-review-guide');
 await page.locator('#management-example').click(); await page.locator('#management-finance button').first().waitFor(); await page.evaluate(()=>window.scrollBy(0,document.querySelector('#finance-heading').getBoundingClientRect().top-100));
 await shot('bi');
 await go('demos/digital-kanban/#kanban-console');
 await page.locator('[data-kb-mounted=true]').waitFor();
 await page.locator('#kb-point').selectOption('KB-FX-43');
 await page.locator('[data-kb-scan]').click();
 assert.match(await page.locator('#kb-stage').innerText(),/Direct replenishment/);
 await shot('kanban');
 await go('demos/ladder-inspection/#demo');
 await page.locator('[data-lq-mounted=true]').waitFor();
 await page.locator('[data-lq-qr]').click();
 assert.match(await page.locator('#lq-stage').innerText(),/Record fictional observations/);
 await shot('ladder');
 } finally{if(browser)await browser.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});


