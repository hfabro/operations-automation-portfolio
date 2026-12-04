const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {randomInt} = require('node:crypto');
const {readFile} = require('node:fs/promises');
const {join} = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engine = process.env.BROWSER_ENGINE || 'chromium';
const mount = '/operations-automation-portfolio';
const port = randomInt(9400,9800);
const base = 'http://127.0.0.1:' + port + mount + '/';
const url = base + 'business-intelligence/aster-hall-service.html';
const key = 'portfolio-aster-hall-service-v1';
const legacy = ['portfolio-phase2-machines-v1','portfolio-phase2-connected-v1','portfolio-phase2-work-v1'];
const axePath = process.env.AXE_CORE_PATH;

async function journey(browser) {
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,colorScheme:'dark',acceptDownloads:true});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const stored = () => page.evaluate(keys => keys.map(id => sessionStorage.getItem(id)), [key,...legacy]);
  await page.goto(base + 'work/industrial-facility/?asset=aster%3Acompressor&layer=air#workbench');
  await page.locator('#asset-evidence summary').tap();
  await page.getByRole('link',{name:'Open the CA-01 service journey'}).tap();
  await page.waitForURL(url);
  await page.getByRole('heading',{name:'CA-01 compressor service'}).waitFor();
  assert.deepEqual(await stored(), [null,null,null,null]);
  await page.evaluate(ids => ids.forEach((id,i) => sessionStorage.setItem(id, 'preserved-' + i)), legacy);
  const action = id => page.locator('[data-action="'+id+'"]');
  const role = name => page.locator('#hall-role').selectOption(name);
  async function confirm(id, actor) {
    await role(actor);
    await action(id).tap();
    await page.locator('#hall-confirm').press('Enter');
  }
  await action('release').tap();
  await page.locator('#hall-cancel').tap();
  assert.equal((await stored())[0],null);
  await confirm('release','Maintenance reviewer');
  await role('Requester');
  await action('stage').tap();
  assert.match(await page.locator('#hall-preview-mapping').innerText(), /ASTER-SUP-01.*ASTER-FAC-100.*480\.00/);
  await page.locator('#hall-confirm').press('Enter');
  assert.match(await page.locator('#hall-totals').innerText(), /ASTER-CA01-REQ-01/);
  await confirm('approve','Purchasing approver');
  const approved = await stored();
  await page.reload();
  assert.deepEqual(await stored(),approved);
  assert.deepEqual(approved.slice(1),['preserved-0','preserved-1','preserved-2']);
  assert.match(await page.locator('#hall-totals').innerText(), /ASTER-CA01-PO-0001[\s\S]*\$480\.00/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  if (axePath) {
    await page.evaluate(await readFile(axePath,'utf8'));
    const failures=await page.evaluate(async()=> (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>v.id));
    assert.deepEqual(failures,[]);
  }
  assert.deepEqual(errors,[]);
  await page.close();
}

(async()=>{
  const server=spawn(process.execPath,[join(__dirname,'../serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:mount}});
  let browser;
  try {
    await once(server.stdout,'data');
    browser=await pw[engine].launch(engine==='chromium'&&process.platform==='win32'?{channel:'msedge'}:{});
    await journey(browser);
    console.log(engine + ': scoped handoff, confirmation, reload and legacy journal isolation passed.');
  } finally {await browser?.close();server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
