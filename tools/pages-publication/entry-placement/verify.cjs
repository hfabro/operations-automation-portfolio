const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {readFileSync} = require('node:fs');
const {once} = require('node:events');
const {randomInt} = require('node:crypto');
const {resolve} = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root=resolve(__dirname,'../../..');
const port=randomInt(8700,9000), mount='/operations-automation-portfolio';
const base='http://127.0.0.1:'+port+mount+'/';
const production='Try the production demo', work='See the method in Selected Work';
const heroLinks=['Try the service decision',production,'Explore the 3D facility','View résumé'];
const targets=['business-intelligence/aster-hall-service.html','enterprise/production-pilot/','work/industrial-facility/#workbench','resume/'];
const rows=[];
async function bounds(link, height) {
  const b=await link.boundingBox();
  assert.ok(b && b.y>=0 && b.y+b.height<=height && b.height>=44 && b.width>=44,JSON.stringify(b));
  assert.ok(await link.evaluate(el=>{
    const r=el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  }),'link center is reachable without scrolling');
  return b;
}
async function tabs(page,label) {
  const seen=[];
  for (let i=0;i<30;i++) {
    await page.keyboard.press('Tab');
    const active=await page.evaluate(()=>document.activeElement.textContent.trim());
    if(heroLinks.includes(active)) seen.push(active);
    if(active===label) return seen;
  }
  assert.fail('Tab did not reach '+label);
}
(async()=>{
  const server=spawn(process.execPath,['tools/serve.mjs'],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
  let browser;
  try {
    await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('preview exited')})]);
    browser=await chromium.launch();
    for(const width of [320,390,1440]) for(const js of [true,false]){
      const height=844, hasTouch=width<500;
      const ctx=await browser.newContext({viewport:{width,height},javaScriptEnabled:js,hasTouch,reducedMotion:'reduce'});
      try {
        const p=await ctx.newPage(), link=name=>p.getByRole('link',{name,exact:true});
        const go=async path=>{await p.goto(base+path,{waitUntil:'load'});await p.evaluate(()=>document.fonts.ready);};
        await go('');
        for(const [i,label] of heroLinks.entries()) assert.equal(await p.locator('.home-actions').getByRole('link',{name:label,exact:true}).getAttribute('href'),targets[i]);
        assert.equal(await link('Read the Aster Works overview').getAttribute('href'),'enterprise/');
        const home=await bounds(link(production),height);
        assert.deepEqual(await tabs(p,production),heroLinks.slice(0,2));
        for(const label of heroLinks.slice(2)){
          await p.keyboard.press('Tab');
          assert.equal(await p.evaluate(()=>document.activeElement.textContent.trim()),label);
        }
        for(let i=0;i<2;i++) await p.keyboard.press('Shift+Tab');
        assert.equal(await p.evaluate(()=>document.activeElement.textContent.trim()),production);
        await p.keyboard.press('Enter');
        await p.waitForURL(base+targets[1]);
        if(hasTouch){
          await go('');
          const b=await bounds(link(production),height);
          await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
          await p.waitForURL(base+targets[1]);
        }
        await go('approach/');
        assert.equal(await link(work).getAttribute('href'),'../work/');
        assert.equal(await p.locator('.hub-hero').getByRole('link',{name:work,exact:true}).count(),1);
        assert.equal(await link('Apply the method to the work').getAttribute('href'),'../work/');
        assert.equal(await link('View Smart Factory strategy').getAttribute('href'),'../smart-factory/');
        const approach=await bounds(link(work),height);
        await tabs(p,work);
        await p.keyboard.press('Enter');
        await p.waitForURL(base+'work/');
        if(hasTouch){
          await go('approach/');
          const b=await bounds(link(work),height);
          await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
          await p.waitForURL(base+'work/');
        }
        rows.push({width,height,javaScript:js,home,approach,touch:hasTouch});
      } finally {await ctx.close();}
    }
    const approachContrast=[];
    if(process.env.AXE_CORE_PATH) {
      for(const width of [320,390,720,768,1440]) for(const theme of ['light','dark']){
        const page=await browser.newPage({viewport:{width,height:844},colorScheme:theme});
        try {
          await page.goto(base+'approach/',{waitUntil:'load'});
          await page.evaluate(readFileSync(process.env.AXE_CORE_PATH,'utf8'));
          const results=await page.evaluate(async()=>{
            const selector='.hub-hero .section-actions a';
            const {violations,incomplete,passes}=await axe.run(selector,{runOnly:['color-contrast']});
            return {violations:violations.length,incomplete:incomplete.length,passes:passes.length};
          });
          assert.deepEqual(results,{violations:0,incomplete:0,passes:1});
          approachContrast.push({width,theme,pass:true});
        } finally {await page.close();}
      }
    }
    console.log(JSON.stringify({chromium:browser.version(),rows,approachContrast},null,2));
  } finally {if(browser) await browser.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
