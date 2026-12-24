'use strict';
const {spawn}=require('node:child_process'),{join}=require('node:path'),{randomInt}=require('node:crypto'),{writeFile}=require('node:fs/promises'),assert=require('node:assert/strict');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright'),port=randomInt(9601,9799),url='http://127.0.0.1:'+port+'/operations-automation-portfolio/work/repair-or-replace/';
(async()=>{
 const server=spawn(process.execPath,[join(__dirname,'../serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','inherit']});let browser;
 try{
 await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',c=>no(Error('server '+c)))});
 browser=await pw.chromium.launch(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{});
 const runs=[];
 for(const [width,height] of [[390,844],[1440,900]])for(let i=0;i<5;i++){
 const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,colorScheme:'light',reducedMotion:'reduce'}),p=await c.newPage();
 await p.goto(url,{waitUntil:'load'});await p.locator('#decision-controls').waitFor();
 const data=await p.evaluate(async()=>{
 const img=document.querySelector('.capital-review-art img');if(img)await img.decode();
 const ready=performance.now(),entries=[performance.getEntriesByType('navigation')[0],...performance.getEntriesByType('resource')];
 return {readyMs:ready,decodedArt:img?{width:img.naturalWidth,height:img.naturalHeight,source:img.currentSrc.split('/').pop()}:null,bodyBytes:entries.reduce((n,e)=>n+e.encodedBodySize,0),transferBytes:entries.reduce((n,e)=>n+e.transferSize,0),artBytes:entries.filter(e=>e.name.includes('/art/capital-review-')).reduce((n,e)=>n+e.encodedBodySize,0)};
 });
 assert.equal(await p.locator('#repair').textContent(),'$97,500');
 if(process.env.CAPITAL_EXPECT_ART){assert.ok(data.decodedArt);assert.ok(data.artBytes>0);assert.ok(data.artBytes<180000);}
 runs.push({width,height,trial:i+1,...data});await c.close();
 }
 const report={browser:browser.version(),environment:'fresh contexts, Edge local loopback, no throttling, DPR 1, reduced motion, light mode, ready = load plus visible controls and optional art decoded',runs};
 await writeFile(process.argv[2],JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
