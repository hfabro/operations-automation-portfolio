const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {randomInt} = require('node:crypto');
const {mkdir,readFile} = require('node:fs/promises');
const {join} = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const S = require('../bi-prototype/preview/aster-hall-service.js');
const engine = process.env.BROWSER_ENGINE || 'chromium';
const mount = '/operations-automation-portfolio';
const port = randomInt(9400,9800);
const base = 'http://127.0.0.1:' + port + mount + '/';
const url = base + 'business-intelligence/aster-hall-service.html';
const key = S.storageKey;
const legacy = ['portfolio-phase2-machines-v1','portfolio-phase2-connected-v1','portfolio-phase2-work-v1'];
const axePath = process.env.AXE_CORE_PATH;
const captureDir = process.env.G2_CAPTURE_DIR;
const command = (state, action, evidence) => S.preview(state, action, S.roles[action], evidence).command;
const act = (state, action, evidence) => S.dispatch(state, command(state, action, evidence));
const fixture = (...actions) => actions.reduce((state, action) => act(state, action), S.create());
const two = version => S.workEvidence[version - 1].samples.map(row => row.id);

async function enter(page, state, extra = {}) {
  await page.addInitScript(({raw, key, extra}) => {
    if (raw !== undefined) sessionStorage.setItem(key, raw);
    for (const [name,value] of Object.entries(extra)) sessionStorage.setItem(name,value);
  }, {raw:state === undefined ? undefined : S.serialize(state), key, extra});
  const started=Date.now();
  await page.goto(url);
  await page.getByRole('heading',{name:'CA-01 compressor service'}).waitFor();
  await page.locator('[data-action]').first().waitFor({state:'visible'}).catch(()=>page.locator('#hall-status').waitFor());
  return Date.now()-started;
}
async function decide(page, action, cancel = false, useTouch = false) {
  const button = page.locator(`[data-action="${action}"]`);
  await button.waitFor({state:'visible'});
  if (useTouch) await button.tap(); else await button.click();
  await page.getByRole('dialog').waitFor({state:'visible'});
  if (cancel) { await page.getByRole('button',{name:'Cancel',exact:true}).click(); return; }
  await page.getByRole('button',{name:/Confirm decision|Restart CA-01|Reset this journal/}).click();
}
async function fullJourney(page, tail = ['perform','verify']) {
  await decide(page,'release'); await decide(page,'stage'); await decide(page,'approve');
  await continueJourney(page,tail);
}
async function continueJourney(page, tail) {
  const financialDetails=page.locator('#hall-totals').locator('xpath=..');
  const inspect=async()=>{if(!(await financialDetails.evaluate(element=>element.open))) await financialDetails.locator('summary').click();};
  await decide(page,'receive-first'); await decide(page,'invoice');
  assert.match(await page.locator('#hall-hold').innerText(),/hold/i);
  await inspect();
  assert.match(await page.locator('#hall-totals').innerText(),/Received, not invoiced\s+\$240\.00[\s\S]*Posted\s+\$0\.00/);
  assert.equal(await page.locator('[data-action="post"]').count(),0);
  await decide(page,'receive-second');
  assert.match(await page.locator('#hall-hold').innerText(),/ready/i);
  await inspect();
  assert.match(await page.locator('#hall-totals').innerText(),/Received, not invoiced\s+\$480\.00/);
  await decide(page,'post');
  await inspect();
  assert.match(await page.locator('#hall-totals').innerText(),/Posted\s+\$480\.00[\s\S]*Unpaid\s+\$480\.00[\s\S]*Paid\s+\$0\.00/);
  await decide(page,'authorize'); await decide(page,'pay');
  assert.match(await page.locator('#hall-totals').innerText(),/Paid\s+\$480\.00/);
  for (const action of tail) await decide(page,action);
}
async function layouts(browser) {
  const baseline = await browser.newPage({viewport:{width:390,height:900},colorScheme:'light'});
  const baselineResponse = await baseline.goto('https://hfabro.github.io/operations-automation-portfolio/business-intelligence/aster-hall-service.html',{waitUntil:'domcontentloaded'});
  assert.equal(baselineResponse.status(),200,'accepted M2 route remains available for rendered baseline comparison');
  await baseline.getByRole('heading',{name:'CA-01 compressor service'}).waitFor();
  const baselineCount = await baseline.locator('.hall-service a[href]:visible, .hall-service button:visible, .hall-service summary:visible, .hall-service input:visible, .hall-service select:visible').count();
  if(captureDir){await mkdir(captureDir,{recursive:true});await baseline.screenshot({path:join(captureDir,'m2-mobile-390.png'),fullPage:true});}
  await baseline.setViewportSize({width:1440,height:900});
  if(captureDir) await baseline.screenshot({path:join(captureDir,'m2-desktop-1440.png'),fullPage:true});
  await baseline.close();
  for (const colorScheme of ['light','dark']) {
    const context = await browser.newContext({colorScheme,reducedMotion:'reduce',hasTouch:true,viewport:{width:390,height:900}});
    const page = await context.newPage();
    const errors=[]; page.on('pageerror',error=>errors.push(error.message));
    const requests=[];page.on('request',request=>requests.push(request.url()));
    for (const width of [320,390,768,1440]) {
      const height=width<=390?844:900;
      await page.setViewportSize({width,height});
      const firstActionMs=await enter(page);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,`${engine} ${colorScheme} ${width}px overflow`);
      assert.equal(await page.evaluate(()=>sessionStorage.length),0,'fresh visit must not seed a journal');
      assert.equal(await page.locator('#hall-role input, #hall-file, input[type=file], button[id=hall-download], button[id=hall-report]').count(),0);
      const buttons=await page.locator('.hall-service button:visible').count();
      if(buttons!==2) console.log(JSON.stringify({engine,width,colorScheme,heading:await page.locator('#hall-step-heading').innerText(),actions:await page.locator('[data-action]').evaluateAll(nodes=>nodes.map(node=>({action:node.dataset.action,disabled:node.disabled,text:node.textContent}))),status:await page.locator('#hall-status').innerText(),error:await page.locator('#hall-preview-status').innerText()}));
      assert.equal(buttons,2,'the fresh condition step has exactly two relevant decision buttons');
      const firstDecision=await page.getByRole('button',{name:'Continue monitoring'}).boundingBox();
      if(width===320&&colorScheme==='light') console.log(JSON.stringify({engine,width,height,firstDecisionBottomPx:Math.round(firstDecision.y+firstDecision.height)}));
      if(firstDecision.y+firstDecision.height>height) console.log(JSON.stringify({engine,width,height,firstDecisionY:firstDecision.y,firstDecisionHeight:firstDecision.height}));
      assert.ok(firstDecision.y+firstDecision.height<=height,`${width}px first meaningful decision fits the opening viewport`);
      if(width===390&&colorScheme==='light') {
        const count=await page.locator('.hall-service a[href]:visible, .hall-service button:visible, .hall-service summary:visible, .hall-service input:visible, .hall-service select:visible').count();
        console.log(JSON.stringify({engine,width,colorScheme,baselineVisibleControls:baselineCount,candidateVisibleControls:count,reduction:baselineCount-count,visiblePrimaryDecisions:buttons,localFirstActionMs:firstActionMs,firstDecisionBottomPx:Math.round(firstDecision.y+firstDecision.height)}));
        if(captureDir) await page.screenshot({path:join(captureDir,'guided-mobile-390.png'),fullPage:true});
      }
      if(captureDir&&width===1440&&colorScheme==='light') await page.screenshot({path:join(captureDir,'guided-desktop-1440.png'),fullPage:true});
      if(width===390&&colorScheme==='light') {
        await page.getByRole('button',{name:'Release reviewed service scope'}).focus();
        await page.keyboard.press('Enter');
        await page.getByRole('dialog').waitFor({state:'visible'});
        await page.keyboard.press('Escape');
        assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),key),null);
      }
    }
    assert.ok(requests.every(target=>target.startsWith(base)), 'guided route must not load external runtime resources');
    assert.deepEqual(errors,[]);
    await context.close();
  }
}
async function flowCoverage(browser) {
  const journeyStarted=Date.now();
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,colorScheme:'light'});
  const errors=[]; page.on('pageerror',error=>errors.push(error.message));
  const untouched={}; for(const name of legacy) untouched[name]='preserve-'+name;
  await enter(page,undefined,untouched);
  await decide(page,'release',true);
  assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),key),null,'cancel writes nothing');
  await page.locator('[data-action="release"]').click(); await page.getByRole('dialog').waitFor({state:'visible'});
  await page.getByRole('button',{name:'Confirm decision'}).dblclick({delay:5});
  await page.waitForFunction(k=>JSON.parse(sessionStorage.getItem(k)).commands.length===1,key);
  assert.match(await page.locator('#hall-step-heading').innerText(),/Govern the service request/);
  assert.equal(await page.locator('[data-action]').count(),1,'only the current action is rendered');
  await page.reload();
  assert.equal(JSON.parse(await page.evaluate(k=>sessionStorage.getItem(k),key)).commands.length,1,'confirmed choice resumes after reload');
  await page.locator('#purchase-heading').click({position:{x:1,y:1}}).catch(()=>{});
  await page.evaluate(()=>location.hash='#purchase-heading');
  await page.goBack(); await page.goForward();
  assert.equal(JSON.parse(await page.evaluate(k=>sessionStorage.getItem(k),key)).commands.length,1,'fragment history is read-only');
  const before=await page.evaluate(k=>sessionStorage.getItem(k),key);
  await page.locator('[data-action="stage"]').click(); await page.getByRole('dialog').waitFor({state:'visible'});
  assert.match(await page.locator('#hall-preview-mapping').innerText(),/Mapping:.*480\.00/);
  await page.getByRole('button',{name:'Confirm decision'}).click();
  const after=await page.evaluate(k=>sessionStorage.getItem(k),key);
  const state=S.restore(after);
  assert.equal(state.purchasing.requests.length,1);
  assert.equal(state.purchasing.erp.lines.length,0);
  assert.notEqual(before,after);
  assert.deepEqual(await page.evaluate(keys=>keys.map(k=>sessionStorage.getItem(k)),legacy),legacy.map(k=>untouched[k]));
  await decide(page,'approve');
  await page.locator('#hall-totals').locator('xpath=..').locator('summary').click();
  assert.match(await page.locator('#hall-totals').innerText(),/Open commitment\s+\$480\.00/);
  await continueJourney(page,['perform','return','perform','verify']);
  const finalRaw=await page.evaluate(k=>sessionStorage.getItem(k),key), final=S.restore(finalRaw), report=S.evidenceReport(final);
  assert.deepEqual(final.work.map(item=>item.status),['returned','verified']);
  assert.equal(report.finances.costRows[0].ordered,48000);
  assert.equal(report.finances.costRows[0].invoiced,48000);
  assert.equal(report.finances.costRows[0].paid,48000);
  assert.equal(report.finances.costRows[0].unpaid,0);
  assert.equal(report.latestVerified,1);
  assert.deepEqual(report.verificationSources.map(row=>row.celsius),[85,86]);
  assert.match(await page.locator('#hall-outcome').innerText(),/settled|verification/i);
  assert.equal(await page.locator('input[type=file],#hall-file,#hall-download,#hall-report').count(),0);
  await page.locator('#session-heading').scrollIntoViewIfNeeded();
  await page.getByRole('button',{name:'Restart this CA-01 case'}).click();
  await page.getByRole('dialog').waitFor({state:'visible'});
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),key),finalRaw,'restart cancellation preserves state');
  await page.getByRole('button',{name:'Restart this CA-01 case'}).click();
  await page.getByRole('button',{name:'Restart CA-01'}).click();
  assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),key),null,'restart removes only the scoped case');
  assert.deepEqual(await page.evaluate(keys=>keys.map(k=>sessionStorage.getItem(k)),legacy),legacy.map(k=>untouched[k]));
  console.log(JSON.stringify({engine,scriptedFullJourneyMs:Date.now()-journeyStarted,steps:13,finalRevision:final.revision}));
  assert.deepEqual(errors,[]);
  await page.close();
}
async function branchesAndFailures(browser) {
  let page=await browser.newPage({hasTouch:true}); await enter(page);
  await decide(page,'monitor',false,true);
  assert.equal(await page.locator('[data-action]').count(),0);
  assert.match(await page.locator('#hall-outcome').innerText(),/No request/);
  assert.equal(S.restore(await page.evaluate(k=>sessionStorage.getItem(k),key)).purchasing.requests.length,0);
  await page.close();

  page=await browser.newPage();
  const unresolved=fixture('release','stage','approve','receive-first','invoice','receive-second','post','authorize','pay','perform','return','perform','return');
  await enter(page,unresolved);
  assert.match(await page.locator('#hall-step-heading').innerText(),/unresolved/i);
  assert.match(await page.locator('#hall-outcome').innerText(),/not verified/i);
  assert.equal(await page.locator('[data-action]').count(),0);
  await page.close();

  const legacyState=fixture('release','stage');
  page=await browser.newPage(); await enter(page,legacyState);
  assert.equal(await page.locator('[data-action="approve"]').count(),1,'valid pre-pilot journal resumes from native state');
  assert.equal(await page.locator('#hall-step-heading').innerText(),'Govern the service request');
  await page.close();

  const resumePath=['release','stage','approve','receive-first','invoice','receive-second','perform','post','authorize','pay','verify'];
  let state=S.create();
  const routeFragments=['condition-heading','purchase-heading','receipt-heading','work-heading','report-heading','session-heading'];
  for (const fragment of routeFragments) {
    page=await browser.newPage(); await enter(page);
    await page.evaluate(id=>location.hash='#'+id,fragment);
    await page.waitForFunction(id=>location.hash==='#'+id,fragment);
    assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),key),null,`#${fragment} remains read-only`);
    await page.close();
  }
  for (const action of resumePath) {
    state=act(state,action,action==='verify'?two(state.work.at(-1).version):undefined);
    page=await browser.newPage(); await enter(page,state);
    const eligible=['monitor','release','stage','approve','receive-first','invoice','receive-second','post','authorize','pay','perform','verify','return'].filter(name=>S.available(state,name));
    const expected=eligible[0]==='monitor'?eligible.slice(0,2):eligible[0]==='verify'?eligible.slice(0,2):eligible.slice(0,1);
    assert.deepEqual(await page.locator('[data-action]').evaluateAll(nodes=>nodes.map(node=>node.dataset.action)),expected,`native-state resume after ${action}`);
    await page.close();
  }
  const workBeforePayment=fixture('release','stage','approve','receive-first','invoice','receive-second','perform');
  page=await browser.newPage(); await enter(page,workBeforePayment);
  assert.deepEqual(await page.locator('[data-action]').evaluateAll(nodes=>nodes.map(node=>node.dataset.action)),['post'],'legacy work-before-payment state prioritizes the remaining financial gate');
  await page.close();

  page=await browser.newPage();
  await page.addInitScript(k=>Object.defineProperty(window,'sessionStorage',{get(){throw Error('storage access denied')}}),key);
  await page.goto(url);
  assert.match(await page.locator('#hall-status').innerText(),/cannot be read or validated/);
  assert.equal(await page.locator('#report-heading').isVisible(),false,'unavailable journal does not present zero placeholders as a valid report');
  await page.getByRole('button',{name:'Reset this CA-01 journal'}).click();
  assert.match(await page.locator('#hall-status').innerText(),/Restart is held/);
  await page.close();

  page=await browser.newPage(); await page.addInitScript(k=>sessionStorage.setItem(k,'{"damaged":true}'),key); await page.goto(url);
  assert.match(await page.locator('#hall-status').innerText(),/cannot be read or validated/);
  await page.getByRole('button',{name:'Reset this CA-01 journal'}).click();
  await page.getByRole('button',{name:'Reset this journal'}).click();
  assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),key),null,'malformed journal uses confirmed scoped reset');
  await page.close();

  page=await browser.newPage(); await enter(page);
  await page.locator('[data-action="release"]').click(); await page.getByRole('dialog').waitFor({state:'visible'});
  await page.evaluate(k=>sessionStorage.setItem(k,'external stale value'),key);
  await page.getByRole('button',{name:'Confirm decision'}).click();
  assert.match(await page.locator('#hall-preview-status').innerText(),/changed|Reload/i);
  assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),key),'external stale value','stale confirmation never overwrites newer storage');
  await page.getByRole('button',{name:'Cancel',exact:true}).click(); await page.close();

  page=await browser.newPage(); await enter(page);
  await page.evaluate(k=>Object.defineProperty(window,'sessionStorage',{value:{getItem(){return null},setItem(){throw Error('storage unavailable')},removeItem(){throw Error('storage unavailable')}}}),key);
  await page.locator('[data-action="release"]').click(); await page.getByRole('dialog').waitFor({state:'visible'});
  await page.getByRole('button',{name:'Confirm decision'}).click();
  assert.match(await page.locator('#hall-preview-status').innerText(),/storage unavailable/i);
  assert.match(await page.locator('#hall-step-heading').innerText(),/Choose a disposition/);
  await page.close();
}
async function accessibility(browser) {
  if (!axePath) return;
  const page=await browser.newPage({viewport:{width:390,height:844}}); await enter(page);
  await page.evaluate(await readFile(axePath,'utf8'));
  const failures=await page.evaluate(async()=> (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})));
  assert.deepEqual(failures,[]);
  await page.close();
}
(async()=>{
  const server=spawn(process.execPath,[join(__dirname,'../serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:mount}});
  let browser;
  try {
    await once(server.stdout,'data');
    browser=await pw[engine].launch(engine==='chromium'&&process.platform==='win32'?{channel:'msedge'}:{});
    await layouts(browser); await flowCoverage(browser); await branchesAndFailures(browser); await accessibility(browser);
    console.log(engine+': guided CA-01 visitor flow, journal recovery and scoped financial isolation passed.');
  } finally { await browser?.close(); server.kill(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
