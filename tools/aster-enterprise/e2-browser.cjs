const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {randomInt} = require('node:crypto');
const {mkdir,readFile} = require('node:fs/promises');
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
const output = process.env.E2_CAPTURE_DIR;

async function layouts(browser) {
  for (const colorScheme of ['light','dark']) {
    const page = await browser.newPage({colorScheme,reducedMotion:'reduce'});
    const requests = [];
    page.on('request',request=>requests.push(request.url()));
    for (const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:900});
      assert.equal((await page.goto(url)).status(),200);
      await page.getByRole('heading',{name:'CA-01 compressor service'}).waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      assert.equal(await page.evaluate(()=>sessionStorage.length),0);
      if (width===390 && colorScheme==='light') {
        const initial = await page.evaluate(() => performance.getEntriesByType('resource').map(entry=>entry.encodedBodySize));
        console.log(JSON.stringify({engine,width,initialRequests:initial.length,initialResourceBytes:initial.reduce((sum,bytes)=>sum+bytes,0)}));
      }
      if (output && colorScheme==='light' && (width===390 || width===1440)) {
        await page.screenshot({path:join(output,'workspace-'+width+'.png')});
      }
    }
    assert.ok(requests.every(target=>target.startsWith(base)&&!target.includes('scene.bundle')));
    await page.close();
  }
}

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
  const role = async name => {
    const summary = page.locator('.hall-role-control summary');
    await summary.press('Enter');
    await page.getByRole('radio', {name, exact:true}).check();
    assert.equal(await page.locator('#hall-role-label').innerText(),name);
    await summary.tap();
  };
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
  await confirm('receive-first','Receiving');
  await confirm('invoice','AP');
  assert.match(await page.locator('#hall-hold').innerText(), /accepted|receipt/i);
  assert.equal(await action('post').isDisabled(), true);
  await confirm('receive-second','Receiving');
  assert.match(await page.locator('#hall-totals').innerText(), /Invoice status\s+Ready/);
  await confirm('post','AP');
  await confirm('authorize','Payment approver');
  await confirm('pay','Treasury');
  const status = page.locator('#hall-totals');
  assert.match(await status.innerText(), /Paid\s+\$480\.00\s+Latest work\s+Not recorded/);
  await confirm('perform','Service technician');
  await confirm('return','Maintenance verifier');
  await confirm('perform','Service technician');
  await confirm('verify','Maintenance verifier');
  assert.match(await status.innerText(), /Verified work items\s+1/);
  const final = await stored();
  assert.deepEqual(final.slice(1),approved.slice(1));
  async function download(id) {
    const [file] = await Promise.all([page.waitForEvent('download'),page.locator('#'+id).tap()]);
    return readFile(await file.path());
  }
  const report=JSON.parse(await download('hall-report'));
  assert.equal(report.finances.costRows[0].paid,48000);
  assert.deepEqual(report.work.map(row=>row.status),['returned','verified']);
  const checkpoint=await download('hall-download');
  assert.equal(checkpoint.toString(),final[0]);
  await page.locator('#hall-reset').tap();
  await page.locator('#hall-confirm').press('Enter');
  assert.equal((await stored())[0],null);
  const upload = buffer => page.locator('#hall-file').setInputFiles({name:'ca01.json',mimeType:'application/json',buffer});
  await upload(Buffer.from(checkpoint.toString().replace('ASTER-HALL-CA01-POLICY-1','SYN-MASTER-1')));
  await page.getByText(/Checkpoint held/).waitFor();
  assert.equal((await stored())[0],null);
  await upload(checkpoint);
  await page.locator('#hall-preview').waitFor({state:'visible'});
  await page.locator('#hall-confirm').press('Enter');
  await page.reload();
  assert.deepEqual(await stored(),final);
  assert.match(await status.innerText(), /Verified work items\s+1/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  if (axePath) {
    await page.locator('.hall-role-control summary').press('Enter');
    await page.getByRole('radio', {name:'Maintenance reviewer', exact:true}).waitFor();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForFunction(() => window.scrollY === 0);
    await page.evaluate(await readFile(axePath,'utf8'));
    const failures=await page.evaluate(async()=> (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})));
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
    if (output) await mkdir(output,{recursive:true});
    await layouts(browser);
    await journey(browser);
    console.log(engine + ': scoped handoff, confirmation, reload and legacy journal isolation passed.');
  } finally {await browser?.close();server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
