const assert = require('node:assert/strict');
const {mountScopedFixture}=require('../guided-experience/cf02-scoped-fixture.cjs');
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

const saved=page=>page.evaluate(k=>window.__cf02ScopedFixture?window.__cf02ScopedFixture.read():sessionStorage.getItem(k),key);
async function enter(page,state,extra={},fault={}){
  await page.addInitScript(extra=>{for(const [name,value] of Object.entries(extra))sessionStorage.setItem(name,value);},extra);
  await mountScopedFixture(page,base,url,'hall',key,{raw:state===undefined?null:S.serialize(state),...fault});
  await page.getByRole('heading',{name:'CA-01 compressor service'}).waitFor();
}
async function enterCanonical(page){
 await page.goto(url);
 await page.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
}
async function openCaseRecord(page) {
  const record=page.locator('#hall-case-record');
  if(!(await record.evaluate(element=>element.open))) await record.locator('summary').first().click();
}
async function openSourceStage(page, targetId) {
  await openCaseRecord(page);
  const stage=page.locator(`#${targetId}`).locator('xpath=ancestor::details[contains(@class,"hall-record-stage")]');
  if(!(await stage.evaluate(element=>element.open))) await stage.locator('summary').first().click();
}
async function openFinancialEvidence(page) {
  await openSourceStage(page,'report-heading');
  const reconciliation=page.locator('#hall-totals').locator('xpath=..');
  if(!(await reconciliation.evaluate(element=>element.open))) await reconciliation.locator('summary').first().click();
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
  await decide(page,'receive-first');
  const beforeInvoice=await saved(page);
  await page.locator('[data-action="invoice"]').click(); await page.getByRole('dialog').waitFor({state:'visible'});
  const invoiceProjection=await page.locator('#hall-preview-evidence').innerText();
  assert.match(invoiceProjection,/Held[\s\S]*\$480\.00[\s\S]*Quantity exceeds accepted, uninvoiced receipts/i);
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.equal(await saved(page),beforeInvoice,'invoice preview cancellation writes nothing');
  await decide(page,'invoice');
  await openSourceStage(page,'receipt-heading');
  assert.match(await page.locator('#hall-hold').innerText(),/Held/i);
  assert.match(await page.locator('#hall-step-heading').innerText(),/second receipt/i);
  assert.match(await page.locator('#hall-step-evidence').innerText(),/1 of 2 EA[\s\S]*Held[\s\S]*\$480\.00[\s\S]*Quantity exceeds accepted, uninvoiced receipts/i);
  await page.locator('[data-action="receive-second"]').click(); await page.getByRole('dialog').waitFor({state:'visible'});
  assert.match(await page.locator('#hall-preview-evidence').innerText(),/1 of 2 EA → 2 of 2 EA|1 of 2 EA[\s\S]*2 of 2 EA/);
  assert.match(await page.locator('#hall-preview-evidence').innerText(),/Held → Ready/);
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  assert.equal(await page.evaluate(()=>document.activeElement?.dataset.action),'receive-second','cancellation restores the decision trigger');
  await openFinancialEvidence(page);
  assert.match(await page.locator('#hall-totals').innerText(),/Received, not invoiced\s+\$240\.00[\s\S]*Posted\s+\$0\.00/);
  assert.equal(await page.locator('[data-action="post"]').count(),0);
  await decide(page,'receive-second');
  assert.match(await page.locator('#hall-hold').innerText(),/ready/i);
  await openFinancialEvidence(page);
  assert.match(await page.locator('#hall-totals').innerText(),/Received, not invoiced\s+\$480\.00/);
  await decide(page,'post');
  await openFinancialEvidence(page);
  assert.match(await page.locator('#hall-totals').innerText(),/Posted\s+\$480\.00[\s\S]*Unpaid\s+\$480\.00[\s\S]*Paid\s+\$0\.00/);
  await decide(page,'authorize'); await decide(page,'pay');
  assert.match(await page.locator('#hall-totals').innerText(),/Paid\s+\$480\.00/);
  for (const action of tail) await decide(page,action);
}
async function captureState(browser, label, state) {
  if (!captureDir) return;
  const context=await browser.newContext({colorScheme:'light',reducedMotion:'reduce',hasTouch:true,viewport:{width:390,height:844}});
  const page=await context.newPage();
  await enter(page,state);
  if(label==='held-invoice') {
    assert.match(await page.locator('#hall-step-evidence').innerText(),/1 of 2 EA[\s\S]*Held[\s\S]*\$480\.00[\s\S]*Quantity exceeds accepted, uninvoiced receipts/i);
  } else if(label==='verification') {
    const evidence=await page.locator('#hall-step-evidence').innerText();
    assert.match(await page.locator('#hall-step-context').innerText(),/Simulated owner: Maintenance verifier/);
    assert.equal(await page.locator('#hall-step-evidence dt[title="CA01-WORK-1-OBS-1"]').count(),1,'compact observation label preserves its exact native ID');
    assert.match(await page.locator('#hall-observations').textContent(),/CA01-WORK-1-OBS-1[\s\S]*CA01-WORK-1-OBS-2/,'read-only contextual disclosure retains complete source identities');
    assert.match(evidence,/Observation 1[\s\S]*85 °C[\s\S]*Good[\s\S]*Reference duty[\s\S]*2026-11-17 11:00 UTC/);
    assert.match(evidence,/Observation 2[\s\S]*86 °C[\s\S]*Good[\s\S]*Reference duty[\s\S]*2026-11-17 12:00 UTC/);
  } else if(label==='terminal') {
    assert.match(await page.locator('#hall-outcome').innerText(),/settled[\s\S]*independent verification/i);
    assert.equal(await page.locator('[data-action]').count(),0);
    assert.equal(await page.locator('#hall-next-links').isVisible(),true);
  }
  await mkdir(captureDir,{recursive:true});
  for(const [width,height,suffix] of [[390,844,'mobile-390'],[1440,900,'desktop-1440']]) {
    await page.setViewportSize({width,height});
    await page.evaluate(()=>window.scrollTo(0,0));
    if(label!=='terminal') {
      const bottoms=await page.locator('#hall-step-actions button').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().bottom));
      const bottom=Math.max(...bottoms);
      console.log(JSON.stringify({engine,label,width,activeDecisionBottomPx:Math.round(bottom)}));
      assert.ok(bottoms.length && bottom<=height,`${label} active decision fits the ${width}px viewport`);
    }
    await page.screenshot({path:join(captureDir,`g3-${label}-${suffix}.png`),fullPage:label==='terminal'});
  }
  if(label==='terminal') {
    const restart=page.getByRole('button',{name:'Restart this CA-01 case'});
    await restart.scrollIntoViewIfNeeded(); await restart.focus();
    assert.equal(await restart.evaluate(node=>node===document.activeElement),true,'terminal restart remains reachable');
  }
  if(label==='verification') {
    await page.getByRole('button',{name:'Accept verification'}).click();
    await page.getByRole('dialog').waitFor({state:'visible'});
    assert.match(await page.locator('#hall-preview-evidence').innerText(),/Observation 1[\s\S]*85 °C[\s\S]*Observation 2[\s\S]*86 °C/);
    assert.match(await page.locator('#hall-preview-context').innerText(),/Maintenance verifier/);
    await page.getByRole('button',{name:'Cancel',exact:true}).click();
    assert.equal(await page.evaluate(()=>document.activeElement?.dataset.action),'verify','verification cancellation restores its trigger');
  }
  await context.close();
}
async function layouts(browser) {
  for (const colorScheme of ['light','dark']) {
    const context = await browser.newContext({colorScheme,reducedMotion:'reduce',hasTouch:true,viewport:{width:390,height:900}});
    const page = await context.newPage();
    const errors=[]; page.on('pageerror',error=>errors.push(error.message));
    const requests=[];page.on('request',request=>requests.push(request.url()));
    for (const width of [320,390,768,1440]) {
      const height=width<=390?844:900;
      await page.setViewportSize({width,height});
      await enterCanonical(page);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,`${engine} ${colorScheme} ${width}px overflow`);
      assert.equal(await page.evaluate(()=>sessionStorage.length),0,'fresh visit must not seed a journal');
      assert.equal(await page.locator('#hall-next-links').isVisible(),false,'onward links remain hidden before a terminal disposition');
      assert.equal(await page.locator('#hall-role input, #hall-file, input[type=file], button[id=hall-download], button[id=hall-report]').count(),0);
      const buttons=await page.locator('.hall-service button:visible').count();
      if(buttons!==2) console.log(JSON.stringify({engine,width,colorScheme,heading:await page.locator('#hall-step-heading').innerText(),actions:await page.locator('[data-action]').evaluateAll(nodes=>nodes.map(node=>({action:node.dataset.action,disabled:node.disabled,text:node.textContent}))),status:await page.locator('#hall-status').innerText(),error:await page.locator('#hall-preview-status').innerText()}));
      assert.equal(buttons,2,'the fresh condition step has exactly two relevant decision buttons');
      const firstDecision=await page.getByRole('button',{name:'Continue monitoring'}).boundingBox();
      const secondDecision=await page.getByRole('button',{name:'Release service scope'}).boundingBox();
      if(width===320&&colorScheme==='light') console.log(JSON.stringify({engine,width,height,firstDecisionBottomPx:Math.round(firstDecision.y+firstDecision.height)}));
      if(firstDecision.y+firstDecision.height>height) console.log(JSON.stringify({engine,width,height,firstDecisionY:firstDecision.y,firstDecisionHeight:firstDecision.height}));
      assert.ok(firstDecision.y+firstDecision.height<=height,`${width}px first meaningful decision fits the opening viewport`);
      assert.ok(secondDecision.y+secondDecision.height<=height,`${width}px second meaningful decision fits the opening viewport`);
      assert.equal(await page.locator('#hall-case-record').evaluate(element=>element.open),false,'source and reconciliation disclosure starts compact');
      if(width===390&&colorScheme==='light') {
        const count=await page.locator('.hall-service a[href]:visible, .hall-service button:visible, .hall-service summary:visible, .hall-service input:visible, .hall-service select:visible').count();
        const coach=page.locator('#hall-decision-coach');
        const coachCopy=page.locator('#hall-decision-coach-copy');
        const caseRecord=page.locator('#hall-case-record');
        const summary=page.locator('#hall-case-record > summary');
        const focusIdentity=()=>page.evaluate(()=>{
          const node=document.activeElement;
          return node.getAttribute('data-action') || (node.tagName==='SUMMARY' ? node.parentElement.id : null);
        });
        const pressAndExpect=async(keyPress,identity,message)=>{
          await page.keyboard.press(keyPress);
          assert.equal(await focusIdentity(),identity,message);
        };
        const snapshot=async()=>({
          journal:await saved(page),
          status:await page.locator('#hall-status').textContent(),
          step:await page.locator('#hall-step-heading').textContent(),
          actions:await page.locator('#hall-step-actions [data-action]').evaluateAll(nodes=>nodes.map(node=>[node.dataset.action,node.textContent,node.disabled])),
        });
        const exposedControls=await page.locator('.hall-service a[href], .hall-service button, .hall-service summary, .hall-service input, .hall-service select').evaluateAll(nodes=>nodes.filter(node=>{
          for(let parent=node.parentElement;parent;parent=parent.parentElement) if(parent.tagName==='DETAILS'&&!parent.open&&node!==parent.querySelector(':scope > summary')) return false;
          return node.getClientRects().length && getComputedStyle(node).visibility!=='hidden';
        }).map(node=>node.getAttribute('data-action') || (node.tagName==='SUMMARY' ? node.parentElement.id : null)));
        assert.deepEqual(exposedControls,['monitor','release','hall-decision-coach','hall-case-record'],'initial controls appear in decision, coach and case-record order');
        const exposed=exposedControls.length;
        assert.equal(await coach.evaluate(node=>node.open),false,'optional coaching starts closed');
        assert.equal(await coachCopy.isVisible(),false,'closed coaching copy is hidden');
        const beforeCoaching=await snapshot();
        await page.locator('[data-action="monitor"]').focus();
        assert.equal(await focusIdentity(),'monitor');
        await pressAndExpect('Tab','release','Tab reaches Release from Monitor');
        await pressAndExpect('Tab','hall-decision-coach','Tab reaches coaching from Release');
        await page.keyboard.press('Enter');
        assert.equal(await coach.evaluate(node=>node.open),true,'Enter opens optional coaching');
        assert.equal(await coachCopy.isVisible(),true,'open coaching copy is visible');
        assert.match(await coachCopy.innerText(),/Monitor records your decision without starting a purchase or repair[.] Release records your maintenance decision and lets you request the parts needed for the job[.] Purchasing approves that request separately[.] The maintenance team records the work, and a separate reviewer checks it[.]/,'coaching explains both initial choices without carrying them out');
        assert.deepEqual(await snapshot(),beforeCoaching,'opening coaching leaves decisions, status and journal unchanged');
        await page.keyboard.press('Enter');
        assert.equal(await coach.evaluate(node=>node.open),false,'Enter closes optional coaching');
        assert.equal(await coachCopy.isVisible(),false,'closed coaching copy is hidden again');
        assert.deepEqual(await snapshot(),beforeCoaching,'closing coaching leaves decisions, status and journal unchanged');
        await pressAndExpect('Tab','hall-case-record','Tab skips closed coaching content and reaches case record');
        await pressAndExpect('Shift+Tab','hall-decision-coach','reverse traversal reaches coaching from case record');
        await pressAndExpect('Shift+Tab','release','reverse traversal reaches Release from coaching');
        await pressAndExpect('Tab','hall-decision-coach','forward traversal returns to coaching');
        await pressAndExpect('Tab','hall-case-record','forward traversal returns to the case record');
        await page.keyboard.press('Tab');
        assert.equal(await caseRecord.evaluate(node=>node.contains(document.activeElement)),false,'collapsed descendants are skipped by Tab');
        await pressAndExpect('Shift+Tab','hall-case-record','reverse traversal returns to the collapsed case record');
        await page.keyboard.press('Enter');
        assert.equal(await page.locator('#hall-case-record').evaluate(node=>node.open),true);
        await page.keyboard.press('Tab');
        const expandedFocus=await page.evaluate(()=>({tag:document.activeElement.tagName,text:document.activeElement.textContent?.slice(0,80)}));
        assert.ok(await page.evaluate(()=>document.getElementById('hall-case-record').contains(document.activeElement)),'Tab stays within the now expanded source controls');
        assert.equal(await page.locator('#hall-case-record a[href="#condition-heading"]').evaluate(node=>{node.focus();return node===document.activeElement}),true,'expanded disclosure navigation can receive keyboard focus');
        await summary.focus(); await page.keyboard.press('Enter');
        assert.equal(await page.locator('#hall-case-record').evaluate(node=>node.open),false);
        console.log(JSON.stringify({engine,width,colorScheme,selectorVisibleControls:count,exposedControls:exposed,visiblePrimaryDecisions:buttons,collapsedDescendantsSkipped:true,expandedFocus,firstDecisionBottomPx:Math.round(firstDecision.y+firstDecision.height),secondDecisionBottomPx:Math.round(secondDecision.y+secondDecision.height)}));
        if(captureDir) await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0)});
        if(captureDir) await page.screenshot({path:join(captureDir,'g3-opening-mobile-390.png'),fullPage:engine==='webkit'});
      }
      if(captureDir&&width===1440&&colorScheme==='light') await page.screenshot({path:join(captureDir,'g3-opening-desktop-1440.png'),fullPage:false});
      if(width===390&&colorScheme==='light') {
        await page.getByRole('button',{name:'Release service scope'}).focus();
        await page.keyboard.press('Enter');
        await page.getByRole('dialog').waitFor({state:'visible'});
        await page.keyboard.press('Escape');
        assert.equal(await saved(page),null);
      }
    }
    assert.ok(requests.every(target=>target.startsWith(base)), 'guided route must not load external runtime resources');
    assert.deepEqual(errors,[]);
    await context.close();
  }
}
async function flowCoverage(browser) {
  const heldState=fixture('release','stage','approve','receive-first','invoice');
  await captureState(browser,'held-invoice',heldState);
  const verificationState=fixture('release','stage','approve','receive-first','invoice','receive-second','post','authorize','pay','perform');
  await captureState(browser,'verification',verificationState);
  const terminalState=act(verificationState,'verify',two(1));
  await captureState(browser,'terminal',terminalState);
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,colorScheme:'light'});
  const errors=[]; page.on('pageerror',error=>errors.push(error.message));
  const untouched={}; for(const name of legacy) untouched[name]='preserve-'+name;
  await enter(page,undefined,untouched);
  await decide(page,'release',true);
  assert.equal(await saved(page),null,'cancel writes nothing');
  await page.locator('[data-action="release"]').click(); await page.getByRole('dialog').waitFor({state:'visible'});
  await page.getByRole('button',{name:'Confirm decision'}).dblclick({delay:5});
  await page.waitForFunction(()=>JSON.parse(window.__cf02ScopedFixture.read()).commands.length===1);
  assert.match(await page.locator('#hall-step-heading').innerText(),/Stage the reviewed service request/);
  assert.equal(await page.locator('[data-action]').count(),1,'only the current action is rendered');
  await page.evaluate(()=>window.__cf02ScopedFixture.remount());
  assert.equal(JSON.parse(await saved(page)).commands.length,1,'confirmed choice resumes after controller remount');
  await page.locator('#purchase-heading').click({position:{x:1,y:1}}).catch(()=>{});
  await page.evaluate(()=>location.hash='#purchase-heading');
  await page.goBack(); await page.goForward();
  assert.equal(JSON.parse(await saved(page)).commands.length,1,'fragment history is read-only');
  const before=await saved(page);
  await page.locator('[data-action="stage"]').click(); await page.getByRole('dialog').waitFor({state:'visible'});
  assert.match(await page.locator('#hall-preview-mapping').innerText(),/Mapping:.*480\.00/);
  await page.getByRole('button',{name:'Confirm decision'}).click();
  const after=await saved(page);
  const state=S.restore(after);
  assert.equal(state.purchasing.requests.length,1);
  assert.equal(state.purchasing.erp.lines.length,0);
  assert.notEqual(before,after);
  assert.deepEqual(await page.evaluate(keys=>keys.map(k=>sessionStorage.getItem(k)),legacy),legacy.map(k=>untouched[k]));
  await decide(page,'approve');
  await openFinancialEvidence(page);
  assert.match(await page.locator('#hall-totals').innerText(),/Open commitment\s+\$480\.00/);
  await continueJourney(page,['perform','return','perform','verify']);
  const finalRaw=await saved(page), final=S.restore(finalRaw), report=S.evidenceReport(final);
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
  assert.equal(await saved(page),finalRaw,'restart cancellation preserves state');
  await page.getByRole('button',{name:'Restart this CA-01 case'}).click();
  await page.getByRole('button',{name:'Restart CA-01'}).click();
  assert.equal(await saved(page),null,'restart removes only the scoped case');
  assert.deepEqual(await page.evaluate(keys=>keys.map(k=>sessionStorage.getItem(k)),legacy),legacy.map(k=>untouched[k]));
  console.log(JSON.stringify({engine,scriptedSteps:13,finalRevision:final.revision}));
  assert.deepEqual(errors,[]);
  await page.close();
}
async function branchesAndFailures(browser) {
  let page=await browser.newPage({hasTouch:true}); await enter(page);
  await decide(page,'monitor',false,true);
  assert.equal(await page.locator('[data-action]').count(),0);
  assert.match(await page.locator('#hall-outcome').innerText(),/No service request/);
  assert.equal(S.restore(await saved(page)).purchasing.requests.length,0);
  assert.equal(await page.locator('#hall-progress li').filter({hasText:'Not applicable'}).count(),4,'monitor branch marks purchasing, receipt, settlement and work not applicable');
  await page.close();

  page=await browser.newPage();
  const secondReturn=fixture('release','stage','approve','receive-first','invoice','receive-second','post','authorize','pay','perform','return','perform');
  await enter(page,secondReturn);
  const secondReturnRaw=await saved(page);
  await page.locator('[data-action="return"]').click(); await page.getByRole('dialog').waitFor({state:'visible'});
  assert.match(await page.locator('#hall-preview-mapping').innerText(),/second work version[\s\S]*no third work version/i);
  assert.equal(await saved(page),secondReturnRaw,'second-return review remains read-only until confirmation');
  await page.getByRole('button',{name:'Confirm decision'}).click();
  assert.match(await page.locator('#hall-outcome').innerText(),/no work version is verified/i);
  assert.equal(await page.locator('[data-action]').count(),0,'second return is terminal with no third work version');
  await page.close();

  page=await browser.newPage();
  const unresolved=fixture('release','stage','approve','receive-first','invoice','receive-second','post','authorize','pay','perform','return','perform','return');
  await enter(page,unresolved);
  assert.match(await page.locator('#hall-step-heading').innerText(),/unresolved/i);
  assert.match(await page.locator('#hall-progress li').filter({hasText:'Execute and verify'}).innerText(),/Unresolved/);
  assert.match(await page.locator('#hall-outcome').innerText(),/no work version is verified/i);
  assert.equal(await page.locator('[data-action]').count(),0);
  await page.close();

  const legacyState=fixture('release','stage');
  page=await browser.newPage(); await enter(page,legacyState);
  assert.equal(await page.locator('[data-action="approve"]').count(),1,'valid pre-pilot journal resumes from native state');
  assert.equal(await page.locator('#hall-step-heading').innerText(),'Approve the purchase order');
  await page.close();

  const resumePath=['release','stage','approve','receive-first','invoice','receive-second','perform','verify','post','authorize','pay'];
  let state=S.create();
  const routeFragments=['condition-heading','purchase-heading','receipt-heading','work-heading','report-heading','session-heading'];
  for (const fragment of routeFragments) {
    page=await browser.newPage(); await enter(page);
    await page.evaluate(id=>location.hash='#'+id,fragment);
    await page.waitForFunction(id=>location.hash==='#'+id,fragment);
    assert.equal(await page.locator('#hall-case-record').evaluate(element=>element.open),true,`#${fragment} reveals the compact source disclosure`);
    assert.equal(await page.locator('#'+fragment).isVisible(),true,`#${fragment} resolves visibly`);
    assert.equal(await saved(page),null,`#${fragment} remains read-only`);
    await page.close();
  }
  for (const action of resumePath) {
    state=act(state,action,action==='verify'?two(state.work.at(-1).version):undefined);
    page=await browser.newPage(); await enter(page,state);
    const eligible=['monitor','release','stage','approve','receive-first','invoice','receive-second','post','authorize','pay','perform','verify','return'].filter(name=>S.available(state,name));
    const expected=eligible[0]==='monitor'?eligible.slice(0,2):eligible[0]==='verify'?eligible.slice(0,2):eligible.slice(0,1);
    assert.deepEqual(await page.locator('[data-action]').evaluateAll(nodes=>nodes.map(node=>node.dataset.action)),expected,`native-state resume after ${action}`);
    if(action==='verify') {
      assert.equal(await page.locator('#hall-step-heading').innerText(),'Post the matched invoice','verified work remains context while invoice posting is pending');
      assert.equal(await page.locator('#hall-step-context').innerText().then(x=>x.includes('Stage 3 of 6 · Simulated owner: AP')),true);
      assert.match(await page.locator('#hall-step-evidence').innerText(),/Independently verified/);
    }
    if(action==='post') assert.equal(await page.locator('#hall-step-heading').innerText(),'Authorize settlement','payment authorization remains next after posting');
    if(action==='authorize') assert.equal(await page.locator('#hall-step-heading').innerText(),'Record payment','settlement remains next after authorization');
    await page.close();
  }
  const workBeforePayment=fixture('release','stage','approve','receive-first','invoice','receive-second','perform');
  page=await browser.newPage(); await enter(page,workBeforePayment);
  assert.deepEqual(await page.locator('[data-action]').evaluateAll(nodes=>nodes.map(node=>node.dataset.action)),['post'],'legacy work-before-payment state prioritizes the remaining financial gate');
  await page.close();

  page=await browser.newPage();
  await enter(page,undefined,{},{denyRead:true});
  assert.match(await page.locator('#hall-status').innerText(),/cannot be read or validated/);
  assert.equal(await page.locator('#hall-status').isVisible(),true,'recovery feedback is visibly available');
  assert.equal(await page.locator('#report-heading').isVisible(),false,'unavailable journal does not present zero placeholders as a valid report');
  await page.getByRole('button',{name:'Reset this CA-01 journal'}).click();
  assert.match(await page.locator('#hall-status').innerText(),/Restart is held/);
  assert.equal(await page.locator('#hall-status').isVisible(),true,'restart-access failure is visible');
  await page.close();

  page=await browser.newPage(); await enter(page,undefined,{},{raw:'{"damaged":true}'});
  const unrelated={}; for(const name of legacy) unrelated[name]='keep-'+name;
  await page.evaluate(values=>Object.entries(values).forEach(([name,value])=>sessionStorage.setItem(name,value)),unrelated);
  assert.match(await page.locator('#hall-status').innerText(),/cannot be read or validated/);
  assert.equal(await page.locator('#hall-status').isVisible(),true,'recovery feedback is visibly available');
  await page.getByRole('button',{name:'Reset this CA-01 journal'}).click();
  await page.getByRole('button',{name:'Reset this journal'}).click();
  assert.equal(await saved(page),null,'malformed journal uses confirmed scoped reset');
  assert.equal(await page.locator('#hall-progress').isVisible(),true,'scoped reset restores progress');
  assert.equal(await page.locator('#hall-case-record').isVisible(),true,'scoped reset restores the compact read-only source disclosure');
  assert.equal(await page.locator('#hall-step-actions [data-action]').count(),2,'scoped reset restores the complete fresh guide');
  assert.deepEqual(await page.evaluate(keys=>keys.map(k=>sessionStorage.getItem(k)),legacy),legacy.map(k=>unrelated[k]));
  await page.close();

  page=await browser.newPage(); await enter(page,undefined,{},{raw:'{"damaged":true}'});
  const newerRaw=S.serialize(fixture('release'));
  await page.evaluate(raw=>window.__cf02ScopedFixture.changeRaw(raw),newerRaw);
  await page.getByRole('button',{name:'Reset this CA-01 journal'}).click();
  assert.match(await page.locator('#hall-step-heading').innerText(),/Stage the reviewed service request/,'a changed valid value is reloaded instead of described as invalid');
  assert.equal(await saved(page),newerRaw,'revalidation preserves the newer valid journal');
  assert.equal(await page.locator('#hall-status').isVisible(),true,'changed valid journal revalidation is visibly explained');
  assert.match(await page.locator('#hall-status').innerText(),/reloaded and validated/);
  assert.equal(await page.locator('#hall-progress').isVisible(),true);
  await page.close();

  page=await browser.newPage(); await enter(page);
  await page.locator('[data-action="release"]').click(); await page.getByRole('dialog').waitFor({state:'visible'});
  await page.evaluate(()=>window.__cf02ScopedFixture.changeRaw('external stale value'));
  await page.getByRole('button',{name:'Confirm decision'}).click();
  assert.match(await page.locator('#hall-preview-status').innerText(),/changed|Reload/i);
  assert.equal(await saved(page),'external stale value','stale confirmation never overwrites newer storage');
  await page.getByRole('button',{name:'Cancel',exact:true}).click(); await page.close();

  page=await browser.newPage(); await enter(page,fixture('monitor'));
  const retainedBeforeFailure=await saved(page);
  await page.getByRole('button',{name:'Restart this CA-01 case'}).click();
  await page.evaluate(()=>window.__cf02ScopedFixture.denyRemove('reset write denied'));
  await page.getByRole('button',{name:'Restart CA-01'}).click();
  assert.equal(await page.locator('#hall-preview-status').isVisible(),true,'failed confirmed restart reports visibly in its dialog');
  assert.match(await page.locator('#hall-preview-status').innerText(),/reset write denied/);
  assert.equal(await saved(page),retainedBeforeFailure,'failed reset preserves the exact journal');
  await page.getByRole('button',{name:'Cancel',exact:true}).click(); await page.close();

  page=await browser.newPage(); await enter(page);
  await page.evaluate(()=>window.__cf02ScopedFixture.denyWrite('storage unavailable'));
  await page.locator('[data-action="release"]').click(); await page.getByRole('dialog').waitFor({state:'visible'});
  await page.getByRole('button',{name:'Confirm decision'}).click();
  assert.match(await page.locator('#hall-preview-status').innerText(),/storage unavailable/i);
  assert.match(await page.locator('#hall-step-heading').innerText(),/Monitor or release/);
  await page.close();
}
async function challengeDebrief(browser) {
  const release=['release','stage','approve','receive-first','invoice','receive-second','post','authorize','pay','perform'];
  const paths=[
    ['monitor',['monitor'],[/chose to monitor/,/CA01-WATCH-01.*94 °C.*duty not declared.*CA01-WATCH-02.*93 °C.*reference duty/,/still needs monitoring/]],
    ['verified',[...release,'verify'],[/latest work version was independently verified/,/paid \(\$480\.00\).*Payment is not service verification.*CA01-WORK-1-OBS-1 \(85 °C\).*CA01-WORK-1-OBS-2 \(86 °C\)/,/do not establish root cause or long-term reliability/]],
    ['unresolved',[...release,'return','perform','return'],[/both work versions were returned.*No work version was verified/,/paid \(\$480\.00\).*Payment is not service verification.*CA01-WORK-V1-REVIEW.*CA01-WORK-V2-REVIEW/,/service remains unresolved.*no third work version/]],
  ];
  const outcomes={};
  const coachChecks=[
    ['stage',/Check the purchase request number and how many kits it lists[.] The request does not place an order[.] The purchasing approver must approve the request to create the supplier purchase order[.]/],
    ['receive-first',/how many kits Receiving accepted.*how many the supplier billed for.*on hold or ready to post/],
    ['authorize',/still unpaid.*A payment approver must approve payment before Treasury records it.*does not prove the work was verified/],
    ['verify',/later temperature readings taken under the same operating conditions.*separate maintenance reviewer accepts the work or sends it back.*evidence stays/],
  ];
  const initialLabel='Case sources, completed decisions and full reconciliation';
  const terminalLabel='Challenge debrief, case sources and reconciliation';
  for(const width of [390,1440]) for(const mounted of [false,true]) {
    for(const [label,actions,patterns] of paths) {
      const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
      try {
        await context.addInitScript(()=>{
          const log=[];
          for(const name of ['setItem','removeItem','clear']) {
            const original=Storage.prototype[name];
            Storage.prototype[name]=function(...args) { log.push([name,...args]);return original.apply(this,args); };
          }
          window.ca01AuditStorage=()=>log.slice();
        });
        const page=await context.newPage(),errors=[];
        page.on('pageerror',error=>errors.push(error.message));
        if(mounted) {
          await page.goto(base+'enterprise/');
          await page.waitForFunction(()=>history.state?.factoryRoute==='overview'&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
          await page.evaluate(()=>{window.ca01AuditMounted=true;});
          if(!(await page.locator('#site-evidence').evaluate(el=>el.open)))await page.locator('#site-evidence > summary').click();
 await page.locator('#site-evidence').getByRole('link',{name:'Review the CA-01 service journey',exact:true}).click();
          await page.waitForFunction(()=>history.state?.factoryRoute==='hall'&&document.querySelector('[data-action="monitor"]'));
          assert.equal(await page.evaluate(()=>window.ca01AuditMounted),true,'overview to CA-01 stays in the same document');
        } else await enterCanonical(page);
        const confirm=page.getByRole('button',{name:'Confirm decision',exact:true});
        const section=page.locator('#hall-challenge-debrief'), coach=page.locator('#hall-decision-coach > summary'), record=page.locator('#hall-case-record > summary');
        const snapshot=()=>page.evaluate(()=>({journalStatus:document.querySelector('#hall-status').textContent,commandCount:document.querySelector('#hall-command-count').textContent,storage:window.ca01AuditStorage()}));
        const initial=await snapshot();
        const originalSummary=await record.elementHandle();
        assert.equal(await record.textContent(),initialLabel);
        assert.equal(await section.getAttribute('hidden'),'');
        await coach.focus(); await page.keyboard.press('Enter');
        const coachCopy=page.locator('#hall-decision-coach-copy');
        assert.match(await coachCopy.innerText(),/Both temperature readings are above the watch level[.] We do not know how hard the equipment was working during the first reading[.] The second was taken under the standard operating conditions for this case[.] The readings do not tell us what caused the high temperature[.]/);
        assert.match(await coachCopy.innerText(),/Monitor records your decision without starting a purchase or repair[.] Release records your maintenance decision and lets you request the parts needed for the job[.] Purchasing approves that request separately[.] The maintenance team records the work, and a separate reviewer checks it[.]/);
        assert.deepEqual(await snapshot(),initial);
        await page.keyboard.press('Enter'); await page.keyboard.press('Tab');
        assert.ok(await record.evaluate(el=>el===document.activeElement));
        await page.locator('[data-action="'+actions[0]+'"]').click();
        await confirm.waitFor();
        assert.equal(await record.textContent(),initialLabel,'a decision preview does not rename the summary');
        await page.getByRole('button',{name:'Cancel',exact:true}).click();
        assert.deepEqual(await snapshot(),initial);
        assert.equal(await section.getAttribute('hidden'),'');
        for(const [i,action] of actions.entries()) {
          assert.equal(await record.textContent(),initialLabel,'an in-progress service decision keeps the case label');
          const expectedCoach=coachChecks.find(([stageAction])=>stageAction===action)?.[1];
          if(expectedCoach) {
            const beforeCoaching=await snapshot();
            await coach.focus(); await page.keyboard.press('Enter');
            assert.match(await coachCopy.innerText(),expectedCoach,action+' coach keeps the decision and its evidence distinct');
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,'open coach fits viewport');
            await page.keyboard.press('Enter');
            assert.deepEqual(await snapshot(),beforeCoaching,'opening later coaching does not commit a decision');
          }
          if(label==='unresolved'&&i===actions.length-1) {
            await record.focus(); await page.keyboard.press('Enter');
          }
          await decide(page,action);
        }
        assert.equal(await record.textContent(),terminalLabel);
        assert.ok(await record.evaluate((node,original)=>node===original,originalSummary),'same native summary after confirmation');
        const openAtConfirmation=label==='unresolved';
        assert.equal(await record.evaluate(el=>el.parentElement.open),openAtConfirmation,'renaming preserves disclosure state');
        assert.equal(await section.isVisible(),openAtConfirmation,'the debrief is visible only in the open record');
        const terminal=await snapshot();
        assert.match(terminal.journalStatus,new RegExp('Journal revision '+actions.length+'\\.'));
        assert.match(terminal.commandCount,new RegExp('^'+actions.length+' confirmed decisions'));
        assert.deepEqual(terminal.storage,[],'native temporary case does not write to browser storage');
        if(!openAtConfirmation) {
          assert.equal(await page.evaluate(()=>document.activeElement.id),'hall-step-heading');
          for(let i=1;i<=6;i++) {
            await page.keyboard.press('Tab');
            assert.equal(await record.evaluate(el=>el===document.activeElement),i===6,'six-Tab path to the original summary');
          }
          await page.keyboard.press('Enter');
        }
        await section.waitFor({state:'visible'});
        assert.match(await coachCopy.textContent(),/Open the case record for the optional challenge debrief[.] Use the confirmed records to explain what happened[.]/);
        assert.equal(await section.locator('p').innerText(),'What did you choose? Which record shows what happened? What do we still not know?');
        const debrief=await section.locator('dl').evaluate(el=>[...el.children].map(child=>child.textContent));
        for(const [i,term] of ['What changed','What proves it','What remains open'].entries()) {
          assert.equal(debrief[i*2],term);assert.match(debrief[i*2+1],patterns[i]);
        }
        if(mounted) assert.deepEqual(debrief,outcomes[width+':'+label],'mounted debrief matches direct entry');
        else outcomes[width+':'+label]=debrief;
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,'open debrief fits viewport');
        if(openAtConfirmation) await record.focus();
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('href')),'#condition-heading','debrief adds no tab stop');
        await record.focus(); await page.keyboard.press('Enter');
        assert.deepEqual(await snapshot(),terminal,'reading debrief changes neither confirmed decisions nor browser storage');
        if(label==='monitor') {
          await page.getByRole('button',{name:'Restart this CA-01 case'}).click();
          await page.getByRole('button',{name:'Cancel',exact:true}).click();
          assert.deepEqual(await snapshot(),terminal,'cancelling reset preserves outcome');
          assert.equal(await record.textContent(),terminalLabel);
          await page.getByRole('button',{name:'Restart this CA-01 case'}).click();
          await page.getByRole('button',{name:'Restart CA-01'}).click();
          await page.locator('[data-action="monitor"]').waitFor();
        } else {
          await page.reload();await page.locator('[data-action="monitor"]').waitFor();
        }
        assert.equal(await section.getAttribute('hidden'),'');
        assert.equal(await section.locator('dd').count(),0);
        assert.equal(await record.textContent(),initialLabel,'reset and reload restore the original label');
        const fresh={...initial,...(label==='monitor'?{journalStatus:'Only this CA-01 case was restarted.'}:{})};
        assert.deepEqual(await snapshot(),fresh,'scoped restart or reload restores fresh case');
        assert.deepEqual(errors,[]);
        console.log(JSON.stringify({engine,pilot:label,entry:mounted?'mounted':'direct',width,confirmed:actions.length}));
      } finally { await context.close(); }
    }
  }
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
    await layouts(browser); await flowCoverage(browser); await branchesAndFailures(browser); await challengeDebrief(browser); await accessibility(browser);
    console.log(engine+': guided CA-01 visitor flow, journal recovery and scoped financial isolation passed.');
  } finally { await browser?.close(); server.kill(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
