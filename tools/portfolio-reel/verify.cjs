const {spawn}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE);
const assert=require('node:assert/strict');
(async()=>{
 const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,PORT:'7388'},stdio:['ignore','pipe','inherit']});
 let b;
 try {
 await new Promise((res,rej)=>{server.stdout.once('data',res);server.once('error',rej);server.once('exit',rej)});
 b=await chromium.launch({channel:'chrome'});
 for(const [w,h] of [[320,568],[390,844],[1440,900]]){
  const p=await b.newPage({viewport:{width:w,height:h}});
  const requests=[];
  p.on('request',req=>requests.push(req.url()));
  await p.goto('http://127.0.0.1:7388/');
  const main=p.locator('.opening .portfolio-film-feature');
  const mainBox=await main.boundingBox();
  assert(mainBox&&mainBox.y>=0&&mainBox.y+mainBox.height<=h+1,'main film fits the opening screen');
  assert.equal(await main.locator('video').getAttribute('preload'),'none');
  const tutorial=p.getByRole('region',{name:'How to play Aster Works',exact:true});
  const v=tutorial.locator('video'), f=tutorial.locator('.living-teaser');
  await f.scrollIntoViewIfNeeded();
  await p.waitForFunction(()=>{const v=document.querySelector('.living-teaser video');return v.currentTime>0.15&&v.readyState>=2});
  assert(await v.evaluate(v=>v.muted&&v.loop&&v.playsInline&&v.duration>=46.45&&v.duration<=46.55));
  const play=p.getByRole('link',{name:'Play Aster Works Living Plant',exact:true});
  assert.equal(await play.getAttribute('href'),'enterprise/living-plant/');
  const boxes=await Promise.all([play.boundingBox(),f.boundingBox()]);
  assert(boxes.every(r=>r.x>=0&&r.x+r.width<=w+1),JSON.stringify({w,boxes}));
  assert.equal(await tutorial.getByRole('link',{name:'Play Aster Works Living Plant',exact:true}).count(),1);
  await p.getByRole('button',{name:'Pause preview'}).focus();await p.keyboard.press('Enter');await p.getByRole('button',{name:'Play preview'}).waitFor();
  assert(!requests.some(url=>url.includes('/portfolio-introduction.mp4')),'full film is not requested during Home autoplay');
  const film=p.getByRole('link',{name:'Watch the portfolio film',exact:true});
  assert.equal(await film.getAttribute('href'),'assets/showcase/portfolio-introduction.mp4?v=690dcce48ab50290');
  if(w===1440){
   // Earlier keyboard activation in this document permits native media play.
   await main.locator('video').evaluate(v=>v.play());
   await p.waitForFunction(()=>document.querySelector('.portfolio-film-feature video').currentTime>0.15);
   assert(requests.some(url=>url.includes('/portfolio-introduction.mp4')));
  }
  if(w===390){
   const [response]=await Promise.all([
    p.waitForResponse(r=>r.url().includes('/portfolio-introduction.mp4')),
    film.press('Enter')
   ]);
   assert([200,206].includes(response.status()));
   assert.equal(response.headers()['content-type'],'video/mp4');
  }
  await p.close();console.log(w+'px: autoplay and keyboard Pause fit; full film remains on demand');
 }
 for(const options of [{reducedMotion:'reduce'},{javaScriptEnabled:false}]){
  const p=await b.newPage(options);
  await p.goto('http://127.0.0.1:7388/');
  assert(await p.getByRole('link',{name:'Watch the portfolio film',exact:true}).count()===1);
  assert(await p.locator('.living-teaser img').isVisible());assert.equal(await p.locator('.living-teaser video').getAttribute('src'),null);
  await p.close();console.log('Static fallback: '+JSON.stringify(options));
 }
 }finally{if(b)await b.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
