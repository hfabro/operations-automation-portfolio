const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {randomInt} = require('node:crypto');
const {join} = require('node:path');
const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const port = randomInt(7600,7900);
const mount = '/operations-automation-portfolio';
const base = 'http://127.0.0.1:' + port + mount;
const hub = base + '/demos/plant-operations-hub/';
const entries = [
  ['facility-leaks','admin','Review queue','Awaiting owner','Observation'],
  ['toolbox-talks','admin','Completion administration','LEARNING COMPLETION','Materials & quiz'],
  ['ehs-control','report','Management snapshot','ENVIRONMENTAL CONTROL EVIDENCE','Calendar']
];

const storage = page => page.evaluate(() => [Object.entries(localStorage),Object.entries(sessionStorage)]);
async function landing(page,id,label,content,{initial=false}={}) {
  const control = page.getByRole('button',{name:label,exact:true});
  try { await page.waitForFunction(({expected,initial}) => {
    const node = document.activeElement;
    const bounds = node.getBoundingClientRect();
    return node.id===expected && node.matches('[aria-pressed="true"]') && (!initial || node.matches(':target')) &&
      scrollY>0 && bounds.top>=-1 && bounds.bottom<=innerHeight+1;
  },{expected:id,initial}); } catch (error) {
    console.error('Contextual landing diagnostic', JSON.stringify(await page.evaluate(expected => {
      const active=document.activeElement, target=document.getElementById(expected), bounds=active.getBoundingClientRect();
      return {url:location.href,expected,activeId:active.id,activeTag:active.tagName,pressed:active.getAttribute('aria-pressed'),activeTarget:active.matches(':target'),fragmentTarget:document.querySelector(':target')?.id??null,targetPresent:!!target,targetPressed:target?.getAttribute('aria-pressed'),scrollY,top:bounds.top,bottom:bounds.bottom,innerHeight,readyState:document.readyState};
    },id)), {initial});
    throw error;
  }
  assert.equal(await control.getAttribute('id'),id);
  assert.ok(await page.getByText(content,{exact:true}).first().isVisible());
}
async function navigation(browser,action) {
  const touch = action === 'tap';
  const page = await browser.newPage({viewport:{width:touch?390:1440,height:touch?844:900},
    hasTouch:touch,reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(hub);
  assert.equal(await page.getByRole('button',{name:'Restart demo',exact:true}).count(),0,'Read-only directory has no restart action');
  assert.ok(await page.getByText('Choose the next operating decision.',{exact:true}).isVisible());
  assert.equal(page.url(),hub);
  await page.evaluate(()=>sessionStorage.setItem('ux-audit-sentinel','keep'));
  const before = await storage(page);
  for (const [route,id,label,content,standard] of entries) {
    const app = base+'/demos/'+route+'/';
    const url = app+'#'+id;
    const link = page.locator('a[href="../'+route+'/#'+id+'"]');
    if (action==='keyboard') await link.press('Enter');
    else await link[action]();
    await page.waitForURL(url);
    console.log('Contextual navigation',action,route,'initial');
    await landing(page,id,label,content,{initial:true});
    await page.reload({waitUntil:'domcontentloaded'});
    console.log('Contextual navigation',action,route,'reload');
    await landing(page,id,label,content,{initial:true});
    await page.goBack({waitUntil:'domcontentloaded'});
    await page.waitForURL(hub);
    await page.goForward({waitUntil:'domcontentloaded'});
    await page.waitForURL(url);
    // A restored document may preserve the page rather than initialize it again.
    await page.locator('#'+id+'[aria-pressed=true]').waitFor();
    await page.goto(app);
    if(route==='toolbox-talks'){await page.locator('[data-la-briefing]').waitFor();assert.equal(await page.locator('[data-la-view][aria-pressed=true]').count(),0);}else await page.getByRole('button',{name:standard,exact:true}).and(page.locator('[aria-pressed=true]')).waitFor();
    await page.evaluate(hash=>{location.hash=hash;},id);
    await landing(page,id,label,content);
    await page.goBack();
    await page.waitForURL(app);
    if(route==='toolbox-talks'){await page.locator('[data-la-briefing]').waitFor();assert.equal(await page.locator('[data-la-view][aria-pressed=true]').count(),0);}else await page.waitForFunction(name=>[...document.querySelectorAll('[data-tab]')].some(
      button=>button.textContent===name && button.getAttribute('aria-pressed')==='true'),standard);
    await page.goForward();
    await page.waitForURL(url);
    await landing(page,id,label,content);
    assert.deepEqual(await storage(page),before);
    await page.goto(hub);
  }
  assert.deepEqual(errors,[]);
  await page.close();
}
async function primaryModuleFailure(browser) {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  const modulePath = '**/plant.js*';
  let blocked = 0;
  const fail = route => { blocked++; return route.abort('failed'); };
  const requests = [];
  page.on('request',request=>requests.push(request.url()));
  await page.route(modulePath,fail);
  await page.goto(base+'/work/industrial-facility/?view=plan#workbench');
  const recovery = page.getByRole('link',{name:'open the original cooling case'});
  assert.equal(blocked,1);
  assert.equal(await page.locator('#plant-app').getAttribute('inert'),'');
  assert.equal(await page.locator('#plant-app').isVisible(),false);
  assert.ok(await recovery.isVisible());
  await recovery.press('Enter');
  await page.waitForURL(base+'/work/facility-utility-tracing/#workbench');
  await page.unroute(modulePath,fail);
  await page.goBack({waitUntil:'domcontentloaded'});
  let release;
  const pending = new Promise(resolve=>{release=resolve;});
  await page.route(modulePath,async route=>{await pending;await route.continue();});
  await page.reload({waitUntil:'commit'});
  await recovery.focus();
  release();
  await page.waitForFunction(()=>document.activeElement?.dataset.mode==='plan');
  await page.locator('#plant-app:not([inert])').waitFor();
  assert.equal(await recovery.count(),0);
  assert.ok(await page.locator('#plant-plan g > *').count()>0);
  assert.ok(requests.every(url=>!url.includes('scene.bundle.js')));
  await page.close();
}

async function workbench(browser) {
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,colorScheme:'dark',reducedMotion:'reduce'});
  const requested = [];
  page.on('request',event=>requested.push(event.url()));
  const pathname = '/work/industrial-facility/';
  await page.goto(base+'/');
  const flagship=page.getByRole('link',{name:'Play Aster Works Living Plant',exact:true});
  assert.ok(await flagship.isVisible(),'Flagship entry must remain visible without opening a disclosure');
  assert.equal(await flagship.getAttribute('href'),'enterprise/living-plant/');
  const demoDisclosure=page.locator('details.tour-evidence').filter({has:page.getByText('Try the working demos',{exact:true})});
  assert.ok(await demoDisclosure.locator(':scope > summary').isVisible(),'Focused demo discovery must be visible');
  if(!(await demoDisclosure.evaluate(el=>el.open)))await demoDisclosure.locator(':scope > summary').tap();
  const facility = page.getByRole('link',{name:'Open the facility explorer',exact:true});
  assert.ok(await facility.isVisible(),'Facility entry must be visible after opening the single focused-demo disclosure');
  assert.equal(await facility.getAttribute('href'), 'work/industrial-facility/#workbench');
  await facility.tap();
  await page.waitForURL(base+pathname+'#workbench');
  await page.locator('#plant-app:not([inert])').waitFor();
  const y = await page.locator('#work-title').evaluate(node=>node.getBoundingClientRect().top);
  assert.ok(y >= 0 && y < 844);
  // Test plan-only startup independently of the newly automatic spatial presentation.
  await page.goto(base+pathname+'?view=plan#workbench');
  requested.length=0;
  for (const load of [
    () => page.reload({waitUntil:'domcontentloaded'}),
    () => page.goto(base+pathname+'?view=plan',{waitUntil:'domcontentloaded'}),
    () => page.goto(base+pathname+'?layer=air&outage=air-process&view=angled#workbench',{waitUntil:'domcontentloaded'})
  ]) {
    await page.locator('#plant-app:not([inert])').waitFor();
    assert.ok(await page.locator('#plant-plan g > *').count()>0);
    if (page.url().endsWith('#workbench')) {
      const y = await page.locator('#work-title').evaluate(node=>node.getBoundingClientRect().top);
      assert.ok(y >= 0 && y < 844);
    }
    await load();
  }
  await page.locator('#plant-app:not([inert])').waitFor();
  assert.equal(await page.locator('[data-mode=angled]').getAttribute('aria-pressed'),'true');
  assert.match(await page.locator('#impact-result').textContent(),/21 of 42/);
  assert.equal(await page.locator('canvas').count(),0);
  assert.ok(requested.every(url=>!url.includes('scene.bundle.js')));
  await page.close();

  const plain = await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:844}});
  await plain.goto(base+pathname+'#workbench');
  assert.equal(await plain.locator('#plant-app').isVisible(),false);
  assert.ok(await plain.getByRole('heading',{name:'Facility and cooling dependencies'}).isVisible());
  for (const [route,id] of entries) {
    await plain.goto(base+'/demos/'+route+'/#'+id);
    assert.match(await plain.locator(':target').textContent(),/JavaScript is needed/);
  }
  await plain.goto(hub);
  assert.ok(await plain.getByRole('link',{name:/Open leak reports/}).isVisible());
  assert.ok(await plain.getByText('How to try this demo',{exact:true}).isVisible());
  assert.equal(await plain.locator('[data-demo-restart]').count(),0);
  await plain.getByRole('link',{name:/Open leak reports/}).click();
  await plain.waitForURL(base+'/demos/facility-leaks/#admin');
  assert.match(await plain.locator(':target').textContent(),/JavaScript is needed/);
  await plain.close();
}
(async()=>{
  const server=spawn(process.execPath,[join(__dirname,'../serve.mjs')],{
    env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']
  });
  try {
    await new Promise((resolve,reject)=>{
      server.stdout.once('data',resolve);
      server.once('error',reject);
      server.once('exit',code=>reject(Error('Preview exited '+code)));
    });
    const name = process.env.BROWSER_ENGINE || 'chromium';
    const browser = await playwright[name].launch(name==='chromium' && process.platform==='win32'?{channel:'msedge'}:{});
    try {
      for (const action of ['click','keyboard','tap']) await navigation(browser,action);
      await workbench(browser);
      await primaryModuleFailure(browser);
      console.log(name+' contextual landing, focus, history, isolation, and workbench entry passed');
    } finally {await browser.close();}
  } finally {server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
