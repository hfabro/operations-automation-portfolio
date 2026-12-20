'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events'),{randomInt}=require('node:crypto');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright'),engine=process.env.BROWSER_ENGINE||'chromium',root=path.resolve(__dirname,'../..'),port=randomInt(8400,8700),mount='/operations-automation-portfolio',base='http://127.0.0.1:'+port+mount+'/';
const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
let browser;
(async()=>{try{
 await once(server.stdout,'data');browser=await pw[engine].launch();
 for(const width of [320,390,720,768,1440]){
 const page=await browser.newPage({viewport:{width,height:width<500?844:900},reducedMotion:'reduce',hasTouch:width<500});const errors=[],transfers=[],scene=[];page.on('pageerror',e=>errors.push(e.message));page.on('download',()=>transfers.push('download'));page.on('filechooser',()=>transfers.push('filechooser'));page.on('request',r=>{if(/scene\.bundle\.js/.test(r.url()))scene.push(r.url())});
 await page.goto(base,{waitUntil:'load'});const entry=page.getByRole('link',{name:'Explore the 3D facility',exact:true});
 assert.equal(await entry.evaluate(e=>e.href),base+'work/industrial-facility/#workbench');const b=await entry.boundingBox();assert.ok(b&&b.y>=0&&b.y+b.height<=(width<500?844:900),'factory entry in opening viewport');assert.deepEqual(scene,[]);
 await entry.press('Enter');await page.waitForURL(base+'work/industrial-facility/#workbench');await page.locator('#plant-app:not([inert])').waitFor();
 const choose=page.getByRole('button',{name:'Inspect CA-01 condition',exact:true});await choose.press('Enter');
 assert.equal(await page.locator('#asset-choice').inputValue(),'aster:compressor');assert.equal(await page.locator('[data-layer="air"]').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('#asset-evidence').evaluate(e=>e.open),true);assert.equal(await page.evaluate(()=>document.activeElement===document.querySelector('#asset-evidence summary')),true);
 assert.match(await page.locator('#asset-record').innerText(),/94 °C|94°C/);const next=page.getByRole('link',{name:'Open the CA-01 service journey',exact:true});assert.equal(await next.evaluate(e=>e.href),base+'business-intelligence/aster-hall-service.html');
 for(const tag of ['stores','laser','seam-weld','assembly-bench','thermal-test']){
 const button=page.locator('[data-flow-asset="aster:'+tag+'"]');await button.press('Enter');assert.equal(await page.locator('#asset-choice').inputValue(),'aster:'+tag);assert.equal(await button.getAttribute('aria-pressed'),'true');assert.equal(await page.locator('[data-flow-asset][aria-pressed="true"]').count(),1);
 }
 await choose.press('Enter');await next.press('Enter');await page.waitForFunction(()=>history.state?.factoryRoute==='hall'&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
 assert.match(await page.locator('#hall-step-heading').innerText(),/Monitor or release/);assert.equal(await page.locator('[data-action="monitor"]').count(),1);assert.equal(await page.locator('[data-action="release"]').count(),1);assert.equal(await page.getByRole('dialog').count(),0);assert.ok(scene.length<=1);assert.deepEqual(errors,[]);assert.deepEqual(transfers,[]);
 console.log(JSON.stringify({engine,width,entry:'keyboard',selection:'native',materialChoices:5,session:'fresh',sceneRequests:scene.length}));await page.close();
 }
 const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});await plain.goto(base);await plain.getByRole('link',{name:'Explore the 3D facility',exact:true}).click();await plain.waitForURL(base+'work/industrial-facility/#workbench');assert.equal(await plain.getByRole('link',{name:'Review the CA-01 service case',exact:true}).count(),1);await plain.close();
}finally{if(browser)await browser.close();server.kill();}})().catch(e=>{console.error(e);process.exitCode=1;});
