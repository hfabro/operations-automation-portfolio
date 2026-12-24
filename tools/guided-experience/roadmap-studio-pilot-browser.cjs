const {chromium,firefox,webkit}=require(process.env.PLAYWRIGHT_MODULE);
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),vm=require('node:vm'),assert=require('node:assert/strict'),net=require('node:net');
const root=path.resolve(__dirname,'../..'),output=process.env.ROADMAP_PILOT_OUTPUT;
if(!output) throw Error('Set ROADMAP_PILOT_OUTPUT');
fs.mkdirSync(output,{recursive:true});
const sandbox={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'demos/smart-factory-roadmap/demo-data.js'),'utf8'),sandbox);const data=JSON.parse(JSON.stringify(sandbox.window.SMART_FACTORY_DATA));
const oracle=(plant,priority)=>data.useCases.map(item=>{const ready=item.requires.reduce((s,k)=>s+plant.maturity[k],0)/item.requires.length;return {item,ready,score:Math.round((item.alignment[priority]*.3+item.value*.25+ready*.25+(6-item.effort)*.1+(6-item.risk)*.1)*20)};}).sort((a,b)=>b.score-a.score).map((row,i)=>({...row,phase:row.ready<2.45||row.item.risk>=5?'Gate / prerequisites':i<2&&row.ready>=2.8?'Pilot candidate':i<5?'Develop next':'Monitor / sequence later'}));
async function port(){const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
(async()=>{
 const p=await port(),base=`http://127.0.0.1:${p}/operations-automation-portfolio/`,url=base+'demos/smart-factory-roadmap/';
 const server=cp.spawn(process.execPath,['tools/serve.mjs'],{cwd:root,env:{...process.env,PORT:String(p),BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','pipe'],windowsHide:true});
 try{
  await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',()=>reject(Error('server exited')));});
  const receiptFile=path.join(output,'receipt.json');
  const receipts=process.env.ROADMAP_PILOT_RESUME&&fs.existsSync(receiptFile)?JSON.parse(fs.readFileSync(receiptFile,'utf8')):[];
  for(const [engine,type] of Object.entries({chromium,firefox,webkit})){
   if(process.env.ROADMAP_PILOT_ENGINES&&!process.env.ROADMAP_PILOT_ENGINES.split(',').includes(engine))continue;
   const browser=await type.launch(engine==='chromium'?{channel:process.env.BROWSER_CHANNEL||'msedge'}:{});
   try{
   for(const width of [320,390,768,1440])for(const theme of ['light','dark']){
    if(receipts.some(r=>r.engine===engine&&r.width===width&&r.theme===theme))continue;
    const page=await browser.newPage({viewport:{width,height:width>768?900:844},colorScheme:theme,reducedMotion:'reduce'}), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});await page.locator('#roadmap-initiative option').first().waitFor({state:'attached'});await page.locator('.roadmap-review-art').evaluate(async e=>{await e.decode();if(!e.naturalWidth)throw Error('Roadmap contextual art unavailable')});
    const text=s=>page.locator(s).innerText();
    async function compare(plant,priority,all=false){
     await page.locator('#plant-select').selectOption(plant.id);await page.locator(`input[name=priority][value=${priority}]`).check();
     const expected=oracle(plant,priority);assert.equal(await page.locator('#roadmap-initiative').inputValue(),expected[0].item.id);
     assert.deepEqual(await page.locator('[data-backlog] .rank strong').allTextContents(),expected.map(x=>String(x.score)));
     for(const row of all?expected:[expected[0],expected.find(x=>x.item.id==='twin')]){
      await page.locator('#roadmap-initiative').selectOption(row.item.id);
      assert.equal(await text('[data-decision-score]'),String(row.score));assert.equal(await text('[data-decision-readiness]'),row.ready.toFixed(2));assert.equal(await text('[data-decision-phase]'),row.phase);
      assert.equal(await page.locator('[data-decision-dependencies] meter').count(),row.item.requires.length);
     }
    }
    await compare(data.plants[0],'reliability');
    await page.locator('[data-decision-preview]').click();assert.equal(await page.locator('[data-decision-confirm]').evaluate(x=>x===document.activeElement),true);
    await page.locator('[data-decision-cancel]').click();assert.match(await text('[data-decision-record-title]'),/No recommendation/);
    await page.locator('[data-decision-preview]').click();await page.locator('[data-decision-confirm]').click();assert.match(await text('[data-decision-record-title]'),/recorded/);assert.match(await text('[data-decision-record]'),/Gate \/ prerequisites/);
    await page.locator('#plant-select').selectOption('legacy');assert.match(await text('[data-decision-record-title]'),/context changed/);
    await page.locator('[data-decision-reset]').click();assert.match(await text('[data-decision-record-title]'),/No recommendation/);
    if(width===1440&&theme==='light'){for(const plant of data.plants)for(const priority of Object.keys(data.priorities))await compare(plant,priority,true);}
    await compare(data.plants[0],'reliability');await page.locator('#roadmap-initiative').selectOption(oracle(data.plants[0],'reliability')[0].item.id);
    await page.locator('.roadmap-decision').scrollIntoViewIfNeeded(); await page.locator('.roadmap-decision').screenshot({path:path.join(output,`${engine}-${width}-${theme}-desk.png`)});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    let axe=null;if(process.env.AXE_CORE_PATH&&(width===390||width===1440)) {const src=fs.readFileSync(process.env.AXE_CORE_PATH,'utf8');await page.evaluate(src);axe=await page.evaluate(async()=>{const r=await window.axe.run('.roadmap-decision',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return{violations:r.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),incomplete:r.incomplete.map(v=>v.id)};});assert.equal(axe.violations.length,0,JSON.stringify(axe));}
    await page.locator('[data-decision-preview]').click();await page.locator('[data-decision-confirm]').click();await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));assert.match(await text('[data-decision-record-title]'),/No recommendation/);
    await page.locator('[data-decision-preview]').click();await page.locator('[data-decision-confirm]').click();await page.reload({waitUntil:'domcontentloaded',timeout:90000});await page.locator('#roadmap-initiative option').first().waitFor({state:'attached'});assert.match(await text('[data-decision-record-title]'),/No recommendation/);assert.deepEqual(errors,[]);
    receipts.push({engine,width,theme,oracleRows:width===1440&&theme==='light'?96:4,axe,errors});fs.writeFileSync(path.join(output,'receipt.json'),JSON.stringify(receipts,null,2));console.log(engine,width,theme,'PASS');await page.close();
   }
   const page=await browser.newPage({javaScriptEnabled:false});await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});await page.locator('.roadmap-decision noscript').waitFor({state:'visible',timeout:15000});assert.equal(await page.locator('.roadmap-decision noscript').isVisible(),true);await page.close();if(!receipts.some(r=>r.engine===engine&&r.noJS))receipts.push({engine,noJS:true});fs.writeFileSync(receiptFile,JSON.stringify(receipts,null,2));
   }finally{await browser.close();}
  }
  fs.writeFileSync(path.join(output,'receipt.json'),JSON.stringify(receipts,null,2));
 }finally{server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
