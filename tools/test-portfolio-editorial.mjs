import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {selectBrowser} from './browser-engine.mjs';
const selection=selectBrowser(createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright'));
const port=process.env.TEST_PORT||'4268',base='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,PORT:port},stdio:['ignore','pipe','inherit']});
let browser;
try {
 await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',no)});
 browser=await selection.type.launch(selection.options);
 for(const width of [320,390,1440]){
  for(const javaScriptEnabled of [true,false]){
   const p=await browser.newPage({viewport:{width,height:width===320?568:844},javaScriptEnabled,reducedMotion:'reduce'});
   const failed=[];p.on('response',r=>{if(r.status()>=400)failed.push(r.url())});p.on('pageerror',e=>failed.push(e.message));
   await p.goto(base+'/');
   const play=p.getByRole('link',{name:'Play Aster Works Living Plant',exact:true});await play.waitFor();
   assert.equal(new URL(await play.getAttribute('href'),p.url()).pathname,'/enterprise/living-plant/');
   const box=await play.boundingBox();assert.ok(box.y>=0&&box.y+box.height<=p.viewportSize().height,'Play in opening viewport');
   assert.equal(await p.locator('main video').count(),1);
   assert.equal(await p.locator('.living-teaser img').isVisible(),true);
   assert.equal(await p.locator('.living-teaser video').getAttribute('src'),null);
   assert.equal(await p.locator('img[src*="industrial-gallery"]').count(),0);
   assert.equal(await p.locator('#industrial-illustration').getAttribute('href'),'work/industrial-facility/#workbench');
   assert.ok(await p.locator('#component-explorer').count());
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await p.goto(base+'/#selected-demos');
   const shelf=p.locator('details.picks');
   if(!javaScriptEnabled && !await shelf.evaluate(el=>el.open))await shelf.locator('summary').click();
   assert.equal(await p.locator('[data-showcase-kind]:visible').count(),6);
   await p.goto(base+'/#connected-bi');
   if(!javaScriptEnabled){
     const poster=p.locator('#connected-bi img');
     await poster.scrollIntoViewIfNeeded();
     await p.waitForFunction(()=>document.querySelector('#connected-bi img').naturalWidth>0);
   }
   await p.goto(base+'/work/');assert.equal(await p.locator('[data-work-kind]').count(),17);
   assert.equal(await p.locator('#featured-work').count(),1);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   if(javaScriptEnabled){await p.locator('[data-work-filter="implemented"]').click();assert.equal(await p.locator('[data-work-kind]:visible').count(),5);assert.equal(await p.locator('#featured-work').isVisible(),true);}
   assert.deepEqual(failed,[]);
   console.log('PASS',selection.name,width,javaScriptEnabled?'JS':'no JS');await p.close();
  }
 }
 if(selection.name==='chromium'){
  const p=await browser.newPage({viewport:{width:390,height:844}});
  await p.goto(base+'/');const pause=p.getByRole('button',{name:'Pause preview',exact:true});
  await pause.waitFor();await pause.click();await p.getByRole('button',{name:'Play preview',exact:true}).waitFor();
  console.log('PASS Chromium autoplay and pause');
 }
} finally {await browser?.close();server.kill();}
