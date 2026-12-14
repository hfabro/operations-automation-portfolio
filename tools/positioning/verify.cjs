const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {randomInt,createHash}=require('node:crypto');
const {join}=require('node:path');
const {readFile}=require('node:fs/promises');
const {once}=require('node:events');
const playwright=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const mount='/operations-automation-portfolio';
const port=randomInt(7300,7600);
const base='http://127.0.0.1:'+port+mount+'/';

const review='business-intelligence/management-overview.html?review=1#management-review-guide';
const pdfHash='c478358f914b53292a240a3a2438173380872d328ec55c64de923d0a4a995acc';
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
  const proof=page.locator('.home-intro .home-intro-grid > .home-experience');
  assert.equal(await page.locator('.home-intro .home-experience').count(),1,'one hero career statement');
  assert.equal(await proof.count(),1,'career statement must be in the hero proof rail');
  assert.equal(await proof.innerText(),'20 years in manufacturing and operations, including 15 years in direct production operations.');
  assert.deepEqual(await proof.locator('strong').allTextContents(),['20 years in manufacturing and operations','15 years in direct production operations']);
  assert.ok(await proof.isVisible(),'career proof must be visible');
  const geometry=await proof.evaluate(el=>{
    const rect=el.getBoundingClientRect(),hero=el.closest('.home-intro').getBoundingClientRect();
    return {left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom,width:rect.width,height:rect.height,heroTop:hero.top,heroBottom:hero.bottom,viewport:innerHeight,opacity:getComputedStyle(el).opacity};
  });
  assert.ok(geometry.width>0&&geometry.height>0&&Number(geometry.opacity)>0&&geometry.left>=-1&&geometry.right<=width+1&&geometry.top>=geometry.heroTop-1&&geometry.bottom<=geometry.heroBottom+1,JSON.stringify({width,geometry}));
  if(width===1440)assert.ok(geometry.top>=0&&geometry.bottom<=geometry.viewport+1,'desktop career proof must be in opening viewport: '+JSON.stringify(geometry));
}
async function verifyWidth(browser,width) {
  const page=await browser.newPage({viewport:{width,height:width<500?844:900},
    reducedMotion:'reduce',colorScheme:width===320||width===768?'dark':'light',hasTouch:width<=390});
  const errors=[],requests=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>requests.push(request.url()));
  await page.goto(base,{waitUntil:'domcontentloaded'});
  const home=page.locator('.home-position');
  const quick=page.locator('.home-intro').getByRole('navigation',{name:'Portfolio paths and contact'});
  assert.equal(await quick.count(),1);
  assert.equal(await quick.getByRole('link').count(),3);
  const aster=page.locator('.home-aster');
  assert.match(await page.locator('h1').textContent(),/Better decisions for safer, more reliable operations/);
  await verifyCareerProof(page,width);
  for(const item of [home.getByRole('link',{name:'Try a business challenge'}),home.getByRole('link',{name:'Review business performance'}),
    home.getByRole('link',{name:'View résumé'}),aster.locator('h2')]) {
    assert.ok(await top(item)<(width<500?844:900),width+' opening entry below view');
  }
  assert.equal(await fits(page),true);
  await screen(page);
  if(width===1440){
    const reviewPath=page.locator('.home-index a[href="#review-paths"]');
    await reviewPath.press('Enter');
    await page.waitForURL(base+'#review-paths');
    await page.locator('header[data-header].is-scrolled').waitFor();
    const stickyBottom=await page.locator('.home-contents').evaluate(el=>el.getBoundingClientRect().bottom);
    assert.ok(await top(page.locator('#review-title'))>=stickyBottom);
    await screen(page);
    await page.goBack();
  }
  if(width===390 || width===1440){
    await home.getByRole('link',{name:'Review business performance'}).press('Enter');
    await page.waitForURL(base+review);
    assert.equal(await page.locator('#management-review-guide').getAttribute('open'),'');
    assert.match(await page.locator('#management-status').innerText(),/Guided management example.*Read-only/);
    await page.locator('#management-finance [data-measure="paid"]').click();
    await page.locator('#management-allocations button').first().click();
    assert.match(await page.locator('#management-record-detail').innerText(),/Allocation source evidence.*Originating request/s);
    await page.goBack();
    await aster.click();
    await page.waitForURL(base+'work/industrial-facility/#workbench');
    assert.equal(await page.locator('[data-mode="plan"]').getAttribute('aria-pressed'),'true');
    assert.match(await page.locator('#impact-result').textContent(),/34 of 50 kWth/);
    assert.equal(await page.locator('canvas').count(),0);
    await page.goBack();
    const before=await snapshots(page);
    await home.getByRole('link',{name:'Try a business challenge'}).click();
    await page.waitForURL(base+'demos/#demo-library');
    const cards=page.locator('.showcase-demo-featured article');
    assert.equal(await cards.count(),5);
    assert.equal(await cards.first().locator('a').getAttribute('href'),'cmms-lifecycle/');
    assert.equal(await cards.first().getByText('Start here',{exact:true}).count(),1);
    assert.equal(await page.locator('.visitor-challenge-path li').count(),3);
    assert.equal(await cards.getByText('What this demonstrates:',{exact:true}).count(),5);
    for(const path of ['ladder-inspection/','digital-kanban/','service-intake/','facility-leaks/','cmms-lifecycle/'])assert.equal(await cards.locator('a[href="'+path+'"]').count(),1);
    assert.equal(await fits(page),true);await screen(page);await page.goBack();
    for(const [label,path] of Object.entries(links)) {
      await page.getByRole('link',{name:label,exact:true}).click();
      await page.waitForURL(base+path);
      await page.goBack();
    }
    assert.deepEqual(await snapshots(page),before);
    await quick.getByRole('link',{name:'Education and credentials',exact:true}).click();
    await page.waitForURL(base+'about/#credentials');
    assert.match(await page.locator('#credentials').innerText(),/Lean Six Sigma Green Belt/);
    await screen(page);
    await page.goBack();
    await home.getByRole('link',{name:'View résumé'}).click();
    await page.waitForURL(base+'resume/');
    const response=await page.request.get(base+'resume/david-h-fabro-resume.pdf');
    assert.equal(response.status(),200);
    assert.equal(createHash('sha256').update(await response.body()).digest('hex'),pdfHash);
    assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),'noindex');
    await screen(page);
    await page.goBack();
    await quick.getByRole('link',{name:'Contact',exact:true}).click();
    await page.waitForURL(base+'#contact');
    const channel=page.locator('#contact [data-contact-link]');
    assert.match(await channel.getAttribute('href'),/^https:\/\/www\.linkedin\.com\/in\//);
    assert.equal(await channel.getAttribute('rel'),'noreferrer');
    assert.equal(await fits(page),true);
  }
  assert.deepEqual(errors,[]);
  assert.ok(requests.every(url=>url.startsWith(base) && !/scene\.bundle|\/vendor\/|three\.(module|core)/.test(url)));
  await page.close();
  console.log(width+' CSS px positioning checks passed');
}

async function withoutScript(browser) {
  const page=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
  await page.goto(base);
  await verifyCareerProof(page,390);
  assert.equal(await page.locator('.home-aster').getAttribute('href'),'work/industrial-facility/#workbench');
  await page.locator('.home-position').getByRole('link',{name:'Try a business challenge'}).click();
  await page.waitForURL(base+'demos/#demo-library');assert.equal(await page.locator('.showcase-demo-featured article').count(),5);await page.goBack();
  await page.locator('.home-position').getByRole('link',{name:'Review business performance'}).click();
  await page.waitForURL(base+review);
  await page.goBack();
  await page.locator('.home-position').getByRole('link',{name:'View résumé'}).click();
  await page.waitForURL(base+'resume/');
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
      await withoutScript(browser);
      console.log(engine+' positioning paths and no-script access passed');
    } finally {await browser.close();}
  } finally {server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
