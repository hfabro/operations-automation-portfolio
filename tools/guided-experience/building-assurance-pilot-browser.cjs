const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright'),engine=process.env.BROWSER_ENGINE||'chromium',port=process.env.TEST_PORT||'49386',base='http://127.0.0.1:'+port;
let browser,server;
async function decide(page,name,cancel=false){await page.locator('[data-action="'+name+'"]').click();await page.locator('[data-confirmation]').waitFor({state:'visible'});await page.locator(cancel?'[data-cancel]':'[data-confirm]').click();}
async function evidence(page){const d=page.locator('.bo-evidence');if(!await d.evaluate(n=>n.open))await d.locator('summary').first().click();}
(async()=>{server=spawn(process.execPath,[path.resolve(__dirname,'../serve.mjs')],{env:{...process.env,PORT:port}});await once(server.stdout,'data');browser=await pw[engine].launch(engine==='chromium'&&process.platform==='win32'?{channel:process.env.BROWSER_CHANNEL||'msedge'}:{});
for(const width of [320,390,768,1440])for(const colorScheme of ['light','dark']){
 const context=await browser.newContext({viewport:{width,height:width<768?844:900},colorScheme,reducedMotion:'reduce',hasTouch:width<768}),page=await context.newPage(),errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(base))external.push(r.url())});
 page.setDefaultTimeout(60000);await page.goto(base+'/demos/building-operations/',{waitUntil:'domcontentloaded',timeout:60000});const choices=page.locator('[data-step-actions] button');await choices.first().waitFor();assert.equal(await page.locator('[data-board-evidence]').innerText(),'0 confirmed decisions');assert.equal(await page.locator('.bo-legacy-inspection').evaluate(n=>n.open),false);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);assert.equal(await page.locator('h1').count(),1);
 if(width===320){await choices.first().focus();await page.keyboard.press('Enter');}else if(width===390)await choices.first().tap();else await choices.first().click();
 for(let caseIndex=0;caseIndex<2;caseIndex++){
  if(caseIndex){await evidence(page);await page.locator('[data-case-switch] button').nth(1).click();}
  assert.match(await page.locator('[data-board-owner]').innerText(),/^Responsible team: /);assert.equal(await page.locator('[data-board-state]').innerText(),'Open');
  assert.equal(await page.locator('[data-board-check][data-phase=current]').count(),1);const legacy=page.locator('.bo-legacy-inspection');await legacy.locator('summary').click();await legacy.locator('[data-markers] [aria-current=true]').waitFor({state:'visible'});await legacy.locator('summary').click();assert.equal(await legacy.evaluate(n=>n.open),false);await decide(page,'acknowledge',true);assert.equal(await page.locator('[data-board-evidence]').innerText(),'0 confirmed decisions');
  for(const [index,action,state] of [[1,'acknowledge','Acknowledged'],[2,'work','Work requested'],[3,'resolve','Resolved']]){
    await decide(page,action);assert.equal(await page.locator('[data-board-state]').innerText(),state);assert.equal(await page.locator('[data-board-evidence]').innerText(),index+' confirmed '+(index===1?'decision':'decisions'));assert.equal(await page.locator('[data-board-check][data-phase=complete]').count(),index);
    assert.equal(await page.locator('[data-step-heading]').evaluate(n=>document.activeElement===n),true);
  }
  assert.match(await page.locator('[data-board-verification]').innerText(),/retained/);assert.equal(await page.locator('[data-step-actions] button').count(),0);
  await evidence(page);assert.match(await page.locator('[data-history]').innerText(),/Acknowledged.*Work requested.*Resolved/);
  if(process.env.BUILDING_PILOT_CAPTURE&&caseIndex===0&&colorScheme==='light'&&[390,1440].includes(width)){await fs.mkdir(process.env.BUILDING_PILOT_CAPTURE,{recursive:true});await page.locator('.bo-oversight').scrollIntoViewIfNeeded();await page.locator('.bo-oversight').screenshot({path:path.join(process.env.BUILDING_PILOT_CAPTURE,engine+'-'+width+'-closure.png')});}
 }
 await evidence(page);await page.locator('[data-case-switch] button').first().click();assert.equal(await page.locator('[data-board-state]').innerText(),'Resolved');page.once('dialog',d=>d.accept());await page.locator('[data-demo-restart]').click();assert.equal(await page.locator('[data-board-state]').innerText(),'Open');assert.equal(await page.locator('[data-board-evidence]').innerText(),'0 confirmed decisions');await evidence(page);await page.locator('[data-case-switch] button').nth(1).click();assert.equal(await page.locator('[data-board-state]').innerText(),'Resolved');
 if(width===390&&colorScheme==='light'&&process.env.AXE_CORE_PATH){await page.evaluate(await fs.readFile(process.env.AXE_CORE_PATH,'utf8'));const violations=await page.evaluate(async()=> (await axe.run('.bo-oversight',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));assert.deepEqual(violations,[]);}
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await context.close();console.log(engine,width,colorScheme,'passed');
}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();server?.kill();});
