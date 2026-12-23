import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {readdir,mkdir,writeFile} from 'node:fs/promises';
import {resolve,relative,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {selectBrowser} from './browser-engine.mjs';
const require=createRequire(import.meta.url),selection=selectBrowser(require(process.env.PLAYWRIGHT_MODULE||'playwright'));
const root=fileURLToPath(new URL('../',import.meta.url)),port=process.env.TEST_PORT||'4220',base=`http://127.0.0.1:${port}`;
const workflowsOnly=process.argv.includes('--workflows-only');
const output=join(root,'tmp','engine-compatibility',selection.name+(workflowsOnly?'-workflows':''));await mkdir(output,{recursive:true});
const report={engine:selection.name,browser:'',workflowsOnly,layoutContextIsolation:'one viewport and theme per context',layoutPageIsolation:'one fresh page per independent route',pages:[],checks:[],errors:[],passed:false};let browser,server;
async function files(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){if(['.git','.github','tmp','tools','references-private'].includes(e.name))continue;const p=join(dir,e.name);if(e.isDirectory())out.push(...await files(p));else if(e.name.endsWith('.html'))out.push(p);}return out;}
const routes=(await files(root)).map(p=>'/'+relative(root,p).replaceAll('\\','/').replace(/index\.html$/,''));
try{
  server=spawn(process.execPath,[join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:port},stdio:['ignore','pipe','pipe']});await new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',c=>no(Error('Preview exited '+c)));});
  browser=await selection.type.launch(selection.options);report.browser=browser.version();
  // Layout states are independent; bound each context to one viewport/theme batch.
  if(!workflowsOnly)for(const theme of ['light','dark']){
    for(const width of [320,375,768,1440]){
    const context=await browser.newContext({locale:'en-US',colorScheme:theme,reducedMotion:'reduce',viewport:{width,height:900}});
    for(const route of routes){const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));page.on('response',r=>{if(r.status()>=400)report.errors.push(r.url()+': '+r.status());});try{const r=await page.goto(base+route);assert.equal(r.status(),200);const measure=()=>page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,h1:document.querySelectorAll('h1').length,main:document.querySelectorAll('main').length,innerWidth,scrollWidth:document.documentElement.scrollWidth,bodyWidth:document.body.scrollWidth,clientWidth:document.documentElement.clientWidth,visualViewport:visualViewport?.width,scrollX,focus:document.activeElement?.id||document.activeElement?.tagName,ready:document.querySelector('.factory-session-notice [role=status]')?.textContent??null}));const initial=await measure();if(await page.locator('.factory-session-notice').count())await page.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});const state=await measure();if(route==='/enterprise/'){const details=await page.evaluate(()=>[...document.querySelectorAll('html,body,body *')].flatMap(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);if(s.display==='none')return [];return [{tag:el.tagName,id:el.id,class:String(el.className),x:r.x,right:r.right,width:r.width,scroll:el.scrollWidth,client:el.clientWidth,before:getComputedStyle(el,'::before').content,after:getComputedStyle(el,'::after').content}];}).filter(e=>e.right>innerWidth+1||e.x< -1||e.scroll>e.client+1||(!['none','normal'].includes(e.before))||(!['none','normal'].includes(e.after))).slice(0,50));console.log('CF02_D3M_LAYOUT '+JSON.stringify({route,width,theme,initial,state,details}));if(initial.overflow||state.overflow||width===320){await page.screenshot({path:join(output,'enterprise-'+width+'-'+theme+'.png'),fullPage:true});}}report.pages.push({route,width,theme,...state});if(state.overflow){const overflow=await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(el=>getComputedStyle(el).display!=='none'&&el.scrollWidth>el.clientWidth+1&&!el.closest('.table-wrap')).slice(0,20).map(el=>({tag:el.tagName,id:el.id,class:el.className,clientWidth:el.clientWidth,scrollWidth:el.scrollWidth,right:el.getBoundingClientRect().right,overflow:getComputedStyle(el).overflow})));console.error(JSON.stringify({route,width,theme,overflow}));}assert.equal(state.overflow,false,`${route} ${width} ${theme}`);assert.equal(state.h1,1,route);assert.equal(state.main,1,route);}finally{await page.close();}}
    await context.close();
    }
  }
  for(const width of [375,1440]){
    const context=await browser.newContext({viewport:{width,height:900},locale:'en-US',reducedMotion:'reduce'});const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
    async function check(name,fn){await fn();report.checks.push({width,name});console.log('PASS '+selection.name+' '+width+' '+name);}
    await check('Card surface and independent case study',async()=>{await page.goto(base+'/');await page.goto(base+'/#selected-demos');const heading=page.locator('#showcase-projects h3 a').first();await heading.scrollIntoViewIfNeeded();const box=await heading.boundingBox();assert.ok(box);await page.mouse.click(box.x+box.width/2,box.y+box.height/2);await page.waitForURL('**/demos/plant-operations-hub/');await page.goto(base+'/');await page.getByText('Explore selected professional work',{exact:true}).click();await page.locator('#selected-work a[href="work/facilities-digital-operations/"]').click();await page.waitForURL('**/work/facilities-digital-operations/');});
    await check('Homepage filter and native demo return',async()=>{
      await page.goto(base+'/#selected-demos');
      const button=page.getByRole('button',{name:'Reliability',exact:true});
      await button.focus();
      await page.keyboard.press('Enter');
      assert.equal(await button.getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('[data-showcase-kind]:visible').count(),3);
      assert.equal(await page.locator('[data-showcase-kind]:visible').first().evaluate(element=>getComputedStyle(element).transitionDuration),'0s');
      const track=page.locator('#showcase-projects');
      const scrollable=await track.evaluate(el=>el.scrollWidth>el.clientWidth+1);
      await track.focus();
      await page.keyboard.press('End');
      await page.waitForFunction(()=>document.querySelector('[data-direction="1"]').getAttribute('aria-disabled')==='true');
      assert.equal(await page.locator('[data-showcase-count]').textContent(),scrollable?'3 of 3 systems':'1\u20133 of 3 systems');
      await page.locator('#selected-demos a[href="demos/cmms-lifecycle/"]').first().click();
      await page.waitForURL('**/demos/cmms-lifecycle/');
      await page.goBack();
      await page.waitForURL('**/#selected-demos');
      assert.equal(await button.getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('[data-showcase-kind]:visible').count(),3);
      await page.waitForFunction(()=>document.querySelector('[data-direction="1"]').getAttribute('aria-disabled')==='true');
      const previous=page.getByRole('button',{name:'Previous systems'});
      if(scrollable){
        await previous.click();
        await page.waitForFunction(()=>document.querySelector('[data-direction="1"]').getAttribute('aria-disabled')==='false');
      }else{
        assert.equal(await previous.getAttribute('aria-disabled'),'true');
        assert.equal(await page.locator('[data-showcase-count]').textContent(),'1\u20133 of 3 systems');
      }
    });
    await check('Homepage machine fallback without JavaScript',async()=>{
      const plain=await browser.newPage({javaScriptEnabled:false,viewport:{width,height:900}});
      try{
        const imageResponse=plain.waitForResponse(response=>response.url().endsWith('/assets/showcase/machine.webp'));
        await plain.goto(base+'/#connected-bi');
        const preview=plain.locator('#connected-bi img');
        await preview.evaluate(image=>image.scrollIntoView({block:"center"}));
        const response=await imageResponse;
        assert.equal(response.status(),200);
        assert.equal(await response.finished(),null);
        assert.equal(await preview.evaluate(image=>image.naturalWidth),1024);
      }finally{await plain.close();}
    });
    await check('Work filters and empty-state recovery',async()=>{await page.goto(base+'/work/');await page.getByRole('button',{name:'Analytics',exact:true}).click();assert.equal(await page.locator('[data-work-kind]:visible').count(),2);await page.getByRole('searchbox').fill('unmatched-engine-test');assert.equal(await page.locator('[data-work-kind]:visible').count(),0);await page.getByRole('button',{name:'Reset filters',exact:true}).click();assert.equal(await page.locator('[data-work-kind]:visible').count(),17);});
    await check('Inspection draft, cancellation, and saved exception',async()=>{await page.goto(base+'/demos/ladder-inspection/');await page.locator('[data-lq-mounted=true]').waitFor();await page.locator('[data-lq-qr]').click();for(const [field,value] of Object.entries({frame:'defect',standing:'clear',contact:'clear',marking:'clear',connection:'clear',hold:'no'}))await page.locator('[data-lq-answer="'+field+'"][value="'+value+'"]').check();await page.locator('[data-lq-evidence]').check();await page.locator('[data-lq-ack]').check();await page.locator('[data-lq-prepare=inspect]').click();await page.locator('[data-lq-cancel]').click();assert.equal(await page.locator('[aria-label="Confirmed occurrence"]').count(),0);await page.locator('[data-lq-prepare=inspect]').click();await page.locator('[data-lq-confirm]').click();assert.match(await page.locator('[aria-label="Confirmed occurrence"]').innerText(),/Held/);await page.locator('#register').click();const record=JSON.parse(await page.locator('[data-lq-json]').textContent());assert.equal(record.occurrences.length,1);assert.ok(record.occurrences[0].noticeId);});
    await check('Maintenance exception and locked disposition',async()=>{await page.goto(base+'/demos/cmms-lifecycle/');for(const selector of ['[data-case="exception"][data-action="generate"]','[data-action="load"]','[data-action="sign"]','[data-action="submit"]','[data-disposition="Corrective work requested"]']){await page.locator(selector).click();await page.locator('[data-confirm]').click();}assert.equal(await page.locator('[data-packet-status]').innerText(),'Corrective work requested');assert.match(await page.locator('main').innerText(),/packet is locked/);assert.equal(await page.locator('[data-step-actions] button').count(),0);});
    await check('Kanban request and partial refill handoff',async()=>{await page.goto(base+'/demos/digital-kanban/');await page.locator('[data-kb-mounted=true]').waitFor();await page.locator('#kb-point').selectOption('KB-FX-43');await page.locator('[data-kb-scan]').click();await page.locator('[data-kb-prepare=request]').click();await page.locator('[data-kb-confirm]').click();await page.locator('#restocker').click();await page.locator('[data-kb-request=KB-R-0003]').click();await page.locator('[data-kb-prepare=refill]').click();await page.locator('[data-kb-confirm]').click();assert.match(await page.locator('#ops-live').innerText(),/Partial transfer recorded/);await page.locator('#inventory').click();const data=JSON.parse(await page.locator('[data-kb-json]').textContent());assert.equal(data.requests[2].fulfilled,3);assert.equal(data.inventory.open,3);assert.equal(data.inventory.partial,1);assert.ok(data.inventory.rows.every(r=>r.reconciled));});
     await check('Draft-preserving cancel, scoped restart, and independent service receipt',async()=>{
       await page.goto(base+'/demos/service-intake/');
       await page.locator('[data-annex-mounted=true]').waitFor();
       const observed=page.locator('[data-annex-field=observed]'),owner=page.locator('[data-annex-field=route]');
       const before=await page.evaluate(()=>JSON.stringify([Object.entries(localStorage),Object.entries(sessionStorage)]));
       await observed.check();await owner.selectOption('receiving-lead');
       await page.locator('[data-annex-restart]').click();await page.locator('[data-annex-cancel]').click();
       assert.equal(await observed.isChecked(),true);assert.equal(await owner.inputValue(),'receiving-lead');
       await page.locator('[data-annex-restart]').click();await page.locator('[data-annex-confirm]').click();
       assert.equal(await observed.isChecked(),false);assert.equal(await owner.inputValue(),'');
       await observed.check();await owner.selectOption('receiving-lead');
       await page.locator('[data-annex-prepare]').click();assert.equal(await page.locator('#annex-case-title').innerText(),'Not submitted');
       await page.locator('[data-annex-confirm]').click();
       assert.equal(await page.locator('#annex-case-title').innerText(),'Request recorded');
       assert.match(await page.locator('.annex-decision').innerText(),/REQ-SR-FX-01/);
       assert.equal(await page.locator('[data-annex-confirm]').count(),0);
       assert.equal(await page.evaluate(()=>JSON.stringify([Object.entries(localStorage),Object.entries(sessionStorage)])),before);
     });
    await check('Environmental evidence gate, independent acceptance and snapshot refresh',async()=>{await page.goto(base+'/demos/ehs-control/');await page.locator('[data-ec-case]').first().click();await page.locator('[data-ec-prepare]').click();assert.match(await page.locator('#ops-live').innerText(),/Select an eligible/);await page.locator('[value="return-marker-confirmed"]').check();await page.locator('[data-ec-prepare]').click();await page.locator('[data-ec-confirm]').click();assert.equal(await page.locator('#ec-heading').innerText(),'Independent review required');await page.locator('[value="accept-evidence"]').check();await page.locator('[data-ec-prepare]').click();await page.locator('[data-ec-confirm]').click();await page.locator('#report').click();assert.match(await page.locator('[data-ec-freshness]').innerText(),/Stale/);await page.locator('[data-ec-refresh]').click();assert.match(await page.locator('[data-ec-freshness]').innerText(),/Current/);assert.match(await page.locator('#ops-live').innerText(),/refreshed/i);assert.equal(await page.locator('.ops-kpi').nth(1).locator('strong').innerText(),'2');});
    await check('Analytical view and strategic model updates',async()=>{await page.goto(base+'/demos/electrical-analytics/');await page.locator('[data-ea-mounted=true]').waitFor();await page.locator('#decision').click();await page.locator('#energy-reduction').selectOption('20');assert.notEqual(await page.locator('[data-ea-kpi=avoided] strong').innerText(),'0 kWh');assert.match(await page.locator('main').innerText(),/Full electricity bill\s+Unavailable/);await page.goto(base+'/demos/smart-factory-roadmap/');await page.getByRole('combobox',{name:'Plant profile',exact:true}).selectOption({label:'Lakeside Legacy Plant'});await page.getByRole('radio',{name:'Sustainability',exact:true}).check();assert.match(await page.locator('main').innerText(),/2\.2 \/ 5/);});
    if(width===375)await check('Mobile menu keyboard dismissal',async()=>{await page.goto(base+'/');await page.getByRole('button',{name:'Open navigation menu',exact:true}).click();await page.getByRole('link',{name:'Work',exact:true}).first().press('Escape');assert.equal(await page.locator('[data-nav-toggle]').getAttribute('aria-expanded'),'false');});
    await context.close();
  }
  assert.deepEqual(report.errors,[]);report.passed=true;
}catch(e){report.failure=e.stack;process.exitCode=1;console.error(e.stack);}
finally{await writeFile(join(output,'report.json'),JSON.stringify(report,null,2)+'\n');if(browser)await browser.close();if(server)server.kill();console.log(`${report.passed?'PASS':'FAIL'} ${selection.name}: ${report.pages.length} route/viewport/theme checks and ${report.checks.length} workflow checks. Evidence: ${output}`);}
