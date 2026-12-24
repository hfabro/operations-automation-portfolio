const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright'),port=process.env.TEST_PORT||'49387',base='http://127.0.0.1:'+port;
const out=process.env.SERVICE_VISUAL_CAPTURE;
let server;
(async()=>{
 server=spawn(process.execPath,[path.resolve(__dirname,'../serve.mjs')],{env:{...process.env,PORT:port}});
 await once(server.stdout,'data');
 const result=[];
 for(const engine of ['chromium','firefox','webkit']){
  const browser=await pw[engine].launch(engine==='chromium'&&process.platform==='win32'?{channel:process.env.BROWSER_CHANNEL||'msedge'}:{});
  try{
   for(const width of [320,390,768,1440])for(const colorScheme of ['light','dark']){
    const ctx=await browser.newContext({viewport:{width,height:width<768?844:900},colorScheme,reducedMotion:'reduce',hasTouch:width<768});
    try{
     const page=await ctx.newPage(),errors=[];
     page.on('pageerror',e=>errors.push(e.message));
     await page.goto(base+'/demos/building-operations/',{waitUntil:'domcontentloaded'});
     await page.locator('.bo-service-art').evaluate(n=>n.decode());
     assert.equal(await page.locator('.bo-service-art').evaluate(n=>n.naturalWidth),1000);
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
     assert.equal(await page.locator('h1').count(),1);
     assert.equal(await page.locator('.bo-legacy-inspection').evaluate(n=>n.open),false);
     await page.locator('[data-board-evidence]').waitFor();
     assert.equal(await page.locator('[data-board-evidence]').innerText(),'0 confirmed decisions');
     if(out&&engine==='chromium'&&colorScheme==='light'&&[390,1440].includes(width)){
      await fs.mkdir(out,{recursive:true});
      await page.locator('.demo-intro').screenshot({path:path.join(out,'building-intro-'+width+'.png')});
     }
     assert.deepEqual(errors,[]);
     result.push({engine,width,colorScheme,passed:true});
    }finally{await ctx.close();}
   }
  }finally{await browser.close();}
 }
 console.log(JSON.stringify(result));
 if(out)await fs.writeFile(path.join(out,'building-visual-receipt.json'),JSON.stringify(result,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server?.kill());
