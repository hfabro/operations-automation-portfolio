'use strict';
// QA-only, public fictional routes. No mutation of product, CSP, journals or focus order.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {spawn}=require('node:child_process'),{createHash,randomInt}=require('node:crypto'),{createServer}=require('node:http');
const pw=require(process.env.PLAYWRIGHT_MODULE);
const out=process.env.D32_OUTPUT,root=path.resolve(process.argv[2]),baseline=path.resolve(process.argv[3]),mount='/operations-automation-portfolio/';
const startPort=randomInt(7400,7800),base=p=>'http://127.0.0.1:'+p+mount,sha=b=>createHash('sha256').update(b).digest('hex');
const report={scope:'Linux Firefox targeted cache CSSOM and native keyboard activation; no physical-device or field acceptance',cache:[],focus:[]};
fs.mkdirSync(out,{recursive:true});
const save=()=>fs.writeFileSync(path.join(out,'observations.json'),JSON.stringify(report,null,2)+'\n');
const servers=[],start=(dir,p)=>{const child=spawn(process.execPath,['tools/serve.mjs'],{cwd:dir,env:{...process.env,PORT:String(p),BASE_PATH:mount.slice(0,-1)},stdio:'ignore'});servers.push(child);};
async function wait(url){for(let i=0;i<80;i++){try{if((await fetch(url)).ok)return;}catch{}await new Promise(r=>setTimeout(r,100));}throw Error('Preview unavailable');}
let browser,proxy;
async function loaded(page,url){page.setDefaultTimeout(8000);page.setDefaultNavigationTimeout(15000);await page.goto(url,{waitUntil:'load'});for(let i=0;i<40;i++){if(await page.evaluate(()=>document.fonts.status)==='loaded')return;await new Promise(r=>setTimeout(r,100));}throw Error('Font readiness exceeded bounded wait');}
const errorsFor=page=>{const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/content security policy|violates the following/i.test(m.text()))errors.push(m.text());});return errors;};
const readyHall=p=>p.waitForFunction(()=>history.state?.factoryRoute==='hall'&&document.querySelector('[data-action="monitor"]')&&document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation'));
(async()=>{
 try{
  assert.equal(require(process.env.PLAYWRIGHT_MODULE+'/package.json').version,'1.62.1');
  start(root,startPort);start(baseline,startPort+1);await wait(base(startPort));await wait(base(startPort+1));
  browser=await pw.firefox.launch();report.browser=browser.version();
  const relative='business-intelligence/aster-hall-service.css?v=c66b5a0ec75540c0',expected='c66b5a0ec75540c0cbc8b39e6c1d611708cc4500c58d1c4523e947b98fe3a272';
  assert.equal(sha(fs.readFileSync(path.join(root,relative.split('?')[0]))),expected);
  const origin=[];
  proxy=createServer(async(req,res)=>{
   try{
    const dest=new URL(req.url,'http://127.0.0.1:'+startPort);
    assert.equal(dest.origin,'http://127.0.0.1:'+startPort);assert.ok(dest.pathname.startsWith(mount));
    const response=await fetch(dest),bytes=Buffer.from(await response.arrayBuffer()),tracked=dest.pathname+dest.search===mount+relative;
    if(tracked)origin.push({url:dest.pathname+dest.search,sha:sha(bytes),status:response.status});
    res.writeHead(response.status,{'Content-Type':response.headers.get('content-type')||'text/plain','Cache-Control':tracked&&response.ok?'public, max-age=3600':'no-store','X-Content-Type-Options':'nosniff'});res.end(bytes);
   }catch(e){res.writeHead(502);res.end('Preview unavailable');}
  });await new Promise((resolve,reject)=>{proxy.once('error',reject);proxy.listen(startPort+2,'127.0.0.1',resolve);});
  const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),page=await ctx.newPage(),errors=errorsFor(page),url=base(startPort+2)+relative;
  const bodyEvents=[],pending=[];
  page.on('response',response=>{if(response.url()===url)pending.push((async()=>{try{bodyEvents.push({status:response.status(),sha:sha(await response.body())});}catch(e){bodyEvents.push({unavailable:e.message});}})());});
  async function cssom(label,start,offset){
   await readyHall(page);await page.evaluate(()=>document.fonts.ready);
   const style=await page.evaluate(url=>{
    const links=[...document.querySelectorAll('link[rel=stylesheet]')].filter(e=>e.href===url);
    const link=links[0],sheet=link?.sheet,coach=document.querySelector('#hall-decision-coach'),summary=coach.querySelector('summary');
    return {count:links.length,href:sheet?.href,disabled:sheet?.disabled,media:link?.media,rules:sheet?[...sheet.cssRules].map(r=>r.cssText):[],border:getComputedStyle(coach).borderInlineStartWidth,minHeight:getComputedStyle(summary).minHeight,coachOpen:coach.open,visible:!!coach.getClientRects().length,resource:performance.getEntriesByName(url,'resource').map(e=>({transferSize:e.transferSize,encodedBodySize:e.encodedBodySize})),revision:document.querySelector('#hall-status').innerText};
   },url);
   assert.equal(style.count,1);assert.equal(style.href,url);assert.equal(style.disabled,false);assert.ok(style.rules.some(s=>s.includes('.hall-decision-coach summary')));assert.equal(style.border,'3px');assert.equal(style.minHeight,'44px');assert.equal(style.coachOpen,false);assert.equal(style.visible,true);
   const rulesHash=sha(JSON.stringify(style.rules)),count=style.rules.length;delete style.rules;
   await page.locator('#hall-decision-coach summary').click();assert.equal(await page.locator('#hall-decision-coach').evaluate(e=>e.open),true);await page.locator('#hall-decision-coach summary').click();assert.equal(await page.locator('#hall-status').innerText(),style.revision);
   await page.locator('[data-action="monitor"]').click();await page.locator('#hall-preview').waitFor({state:'visible'});assert.equal(await page.locator('#hall-status').innerText(),style.revision);await page.locator('#hall-cancel').click();await page.locator('#hall-preview').waitFor({state:'hidden'});assert.equal(await page.locator('#hall-status').innerText(),style.revision);
   await Promise.all(pending);const row={label,style,rulesHash,count,origin:origin.slice(start),bodyEvents:bodyEvents.slice(offset),errors:errors.slice()};report.cache.push(row);save();console.log('D32_CACHE '+JSON.stringify(row));assert.deepEqual(errors,[]);
   for(const o of row.origin)assert.deepEqual([o.status,o.sha],[200,expected]);for(const b of row.bodyEvents)if(b.sha)assert.deepEqual([b.status,b.sha],[200,expected]);
   return row;
  }
  await loaded(page,base(startPort+2)+'business-intelligence/aster-hall-service.html');
  const prime=await cssom('prime',0,0);assert.equal(prime.origin.length,1);assert.ok(prime.bodyEvents.some(b=>b.sha===expected));const originStart=origin.length,offset=bodyEvents.length;
  await page.reload({waitUntil:'load'});const reload=await cssom('reload',originStart,offset);
  assert.equal(reload.origin.length,0,'no reload origin CSS transfer');assert.ok(reload.style.resource.some(e=>e.transferSize===0&&e.encodedBodySize>0),'cache Resource Timing');assert.equal(reload.rulesHash,prime.rulesHash,'same applied CSSOM rules');assert.equal(reload.count,prime.count);
  await ctx.close();
  // Native keyboard only. Each case starts a separate fresh document. The actual
  // target may be an inline link spanning two lines, so inspect client rectangles
  // rather than infer occlusion from its bounding-rectangle union.
  for(const [label,p] of [['baseline',startPort+1],['candidate',startPort]])for(const [width,selector,name] of [[720,'a[href*="source=current&review=1#management-review-guide"]','saved-journals'],[390,'a.home-perspective.showcase-heading[href="approach/"]','methods'],[720,'a[href="business-intelligence/machine-intelligence.html"]','condition']])for(const script of [true,false]){
   const context=await browser.newContext({viewport:{width,height:width===390?844:900},javaScriptEnabled:script,hasTouch:true,reducedMotion:'reduce'});
   const pg=await context.newPage(),errs=errorsFor(pg),row={label,width,name,script};report.focus.push(row);
   try{
    console.log('D32_FOCUS_BEGIN '+JSON.stringify(row));save();await loaded(pg,base(p));console.log('D32_FOCUS_LOADED '+JSON.stringify(row));const target=pg.locator(selector);
    // There may be multiple links to the same route: require the exact label in the tested directory.
    const chosen=name==='condition'?target.filter({hasText:'Review a condition'}):target;
    assert.equal(await chosen.count(),1);
    const href=await chosen.evaluate(e=>e.href);
    let reached=false;
    for(let i=0;i<85;i++){await pg.keyboard.press('Shift+Tab');if(await chosen.evaluate(e=>document.activeElement===e)){row.presses=i+1;reached=true;break;}}
    assert.equal(reached,true,'native reverse target');
    await new Promise(r=>setTimeout(r,150));
    row.geometry=await chosen.evaluate(e=>{const s=getComputedStyle(e),rects=[...e.getClientRects()].map(b=>({x:b.x,y:b.y,w:b.width,h:b.height,hit:[.08,.25,.5,.75,.92].flatMap(f=>[.08,.25,.5,.75,.92].map(g=>{const x=Math.max(0,b.left)+Math.max(0,Math.min(innerWidth,b.right)-Math.max(0,b.left))*f,y=Math.max(0,b.top)+Math.max(0,Math.min(innerHeight,b.bottom)-Math.max(0,b.top))*g;const target=document.elementFromPoint(x,y);return {x,y,own:!!target&&e.contains(target),topmost:target?.tagName||null};}))}));return {focus:e===document.activeElement,focusVisible:e.matches(':focus-visible'),outline:s.outlineStyle,width:s.outlineWidth,offset:s.outlineOffset,rects,headerBottom:document.querySelector('header.site-header').getBoundingClientRect().bottom};});
    assert.ok(row.geometry.focus&&row.geometry.focusVisible&&row.geometry.outline!=='none');
    row.visibleSamples=row.geometry.rects.flatMap(r=>r.hit).filter(h=>h.own).length;
    row.screenshot=label+'-'+width+'-'+name+'-'+script+'.png';await pg.screenshot({path:path.join(out,row.screenshot),timeout:5000});save();
    row.baselineObstruction=label==='baseline'&&row.visibleSamples===0;
    if(label==='candidate')assert.ok(row.visibleSamples>0,'candidate must have some actual clipped client-rectangle sample visible');
    if(row.baselineObstruction)console.log('D32_BASELINE_OBSTRUCTION '+JSON.stringify({name,width,script,visibleSamples:row.visibleSamples,screenshot:row.screenshot}));
    await pg.keyboard.press('Enter');await pg.waitForURL(href,{timeout:15000});row.activation={expected:href,actual:pg.url()};assert.equal(pg.url(),href);
    assert.deepEqual(errs,[]);console.log('D32_FOCUS '+JSON.stringify(row));
   }catch(e){row.failure=e.message;throw e;}finally{await context.close();save();}
  }
  assert.equal(report.focus.length,12,'all matched focus cases executed');
  for(const row of report.focus.filter(r=>r.label==='candidate')){const prior=report.focus.find(r=>r.label==='baseline'&&r.width===row.width&&r.script===row.script&&r.name===row.name);assert.ok(prior&&prior.activation&&row.activation,'both native activations required');assert.ok(row.visibleSamples>0);assert.ok(row.geometry.focus&&row.geometry.focusVisible&&row.geometry.outline!=='none');}
 }finally{save();if(browser)await browser.close();if(proxy)await new Promise(r=>proxy.close(r));for(const s of servers)s.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
