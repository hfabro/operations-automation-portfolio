const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomInt } = require('node:crypto');
const { readFile, mkdir } = require('node:fs/promises');
const { join } = require('node:path');

const mount = '/operations-automation-portfolio';
const port = randomInt(5490,5900);
const base = 'http://127.0.0.1:' + port + mount;
const route = '/work/industrial-facility/';
const target = base + route;
const planTarget = target + '?view=plan';
const expected = {
  cooling: [['',0],['fab-cooling',34],['test-cooling',16],['header',50],['source',50]],
  air: [['',0],['air-process',21],['air-pack',21],['compressor',42]],
  power: [['',0],['power-production',73],['power-utilities',30],['switchgear',103]]
};

async function verifyModel() {
  const m = await import('../../work/industrial-facility/model.js');
  const legacy = await import('../../work/facility-utility-tracing/facility-model.js');
  const observations = await import('../../work/industrial-facility/evidence.js');
  assert.equal(new Set(m.assets.map(a=>a.id)).size, m.assets.length);
  assert.equal(new Set(m.assets.map(a=>a.tag)).size, m.assets.length);
  assert.deepEqual(m.crossingElevation, {tray:4.1,cooling:2.8});
  for (const asset of m.assets) {
    assert.ok(asset.id.startsWith('aster:') && m.zones.some(zone=>zone.id===asset.zone));
    const [x,y,z]=asset.at;
    assert.ok(Math.abs(x)<m.site.width/2 && y<=m.site.eave && Math.abs(z)<m.site.depth/2);
  }
  const [cx,,cz]=m.byId[m.selection.crossing].at;
  const cellRoute=m.evaluate('cooling','').edges.find(e=>e.to===m.selection.cell);
  assert.ok(cellRoute.points.some(([x,y,z],i)=>i>0 && x>cx && cellRoute.points[i-1][0]<cx && z===cz && y===2.8));
  assert.ok(m.tray.every(point=>point[0]===cx && point[1]===4.1));
  assert.ok(m.tray[0][2]<cz && m.tray[1][2]>cz);
  assert.equal(m.revision,'aster-hall-r2');
  const bodies=m.assets.filter(a=>a.size[0]>1);
  assert.equal(bodies.length,8);
  const bounds=a=>{const [x,y,z]=a.at,[w,h,d]=a.size;return [x-w/2,z-d/2,x+w/2,z+d/2,y+h];};
  const overlap=(a,b)=>Math.min(a[2],b[2])>Math.max(a[0],b[0])&&Math.min(a[3],b[3])>Math.max(a[1],b[1]);
  for(const [index,a] of bodies.entries()){
    const r=bounds(a),z=m.zones.find(zone=>zone.id===a.zone).bounds;
    assert.ok(r[0]>=z[0]&&r[1]>=z[1]&&r[2]<=z[2]&&r[3]<=z[3]&&r[4]<=m.site.eave,a.id);
    assert.ok(bodies.slice(index+1).every(b=>!overlap(r,bounds(b))),a.id);
    assert.ok(m.aisles.every(aisle=>!overlap(r,aisle)),a.id);
  }
  for(const [old,current] of Object.entries(m.assetAliases)){
    assert.equal(m.resolveAsset(old),current);assert.equal(m.byId[old],undefined);assert.ok(m.byId[current]);
  }
  assert.equal(m.resolveAsset('constructor'),null);
  assert.equal(m.resolveOutage('cooling','machining'),'fab-cooling');
  assert.equal(m.resolveOutage('air','machining'),'machining');
  assert.deepEqual([...m.trace(m.evaluate('cooling',''),m.selection.crossing)].sort(),['aster:fab-cooling','aster:header','aster:laser','aster:source']);
  assert.deepEqual(['','machining','packaging','header'].map(k=>legacy.simulate(k).filter(n=>n.demand&&!n.supplied).reduce((a,n)=>a+n.demand,0)),[0,50,24,74]);
  for (const [service,fixtures] of Object.entries(expected)) {
    const total=fixtures.at(-1)[1];
    for (const [outage,affected] of fixtures) {
      const result=m.evaluate(service,outage);
      assert.deepEqual([result.affected,result.total],[affected,total]);
      assert.equal(new Set(result.edges.map(edge=>edge.id)).size,result.edges.length);
      for (const edge of result.edges) {
        assert.deepEqual(edge.points[0],m.byId[edge.from].at);
        assert.deepEqual(edge.points.at(-1),m.byId[edge.to].at);
        assert.notEqual(edge.to,m.selection.crossing);
        for (const [i,point] of edge.points.entries()) {
          assert.ok(point.every(Number.isFinite));
          if (i>0) assert.ok(point.filter((v,j)=>v!==edge.points[i-1][j]).length<=1);
        }
      }
      for (const load of result.loads) {
        assert.equal(load.supplied,!load.path.includes('aster:'+outage));
        for (let index=1;index<load.path.length;index++)
          assert.ok(result.edges.some(edge=>edge.from===load.path[index-1] && edge.to===load.path[index]));
      }
      assert.ok(result.edges.every(edge=>edge.from!==m.selection.crossing));
    }
  }
  assert.equal(m.services.cooling.unit,'kWth');
  assert.equal(m.services.air.unit,'Nm³/h');
  assert.equal(m.services.power.unit,'kW');
  assert.throws(()=>m.evaluate('floor',''),RangeError);
  assert.throws(()=>m.evaluate('power','machining'),RangeError);
  assert.throws(()=>m.evaluate('constructor',''),RangeError);
  assert.match(observations.evidenceFor('aster:laser').observation,/17 L\/min/);
  assert.equal(observations.evidenceFor('aster:cell'),null);
  assert.match(observations.evidenceFor('aster:compressor').observation,/94 °C.*90 °C/);
  assert.equal(observations.evidenceFor('aster:stores'),null);
}

const storage = page => page.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]);
const mode = (page,key) => page.locator('button[data-mode='+key+']');
const layer = (page,key) => page.locator('button[data-layer='+key+']');
const activate = page => mode(page,'scene').click();
const canvas = page => page.locator('canvas[data-frames]');
async function detect3D(page) {
  await page.waitForFunction(()=>document.querySelector('canvas[data-frames]') ||
    document.querySelector('#plant-message').textContent.includes('3D could not') ||
    document.querySelector('#plant-message').textContent.includes('3D is unavailable'));
  return Boolean(await canvas(page).count());
}
async function screen(page) {
  if (!process.env.AXE_CORE_PATH) return;
  await page.evaluate(await readFile(process.env.AXE_CORE_PATH,'utf8'));
  const failures=await page.evaluate(async()=> (await axe.run(document, {
    runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}
  })).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
  assert.deepEqual(failures,[]);
}
async function capture(page,width,suffix) {
  if (!process.env.CAPTURE_IMMERSIVE) return;
  await mkdir('tmp/immersive',{recursive:true});
  await page.locator('.plant-grid').screenshot({path:'tmp/immersive/candidate-'+width+'-'+suffix+'.jpg',quality:82});
}
async function camera(page,key) {
  await canvas(page).scrollIntoViewIfNeeded();
  const before=Number(await canvas(page).getAttribute('data-frames'));
  await page.locator('button[data-camera='+key+']').press('Enter');
  await page.waitForFunction(old=>Number(document.querySelector('canvas').dataset.frames)>old,before);
}
async function checkViews(browser,name,width) {
  const height=width===768 ? 520 : 900;
  const page=await browser.newPage({viewport:{width,height},colorScheme:width===320 || width===768 ? 'dark' : 'light',
    reducedMotion:'reduce',hasTouch:width<=390});
  const errors=[], requests=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',req=>requests.push(req.url()));
  await page.goto(planTarget,{waitUntil:'domcontentloaded'});
  const saved=await storage(page);
  console.log(name,width,'default view ready');
  assert.equal(await mode(page,'plan').getAttribute('aria-pressed'),'true');
  assert.equal(requests.filter(url=>new URL(url).pathname.endsWith('/scene.bundle.js')).length,0);
  if (width<=390) {
    const scenario=page.getByLabel('Hypothetical availability');
    assert.equal(await scenario.count(),1);
    await layer(page,'power').focus();
    await page.keyboard.press('Tab');
    assert.equal(await scenario.evaluate(node=>node===document.activeElement),true);
    await scenario.selectOption('test-cooling');
    assert.match(await page.locator('#impact-result').textContent(),/16 of 50 kWth/);
    const [selector,result,map]=await Promise.all(
      ['#outage-choice','#impact-result','#plant-viewport'].map(id=>page.locator(id).boundingBox())
    );
    assert.ok(selector.y<result.y && result.y<map.y && map.y-selector.y<130);
    // Material sequence is part of the native keyboard order, not a shortcut.
    const order=['aster:stores','aster:laser','aster:seam-weld','aster:assembly-bench','aster:thermal-test'];
    const material=id=>page.locator('button[data-flow-asset="'+id+'"]');
    const focusTrace=[];
    const step=async(key,locator,id)=>{
      await page.keyboard.press(key);
      const observed=await locator.evaluate(node=>{
        const style=getComputedStyle(node),r=node.getBoundingClientRect();
        return {active:node===document.activeElement,visible:node.matches(':focus-visible'),outline:style.outlineStyle,outlineWidth:parseFloat(style.outlineWidth),inViewport:r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth};
      });
      assert.ok(observed.active&&observed.visible&&observed.outline!=='none'&&observed.outlineWidth>=2&&observed.inViewport,JSON.stringify({key,id,observed}));
      focusTrace.push({key,id,...observed});
    };
    const selected=await page.locator('#asset-choice').inputValue();
    const forward=async()=>{for(const id of order)await step('Tab',material(id),id);await step('Tab',page.locator('#asset-search'),'asset-search');};
    await forward();
    for(const id of [...order].reverse())await step('Shift+Tab',material(id),id);
    await step('Shift+Tab',scenario,'outage-choice');
    await forward();
    assert.equal(await page.locator('#asset-choice').inputValue(),selected);
    assert.equal(await scenario.inputValue(),'test-cooling');
    assert.match(await page.locator('#impact-result').textContent(),/16 of 50 kWth/);
    assert.equal(requests.filter(url=>new URL(url).pathname.endsWith('/scene.bundle.js')).length,0);
    console.log('D5A_IMMERSIVE_FOCUS_PASS '+JSON.stringify({engine:name,width,steps:focusTrace,sceneRequests:0}));
  }
  await page.locator('#show-crossing').press('Enter');
  assert.equal(await mode(page,'angled').getAttribute('aria-pressed'),'true');
  assert.match(await page.locator('#asset-reading').textContent(),/4\.10 m.*2\.80 m.*1\.30 m/);
  await page.goBack();
  assert.equal(await mode(page,'plan').getAttribute('aria-pressed'),'true');
  for (const [key,fixtures] of Object.entries(expected)) {
    await layer(page,key).click();
    for (const [value,amount] of fixtures) {
      await page.locator('#outage-choice').selectOption(value);
      assert.match(await page.locator('#impact-result').textContent(),new RegExp('^'+amount+' of '+fixtures.at(-1)[1]+' '));
    }
  }
  await page.locator('#asset-search').fill('MC-A');
  await page.locator('#asset-search').press('Enter');
  assert.equal(await page.locator('#asset-choice').inputValue(),'aster:laser');
  assert.match(await page.locator('#hall-migration').innerText(),/not the same asset/);
  assert.match(await page.locator('#asset-reading').textContent(),/Cooling \/ Compressed air \/ Electrical/);
  await page.locator('#asset-evidence summary').press('Enter');
  assert.match(await page.locator('#asset-record').innerText(),/Fictional inspection.*\n.*Condition/s);
  assert.match(await page.locator('#asset-record a').getAttribute('href'),/business-intelligence/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.ok(requests.every(url=>url.startsWith(base+'/')));
  await screen(page);
  const real3DTest=width===390 || width===1440;
  if (real3DTest) {
    await page.goto(planTarget,{waitUntil:'domcontentloaded'});
    await capture(page,width,'plan');
    await activate(page);
    if (await detect3D(page)) {
      assert.ok(Number(await canvas(page).getAttribute('data-draw-calls'))<160);
      assert.ok(Number(await canvas(page).getAttribute('data-triangles'))<45000);
      await capture(page,width,'scene');
      if (name==='chromium') {
        await layer(page,'floor').click();
        await page.locator('#asset-choice').selectOption('aster:laser');
        await camera(page,'focus');
        await page.locator('#asset-choice').selectOption('aster:thermal-test');
        await canvas(page).scrollIntoViewIfNeeded();
        const bounds=await canvas(page).boundingBox();
        const x=bounds.x+bounds.width*.5,y=bounds.y+bounds.height*.5;
        if(width===390) await page.touchscreen.tap(x,y); else await page.mouse.click(x,y);
        assert.equal(await page.locator('#asset-choice').inputValue(),'aster:laser');
      }
      for (const action of ['left','higher','in','out','reset']) await camera(page,action);
      await page.locator('#asset-choice').selectOption('aster:crossing');
      await page.locator('#show-crossing').click();
      await page.waitForFunction(()=>[...document.querySelectorAll('.scene-level')].every(label=>!label.hidden));
      await capture(page,width,'crossing');
      await layer(page,'air').click();
      await page.locator('#asset-choice').selectOption('aster:thermal-test');
      await camera(page,'focus');
      assert.match(await page.locator('#asset-reading').textContent(),/6 Nm³\/h/);
      await layer(page,'power').click();
      await page.locator('#outage-choice').selectOption('power-production');
      assert.match(await page.locator('#asset-reading').textContent(),/9 kW.*Unavailable/);
      await screen(page);
      await mode(page,'plan').click();
      assert.equal(await page.locator('canvas').count(),0);
      await activate(page);
      assert.equal(await detect3D(page),true);
      const cameraControl=page.locator('[data-camera="left"]');
      await cameraControl.focus();
      assert.equal(await cameraControl.evaluate(node=>node===document.activeElement),true);
      await canvas(page).dispatchEvent('webglcontextlost');
      assert.equal(await mode(page,'plan').evaluate(node=>node===document.activeElement),true);
      assert.equal(await mode(page,'plan').getAttribute('aria-pressed'),'true');
      assert.match(await page.locator('#plant-message').textContent(),/graphics context was lost/);
      await activate(page);
      assert.equal(await detect3D(page),true);
      const outside=page.locator('#outage-choice');
      await outside.focus();
      await canvas(page).dispatchEvent('webglcontextlost');
      assert.equal(await outside.evaluate(node=>node===document.activeElement),true);
      await activate(page);
      assert.equal(await detect3D(page),true);
      console.log(name,width,'3D rendered, switched, lost and recovered with keyboard focus');
    } else {
      assert.equal(await mode(page,'plan').getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('canvas').count(),0);
      assert.notEqual(process.env.REQUIRE_IMMERSIVE_GPU,'1','WebGL 2 required for this run');
      console.log(name,width,'WebGL 2 unavailable in this session; 2D fallback verified');
    }
  }
  assert.deepEqual(await storage(page),saved);
  assert.deepEqual(errors,[]);
  await page.close();
}

async function defaultView(browser,name) {
  for (const width of [390,1440]) {
    const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce',hasTouch:width===390});
    const requests=[],errors=[];
    page.on('request',r=>{if(new URL(r.url()).pathname.endsWith('/scene.bundle.js')) requests.push(r.url())});
    page.on('pageerror',e=>errors.push(e.message));
    try {
      await page.goto(target+'#workbench');
      await page.locator('#plant-app:not([inert])').waitFor();
      const saved=await storage(page);
      await page.locator('#plant-viewport').scrollIntoViewIfNeeded();
      if(await detect3D(page)){
        await page.waitForFunction(()=>Number(document.querySelector('canvas[data-frames]')?.dataset.frames)>0);
        assert.equal(await mode(page,'scene').getAttribute('aria-pressed'),'true');
        assert.equal(requests.length,1);
        await camera(page,'left');
        await capture(page,width,'default-3d');
      }else{
        assert.notEqual(process.env.REQUIRE_IMMERSIVE_GPU,'1','Default requires real WebGL in this run');
        assert.equal(await mode(page,'plan').getAttribute('aria-pressed'),'true');
      }
      assert.match(await page.locator('#impact-result').textContent(),/34 of 50 kWth/);
      await mode(page,'plan').click();
      assert.equal(new URL(page.url()).searchParams.get('view'),'plan');
      const before=requests.length;
      await page.reload();
      await page.locator('#plant-app:not([inert])').waitFor();
      await page.locator('#plant-viewport').scrollIntoViewIfNeeded();
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      assert.equal(requests.length,before);
      assert.equal(await mode(page,'plan').getAttribute('aria-pressed'),'true');
      assert.equal(await canvas(page).count(),0);
      assert.deepEqual(await storage(page),saved);assert.deepEqual(errors,[]);
      console.log('DEFAULT_3D',name,width,'hall preference and explicit Plan verified');
    }finally{await page.close()}
  }
}
async function failureModes(browser) {
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true});
  const scriptPattern=/\/scene\.bundle\.js(?:\?|$)/;
  let release, arrived;
  const request=new Promise(resolve=>{arrived=resolve;});
  const gate=new Promise(resolve=>{release=resolve;});
  await page.route(scriptPattern,async route=>{
    arrived();await gate;await route.continue();
  });
  await page.goto(planTarget+'&asset=constructor&outage=wrong&layer=__proto__',{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#asset-choice').inputValue(),'aster:crossing');
  await activate(page);
  await request;
  await mode(page,'angled').click();
  const received=page.waitForResponse(res=>new URL(res.url()).pathname.endsWith('/scene.bundle.js'));
  release();
  await received;
  await page.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>new URL(r.name).pathname.endsWith('/scene.bundle.js')));
  assert.equal(await page.locator('canvas').count(),0);
  assert.equal(await mode(page,'angled').getAttribute('aria-pressed'),'true');
  await page.close();

  const blocked=await browser.newPage();
  await blocked.route(scriptPattern,route=>route.abort(),{times:1});
  await blocked.goto(planTarget);
  await activate(blocked);
  assert.equal(await detect3D(blocked),false);
  assert.match(await blocked.locator('#plant-message').textContent(),/could not start/);
  assert.equal(await blocked.locator('canvas').count(),0);
  assert.match(await blocked.locator('#impact-result').textContent(),/34 of 50 kWth/);
  const retried=blocked.waitForResponse(res=>new URL(res.url()).pathname.endsWith('/scene.bundle.js')&&new URL(res.url()).searchParams.get('retry')==='1');
  await activate(blocked);
  assert.equal((await retried).ok(),true);
  await detect3D(blocked);
  await blocked.close();

  const disabled=await browser.newPage();
  await disabled.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args) {
      return type==='webgl2' ? null : get.call(this,type,...args);
    };
  });
  await disabled.goto(planTarget);
  await activate(disabled);
  assert.equal(await detect3D(disabled),false);
  assert.equal(await disabled.locator('canvas').count(),0);
  await disabled.close();

  const stale=await browser.newPage();
  await stale.route(scriptPattern,route=>route.fulfill({contentType:'text/javascript',body:"export const sceneRevision='legacy';export function createScene(host){host.dataset.staleScene='executed';}"}));
  await stale.goto(planTarget);
  await activate(stale);
  assert.equal(await detect3D(stale),false);
  assert.equal(await stale.locator('#plant-scene').getAttribute('data-stale-scene'),null);
  assert.match(await stale.locator('#impact-result').textContent(),/34 of 50 kWth/);
  await stale.close();
}
async function discovery(browser) {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  await page.goto(base+'/work/?maturity=architecture');
  await page.getByRole('link',{name:'Explore Aster Works'}).tap();
  await page.waitForURL(target+'#workbench');
  await page.goto(base+'/demos/');
  const group=page.locator('#architecture-demos');
  if (!(await group.evaluate(node=>node.parentElement.open))) await group.tap();
  await page.getByRole('link',{name:'Explore Aster Works'}).tap();
  await page.waitForURL(target+'#workbench');
  await page.locator('#asset-choice').selectOption('aster:thermal-test');
  await page.locator('#asset-evidence summary').tap();
  await page.locator('#asset-record a').tap();
  await page.waitForURL(base+'/demos/cmms-lifecycle/');
  await page.goto(target+'?asset=aster%3Acell&layer=cooling&outage=machining#workbench');
  assert.equal(await page.locator('#asset-choice').inputValue(),'aster:laser');
  assert.equal(await page.locator('#outage-choice').inputValue(),'fab-cooling');
  assert.match(await page.locator('#hall-migration').innerText(),/navigation only/);
  await page.reload();
  assert.equal(await page.locator('#asset-choice').inputValue(),'aster:laser');
  await page.locator('#asset-choice').selectOption('aster:compressor');
  assert.ok(new URL(page.url()).searchParams.get('asset')==='aster:compressor');
  await page.goBack();
  assert.equal(await page.locator('#asset-choice').inputValue(),'aster:laser');
  assert.match(await page.locator('#hall-migration').innerText(),/navigation only/);
  await page.close();

  const noScript=await browser.newPage({javaScriptEnabled:false,viewport:{width:320,height:800}});
  await noScript.goto(target);
  assert.match(await noScript.locator('noscript').innerText(),/0, 34, 16 and 50 kWth/);
  assert.equal(await noScript.locator('canvas').count(),0);
  assert.ok(await noScript.getByRole('link',{name:'Read the original cooling case'}).isVisible());
  await noScript.close();
}

(async()=>{
  await verifyModel();
  console.log('Independent Aster hall model and unchanged legacy teaching outcomes passed');
  if (process.argv.includes('--model-only')) return;
  const playwright=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
  const server=spawn(process.execPath,[join(__dirname,'../serve.mjs')],{
    env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']
  });
  try {
    await new Promise((resolve,reject)=>{
      server.stdout.once('data',resolve);
      server.once('error',reject);
      server.once('exit',code=>reject(Error('Preview exited '+code)));
    });
    for (const name of process.env.BROWSER_ENGINE ? [process.env.BROWSER_ENGINE] : ['chromium','firefox','webkit']) {
      const options=name==='chromium' ? (process.platform==='win32' ? {channel:'msedge'} :
        {args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}) : {};
      const browser=await playwright[name].launch(options);
      try {
        for (const width of [320,390,768,1440]) await checkViews(browser,name,width);
        await defaultView(browser,name);
        await failureModes(browser);
        await discovery(browser);
        console.log(name,'project-path, 320–1440 px, both themes, accessibility screen, fallback and discovery checks passed');
      } finally { await browser.close(); }
    }
  } finally { server.kill(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
