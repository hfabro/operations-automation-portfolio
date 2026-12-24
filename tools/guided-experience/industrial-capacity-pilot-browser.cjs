const { chromium, firefox, webkit } = require(process.env.PLAYWRIGHT_MODULE);
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const root = path.resolve(__dirname,'../..'), output = process.env.INDUSTRIAL_PILOT_OUTPUT;
if (!output) throw Error('Set INDUSTRIAL_PILOT_OUTPUT');
fs.mkdirSync(output,{recursive:true});
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  if(url.pathname==='/industrial-capacity-pilot-axe.js'&&process.env.AXE_CORE_PATH){res.writeHead(200,{'Content-Type':'text/javascript'});fs.createReadStream(process.env.AXE_CORE_PATH).pipe(res);return;}
  const requested=decodeURIComponent(url.pathname);
  // Local test route only; never serve repository history, private files or tooling.
  if(!(/^\/work\/industrial-planning\/(?:[A-Za-z0-9_-]+\.(?:html|css|js))?$/.test(requested)||['/work/industrial-planning/art/capital-equipment.webp','/styles.css','/assets/hubs.css','/assets/polish.css','/assets/favicon.svg','/scripts/theme.js','/scripts/site-config.js','/scripts/app.js'].includes(requested))){res.writeHead(404).end();return;}
  let file=path.resolve(root,'.'+requested);
  if (!file.startsWith(root+path.sep)) {res.writeHead(403).end();return;}
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory()) file=path.join(file,'index.html');
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'}); fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/work/industrial-planning/';
 const receipts=[];
 for(const [engine,type] of Object.entries({chromium,firefox,webkit})){
   if(process.env.INDUSTRIAL_PILOT_ENGINE&&process.env.INDUSTRIAL_PILOT_ENGINE!==engine)continue;
   const browser=await type.launch(engine==='chromium'?{channel:process.env.BROWSER_CHANNEL||'msedge'}:{});
   try{
     for(const [size,viewport] of Object.entries({desktop:{width:1440,height:900},phone:{width:390,height:844}})){
       if(process.env.INDUSTRIAL_PILOT_SIZE&&process.env.INDUSTRIAL_PILOT_SIZE!==size)continue;
       const page=await browser.newPage({viewport});
       page.setDefaultTimeout(90000); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
       await page.goto(url,{waitUntil:"domcontentloaded",timeout:90000});
       await page.locator('#study-app').waitFor({state:'visible'});await page.locator('.pilot-equipment-art').evaluate(async e=>{await e.decode();if(!e.naturalWidth)throw Error('Capacity contextual art unavailable')});
       assert.match(await page.locator('#pilot-verdict').innerText(),/Demand shortfall/);
       await page.locator('[data-pilot-option=S01]').click();
       assert.match(await page.locator('#pilot-verdict').innerText(),/Investigate/);
       assert.equal(await page.locator('#scenario').inputValue(),'S01');
       assert.equal(await page.locator('#decision-scenario').inputValue(),'S01');
       assert.equal(await page.locator('[data-pilot-option=S01]').getAttribute('aria-pressed'),'true');
       await page.screenshot({path:path.join(output,engine+'-'+size+'.png')}); await page.locator('.capacity-pilot').screenshot({path:path.join(output,engine+'-'+size+'-board.png')});
       await page.locator('[data-pilot-option=S07]').click();
       assert.match(await page.locator('#pilot-verdict').innerText(),/Blocked/);
       assert.match(await page.locator('#pilot-verdict').innerText(),/failed/);
       await page.locator('#sensitivity').selectOption('stress');
       assert.match(await page.locator('#pilot-verdict').innerText(),/Blocked/);
       await page.locator('#pilot-open-brief').click();
       assert.equal(await page.locator('#decision-brief').evaluate(el=>el.open),true);
       const brief=JSON.parse(await page.locator('#decision-brief-json').textContent());
       assert.equal(brief.selected.id,'S07'); assert.equal(brief.approval,false); assert.equal(brief.settings.sensitivity,'stress');
       assert.equal(await page.evaluate(()=>document.activeElement.tagName),'SUMMARY');
       assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
       const axePath=process.env.AXE_CORE_PATH;
       let axe=null;
       if(axePath){await page.addScriptTag({url:new URL('/industrial-capacity-pilot-axe.js',url).href});axe=await page.evaluate(async()=>{const a=await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return {violations:a.violations.map(v=>({id:v.id,nodes:v.nodes.map(x=>x.target)})),incomplete:a.incomplete.map(v=>v.id)};});}
       assert.deepEqual(errors,[]);if(axe)assert.deepEqual(axe.violations,[]);
       receipts.push({engine,size,viewport,brief:{decision:brief.selected.decision,approval:brief.approval},axe,errors});
       await page.close();
     }
     const page=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
     await page.goto(url,{waitUntil:"domcontentloaded",timeout:90000});await page.locator('#study-startup').waitFor({state:'visible',timeout:15000}); assert.equal(await page.locator('#study-startup').isVisible(),true);assert.equal(await page.locator('#study-app').isVisible(),false);
     receipts.push({engine,noJS:true});await page.close();
   }finally{await browser.close();}
 }
 fs.writeFileSync(path.join(output,'receipt'+(process.env.INDUSTRIAL_PILOT_ENGINE?'-'+process.env.INDUSTRIAL_PILOT_ENGINE:'')+(process.env.INDUSTRIAL_PILOT_SIZE?'-'+process.env.INDUSTRIAL_PILOT_SIZE:'')+'.json'),JSON.stringify(receipts,null,2));
 console.log(JSON.stringify(receipts));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
