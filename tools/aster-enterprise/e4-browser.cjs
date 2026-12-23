const factoryBootstrapPath=require('../factory-bootstrap-path.cjs');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { randomInt } = require('node:crypto');
const { mkdir, readFile } = require('node:fs/promises');
const { join } = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engine = process.env.BROWSER_ENGINE || 'chromium';
const output = process.env.E4_CAPTURE_DIR;
const port = randomInt(9150, 9300);
const mount = '/operations-automation-portfolio';
const root = 'http://127.0.0.1:' + port + mount + '/';
const axePath = process.env.AXE_CORE_PATH || require.resolve('axe-core/axe.min.js');

async function audit(page) {
  await page.evaluate(await readFile(axePath,'utf8'));
  assert.deepEqual(await page.evaluate(async () => (await axe.run(document,{runOnly:{type:'tag',values:
    ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(row=>[row.id,row.nodes.map(node=>node.target)])),[]);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function inspectPack(page) {
  const before=await page.evaluate(()=>window.__cf02EvidenceFixture?.snapshot()??JSON.stringify(sessionStorage)),panel=page.locator('#evidence-pack');
  if(!(await panel.evaluate(el=>el.open)))await panel.locator('summary').press('Enter');
  await page.waitForFunction(()=>document.getElementById('evidence-pack-json').textContent.length>0);
  const pack=JSON.parse(await page.locator('#evidence-pack-json').innerText());
  const {digest}=await import('../../work/workplace-planning/exchange.js');
  const {dictionary,metrics,reportBase,evidenceFingerprint,reviewSelection,settlement,capturedAt,...model}=pack;
  assert.equal(await digest(model),pack.evidenceFingerprint.value);
  assert.equal(await page.evaluate(()=>window.__cf02EvidenceFixture?.snapshot()??JSON.stringify(sessionStorage)),before);
  assert.equal(await page.locator('#download,input[type=file],a[download]').count(),0);
  return pack;
}

async function planning(page,width) {
  await page.getByText('Renovation continuity and conditional handback',{exact:true}).click();
  const renovation=page.locator('#renovation-evidence');
  assert.match(await renovation.innerText(),/D7 · Conditional/);
  await page.locator('#renovation-case').selectOption('late');
  assert.match(await renovation.innerText(),/D8 · Conditional/);
  assert.match(await renovation.innerText(),/\$52,910\.00/);
  await page.locator('#renovation-case').selectOption('access');
  assert.match(await renovation.getByText('Maximum eligible-desk deficit',{exact:true}).locator('..').innerText(),/14/);
  await renovation.getByText('Inspect eligible demand by department group',{exact:true}).click();
  assert.match(await renovation.getByRole('table',{name:'Eligible shared desk supply during closure'}).innerText(),/56\s+42\s+14/);
  await page.getByText('Industrial capacity and investment screening',{exact:true}).click();
  const industrial=page.locator('#industrial-evidence');
  assert.match(await industrial.innerText(),/\$106,191\.64/);
  await page.locator('#industrial-case').selectOption('S07');
  assert.match(await industrial.innerText(),/Blocked/);
  await industrial.getByText('Inspect installation constraints',{exact:true}).click();
  await industrial.getByText('Inspect incremental economics',{exact:true}).click();
  assert.match(await industrial.innerText(),/Single-component M7 envelope/);
  if(output) {
    await industrial.scrollIntoViewIfNeeded();
    await page.screenshot({path:join(output,engine+'-'+width+'-decision.png')});
  }
}

// A separate intercepted controller instance admits malformed and exact source fixtures.
// Canonical navigation and guided UI are exercised first, without fixture substitution.
async function enterEvidenceFixture(page){
 const url=root+'enterprise/executive/',script=root+factoryBootstrapPath;
 const body=`
 import {mountExecutive} from '../enterprise/executive/executive-controller.js';
 const raw=new Map();
 const controller=mountExecutive(document.getElementById('main'),{native:globalThis,read:key=>raw.get(key)??null,reportBase:document.querySelector('link[rel=canonical]').href,resolveLink:href=>new URL(href,location.href).href});
 window.__cf02EvidenceFixture=Object.freeze({replace(values){raw.clear();for(const [key,value] of Object.entries(values))raw.set(key,value);},snapshot(){return JSON.stringify([...raw]);}});
 await controller.ready;
 `;
 let count=0;
 await page.route(script,route=>{if(route.request().frame().url()!==url)return route.abort();count++;return route.fulfill({status:200,contentType:'text/javascript',body});});
 await page.goto(url);await page.locator('#exec-app').waitFor();
 assert.equal(count,1);await page.unroute(script);
}
async function review(browser) {
  for (const width of [1440, 768, 390, 320]) {
    const page = await browser.newPage({viewport:{width,height:850},colorScheme:width===768?'dark':'light',
      reducedMotion:'reduce',hasTouch:width===390,acceptDownloads:false});
    const errors=[],transfers=[];
    page.on('pageerror',error=>errors.push(error.message));for(const event of ['download','filechooser'])page.on(event,()=>transfers.push(event));
    await page.goto(root+'enterprise/');
    const entry=page.getByRole('link',{name:'Open executive evidence review'});
    const bounds=await entry.boundingBox();
    assert.ok(bounds && bounds.y>=0 && bounds.y+bounds.height<=850,'Executive evidence link is in the opening viewport');
    const started=Date.now();
    await entry.click();
    await page.locator('#exec-app').waitFor({timeout:8000}).catch(async error=>{throw new Error((await page.locator('#status').textContent())||errors.join('; ')||error.message);});
    const navigation=Date.now()-started;
    assert.match(await page.locator('#mode-label').innerText(),/Guided/);
    assert.match(await page.locator('#coverage').innerText(),/6 \/ 6/);
    if(output) await page.screenshot({path:join(output,engine+'-'+width+'.png')});
    const role=page.locator('#role');
    await role.selectOption('finance');
    assert.ok(await page.locator('#queue a').count()>0);
    assert.match(await page.locator('#role-links a').getAttribute('href'),/#management-invoice-review-heading$/);
    await role.selectOption('frontline');
    assert.equal(await page.locator('#role-links a').count(),2);
    await role.selectOption('manufacturing');
    assert.match(await page.locator('#queue').innerText(),/Manufacturing planner/);
    await page.getByText('Financial control · Lakeside',{exact:true}).click();
    assert.match(await page.locator('#financial').innerText(),/\$1,250\.00/);
    await page.getByText('Maintenance, work history and source continuity',{exact:true}).click();
    assert.match(await page.locator('#reliability').innerText(),/\$480\.00/);
    await page.getByText('Frontline safety and replenishment',{exact:true}).click();
    assert.match(await page.locator('#operations').innerText(),/\$48\.00/);
    await planning(page,width);
    await page.getByText('KPI definitions and measurement coverage',{exact:true}).click();
    await page.locator('#metric-source').selectOption('occupancy');
    await page.locator('#definitions summary').filter({hasText:/^Sampled occupancy/}).click();
    assert.match(await page.locator('#definitions').innerText(),/275 \/ 360/);
    await page.locator('#select-cases').check();
    assert.match(await page.locator('#basket').innerText(),/\$528\.00/);
    await audit(page);
    const guided=await inspectPack(page);
    assert.equal(guided.dictionary.length,42);
    assert.deepEqual(guided.reviewSelection,{role:'manufacturing',renovation:'access',industrial:'S07'});
    assert.equal(guided.settlement.paid,52800);
    await page.locator('#select-cases').uncheck();await page.locator('#industrial-case').selectOption('S00');
    const selectionOnly=await inspectPack(page);assert.equal(selectionOnly.settlement,null);assert.equal(selectionOnly.reviewSelection.industrial,'S00');assert.equal(selectionOnly.evidenceFingerprint.value,guided.evidenceFingerprint.value);
    await page.locator('#select-cases').check();await page.locator('#industrial-case').selectOption('S07');assert.deepEqual(await inspectPack(page),guided);await audit(page);
    await enterEvidenceFixture(page);
    await page.locator('#select-cases').check();
    const before=await page.evaluate(()=>{
      const {purchasing,maintenance,work}=ManagementScenarios.example();
      const first=work.work[0];
      const returned=WorkExecution.dispatch(work,{id:'E4-BROWSER-RETURN',type:'verify',actor:WorkExecution.roles.verify,
        payload:{caseId:first.caseId,workId:first.id,decision:'return',
          reason:'Fictional <b data-report-injection>review text</b>.',sourceSnapshotId:null}});
      window.__cf02EvidenceFixture.replace({
        'portfolio-phase2-connected-v1':Journey.serialize(purchasing),
        'portfolio-phase2-machines-v1':Machines.serialize(maintenance),
        'portfolio-phase2-work-v1':WorkExecution.serialize(returned),
        'portfolio-aster-ladder-v1':'invalid-native-checkpoint',
        'e4-isolation':'sentinel'
      });
      return window.__cf02EvidenceFixture.snapshot();
    });
    const captureAt=Date.now();
    if(width===390) await page.locator('#capture').tap();
    else await page.locator('#capture').click();
    await page.getByRole('heading',{name:'Captured session evidence'}).waitFor();
    const capture=Date.now()-captureAt;
    assert.match(await page.locator('#coverage').innerText(),/3 \/ 6/);
    assert.match(await page.locator('#basket').innerText(),/Unavailable/);
    await page.getByText('Maintenance, work history and source continuity',{exact:true}).click();
    assert.equal(await page.locator('#reliability').isVisible(),true);
    assert.match(await page.locator('#reliability').innerText(),/<b data-report-injection>review text<\/b>/);
    assert.equal(await page.locator('[data-report-injection]').count(),0);
    const current=await inspectPack(page);
    assert.deepEqual([current.mode,current.settlement.paid,current.lakeside.work.returned],['current',null,1]);
    assert.notEqual(current.evidenceFingerprint.value,guided.evidenceFingerprint.value);
    assert.doesNotMatch(JSON.stringify(current),/invalid-native-checkpoint|sentinel|policySnapshot|purchasingCheckpoint/);
    assert.equal(await page.evaluate(()=>window.__cf02EvidenceFixture.snapshot()),before);
    await page.locator('#guided').focus();
    await page.keyboard.press('Enter');
    await page.getByRole('heading',{name:'Guided evidence'}).waitFor();
    assert.equal((await inspectPack(page)).evidenceFingerprint.value,guided.evidenceFingerprint.value);
    if (width===390) {
      assert.equal(await page.evaluate(()=>window.__cf02EvidenceFixture.snapshot()),before);
      await page.goto(root+'enterprise/executive/');await page.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
      const legacyBefore=await page.evaluate(()=>JSON.stringify(sessionStorage));
      const links=new Set();
      for(const destination of ['finance','reliability','frontline','facilities','manufacturing']) {
        await role.selectOption(destination);
        for(const url of await page.locator('#role-links a').evaluateAll(items=>items.map(item=>item.href))) links.add(url);
      }
      for(const url of links) {
        const response=await page.request.get(url);
        assert.equal(response.status(),200,url);
        const fragment=new URL(url).hash.slice(1);
        if(fragment) assert.ok((await response.text()).includes('id="'+fragment+'"'),url);
      }
      await role.selectOption('finance');
      await page.locator('#role-links a').tap();
      await page.waitForURL('**/management-overview.html#management-invoice-review-heading');
      await page.waitForFunction(()=>history.state?.factoryRoute==='management'&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
      await page.goBack();
      await page.locator('#exec-app').waitFor();
      // Role selection is deliberately ephemeral; history contains only the registered route.
      await page.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
      assert.deepEqual(await page.evaluate(()=>history.state),{factoryRoute:'executive'});
      assert.equal(new URL(page.url()).search,'');
      assert.equal(await page.evaluate(()=>JSON.stringify(sessionStorage)),legacyBefore);
      await page.goto(root+'enterprise/executive/index.html?role=finance#review-evidence');
      await page.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
      assert.equal(await role.inputValue(),'finance');
      assert.equal(new URL(page.url()).search,'');
      assert.equal(await page.evaluate(()=>document.activeElement.id),'review-evidence');
      await page.goto(root);
      await page.getByText('Try the working demos',{exact:true}).click();
      const decision=page.getByRole('link',{name:'Review executive evidence',exact:true});
      assert.equal(await decision.getAttribute('href'),'enterprise/executive/');
      await decision.tap();
      await page.waitForURL(root+'enterprise/executive/');
      await page.getByRole('heading',{name:'Executive evidence review'}).waitFor();
    }
    assert.deepEqual(errors,[]);assert.deepEqual(transfers,[]);
    console.log(engine+' '+width+'px controlled navigation/capture '+navigation+'/'+capture+' ms');
    await page.close();
  }
}

(async()=>{
  if(output) await mkdir(output,{recursive:true});
  const server=spawn(process.execPath,[join(__dirname,'../serve.mjs')],{
    env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']
  });
  let browser;
  try {
    await once(server.stdout,'data');
    browser=await pw[engine].launch(engine==='chromium'&&process.platform==='win32'?{channel:'msedge'}:{});
    await review(browser);
    const plain=await browser.newContext({javaScriptEnabled:false}),page=await plain.newPage();await page.goto(root+'enterprise/executive/');assert.match(await page.locator('#startup').innerText(),/requires JavaScript/);assert.equal(await page.locator('#exec-app').isVisible(),false);assert.equal(await page.locator('#download,input[type=file],a[download]').count(),0);await plain.close();
    console.log(engine+': E4 planning, role navigation, coverage, responsive axe, journals and replayable report comparisons passed.');
  } finally { await browser?.close(); server.kill(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
