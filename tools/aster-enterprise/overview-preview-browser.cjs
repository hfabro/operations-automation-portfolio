// Focused loopback browser test. Run from the repository root with Chromium and WebKit installed.
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');const assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=process.cwd(), tracked=new Set(require('node:child_process').execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0'));tracked.add('enterprise/gameplay-preview.js');
const mount='/operations-automation-portfolio/';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.mp4':'video/mp4','.json':'application/json','.txt':'text/plain'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://127.0.0.1');if(!u.pathname.startsWith(mount))return res.writeHead(404).end();let f=u.pathname.slice(mount.length);if(!f||f.endsWith('/'))f+='index.html';
if(!tracked.has(f)||f.startsWith('tools/')||!mime[path.extname(f)])return res.writeHead(404).end();
const b=fs.readFileSync(path.join(root,f)), rg=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/),start=rg?Number(rg[1]):0,end=rg&&rg[2]?Math.min(Number(rg[2]),b.length-1):b.length-1;
res.writeHead(rg?206:200,{'Content-Type':mime[path.extname(f)],'Content-Length':end-start+1,'Accept-Ranges':'bytes',...(rg?{'Content-Range':'bytes '+start+'-'+end+'/'+b.length}:{})});res.end(req.method==='HEAD'?null:b.subarray(start,end+1));});
const results=[];
const playing=p=>p.waitForFunction(()=>{const v=document.querySelector('aster-gameplay-preview video');return v&&!v.paused&&v.currentTime>.1},{},{timeout:11000});
const ready=p=>p.waitForFunction(()=>document.querySelector('.factory-session-notice [role=status]')?.textContent.startsWith('Temporary fictional simulation.'));
const monitor=p=>p.locator('#hall-step-actions [data-action=monitor]');
async function test(engine,name,base){
 const b=await engine.launch(name==='Chromium'?{channel:'chrome'}:{});
 try {
 for(const w of [320,390,1440]){
   const p=await b.newPage({viewport:{width:w,height:844}});const bad=[];p.on('pageerror',e=>bad.push(e.message));await p.goto(base+'enterprise/');await ready(p);await playing(p);
   const game=p.getByRole('link',{name:'Play Aster Works Living Plant',exact:true});assert.equal(await game.count(),1);
   assert.equal(new URL(await game.getAttribute('href'),p.url()).href,base+'enterprise/living-plant/');
   const rect=await p.locator('.enterprise-preview-screen').boundingBox(),at=await game.boundingBox();
   assert.ok(rect.y+rect.height<=844&&at.y+at.height<=844,JSON.stringify([rect,at]));
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   const button=p.getByRole('button',{name:'Pause preview'});await button.focus();await p.keyboard.press('Space');await p.getByRole('button',{name:'Play preview'}).waitFor();
   await p.keyboard.press('Space');await playing(p);
   await p.locator('aster-gameplay-preview video').evaluate(v=>{v.currentTime=v.duration-.22});
   await p.waitForFunction(()=>{const v=document.querySelector('aster-gameplay-preview video');return !v.seeking&&v.currentTime<1});
   assert.deepEqual(bad,[]);assert.equal(await p.getByRole('heading',{level:1}).count(),1);results.push({name,w,gameBottom:Math.round(at.y+at.height),clipBottom:Math.round(rect.y+rect.height),autoplay:true,keyboard:true,loop:true});await p.close();
 }
 const quiet=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});await quiet.goto(base+'enterprise/');await ready(quiet);await quiet.getByRole('button',{name:'Play preview'}).waitFor();
 assert.equal(await quiet.locator('aster-gameplay-preview video').getAttribute('src'),null);await quiet.getByRole('button',{name:'Play preview'}).click();await playing(quiet);await quiet.close();
 const plain=await b.newPage({viewport:{width:390,height:844},javaScriptEnabled:false});await plain.goto(base+'enterprise/');assert.ok(await plain.locator('.enterprise-preview-screen img').isVisible());assert.ok(await plain.getByRole('link',{name:'Play Aster Works Living Plant',exact:true}).isVisible());await plain.close();
 const mounted=await b.newPage({viewport:{width:390,height:844}});const media=[];mounted.on('request',r=>{if(r.url().includes('living-plant-preview.mp4'))media.push(r.url())});
 await mounted.goto(base+'business-intelligence/aster-hall-service.html');await ready(mounted);
 await monitor(mounted).click();await mounted.locator('#hall-confirm').click();await mounted.waitForFunction(()=>document.querySelector('#hall-step-heading')?.textContent.includes('Monitoring selected'));
 await mounted.getByRole('link',{name:'Factory overview',exact:true}).click();await ready(mounted);assert.ok(await mounted.locator('.enterprise-preview-screen img').isVisible());assert.equal(await mounted.locator('aster-gameplay-preview video').getAttribute('src'),null);
 const link=mounted.getByRole('link',{name:'Play Aster Works Living Plant',exact:true});const note=mounted.locator('#enterprise-play-note');assert.match(await note.innerText(),/Leaving ends/);
 // Check that staying in the connected host still preserves the seeded record.
 await mounted.goBack();await ready(mounted);assert.match(await mounted.locator('#hall-step-heading').innerText(),/Monitoring selected/);
 await mounted.getByRole('link',{name:'Factory overview',exact:true}).click();await ready(mounted);
 assert.equal(media.length,0,'mounted evidence document must not request preview video'); await link.click();await mounted.waitForURL(base+'enterprise/living-plant/');await mounted.goBack();await ready(mounted);
 if(!(await mounted.locator('#site-evidence').evaluate(el=>el.open)))await mounted.locator('#site-evidence > summary').click();
 await mounted.locator('#site-evidence').getByRole('link',{name:'Review the CA-01 service journey',exact:true}).click();await ready(mounted);await monitor(mounted).waitFor();
 results.push({name,reducedMotion:true,noScript:true,mountedPoster:true,preservedDuringInternalNavigation:true,resetAfterExit:true});await mounted.close();
 }finally{await b.close();}
}
server.listen(0,'127.0.0.1',async()=>{try{const base='http://127.0.0.1:'+server.address().port+mount;for(const [e,n] of [[chromium,'Chromium'],[webkit,'WebKit']])await test(e,n,base);console.log(JSON.stringify(results));}catch(e){console.error(JSON.stringify(results));console.error(e);process.exitCode=1}finally{server.close()}});
