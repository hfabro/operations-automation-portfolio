const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { randomInt } = require('node:crypto');
const { mkdir, readFile } = require('node:fs/promises');
const { join } = require('node:path');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engine = process.env.BROWSER_ENGINE || 'chromium';
const axePath = process.env.AXE_CORE_PATH || require.resolve('axe-core/axe.min.js');
const output = process.env.P2_CAPTURE_DIR;
const port = randomInt(9050, 9150);
const mount = '/operations-automation-portfolio';
const root = 'http://127.0.0.1:' + port + mount + '/';
const url = root + 'work/industrial-planning/';
const journals = ['portfolio-aster-ladder-v1', 'portfolio-aster-stock-v1', 'portfolio-aster-hall-service-v1',
  'portfolio-phase2-machines-v1', 'portfolio-phase2-connected-v1', 'portfolio-phase2-work-v1'];

async function audit(page) {
  await page.evaluate(await readFile(axePath,'utf8'));
  const errors = await page.evaluate(async () => (await window.axe.run(document, {
    runOnly: { type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'] }
  })).violations.map(row=>[row.id,row.nodes.map(node=>node.target)]));
  assert.deepEqual(errors,[]);
}
const text = (page,id) => page.locator('#'+id).innerText();
const choose = (page,id,value) => page.locator('#'+id).selectOption(value);
async function capture(page,path,target) {
  if (!output) return;
  if (target) await page.locator(target).evaluate(item=>item.scrollIntoView({block:'start'}));
  await page.screenshot({path:join(output,path)});
}

async function layouts(browser) {
  for (const colorScheme of ['light','dark']) {
    const page = await browser.newPage({colorScheme,reducedMotion:'reduce'});
    const requests = [];
    const errors = [];
    page.on('request',request=>requests.push(request.url()));
    page.on('pageerror',error=>errors.push(error.message));
    for (const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:950});
      assert.equal((await page.goto(url)).status(),200);
      await page.locator('#study-app').waitFor();
      assert.match(await text(page,'study-headline'), /1,220[\s\S]+1,150\.19[\s\S]+69\.81/);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      assert.deepEqual(await page.evaluate(()=>Object.keys(sessionStorage)),[]);
      const planLabels=await page.locator('#study-drawing svg text').evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return {name:node.textContent,x:r.x,y:r.y,w:r.width,h:r.height};}));
      assert.equal(planLabels.length,22);
      const collisions=[];
      for(let i=0;i<planLabels.length;i++)for(let j=i+1;j<planLabels.length;j++){
        const a=planLabels[i],b=planLabels[j];
        if(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>1&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>1)collisions.push([a.name,b.name]);
      }
      assert.deepEqual(collisions,[],`Plan label overlap at ${width}px`);
      if(width===390)assert.ok(planLabels.find(row=>row.name==='Production').h>=8,'Mobile plan label too small');
      await audit(page);
      if ([390,1440].includes(width)) {
        await capture(page,width+'-'+colorScheme+'-entry.png');
        await capture(page,width+'-'+colorScheme+'-plan.png','#space');
      }
    }
    assert.ok(requests.every(url=>url.startsWith(root)));
    assert.deepEqual(errors,[]);
    await page.close();
  }
}

async function journey(browser) {
  const page = await browser.newPage({viewport:{width:390,height:950},hasTouch:true,colorScheme:'dark',
    reducedMotion:'reduce',acceptDownloads:false});
  const errors = [],transfers=[];
  page.on('pageerror',error=>errors.push(error.message));for(const event of ['download','filechooser'])page.on(event,()=>transfers.push(event));
  await page.goto(root+'work/#additional-systems');
  await page.getByRole('link',{name:'Open industrial planning'}).tap();
  await page.waitForURL(url);
  await page.goto(root+'enterprise/#sites');
  if(!(await page.locator('#site-evidence').evaluate(el=>el.open)))await page.locator('#site-evidence > summary').tap();
  await page.getByRole('link',{name:'Open industrial planning'}).tap();
  await page.waitForURL(url);
  await page.evaluate(names=>names.forEach(key=>sessionStorage.setItem(key,'preserved')),journals);
  assert.match(await text(page,'study-status'),/Binding capacity: M4/);
  await page.locator('#operation').press('Home');
  assert.match(await text(page,'routing-table'),/Cutting[\s\S]+M1, M2/);
  await choose(page,'scenario','S01');
  assert.match(await text(page,'study-headline'),/1,220[\s\S]+1,220[\s\S]+0/);
  await choose(page,'sensitivity','high');
  assert.match(await text(page,'study-status'),/Binding capacity: M4/);
  assert.match(await text(page,'study-headline'),/1,342[\s\S]+1,265\.21[\s\S]+76\.79/);
  assert.match(await text(page,'comparison'),/\$187,438\.60/);
  await choose(page,'sensitivity','base');
  await choose(page,'setup','3');
  assert.match(await text(page,'study-status'),/Binding capacity: M4/);
  await choose(page,'setup','0');

  await choose(page,'plan-focus','M7');
  assert.match(await text(page,'plan-selection'),/20 × 22 ft.*no single component/);
  assert.match(await text(page,'placement'),/440 ft²[\s\S]+324 ft²[\s\S]+648 ft²/);
  assert.ok(await page.getByRole('img',{name:'Dimensioned conceptual study floor plan'}).isVisible());
  await choose(page,'wip','coincident');
  assert.match(await text(page,'materials'),/-24 ft² net potential/);
  await choose(page,'warehouse','8');
  assert.match(await text(page,'materials'),/30 \/ 30 positions, 0 short/);
  await choose(page,'panel','20');
  assert.match(await text(page,'utilities'),/Separate local panel sensitivity[\s\S]+Local panel P1[\s\S]+-4/);
  assert.match(await text(page,'material-flow'),/40,108 → 31,292 loaded-trip-ft\/week/);
  await choose(page,'decision-scenario','S07');
  assert.equal(await page.locator('#scenario').inputValue(),'S07');
  assert.match(await text(page,'gates'),/Single-component M7 envelope[\s\S]+Fails screen/);
  assert.match(await text(page,'gates'),/Numerical headroom -19 kVA/);
  await choose(page,'delay','1');
  assert.match(await text(page,'cash'),/Deferred/);
  const cashTable = page.getByRole('region',{name:'Incremental cash and present value'});
  await cashTable.focus();
  assert.ok(await cashTable.evaluate(region=>region===document.activeElement));
  await page.getByText('Four sensitivity cases for the selected scenario',{exact:true}).tap();
  assert.match(await text(page,'sensitivity-table'),/High demand/);
  await audit(page);
  await capture(page,'390-dark-decision.png','#decision');

  const oracle=await import('../../work/industrial-planning/study.js');
  const assumptions={sensitivity:'base',delay:1,setupM4:0,staggered:false,warehouseIncrement:8,panelIncrement:20};
  const expected=oracle.decisionBrief(oracle.evaluateStudy(assumptions),'S07');
  await page.getByText('Inspect current decision brief',{exact:true}).tap();
  await page.waitForFunction(()=>document.getElementById('decision-brief-json').textContent.length>0);
  const brief=JSON.parse(await text(page,'decision-brief-json'));
  assert.deepEqual(brief,JSON.parse(JSON.stringify(expected)));assert.equal(await page.locator('#download,input[type=file],a[download]').count(),0);
  await choose(page,'decision-scenario','S00');assert.deepEqual(JSON.parse(await text(page,'decision-brief-json')),JSON.parse(JSON.stringify(oracle.decisionBrief(oracle.evaluateStudy(assumptions),'S00'))));
  await choose(page,'sensitivity','high');assert.deepEqual(JSON.parse(await text(page,'decision-brief-json')),JSON.parse(JSON.stringify(oracle.decisionBrief(oracle.evaluateStudy({...assumptions,sensitivity:'high'}),'S00'))));
  await choose(page,'sensitivity','base');await choose(page,'decision-scenario','S07');assert.deepEqual(JSON.parse(await text(page,'decision-brief-json')),brief);await audit(page);
  assert.equal(brief.format,'aster-industrial-planning-brief');
  assert.equal(brief.source.physicalSite,null);
  assert.equal(brief.source.id,'aster-p2-study-r2');
  assert.equal(brief.approval,false);
  assert.equal(brief.selected.finances.rows[1].netCents,0);
  assert.equal(brief.selected.decision,'BLOCKED');
  assert.deepEqual([brief.settings.delay,brief.settings.panelIncrement,brief.settings.staggered],[1,20,false]);
  assert.deepEqual([brief.physical.plan.grossFt2,brief.physical.placement.largestFt2,brief.physical.materials.netPotentialFt2],[10800,324,-24]);
  assert.equal(brief.selected.capacity.totalOutput,1220);
  assert.deepEqual(await page.evaluate(keys=>keys.map(key=>sessionStorage.getItem(key)),journals),journals.map(()=> 'preserved'));
  assert.equal(await page.evaluate(()=>sessionStorage.length),journals.length);
  assert.deepEqual(errors,[]);assert.deepEqual(transfers,[]);
  await page.close();

  const fallback = await browser.newPage({javaScriptEnabled:false});
  await fallback.goto(url);
  assert.ok(await fallback.getByRole('heading',{name:'Industrial capacity and investment',exact:true}).isVisible());
  assert.ok(await fallback.getByText('The interactive comparison requires JavaScript.',{exact:false}).isVisible());
  assert.ok(await fallback.getByRole('link',{name:'Explore the separate Aster Works manufacturing hall'}).isVisible());
  assert.equal(await fallback.locator('#study-app').isVisible(),false);assert.equal(await fallback.locator('#download,input[type=file],a[download]').count(),0);
  await fallback.close();
}

(async () => {
  if (output) await mkdir(output,{recursive:true});
  const server = spawn(process.execPath,[join(__dirname,'../serve.mjs')],{
    env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']
  });
  let browser;
  try {
    await once(server.stdout,'data');
    browser = await pw[engine].launch(engine==='chromium'&&process.platform==='win32'?{channel:'msedge'}:{});
    await layouts(browser);
    await journey(browser);
    console.log(engine+': P2 discovery, migrated bottleneck, constraints, investment, exact brief, axe and journal isolation passed.');
  } finally { await browser?.close(); server.kill(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
