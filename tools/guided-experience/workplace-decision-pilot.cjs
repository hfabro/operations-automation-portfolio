'use strict';
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {randomInt} = require('node:crypto');
const {mkdir,readFile,writeFile} = require('node:fs/promises');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = process.env.WORKPLACE_REVIEW_ROOT || path.resolve(__dirname,'../..');
const engine = process.env.BROWSER_ENGINE || 'chromium';
const port = randomInt(12000,19000);
const mount = '/operations-automation-portfolio';
const url = 'http://127.0.0.1:'+port+mount+'/work/workplace-planning/studio.html#workspace';
const output = process.env.WORKPLACE_CAPTURE_DIR;
const axe = process.env.AXE_CORE_PATH;
const receipt = [];
const add = (name,result) => receipt.push({name,result});
async function main() {
  const {fixture} = await import(pathToFileURL(path.join(root,'work/workplace-planning/fixture.js')));
  const {evaluate,money} = await import(pathToFileURL(path.join(root,'work/workplace-planning/model.js')));
  const defaultAnalysis = evaluate(fixture,fixture.scenario);
  const server = spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
  try {
    await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('Preview exited '+code)})]);
    const browser = await pw[engine].launch(engine==='chromium' ? {channel:process.env.BROWSER_CHANNEL||'msedge'} : {});
    try {
      if(output) await mkdir(output,{recursive:true});
      for(const width of [1440,390]) {
        const page = await browser.newPage({viewport:{width,height:width===390?844:960},colorScheme:'light'});
        const errors=[]; page.on('pageerror',e=>errors.push(e.message));
        try {
          await page.goto(url,{timeout:90000,waitUntil:'domcontentloaded'});
          await page.locator('#studio-app').waitFor();
          const selected=defaultAnalysis.options.find(o=>o.id==='existing');
          assert.equal(await page.locator('#decision-desks').innerText(),selected.total+' / '+defaultAnalysis.demand.total);
          assert.equal(await page.locator('#decision-gates').innerText(),selected.gates.filter(g=>g.status==='FAIL').length+' blocked / '+selected.gates.filter(g=>g.status==='UNKNOWN').length+' open');
          assert.match(await page.locator('#decision-next').innerText(),new RegExp(defaultAnalysis.next.label));
          await page.locator('#decision-inspect').click();
          assert.equal(await page.locator('#layout').inputValue(),defaultAnalysis.next.id);
          assert.equal(await page.locator('#layout').evaluate(el=>el===document.activeElement),true);
          assert.equal(await page.locator('#decision-inspect').isVisible(),false);
          assert.equal(await page.locator('#decision-cost').innerText(),money(defaultAnalysis.next.financial.pv)+' five-year present cost');
          await page.locator('#spatial-stage').scrollIntoViewIfNeeded();
          const canvas = page.locator('#spatial-canvas canvas');
          const native = await canvas.waitFor({state:'visible',timeout:15000}).then(()=>true,()=>false);
          if(native) {
            await page.locator('[data-camera="angled"]').click();
            if(output) { await page.locator('#spatial-canvas').evaluate(el=>el.scrollIntoView({block:'center'})); await page.locator('#spatial-canvas').screenshot({path:path.join(output,engine+'-'+width+'-native.png'),animations:'disabled'}); await page.screenshot({path:path.join(output,engine+'-'+width+'-workspace.png'),animations:'disabled'}); }
          }
          await page.locator('#view-plan').click();
          await page.locator('#plan-view').waitFor({state:'visible'});
          if(output) { await page.locator('#floor-plan').evaluate(el=>el.scrollIntoView({block:'center'})); await page.locator('#floor-plan').screenshot({path:path.join(output,engine+'-'+width+'-plan.png'),animations:'disabled'}); }
          const high = evaluate(fixture,{...fixture.scenario,growth:30});
          await page.locator('#growth').fill('30');
          assert.equal(high.next,null);
          assert.match(await page.locator('#decision-next').innerText(),/No built-in option/);
          assert.equal(await page.locator('#decision-inspect').isVisible(),false);
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
          if(axe) {
            await page.evaluate(await readFile(axe,'utf8'));
            const issues=await page.evaluate(async()=> (await window.axe.run('.layout-decision',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));
            assert.deepEqual(issues,[]);
          }
          assert.deepEqual(errors,[]);
          add(width+'px',{native3D:native,plan:true,capacity:true,gates:true,focus:true,demand:true,overflow:false,axe:axe?'focused pass':'unavailable'});
        } finally { await page.close(); }
      }
      const fallback=await browser.newPage({viewport:{width:390,height:844}});
      await fallback.addInitScript(()=>{const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){if(type==='webgl'||type==='webgl2')return null;return old.call(this,type,...args)}});
      try {
        await fallback.goto(url,{timeout:90000,waitUntil:'domcontentloaded'});
        await fallback.locator('#studio-app').waitFor();
        await fallback.locator('#view-3d').click();
        await fallback.locator('#view-plan[aria-pressed=true]').waitFor();
        await fallback.locator('#decision-inspect').click();
        assert.equal(await fallback.locator('#layout').inputValue(),defaultAnalysis.next.id);
        assert.equal(await fallback.locator('#plan-view').isVisible(),true);
        add('no-WebGL',{plan:true,decision:true});
      }finally{await fallback.close()}
    }finally{await browser.close()}
  }finally{server.kill()}
}
main().then(async()=>{if(output)await writeFile(path.join(output,engine+'-receipt.json'),JSON.stringify(receipt,null,2)); console.log(JSON.stringify(receipt));}).catch(e=>{console.error(e);process.exitCode=1;});