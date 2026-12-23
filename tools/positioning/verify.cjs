const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {randomInt,createHash}=require('node:crypto');
const {join}=require('node:path');
const {readFile}=require('node:fs/promises');
const {once}=require('node:events');
const playwright=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
async function verifyOpening(page,width,height){
  const hero=page.locator('.opening .portfolio-film-feature');
  const film=hero.locator('video[data-source][preload="none"]');
  const box=await hero.boundingBox();
  assert.equal(await film.count(),1,'one main portfolio film deferred until visible');
  assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,'main portfolio film visible at entry');
  const tutorial=page.getByRole('region',{name:'How to play Aster Works',exact:true});
  const play=tutorial.getByRole('link',{name:'Play Aster Works Living Plant',exact:true});
  assert.equal(await page.getByRole('link',{name:'Play Aster Works Living Plant',exact:true}).count(),1);
  assert.equal(await play.getAttribute('href'),'enterprise/living-plant/');
  const button=await play.boundingBox(), preview=await tutorial.locator('.living-teaser').boundingBox();
  assert.ok(button&&preview&&button.height>=44&&preview.width>=200,'tutorial and play are both visible and usable');
  assert.ok(button.x>=0&&button.x+button.width<=width+1&&preview.x>=0&&preview.x+preview.width<=width+1);
  const gapY=Math.max(preview.y-button.y-button.height,button.y-preview.y-preview.height,0);
  assert.ok(gapY<=24,JSON.stringify({width,button,preview,gapY}));
  assert.equal(await page.locator('.living-teaser').count(),1);
  assert.equal(await page.locator('.secondary a[href="resume/"]').count(),1);
}
// Open the enclosing native disclosures through visible summary controls, outermost first.
async function revealLink(link,restoredPage){
  const closed=link.locator('xpath=ancestor::details[not(@open)]');
  for(let remaining=await closed.count();remaining>0;remaining=await closed.count()){
    const outer=link.locator('xpath=ancestor::details[not(@open)][last()]/summary');
    if(restoredPage)await clickRestoredControl(restoredPage,outer);else await outer.click();
    assert.ok(await closed.count()<remaining,'summary click must reveal its disclosure');
  }
  assert.ok(await link.isVisible(),'destination must be visible after opening its disclosures');
}
async function openModelGallery(page){const link=page.locator('#industrial-illustration');await revealLink(link);await link.scrollIntoViewIfNeeded();}
const mount='/operations-automation-portfolio';
const port=randomInt(7300,7600);
const base='http://127.0.0.1:'+port+mount+'/';

const review='business-intelligence/management-overview.html?review=1#management-review-guide';
const resumeTextHash='89568aeef8f5e0821dd075f329c588648637ca51474017c394e06433903b41b1';
const links={
  'Evaluate a Smart Factory pilot':'smart-factory/',
  'Compare repair and replacement':'work/repair-or-replace/#workbench',
  'Keep unsafe equipment out of service':'demos/ladder-inspection/'
};
const snapshots=page=>page.evaluate(()=>({local:{...localStorage},session:{...sessionStorage}}));

async function screen(page) {
  if(!process.env.AXE_CORE_PATH)return;
  await page.evaluate(await readFile(process.env.AXE_CORE_PATH,'utf8'));
  const violations=await page.evaluate(async()=>(await axe.run(document,{
    runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}
  })).violations.map(({id,nodes})=>[id,nodes.map(node=>node.target)]));
  assert.deepEqual(violations,[]);
}
const fits=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
const top=loc=>loc.evaluate(node=>node.getBoundingClientRect().top);
// The unchanged career statement now occupies the designated hero proof rail.
// Keep the professional-positioning contract tied to that visible element,
// rather than searching all page text (which could match hidden or unrelated copy).
async function verifyCareerProof(page,width) {
  const proof=page.locator('.proof-line p');
  assert.equal(await page.locator('.proof-line p').count(),1,'one hero career statement');
  assert.equal(await proof.count(),1,'career statement must be in the hero proof rail');
  assert.equal(await proof.innerText(),'20 years in manufacturing and operations, including 15 years in direct production operations.');
  assert.deepEqual(await proof.locator('strong').allTextContents(),['20 years','15 years']);
  assert.ok(await proof.isVisible(),'career proof must be visible');
  const geometry=await proof.evaluate(el=>{
    const rect=el.getBoundingClientRect(),hero=el.closest('.proof-line').getBoundingClientRect();
    return {left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom,width:rect.width,height:rect.height,heroTop:hero.top,heroBottom:hero.bottom,viewport:innerHeight,opacity:getComputedStyle(el).opacity};
  });
  assert.ok(geometry.width>0&&geometry.height>0&&Number(geometry.opacity)>0&&geometry.left>=-1&&geometry.right<=width+1&&geometry.top>=geometry.heroTop-1&&geometry.bottom<=geometry.heroBottom+1,JSON.stringify({width,geometry}));
  if(width===1440)assert.ok(geometry.top>=0&&geometry.bottom<=geometry.viewport+1,'desktop career proof must be in opening viewport: '+JSON.stringify(geometry));
}
// The raw review URL conveys one-shot intent. The mounted factory consumes
// its query, so an early URL match alone cannot prove that the guide is ready.
async function verifyReviewEntry(page,width) {
  const link=page.locator('#evidence a[href="'+review+'"]');
  await revealLink(link);
  const expected=new URL(review,base),canonical=new URL(expected);canonical.search='';
  const observed=[];
  const recordNavigation=frame=>{if(frame===page.mainFrame())observed.push(frame.url());};
  page.on('framenavigated',recordNavigation);
  try {
    const href=await link.evaluate(el=>el.href),intent=new URL(href);
    assert.equal(href,expected.href);
    assert.equal(intent.pathname,expected.pathname);
    assert.equal(intent.search,'?review=1');
    assert.equal(intent.hash,'#management-review-guide');
    await link.press('Enter');
    await page.waitForFunction(()=>history.state?.factoryRoute==='management'&&
      document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
    assert.equal(page.url(),canonical.href);
    const guide=page.locator('#management-review-guide');
    assert.equal(await guide.getAttribute('open'),'');
    assert.equal(await guide.isVisible(),true);
    assert.match(await page.locator('#management-review-scope').innerText(),/guided snapshot SYN-MANAGEMENT-1/i);
    assert.match(await page.locator('#management-status').innerText(),/Guided management example.*Read-only/);
    await page.locator('#management-finance [data-measure="paid"]').click();
    await page.locator('#management-allocations button').first().click();
    assert.match(await page.locator('#management-record-detail').innerText(),/Allocation source evidence.*Originating request/s);
    await page.goBack();
    await page.waitForURL(base);
    console.log(JSON.stringify({reviewEntry:'passed',width,intent:href,canonical:canonical.href,navigation:observed}));
  } catch(error) {
    const state=await page.evaluate(()=>({url:location.href,readyState:document.readyState,history:history.state,notice:document.querySelector('.factory-session-notice [role=status]')?.textContent,guideOpen:document.querySelector('#management-review-guide')?.open,source:document.querySelector('#management-status')?.textContent,scope:document.querySelector('#management-review-scope')?.textContent})).catch(e=>({diagnosticUnavailable:e.message}));
    console.error(JSON.stringify({reviewEntry:'failed',width,navigation:observed,state}));
    throw error;
  } finally {page.off('framenavigated',recordNavigation);}
}
async function repeatReviewEntry(browser,width) {
  const page=await browser.newPage({viewport:{width,height:width===390?844:900},reducedMotion:'reduce',colorScheme:'light',hasTouch:width===390});
  const errors=[],requests=[];page.on('pageerror',error=>errors.push(error.message));page.on('request',request=>requests.push(request.url()));
  try {
    await page.goto(base,{waitUntil:'domcontentloaded'});
    await verifyReviewEntry(page,width);
    assert.deepEqual(errors,[]);
    assert.ok(requests.every(url=>url.startsWith(base)&&!/scene\.bundle|\/vendor\/|three\.(module|core)/.test(url)));
    console.log(width+' CSS px fresh-context repeat passed');
  } finally {await page.close();}
}
async function verifyWidth(browser,width) {
  const page=await browser.newPage({viewport:{width,height:width<500?844:900},
    reducedMotion:'reduce',colorScheme:width===320||width===768?'dark':'light',hasTouch:width<=390});
  const errors=[],requests=[],spatialRequests=[];
  let inSpatialVisit=false;
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{
    const url=request.url();
    requests.push(url);
    if(inSpatialVisit) spatialRequests.push(url);
  });
  await page.goto(base,{waitUntil:'domcontentloaded'});
  const home=page.locator('.secondary');
  const quick=page.locator('.proof-line');
  for(const href of ['enterprise/','about/#credentials','#contact']){
    assert.ok(await page.locator('main a[href="'+href+'"]').count(),'retained '+href);
  }
  await verifyOpening(page,width,width<500?844:900);
  const aster=page.locator('#industrial-illustration');
  assert.match(await page.locator('h1').textContent(),/Better decisions for safer, more reliable operations/);
  await verifyCareerProof(page,width);
  for(const [selector,href] of [['#home-workflows-panel a[href="demos/#demo-library"]','demos/#demo-library'],['#evidence a[href="'+review+'"]',review]]){
    const link=page.locator(selector);
    assert.equal(await link.getAttribute('href'),href);
    await revealLink(link);
    assert.ok(await link.isVisible());
    const box=await link.boundingBox();
    assert.ok(box&&box.x>=0&&box.x+box.width<=width+1);
  }
  assert.equal(await fits(page),true);
  await screen(page);
  if(width===1440){
    const reviewPath=page.locator('.home-index a[href="#review-paths"]');
    if(!await page.locator('.home-index').evaluate(el=>el.open))await page.locator('.home-index summary').click();
    await reviewPath.press('Enter');
    await page.waitForURL(base+'#review-paths');
    await page.locator('header[data-header].is-scrolled').waitFor();
    const stickyBottom=await page.locator('header[data-header]').evaluate(el=>el.getBoundingClientRect().bottom);
    assert.ok(await top(page.locator('#review-title'))>=stickyBottom);
    await screen(page);
    await page.goBack();
  }
  if(width===390 || width===1440){
    await verifyReviewEntry(page,width);
    assert.ok(requests.every(url=>!/scene\.bundle|\/vendor\/|three\.(module|core)/.test(url)), 'No scene on home or BI');
    inSpatialVisit=true;
    await openModelGallery(page);
    await aster.click();
    await page.waitForURL(base+'work/industrial-facility/#workbench');
    await page.locator('#plant-app:not([inert])').waitFor();
    await page.locator('#plant-viewport').scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('#plant-scene canvas') || /3D is unavailable|3D could not start/.test(document.querySelector('#plant-message').textContent));
    const canvas=page.locator('#plant-scene canvas');
    const bundleRequests=spatialRequests.filter(url=>new URL(url).pathname.endsWith('/scene.bundle.js'));
    if(await canvas.count()){
      await canvas.scrollIntoViewIfNeeded();
      await page.waitForFunction(()=>Number(document.querySelector('#plant-scene canvas')?.dataset.frames)>0);
      assert.equal(await page.locator('[data-mode="scene"]').getAttribute('aria-pressed'),'true');
      assert.equal(bundleRequests.length,1);
    }else{
      assert.equal(await page.locator('[data-mode="plan"]').getAttribute('aria-pressed'),'true');
      assert.ok(bundleRequests.length<=1);
    }
    assert.match(await page.locator('#impact-result').textContent(),/34 of 50 kWth/);
    await page.locator('[data-mode="plan"]').click();
    assert.equal(await canvas.count(),0);
    assert.ok(bundleRequests.every(url=>new URL(url).pathname.endsWith('/work/industrial-facility/scene.bundle.js')));
    // Plan selection adds an explicit history entry. Return to the homepage by its existing link,
    // not by assuming the preceding entry is still the homepage.
    await page.getByRole('banner').getByRole('link',{name:'David H. Fabro'}).click();
    await page.waitForURL(base);
    inSpatialVisit=false;
    const before=await snapshots(page);
    await revealLink(page.locator('#home-workflows-panel a[href="demos/#demo-library"]'));await page.locator('#home-workflows-panel a[href="demos/#demo-library"]').click();
    await page.waitForURL(base+'demos/#demo-library');
    const living=page.getByRole('link',{name:'Play Aster Works Living Plant',exact:true});
    assert.equal(await living.getAttribute('href'),'../enterprise/living-plant/');
    assert.deepEqual(await page.locator('.demo-production-list a').evaluateAll(items=>items.map(el=>el.getAttribute('href'))),[
      '../enterprise/production-pilot/', '../enterprise/production-pilot/disruption/',
      '../enterprise/production-pilot/delivery-risk/', '../enterprise/production-pilot/customer-delivery/'
    ]);
    const production=page.getByRole('link',{name:'Plan a production order Schedule and release a batch.',exact:true});
    assert.equal(await production.getAttribute('href'),'../enterprise/production-pilot/');
    const pilot=await page.request.get(base+'enterprise/production-pilot/');
    assert.equal(pilot.status(),200);
    assert.match(await pilot.text(),/id="pilot"/);
    const cards=page.locator('.showcase-demo-featured article');
    assert.equal(await cards.count(),5);
    assert.equal(await cards.first().locator('a').getAttribute('href'),'cmms-lifecycle/');
    assert.equal(await cards.first().getByText('Start here',{exact:true}).count(),1);
    assert.equal(await page.locator('.visitor-challenge-path li').count(),3);
    assert.equal(await cards.getByText('What this demonstrates:',{exact:true}).count(),5);
    for(const path of ['ladder-inspection/','digital-kanban/','service-intake/','facility-leaks/','cmms-lifecycle/'])assert.equal(await cards.locator('a[href="'+path+'"]').count(),1);
    assert.equal(await fits(page),true);await screen(page);await page.goBack();
    for(const path of Object.values(links)) {
      const link=page.locator('main a[href="'+path+'"]').first();
      await revealLink(link);
      await link.press('Enter');
      await page.waitForURL(base+path);
      await page.goBack();
    }
    assert.deepEqual(await snapshots(page),before);
    await quick.getByRole('link',{name:'Education and credentials',exact:true}).click();
    await page.waitForURL(base+'about/#credentials');
    assert.match(await page.locator('#credentials').innerText(),/Lean Six Sigma Green Belt/);
    await screen(page);
    await page.goBack();
    await home.locator('a[href="resume/"]').click();
    await page.waitForURL(base+'resume/');
    const resumeText=(await page.locator('#resume-content').textContent()).replace(/\s+/g,' ').trim();
    assert.equal(createHash('sha256').update(resumeText).digest('hex'),resumeTextHash);
    assert.equal(await page.locator('a[download],a[href$=".pdf"],input[type="file"]').count(),0,'visitor résumé has no file-transfer controls');
    assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),'noindex');
    await screen(page);
    await page.goBack();
    if(!await page.locator('.home-index').evaluate(el=>el.open))await page.locator('.home-index summary').click();
    await page.locator('.home-index a[href="#contact"]').click();
    await page.waitForURL(base+'#contact');
    const channel=page.locator('#results [data-contact-link]');
    assert.match(await channel.getAttribute('href'),/^https:\/\/www\.linkedin\.com\/in\//);
    assert.equal(await channel.getAttribute('rel'),'noreferrer');
    assert.equal(await fits(page),true);
  }
  assert.deepEqual(errors,[]);
  assert.ok(requests.every(url=>url.startsWith(base) && !/\/vendor\/|three\.(module|core)/.test(url)));
  assert.deepEqual(requests.filter(url=>/scene\.bundle/.test(url)),spatialRequests.filter(url=>/scene\.bundle/.test(url)), 'Scene requests must be confined to spatial visit');
  await page.close();
  console.log(width+' CSS px positioning checks passed');
}

// After Back, smooth scrolling can briefly move an off-screen link while the
// headless no-script click helper waits for animation-frame stability. Use
// ordinary wheel and mouse input. Click only a visible, stable hit target.
async function clickRestoredControl(page,link,href) {
  assert.equal(await link.count(),1);
  if(href!==undefined)assert.equal(await link.getAttribute('href'),href);
  else assert.equal(await link.evaluate(node=>node.localName),'summary');
  assert.ok(await link.isVisible());
  const sample=()=>link.evaluate(node=>{
    const b=node.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
    return {x,y,width:innerWidth,height:innerHeight,hit:node.contains(document.elementFromPoint(x,y))};
  });
  const first=await sample();
  let last=first, unchanged=0, wheelInputs=0;
  for(let i=0;i<240;i++){
    const now=await sample();
    unchanged=Math.abs(now.x-last.x)<.5 && Math.abs(now.y-last.y)<.5 && now.hit===last.hit ? unchanged+1 : 0;
    if(unchanged>=2){
      if(now.hit){
        await page.mouse.click(now.x,now.y);
        return;
      }
      // The browser can restore history scroll asynchronously after Back
      // returns. Realign only once the link has stopped moving.
      if(wheelInputs<16){
        await page.mouse.move(now.width/2,now.height/2);
        await page.mouse.wheel(0,now.y-now.height/2);
        wheelInputs++;
        unchanged=0;
      }
    }
    last=now;
    // Condition polling, not a blanket delay before activation.
    await new Promise(resolve=>setTimeout(resolve,25));
  }
  assert.fail('No stable, unobscured Back-restored control: '+JSON.stringify({href,first,last}));
}

async function withoutScript(browser) {
  const page=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
  page.setDefaultTimeout(15000);
  page.setDefaultNavigationTimeout(15000);
  await page.goto(base);
  await verifyCareerProof(page,390);
  await verifyOpening(page,390,844,{waitForFonts:false});
  await page.goto(base+'#explore-perspectives');
  assert.ok(await page.locator('#explore-perspectives').isVisible(),'legacy gallery fragment opens without scripts');
  await page.goto(base);
  assert.equal(await page.locator('#industrial-illustration').getAttribute('href'),'work/industrial-facility/#workbench');
  await revealLink(page.locator('#home-workflows-panel a[href="demos/#demo-library"]'));await page.locator('#home-workflows-panel a[href="demos/#demo-library"]').click();
  await page.waitForURL(base+'demos/#demo-library');assert.equal(await page.locator('.showcase-demo-featured article').count(),5);
  await page.goBack();
  await page.waitForURL(base);
  await revealLink(page.locator('#evidence a[href="'+review+'"]'),page);await clickRestoredControl(page,page.locator('#evidence a[href="'+review+'"]'),review);
  await page.waitForURL(base+review);
  await page.goBack();
  await page.waitForURL(base);
  await clickRestoredControl(page,page.locator('.secondary a[href="resume/"]'),'resume/');
  await page.waitForURL(base+'resume/');
  await page.goBack();
  await page.waitForURL(base);
  const facility=page.locator('#industrial-illustration');
  assert.equal(await facility.getAttribute('href'),'work/industrial-facility/#workbench');
  await revealLink(facility,page);
  await facility.press('Enter');
  await page.waitForURL(base+'work/industrial-facility/#workbench');
  await page.close();
}

(async()=>{
  const server=spawn(process.execPath,[join(__dirname,'../serve.mjs')],{
    env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']
  });
  try {
    await once(server.stdout,'data');
    const engine=process.env.BROWSER_ENGINE||'chromium';
    const browser=await playwright[engine].launch(engine==='chromium' && process.env.BROWSER_CHANNEL?
      {channel:process.env.BROWSER_CHANNEL}:{});
    try {
      for(const width of [320,390,720,768,1440])await verifyWidth(browser,width);
      for(const width of [390,1440])await repeatReviewEntry(browser,width);
      await withoutScript(browser);
      console.log(engine+' positioning paths and no-script access passed');
    } finally {await browser.close();}
  } finally {server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
