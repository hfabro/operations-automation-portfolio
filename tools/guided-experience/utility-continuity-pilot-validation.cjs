const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {chromium, firefox, webkit} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const out=fs.mkdtempSync(path.join(os.tmpdir(),'utility-review-pilot-'));
const root=path.resolve(__dirname,'../../work/facility-utility-tracing');
const allow={'review.html':'text/html','review.css':'text/css','review.js':'text/javascript'};
const server=http.createServer((req,res)=>{
  const name=new URL(req.url,'http://127.0.0.1').pathname.split('/').pop();
  if(new URL(req.url,'http://127.0.0.1').pathname==='/work/facility-utility-tracing/art/review-handover.webp'){res.writeHead(200,{'Content-Type':'image/webp'});res.end(fs.readFileSync(path.join(root,'art/review-handover.webp')));return;}
  if(name==='axe-test.js' && process.env.AXE_CORE_PATH){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(fs.readFileSync(process.env.AXE_CORE_PATH));return;} if(!Object.hasOwn(allow,name)){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':allow[name]+'; charset=utf-8'});
  res.end(fs.readFileSync(path.join(root,name)));
});
(async()=>{
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/work/facility-utility-tracing/review.html';
const receipt=[];
try{
for(const [name,engine] of [['chromium',chromium],['firefox',firefox],['webkit',webkit]]){
 let browser;
 try {browser=await engine.launch(name==='chromium'?{channel:process.env.BROWSER_CHANNEL||'msedge'}:{});}
 catch(e){receipt.push({name,unavailable:e.message});continue;}
 try{
 for(const [label,width,height] of [['desktop',1440,900],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  await page.locator('.review-art').evaluate(n=>n.decode());
  assert.equal(await page.locator('.review-art').evaluate(n=>n.naturalWidth),1000);
  assert.equal(await page.locator('h1').count(),1);
  assert.equal(await page.locator('main').count(),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  await page.screenshot({path:path.join(out,name+'-'+label+'.png'),fullPage:true});
  await page.locator('input[value=record]').check();await page.locator('#submit').click();
  assert.match(await page.locator('#feedback').innerText(),/Not recorded/);
  assert.match(await page.locator('#journal').innerText(),/Nothing recorded/);
  await page.locator('#scenario').selectOption('updated');
  await page.locator('#submit').click();
  assert.match(await page.locator('#journal').innerText(),/Reviewed status recorded/);
  await page.locator('#reset').click();
  assert.equal(await page.evaluate(()=>document.activeElement.id),'scenario');
  assert.match(await page.locator('#journal').innerText(),/Nothing recorded/);
  await page.locator('#submit').click();
  assert.match(await page.locator('#journal').innerText(),/Provisional/);
  const axe=[];
  if(process.env.AXE_CORE_PATH){
    await page.addScriptTag({url:'/axe-test.js'});
    axe.push(...(await page.evaluate(async()=> (await axe.run()).violations.map(v=>v.id))));
  }
  await page.locator('#theme').click();
  assert.equal(await page.locator('#theme').getAttribute('aria-pressed'),'true');
  if(process.env.AXE_CORE_PATH)axe.push(...(await page.evaluate(async()=> (await axe.run()).violations.map(v=>v.id))));
  await page.screenshot({path:path.join(out,name+'-'+label+'-night.png'),fullPage:true});
  assert.deepEqual(errors,[]);
  assert.deepEqual(axe,[]);
  receipt.push({name,label,passed:true,axe});
  await page.close();
 }
 }finally{await browser.close();}
}
}finally{server.close();fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify(receipt,null,2)); console.log(out);console.log(JSON.stringify(receipt));}
})().catch(error=>{console.error(error);process.exitCode=1;});
