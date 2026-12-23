const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const [stage,out]=process.argv.slice(2),base='https://preview.invalid/operations-automation-portfolio/';
const mimes={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4','.woff2':'font/woff2'};
const scenes=['arrival','receiving','production','utilities','quality','office'];
fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({channel:'chrome'});let receipts=[];try{
for(const width of [320,390,768,1440]){
for(const tour of [false,true]){
const viewport={width,height:width===320?568:width===390?844:width===768?1024:900};
const p=await b.newPage({viewport,reducedMotion:'reduce',colorScheme:width===768?'dark':'light'});const errors=[];
p.on('pageerror',e=>errors.push(String(e)));p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))errors.push(r.status()+' '+r.url())});
await p.route('**/*',async r=>{if(!r.request().url().startsWith(base))return r.abort();let f=path.join(stage,'site',decodeURIComponent(new URL(r.request().url()).pathname.split('/operations-automation-portfolio/')[1]));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f))return r.fulfill({status:404,body:'missing'});return r.fulfill({path:f,contentType:mimes[path.extname(f)]||'application/octet-stream'});});
const pre=tour?'':'tour-';await p.goto(base+(tour?'walkthrough/':''),{waitUntil:'domcontentloaded'});
assert.equal(await p.locator('h1').count(),1);assert.equal(await p.locator('main').count(),1);
assert.equal(await p.locator(tour?'main a[href="../enterprise/living-plant/"]':'main a[href="enterprise/living-plant/"]').count(),1);
if(!tour){assert.equal(await p.locator('video').count(),2);assert.equal(await p.locator('main > section.aster-tutorial + section.home-factory-tour').count(),1);assert.equal(await p.locator('.aster-tutorial .launch').count(),1);}
for(const scene of scenes){const id=pre+scene;await p.locator('#'+id).evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));
await p.waitForFunction(s=>document.querySelector('.stage').dataset.rendered===s,scene,{timeout:15000});
const action=p.locator('.stage-action');if(scene==='arrival')assert(await action.isHidden());else{assert(await action.isVisible());const exact=await p.locator('#'+id+' .primary').evaluate(e=>e.href);assert.equal(await action.evaluate(e=>e.href),exact);}
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),scene+' overflow');}
await p.locator('.tour-menu summary').focus();await p.keyboard.press('Enter');await p.locator('.tour-route a[href="#'+pre+'arrival"]').focus();await p.keyboard.press('Enter');await p.waitForFunction(()=>document.querySelector('.stage').dataset.rendered==='arrival');
assert(await p.locator('.stage-action').isHidden());
if(!tour){if(!(await p.locator('.home-index a[href="#selected-work"]').isVisible())){await p.locator('.home-index summary').focus();await p.keyboard.press('Enter');}await p.locator('.home-index a[href="#selected-work"]').click();await p.waitForFunction(()=>document.querySelector('#selected-work').closest('details').open);assert(await p.locator('#selected-work').isVisible());}
assert.equal(errors.length,0,errors.join('\n'));receipts.push({viewport,tour,allSix:true,keyboard:true,noOverflow:true});if(width===390)await p.screenshot({path:path.join(out,tour?'tour-390.png':'home-390.png')});await p.close();}
}
for(const tour of [false,true]){let p=await b.newPage({viewport:{width:390,height:844},javaScriptEnabled:false});await p.route('**/*',async r=>{if(!r.request().url().startsWith(base))return r.abort();let f=path.join(stage,'site',decodeURIComponent(new URL(r.request().url()).pathname.split('/operations-automation-portfolio/')[1]));if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');return fs.existsSync(f)?r.fulfill({path:f,contentType:mimes[path.extname(f)]||'application/octet-stream'}):r.fulfill({status:404,body:'missing'});});await p.goto(base+(tour?'walkthrough/':''));assert.equal(await p.locator(tour?'main a[href="../enterprise/living-plant/"]':'main a[href="enterprise/living-plant/"]').count(),1);assert(await p.locator('.stage-action').isHidden());if(!tour){await p.locator('.tour-evidence').first().locator('summary').click();assert(await p.locator('#selected-work').isVisible());}receipts.push({noJS:true,tour,launch:true});await p.close();}
}finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(receipts,null,2));await b.close();}console.log('Passed '+receipts.length+' cases, all six scenes per supported viewport and native no-JS links.');})().catch(e=>{console.error(e);process.exitCode=1});
