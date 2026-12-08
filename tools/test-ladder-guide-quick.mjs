import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=fileURLToPath(new URL('../',import.meta.url)),port=process.env.TEST_PORT||'4193',base=process.env.SITE_URL||`http://127.0.0.1:${port}`;
let server;
if(!process.env.SITE_URL){server=spawn(process.execPath,[fileURLToPath(new URL('./serve.mjs',import.meta.url))],{cwd:root,env:{...process.env,PORT:port},stdio:['ignore','pipe','pipe']});await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',code=>reject(Error(`Preview exited ${code}`)));});}
const browser=await chromium.launch({headless:true,...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{})});
try {
 for(const viewport of [{width:320,height:812},{width:375,height:812},{width:640,height:360}]){
  const context=await browser.newContext({viewport,hasTouch:true,isMobile:true}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/demos/ladder-inspection/');await page.locator('[data-lq-mounted=true]').waitFor();await page.locator('[data-lq-qr]').tap();
  for(const [field,value] of Object.entries({frame:'defect',standing:'clear',contact:'clear',marking:'clear',connection:'clear',hold:'no'}))await page.locator('[data-lq-answer="'+field+'"][value="'+value+'"]').check();await page.locator('[data-lq-evidence]').check();await page.locator('[data-lq-ack]').check();await page.locator('[data-lq-prepare=inspect]').tap();await page.locator('[data-lq-confirm]').scrollIntoViewIfNeeded();const b=await page.locator('[data-lq-confirm]').boundingBox();assert.ok(b&&b.x>=0&&b.x+b.width<=viewport.width+1&&b.y>=0&&b.y+b.height<=viewport.height+1);await page.locator('[data-lq-confirm]').tap();assert.equal(await page.locator('#lq-stage').innerText(),'Independent disposition');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS: native ladder progression and unobscured confirmation at 320/375px and landscape');
} finally {await browser.close();if(server)server.kill();}
