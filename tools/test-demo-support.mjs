import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {readdirSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url)),port=process.env.TEST_PORT||'4210';
const base=process.env.SITE_URL||`http://127.0.0.1:${port}`;
let server,browser;
try {
  if(!process.env.SITE_URL){server=spawn(process.execPath,[join(root,'tools/serve.mjs')],{cwd:root,env:{...process.env,PORT:port},stdio:['ignore','pipe','pipe']});await new Promise((yes,no)=>{server.stdout.once('data',yes);server.once('error',no);server.once('exit',c=>no(Error('Preview exited '+c)));});}
  browser=await chromium.launch({headless:true,...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{})});
  const slugs=readdirSync(join(root,'demos')).filter(s=>existsSync(join(root,'demos',s,'index.html')));
  for(const width of [375,1440]){
    const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    for(const slug of slugs){
      await page.goto(`${base}/demos/${slug}/`);
      const tools=page.locator('.demo-support');await tools.waitFor();
      assert.equal(await tools.count(),1);
      await tools.locator('summary').focus();await page.keyboard.press('Enter');
      assert.equal(await tools.locator('details').getAttribute('open'),'');
      assert.match(await tools.locator('p').first().innerText(),/\S.{30}/);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,slug);
      const before=await page.locator('main').innerText();
      if(slug==='plant-operations-hub'){assert.equal(await tools.locator('button').count(),0);assert.equal(await page.locator('main').innerText(),before);}
      else if(['service-intake','facility-leaks'].includes(slug)){await page.locator('[data-annex-mounted=true]').waitFor();const state=await page.locator('#annex-case-title').innerText();await page.locator('[data-annex-restart]').click();await page.locator('[data-annex-cancel]').click();assert.equal(await page.locator('#annex-case-title').innerText(),state);}
      else if(slug==='ehs-control'){await page.locator('[data-ec-mounted=true]').waitFor();assert.equal(await tools.locator('button').count(),0);await page.locator('[data-ec-case]').first().click();const state=await page.locator('#ec-heading').innerText();await page.locator('[data-ec-restart]').click();await page.locator('[data-ec-cancel]').click();assert.equal(await page.locator('#ec-heading').innerText(),state);}
      else if(slug==='toolbox-talks'){await page.locator('[data-la-mounted=true]').waitFor();assert.equal(await tools.locator('button').count(),0);await page.locator('[data-la-view=materials]').click();await page.locator('[data-la-open]').click();await page.locator('[data-la-answer="0"][value="1"]').check();await page.locator('[data-la-restart]').click();await page.locator('[data-la-cancel]').click();assert.equal(await page.locator('[data-la-answer="0"][value="1"]').isChecked(),true);}
      else if(slug==='ladder-inspection'){await page.locator('[data-lq-mounted=true]').waitFor();assert.equal(await tools.locator('button').count(),0);await page.locator('[data-lq-qr]').click();await page.locator('[data-lq-answer="frame"][value="defect"]').check();await page.locator('[data-lq-reset]').click();await page.locator('[data-lq-cancel]').click();assert.equal(await page.locator('[data-lq-answer="frame"][value="defect"]').isChecked(),true);}
      else if(slug==='digital-kanban'){await page.locator('[data-kb-mounted=true]').waitFor();assert.equal(await tools.locator('button').count(),0);await page.locator('[data-kb-scan]').click();await page.locator('[data-kb-item=KB-S17A]').click();await page.locator('[data-kb-reset]').click();await page.locator('[data-kb-cancel]').click();assert.equal(await page.locator('[data-kb-item=KB-S17A]').getAttribute('aria-pressed'),'true');}
      else if(slug==='electrical-analytics'){await page.locator('[data-ea-mounted=true]').waitFor();assert.equal(await tools.locator('button').count(),0);await page.locator('#energy-meter').selectOption('EA-FX-11');await page.locator('[data-ea-reset]').click();assert.equal(await page.locator('#energy-meter').inputValue(),'combined');assert.match(await page.locator('[data-ea-coverage]').innerText(),/1341 \/ 1344/);}
      else if(['contractor-intake','condition-to-action'].includes(slug)){assert.equal(await tools.locator('button').count(),0);assert.equal(await page.locator('main').innerText(),before);}
      else if(slug==='forklift-fleet'){await page.locator('[data-fa-mounted=true]').waitFor();assert.equal(await tools.locator('button').count(),0);await page.locator('#fleet-truck').selectOption('FA-V17');await page.locator('[data-fa-reset]').click();assert.equal(await page.locator('#fleet-truck').inputValue(),'All');assert.match(await page.locator('[data-fa-scope]').innerText(),/Applied selection: All/);}
      else{page.once('dialog',d=>d.dismiss());await tools.getByRole('button',{name:'Restart demo',exact:true}).click();assert.equal(await page.locator('main').innerText(),before,slug+' cancel changed session');}
    }
    // Verify real entry and workflow state, not just whether reload was called.
    await page.goto(base+'/demos/service-intake/');
    await page.locator('[data-annex-field=observed]').check();await page.locator('[data-annex-field=route]').selectOption('receiving-lead');
    await page.locator('[data-annex-restart]').click();await page.locator('[data-annex-cancel]').click();assert.equal(await page.locator('[data-annex-field=observed]').isChecked(),true);
    await page.locator('[data-annex-restart]').click();await page.locator('[data-annex-confirm]').click();assert.equal(await page.locator('[data-annex-field=observed]').isChecked(),false);
    await page.goto(base+'/demos/ladder-inspection/');await page.locator('[data-lq-mounted=true]').waitFor();await page.locator('[data-lq-prepare=missing]').click();await page.locator('[data-lq-confirm]').click();
    await page.locator('[data-lq-qr]').click();await page.locator('[data-lq-reset]').click();await page.locator('[data-lq-confirm]').click();assert.equal(await page.locator('#lq-stage').innerText(),'Resolve expected asset');assert.match(await page.locator('[aria-label="Confirmed occurrence"]').innerText(),/Not found/);
    assert.deepEqual(errors,[]);await page.close();
  }
  console.log('PASS: task-specific help and cancel preserve all maintained demos; confirmed restart clears service drafts and inspection state at 375/1440px');
}finally{if(browser)await browser.close();if(server)server.kill();}
