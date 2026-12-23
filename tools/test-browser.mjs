// Optional development check; the published site has no runtime dependencies.
// Use an existing Playwright installation via PLAYWRIGHT_MODULE, or install it locally.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {mkdir,writeFile,readdir} from 'node:fs/promises';
import {resolve,relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root=fileURLToPath(new URL('../',import.meta.url));
const output=resolve(root,'tmp/browser-quality');
const port=process.env.TEST_PORT || '4174';
const base=`http://127.0.0.1:${port}`;
const report={browser:'',checks:[],pages:[],errors:[],screenshots:[]};
await mkdir(output,{recursive:true});
const server=spawn(process.execPath,[resolve(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:port},stdio:['ignore','pipe','pipe']});
await new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',code=>no(Error('Preview exited '+code)));});
let browser;
try {
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{})});
  report.browser=browser.version();
  const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  const page=await context.newPage();
  page.on('pageerror',error=>report.errors.push({url:page.url(),message:error.message}));
  page.on('console',message=>{if(message.type()==='error' && !(message.location().url===base+'/favicon.ico' && /404/.test(message.text())))report.errors.push({url:page.url(),message:message.text()});});
  page.on('response',response=>{if(response.status()>=400)report.errors.push({url:response.url(),status:response.status()});});
  async function check(label,fn){await fn();report.checks.push(label);console.log('PASS '+label);}
  async function screenshot(name){await page.screenshot({path:resolve(output,name+'.png'),fullPage:true});report.screenshots.push(name+'.png');}
  async function go(route){const response=await page.goto(base+route);if(response)assert.equal(response.status(),200,route);}
  async function visibleCards(){return page.locator('[data-work-kind]:visible').count();}

  await check('Work discovery: maturity, search, empty state, reset, URL, and browser history',async()=>{
    await go('/work/');
    assert.equal(await visibleCards(),17);
    await page.locator('[data-work-filter="implemented"]').click();
    assert.equal(await visibleCards(),5);
    await page.locator('[data-work-filter="analytics"]').click();
    assert.equal(await visibleCards(),2);
    assert.match(page.url(),/maturity=analytics/);
    await page.locator('[data-work-search]').fill('unmatched-term');
    assert.equal(await visibleCards(),0);
    assert.equal(await page.locator('[data-work-empty]').isVisible(),true);
    await page.locator('[data-work-reset]').click();
    assert.equal(await visibleCards(),17);
    assert.equal(await page.locator('[data-work-search]').evaluate(el=>el===document.activeElement),true);
    await page.locator('[data-work-search]').fill('forklift');
    assert.equal(await visibleCards(),1);
    assert.match(await page.locator('[data-work-kind]:visible').innerText(),/Telemetry/);
    await page.reload();
    assert.equal(await visibleCards(),1);
    await page.goto(base+'/about/');
    await page.goBack();
    assert.equal(await visibleCards(),1);
    await go('/work/?maturity=architecture');
    assert.equal(await visibleCards(),10);
    await go('/work/?maturity=invalid');
    assert.equal(await visibleCards(),17);
  });
  await check('Work section navigation after resize and without scripts',async()=>{
    await page.setViewportSize({width:375,height:812});
    await go('/work/');
    await page.getByRole('link',{name:/all 17 projects/i}).press('Enter');
    await page.waitForURL('**/work/#library');
    await page.setViewportSize({width:1440,height:1000});
    const section=page.getByRole('navigation',{name:'Project sections'}).getByRole('link',{name:'Additional systems'});
    await section.press('Enter');
    await page.waitForURL('**/work/#additional-systems');
    await page.waitForFunction(()=>{
      const rect=document.querySelector('#additional-systems h2').getBoundingClientRect();
      return rect.top>=document.querySelector('[data-header]').getBoundingClientRect().bottom && rect.bottom<=innerHeight;
    });
    const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:800}});
    try{
      await plain.goto(base+'/work/');
      await plain.getByRole('link',{name:/all 17 projects/i}).press('Enter');
      await plain.waitForURL('**/work/#library');
      await plain.getByRole('navigation',{name:'Project sections'}).getByRole('link',{name:'Additional systems'}).press('Enter');
      await plain.waitForURL('**/work/#additional-systems');
      assert.ok(await plain.locator('#additional-systems h2').isVisible());
    }finally{await plain.close();}
  });
  await check('Mobile menu: keyboard entry, Escape, focus departure, and landscape scroll',async()=>{
    await page.setViewportSize({width:375,height:812});
    await go('/');
    await page.keyboard.press('Tab');
    assert.equal(await page.locator('.skip-link').evaluate(el=>el===document.activeElement),true);
    await page.locator('[data-nav-toggle]').click();
    assert.equal(await page.locator('[data-nav] a').first().evaluate(el=>el===document.activeElement),true);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('[data-nav-toggle]').getAttribute('aria-expanded'),'false');
    assert.equal(await page.locator('[data-nav-toggle]').evaluate(el=>el===document.activeElement),true);
    await page.locator('[data-nav-toggle]').click();
    await page.getByRole('link',{name:'Play Aster Works Living Plant',exact:true}).focus();
    assert.equal(await page.locator('[data-nav-toggle]').getAttribute('aria-expanded'),'false');
    await page.setViewportSize({width:667,height:320});
    await page.locator('[data-nav-toggle]').click();
    const bounds=await page.locator('[data-nav]').evaluate(el=>({bottom:el.getBoundingClientRect().bottom,viewport:innerHeight,overflow:getComputedStyle(el).overflowY}));
    assert.ok(bounds.bottom<=bounds.viewport+1);
    assert.equal(bounds.overflow,'auto');
    await page.keyboard.press('Escape');
  });
  await check('Home showcase: reconciled evidence, filters, disclosure, and native destinations',async()=>{
    await page.setViewportSize({width:390,height:900});
    await go('/');
    await page.goto(base+'/#selected-demos');
    await page.waitForURL('**/#selected-demos');
    const items=page.locator('[data-showcase-kind]:visible');
    assert.equal(await items.count(),6);
    const analytics=page.getByRole('button',{name:'Analytics',exact:true});
    await analytics.focus();
    await page.keyboard.press('Enter');
    assert.equal(await analytics.getAttribute('aria-pressed'),'true');
    assert.equal(await items.count(),2);
    assert.equal(await page.locator('[data-showcase-count]').textContent(),'1 of 2 systems');
    const track=page.locator('#showcase-projects');
    await track.focus();
    await page.keyboard.press('End');
    await page.waitForFunction(()=>document.querySelector('[data-direction="1"]').getAttribute('aria-disabled')==='true');
    assert.equal(await page.locator('[data-showcase-count]').textContent(),'2 of 2 systems');
    await page.getByRole('button',{name:'Previous systems'}).click();
    await page.waitForFunction(()=>document.querySelector('[data-direction="-1"]').getAttribute('aria-disabled')==='true');
    const evidence=items.first().locator('summary');
    await evidence.focus();
    await page.keyboard.press('Space');
    assert.equal(await items.first().locator('details').getAttribute('open'),'');
    await items.first().locator('a[href="demos/electrical-analytics/"]').click();
    await page.waitForURL('**/demos/electrical-analytics/');
    await page.goBack();
    await page.waitForURL('**/#selected-demos');
    assert.equal(await analytics.getAttribute('aria-pressed'),'true');
    assert.equal(await items.count(),2);

    const scenarios=require('./bi-prototype/preview/management-scenarios.js');
    const model=require('./bi-prototype/preview/management-model.js');
    const {invoiced,paid,unpaid}=model.compile(scenarios.example()).finance.totals;
    assert.equal(invoiced,paid+unpaid);
    await page.getByText('Explore business intelligence and operating methods',{exact:true}).click();
    const reviewLink=page.getByRole('link',{name:'Compare posted and paid invoices'});
    const reviewIntent=new URL(await reviewLink.getAttribute('href'),page.url());
    assert.equal(reviewIntent.pathname,'/business-intelligence/management-overview.html');
    assert.equal(reviewIntent.searchParams.get('review'),'1');
    assert.equal(reviewIntent.hash,'#management-review-guide');
    await reviewLink.click();
    await page.waitForFunction(()=>history.state?.factoryRoute==='management'&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
    assert.equal(new URL(page.url()).pathname,reviewIntent.pathname);
    assert.equal(new URL(page.url()).search,'');
    assert.equal(new URL(page.url()).hash,reviewIntent.hash);
    const reviewGuide=page.locator('#management-review-guide');
    await reviewGuide.waitFor({state:'visible'});
    assert.equal(await reviewGuide.getAttribute('open'),'');
    await page.locator('[data-measure=paid]').click();
    const paidLabel=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(paid/100);
    assert.ok((await page.locator('#management-selected').innerText()).includes(paidLabel));
    await go('/#connected-bi');
    const evidencePanel=page.locator('#tour-office details.tour-evidence');
    if(!(await evidencePanel.evaluate(el=>el.open)))await evidencePanel.locator(':scope > summary').click();
    const pump=page.getByRole('link',{name:'Inspect the cooling pump readings'});
    assert.equal(new URL(await pump.getAttribute('href'),page.url()).pathname,'/business-intelligence/machine-intelligence.html');
    await pump.press('Enter');
    await page.waitForURL('**/business-intelligence/machine-intelligence.html');
    await page.locator('#replay-heading').waitFor();

    const fallback=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:900}});
    try {
      const plain=await fallback.newPage();
      await plain.goto(base+'/#selected-demos');
      const shelf=plain.locator('details.picks');
      if(!await shelf.evaluate(el=>el.open)) await shelf.locator('summary').click();
      assert.equal(await plain.locator('[data-showcase-kind]:visible').count(),6);
      assert.equal(await plain.locator('[data-showcase-filters]').isVisible(),false);
      await plain.locator('#selected-demos a[href="demos/digital-kanban/"]').first().focus();
      await plain.keyboard.press('Enter');
      await plain.waitForURL('**/demos/digital-kanban/');
    } finally { await fallback.close(); }
  });
  await check('Legacy homepage deep links reach the current Methods and Contact headings',async()=>{
    for(const [fragment,heading] of [['perspective-title','How I work'],['contact-title','Contact'],['method-title','How I work']]){
      await go('/#'+fragment);
      const target=page.locator('#'+fragment);
      assert.equal((await target.textContent()).trim(),heading);
      await page.waitForFunction(id=>{
        const box=document.getElementById(id).getBoundingClientRect();
        return box.top>=document.querySelector('[data-header]').getBoundingClientRect().bottom
          && box.bottom<=innerHeight;
      },fragment);
    }
  });
  await check('Theme override is temporary, legacy values are ignored, and malformed hash is safe',async()=>{
    await page.setViewportSize({width:1440,height:1000});
    await page.emulateMedia({colorScheme:'light'});
    await go('/#%E0%A4%A');
    await page.evaluate(()=>localStorage.setItem('portfolio-theme','dark'));
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
    await page.locator('[data-theme-toggle]').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    assert.equal(await page.evaluate(()=>localStorage.getItem('portfolio-theme')),'dark');
    await page.locator('[data-theme-toggle]').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
    assert.equal(await page.evaluate(()=>localStorage.getItem('portfolio-theme')),'dark');
    await page.locator('[data-theme-toggle]').click();
    await go('/work/');
    assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
    assert.equal(await page.evaluate(()=>localStorage.getItem('portfolio-theme')),'dark');
    await page.evaluate(()=>localStorage.setItem('portfolio-theme','invalid'));
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
    assert.equal(await page.evaluate(()=>localStorage.getItem('portfolio-theme')),'invalid');
  });
  await check('No-JavaScript work library remains complete and readable',async()=>{
    const noJs=await browser.newContext({javaScriptEnabled:false,viewport:{width:375,height:812}});
    const fallback=await noJs.newPage();
    await fallback.goto(base+'/work/');
    assert.equal(await fallback.locator('[data-work-kind]:visible').count(),17);
    assert.ok(await fallback.getByRole('link',{name:'Open industrial planning'}).isVisible());
    assert.ok(await fallback.getByRole('link',{name:'Open planning studio'}).isVisible());
    assert.equal(await fallback.locator('[data-work-controls]').isVisible(),false);
    await fallback.goto(base+'/work/facilities-decision-support/');
    assert.equal(await fallback.locator('.decision-lab details').count(),3);
    assert.equal(await fallback.locator('[data-ledger]').isVisible(),false);
    await noJs.close();
  });
  await check('Synthetic decision examples open with keyboard and preserve evidence boundaries',async()=>{
    await page.setViewportSize({width:375,height:812});
    await go('/work/facilities-decision-support/');
    const choices=page.locator('.decision-lab details');
    assert.equal(await choices.count(),3);
    await choices.first().locator('summary').focus();
    await page.keyboard.press('Enter');
    assert.notEqual(await choices.first().getAttribute('open'),null);
    assert.match(await choices.first().innerText(),/Program-calculated energy, estimated cost/);
    await choices.nth(1).locator('summary').click();
    assert.match(await choices.nth(1).innerText(),/do not add alternatives addressing the same loss/);
    await page.locator('[data-ledger-item="schedule-a"]').check();
    await page.locator('[data-ledger-item="schedule-b"]').check();
    assert.match(await page.locator('[data-ledger-status]').innerText(),/Overlap warning/);
    await page.locator('[data-ledger-item="schedule-b"]').uncheck();
    assert.match(await page.locator('[data-ledger-status]').innerText(),/No alternative overlap/);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  });
  await check('Ladder QR/manual identity and responsive native progression remain intact',async()=>{
    for(const width of [320,375,1440]){
      await page.setViewportSize({width,height:812});await go('/demos/ladder-inspection/');
      await page.locator('[data-lq-mounted=true]').waitFor();assert.equal(await page.locator('[data-lq-answer]').count(),0);
      await page.locator('[data-lq-qr]').click();assert.match(await page.locator('#lq-stage').innerText(),/Record fictional observations/);assert.match(await page.locator('[data-lq-stage]').innerText(),/TAG-LAQ-21/);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
      await page.reload();await page.locator('[data-lq-mounted=true]').waitFor();await page.getByText('Verify tag manually',{exact:true}).click();await page.locator('#lq-tag').selectOption('TAG-LAQ-34');await page.locator('[data-lq-manual]').click();assert.match(await page.locator('#ops-live').innerText(),/matching expected tag/);assert.equal(await page.locator('[data-lq-answer]').count(),0);
      await page.locator('#lq-tag').selectOption('TAG-LAQ-21');await page.locator('[data-lq-manual]').click();assert.match(await page.locator('[data-lq-stage]').innerText(),/Manually matched tag/);
    }
  });

  await check('Connected Operations chart colors agree with its state legend',async()=>{
    for(const width of [375,1440]) {
      await page.setViewportSize({width,height:900});
      await go('/demos/connected-operations/');
      const scenarios=page.locator('[data-scenarios] button');
      for(let index=0;index<await scenarios.count();index++) {
        await scenarios.nth(index).click();
        const result=await page.evaluate(()=>{
          const canvas=document.querySelector('[data-output-chart]'), rect=canvas.getBoundingClientRect();
          const ctx=canvas.getContext('2d'), ratio=window.devicePixelRatio||1;
          const cells=[...document.querySelectorAll('[data-timeline] span')], step=(rect.width-70)/cells.length;
          const mismatches=[];let sampled=0;
          cells.forEach((cell,i)=>{
            const state=[...cell.classList].find(name=>name.startsWith('state-')).slice(6);
            const legend=getComputedStyle(document.querySelector('.legend .'+state)).backgroundColor;
            const timeline=getComputedStyle(cell).backgroundColor;
            if(legend!==timeline)mismatches.push(state+': legend and timeline differ');
            const pixel=ctx.getImageData(Math.floor((52+i*step+step/2)*ratio),Math.floor((rect.height-51)*ratio),1,1).data;
            if(pixel[3]===255){sampled++;const chart=`rgb(${pixel[0]}, ${pixel[1]}, ${pixel[2]})`;if(chart!==legend)mismatches.push(state+': chart '+chart+' vs '+legend);}
          });
          return {sampled,mismatches};
        });
        assert.ok(result.sampled>0,`No chart bars sampled at ${width}px`);
        assert.deepEqual(result.mismatches,[],`State colors at ${width}px, scenario ${index}`);
      }
    }
  });

  // Match serve.mjs: development-only tools use their own browser suite, not public preview routes.
  async function htmlFiles(dir){const entries=await readdir(dir,{withFileTypes:true});const results=await Promise.all(entries.filter(e=>!['.git','tmp','references-private','tools'].includes(e.name)).map(e=>e.isDirectory()?htmlFiles(resolve(dir,e.name)):e.name.endsWith('.html')?[resolve(dir,e.name)]:[]));return results.flat();}
  const routes=(await htmlFiles(root)).map(file=>'/'+relative(root,file).replaceAll('\\','/').replace(/index\.html$/,''));
  await check('Case-study headings fit narrow screens with a wider fallback font',async()=>{
    for(const width of [320,375]) {
      await page.setViewportSize({width,height:1000});
      for(const slug of ['digital-kanban','ladder-inspection','compliance-automation','telemetry-energy','facilities-digital-operations','facilities-decision-support','toolbox-talks']) {
        await go(`/work/${slug}/`);
        await page.evaluate(()=>{document.body.style.fontFamily='Verdana, sans-serif';});
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,`Fallback font overflow: ${slug} ${width}`);
      }
    }
  });
  await check('Every page loads at desktop/mobile widths in light and dark themes',async()=>{
    for(const theme of ['light','dark']) {
      await page.emulateMedia({colorScheme:theme});
      for(const width of [375,1440]) {
        await page.setViewportSize({width,height:1000});
        for(const route of routes) {
          await go(route);
          if(await page.locator('[data-theme-toggle]').count())assert.equal(await page.locator('html').getAttribute('data-theme'),theme,route);
          const state=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,h1:document.querySelectorAll('h1').length,main:document.querySelectorAll('main').length}));
          report.pages.push({route,width,theme,...state});
          assert.equal(state.overflow,false,`Horizontal overflow: ${route} ${width} ${theme}`);
          assert.equal(state.h1,1,route);
          assert.equal(state.main,1,route);
        }
      }
    }
  });
  await check('Home and Work fit 320px and tablet widths; visual evidence captured',async()=>{
    for(const theme of ['light','dark']) {
      await page.emulateMedia({colorScheme:theme});
      for(const width of [320,768,1440]) {
        await page.setViewportSize({width,height:1000});
        for(const route of ['/','/work/']) {
          await go(route);
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
          await screenshot(`${route==='/'?'home':'work'}-${width}-${theme}`);
          if(width===1440)await page.screenshot({path:resolve(output,`${route==='/'?'home':'work'}-viewport-${theme}.png`)});
        }
      }
    }
  });
  assert.deepEqual(report.errors,[],'Console, page, or HTTP errors');
  report.passed=true;
} catch(error) {
  report.passed=false;report.failure=error.stack;process.exitCode=1;console.error(error);
} finally {
  await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2)+'\n');
  if(browser)await browser.close();
  server.kill();
  console.log(`Evidence: ${output}`);
}
