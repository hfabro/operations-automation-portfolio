// Smoke checks for the staged artifact. Set CHROMIUM_PATH to an installed executable.
const assert=require('node:assert/strict');
const { spawn }=require('node:child_process');
const { once }=require('node:events');
const { readFileSync }=require('node:fs');
const { resolve,join }=require('node:path');
const { chromium }=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const [out, mode, ...extra]=process.argv.slice(2);
const firstVisit = mode === '--first-visit-staging';
const pilotStaging = mode === '--pilot-staging' || firstVisit;
assert.ok(out && (mode === undefined || pilotStaging) && !extra.length,
 'usage: node tools/pages-publication/browser.cjs OUTPUT_DIR [--pilot-staging|--first-visit-staging]');
const manifest=JSON.parse(readFileSync(resolve(out,'manifest.json'),'utf8'));
const hall='business-intelligence/aster-hall-service.html';

(async()=>{
 const server=spawn(process.execPath,[join(__dirname,'serve.mjs'),out],{stdio:['ignore','pipe','inherit']});
 let browser;
 try {
  const [line]=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('preview failed: '+code);})]);
  const base=line.toString().trim();
  browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  const coverage=[], expectedNoScriptPreloads=[];
  async function scenario(options, check) {
   const ctx=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce',...options});
   const issues=[];
   try {
    const page=await ctx.newPage();
    page.on('pageerror',e=>issues.push(e.message));
    page.on('response',r=>{if(r.status()>=400)issues.push(r.status()+' '+r.url());});
    page.on('requestfailed',r=>{
     const error=r.failure()?.errorText, url=new URL(r.url());
     // Chromium may report the static hall modulepreload as blocked when JS is off.
     if(options.javaScriptEnabled===false && error==='csp' && url.pathname.endsWith('/business-intelligence/aster-hall-controller.js'))
      expectedNoScriptPreloads.push(url.pathname);
     else if(error!=='net::ERR_ABORTED')issues.push(error+' '+r.url());
    });
    page.setDefaultTimeout(10000);
    await check(page);
    assert.deepEqual(issues,[],'stage errors');
   }finally{await ctx.close();}
  }
  const files=manifest.files.filter(f=>f.path.endsWith('.html'));
  let i=0;
  await Promise.all(Array.from({length:4},async()=>{
   while(i<files.length) {
    const path=files[i++].path;
    await scenario({},async page=>{
     const res=await page.goto(base+path.replace(/(^|\/)index\.html$/,'$1'));
     assert.equal(res.status(),200,path);
     assert.ok(await page.locator('main h1').first().innerText(),path);
     if(await page.locator('script[src*="factory-bootstrap"]').count())
      await page.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
     coverage.push(path);
    });
   }
  }));
  assert.equal(coverage.length,firstVisit ? 62 : pilotStaging ? 59 : 58);
  if (pilotStaging) {
   const pilotLink = firstVisit ? 'Try the production demo' : 'Try production planning at Aster Works';
   await scenario({viewport:{width:390,height:844}},async page=>{
    await page.goto(base+'enterprise/');
    await page.waitForFunction(()=>history.state?.factoryRoute==='overview');
    const link=page.getByRole('link',{name:pilotLink,exact:true});
    assert.equal(await link.count(),1);
    await link.focus();
    await page.keyboard.press('Enter');
    await page.waitForURL(base+'enterprise/production-pilot/');
    await page.locator('#pilot').waitFor();
    assert.equal(await page.evaluate(()=>history.state?.factoryRoute),undefined);
    await page.getByRole('link',{name:'Back to Aster Works',exact:true}).click();
    await page.waitForURL(base+'enterprise/');
   });
   await scenario({javaScriptEnabled:false},async page=>{
    await page.goto(base+'enterprise/');
    await page.getByRole('link',{name:pilotLink,exact:true}).click();
    await page.getByRole('heading',{name:'Can this order finish in one shift?',exact:true}).waitFor();
    assert.match(await page.locator('noscript').innerText(),/minute 135.*minute 315/);
    assert.equal(await page.locator('#pilot').isVisible(),false);
    await page.getByRole('link',{name:'Back to Aster Works',exact:true}).click();
    await page.waitForURL(base+'enterprise/');
   });
  }
  const decide=async(page,act)=>{
   await page.locator('[data-action="'+act+'"]').click();
   await page.getByRole('button',{name:'Confirm decision',exact:true}).click();
  };
  const storage=page=>page.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]);
  await scenario({viewport:{width:390,height:844}},async page=>{
   await page.goto(base+hall);
   await decide(page,'monitor');
   await page.getByRole('heading',{name:'Monitoring selected',exact:true}).waitFor();
   assert.deepEqual(await storage(page),[[],[]]);
   await page.reload();
   await page.getByRole('button',{name:'Continue monitoring',exact:true}).waitFor();
   assert.deepEqual(await storage(page),[[],[]]);
  });
  await scenario({},async page=>{
   await page.goto(base+'enterprise/');
   await page.waitForFunction(()=>history.state?.factoryRoute==='overview' && document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
   await page.evaluate(()=>{window.artifactTestSameDocument=true});
   if(!(await page.locator('#site-evidence').evaluate(el=>el.open)))await page.locator('#site-evidence > summary').click();
 await page.locator('#site-evidence').getByRole('link',{name:'Review the CA-01 service journey',exact:true}).click();
   await page.waitForFunction(()=>history.state?.factoryRoute==='hall');
   assert.equal(await page.evaluate(()=>window.artifactTestSameDocument),true);
   for(const action of ['release','stage','approve','receive-first','invoice','receive-second','post','authorize','pay','perform','verify'])await decide(page,action);
   await page.getByRole('heading',{name:'Service review complete',exact:true}).waitFor();
   const record=page.locator('#hall-case-record > summary');
   await record.click();
   assert.match(await page.locator('#hall-debrief-evidence').innerText(),/Payment is not service verification/);
   assert.deepEqual(await storage(page),[[],[]]);
  });
  await scenario({javaScriptEnabled:false},async page=>{
   await page.goto(base+'resume/');
   assert.equal(await page.locator('#resume-name').innerText(),'DAVID H FABRO');
   await page.getByRole('link',{name:'Home',exact:true}).first().click();
   await page.getByRole('link',{name:/try the service decision/i}).first().click();
   await page.getByRole('heading',{name:'CA-01 compressor service',exact:true}).waitFor();
   assert.equal(await page.locator('[data-action]').count(),0);
  });
  console.log(JSON.stringify({revision:manifest.revision,payloadSha256:manifest.payloadSha256,engine:browser.version(),
   directRoutes:coverage.sort(),mobileMonitorReload:'pass',mountedEndToEnd:'pass',resumeHomeHallNoScript:'pass',...(pilotStaging ? {pilotEntry:'pass',pilotEntryNoScript:'pass'} : {}),expectedNoScriptPreloads},null,2));
 }finally{await browser?.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
