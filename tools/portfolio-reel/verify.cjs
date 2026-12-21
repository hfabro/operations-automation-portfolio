const {spawn}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:7388/';
const full='.portfolio-film-feature video', guide='#how-to-play .living-teaser video';
const movie='portfolio-introduction.mp4', preview='portfolio-film-home.mp4';
const started=(p,sel)=>p.waitForFunction(sel=>{const v=document.querySelector(sel);return v.currentTime>0.15&&!v.paused&&v.readyState>=2},sel);
const paused=(p,sel)=>p.waitForFunction(sel=>document.querySelector(sel).paused,sel);
(async()=>{
 const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,PORT:'7388'},stdio:['ignore','pipe','inherit']});
 let b;
 try {
 await new Promise((res,rej)=>{server.stdout.once('data',res);server.once('error',rej);server.once('exit',rej)});
 b=await chromium.launch({channel:'chrome'});
 for(const [w,h] of [[320,568],[390,844],[1440,900]]){
  const p=await b.newPage({viewport:{width:w,height:h}});
  const requests=[];
  p.on('request',r=>requests.push(r.url()));
  await p.goto(base);
  await started(p,full);
  const hero=p.locator('.portfolio-film-feature');
  const rect=await hero.boundingBox();
  assert(rect&&rect.y>=0&&rect.y+rect.height<=h+1,'main film fits the opening screen');
  assert.equal(await p.locator(full).getAttribute('preload'),'none');
  assert(await p.locator(full).evaluate(v=>v.muted&&v.playsInline&&v.duration>98.2&&v.duration<98.3));
  assert(requests.some(u=>u.includes(movie)));
  if(w===320) assert(!requests.some(u=>u.includes(preview)),'below-fold tutorial not requested on first screen');
  const tutorial=p.getByRole('region',{name:'How to play Aster Works',exact:true});
  const play=tutorial.getByRole('link',{name:'Play Aster Works Living Plant',exact:true});
  assert.equal(await play.getAttribute('href'),'enterprise/living-plant/');
  await p.locator('#how-to-play .living-teaser').evaluate(e=>e.scrollIntoView({block:'start'}));
  await started(p,guide);await paused(p,full);
  assert(await p.locator(guide).evaluate(v=>v.muted&&v.loop&&v.playsInline&&v.duration>46.4&&v.duration<46.6));
  assert(requests.some(u=>u.includes(preview)));
  await p.getByRole('button',{name:'Pause preview',exact:true}).press('Enter');
  await paused(p,guide);
  await p.evaluate(()=>scrollTo(0,0));await started(p,full);
  await p.locator('#how-to-play .living-teaser').evaluate(e=>e.scrollIntoView({block:'start'}));
  await paused(p,full);
  assert(await p.locator(guide).evaluate(v=>v.paused),'manual pause survives scroll away and back');
  await p.getByRole('button',{name:'Play preview',exact:true}).press('Enter');
  await started(p,guide);
  await p.close();console.log(w+'px: both autoplay on visibility, offscreen pause, manual pause and resume');
 }
 for(const options of [{reducedMotion:'reduce'},{javaScriptEnabled:false}]){
  const p=await b.newPage({viewport:{width:390,height:844},...options});
  const requests=[];p.on('request',r=>requests.push(r.url()));
  await p.goto(base);
  assert(await p.locator(full).getAttribute('poster'));
  assert(await p.locator('.living-teaser img').isVisible());
  assert.equal(await p.locator(full).getAttribute('src'),null);
  assert.equal(await p.locator(guide).getAttribute('src'),null);
  assert(!requests.some(u=>u.includes(movie)||u.includes(preview)));
  assert.equal(await p.getByRole('link',{name:'Watch the portfolio film',exact:true}).count(),1);
  if(options.reducedMotion){
   await p.getByRole('button',{name:'Play portfolio film',exact:true}).press('Enter');
   await started(p,full);
   await p.getByRole('button',{name:'Pause portfolio film',exact:true}).press('Enter');
   await paused(p,full);
  }
  await p.close();console.log('Static fallback and intentional playback: '+JSON.stringify(options));
 }
 }finally{if(b)await b.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
