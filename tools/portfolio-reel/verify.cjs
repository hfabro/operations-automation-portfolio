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
  await p.goto('http://127.0.0.1:7388/');
  const v=p.locator('.living-teaser video'), f=p.locator('.living-teaser');
  await p.waitForFunction(()=>{const v=document.querySelector('.living-teaser video');return v.currentTime>0.15&&v.readyState>=2});
  assert(await v.evaluate(v=>v.muted&&v.loop&&v.playsInline&&v.duration>=39.35&&v.duration<=39.45));
  const play=p.getByRole('link',{name:'Play Aster Works Living Plant',exact:true});
  assert.equal(await play.getAttribute('href'),'enterprise/living-plant/');
  const boxes=await Promise.all([play.boundingBox(),f.boundingBox()]);
  assert(boxes.every(r=>r.x>=0&&r.x+r.width<=w+1&&r.y>=0&&r.y+r.height<=h+1),JSON.stringify({w,boxes}));
  await p.getByRole('button',{name:'Pause preview'}).focus();await p.keyboard.press('Enter');await p.getByRole('button',{name:'Play preview'}).waitFor();
  await p.close();console.log(w+'px: autoplay, keyboard pause, preview and simulator CTA fit');
 }
 for(const options of [{reducedMotion:'reduce'},{javaScriptEnabled:false}]){
  const p=await b.newPage(options);
  await p.goto('http://127.0.0.1:7388/');
  assert(await p.locator('.living-teaser img').isVisible());assert.equal(await p.locator('.living-teaser video').getAttribute('src'),null);
  await p.close();console.log('Static fallback: '+JSON.stringify(options));
 }
 }finally{if(b)await b.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
