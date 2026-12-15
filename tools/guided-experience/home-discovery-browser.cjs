'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events'),{randomInt}=require('node:crypto');
const playwright=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const engine=process.env.BROWSER_ENGINE||'chromium',root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'tmp/home-discovery'),port=randomInt(7300,7600),mount='/operations-automation-portfolio',base='http://127.0.0.1:'+port+mount+'/';
const snap=p=>p.evaluate(()=>({local:{...localStorage},session:{...sessionStorage}}));
const profiles=[{width:320,height:844},{width:390,height:844},{width:768,height:900},{width:1440,height:900}];
const queryCases=[['credentials','about/#credentials'],['resume','resume/'],['workplace capacity','work/workplace-planning/studio.html#workspace'],['cmms lifecycle','demos/cmms-lifecycle/'],['executive evidence','enterprise/executive/'],['management review','business-intelligence/management-overview.html?review=1#management-review-guide'],['data and methods','business-intelligence/data-and-methods.html'],['trace facility utilities','work/industrial-facility/#workbench']];
const noScenes=url=>!/scene\.bundle|\/vendor\/|three\.(?:module|core)/.test(url);
async function screen(page){
 if(!process.env.AXE_CORE_PATH)return [];
 await page.evaluate(fs.readFileSync(process.env.AXE_CORE_PATH,'utf8'));
 return page.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})));
}
async function profile(browser,p,theme='light',forcedColors='none',javascript=true){
 const context=await browser.newContext({viewport:p,hasTouch:p.width<=390,javaScriptEnabled:javascript,reducedMotion:'reduce',colorScheme:theme,forcedColors});
 const page=await context.newPage(),errors=[],requests=[],steps=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',q=>requests.push(q.url()));
 try{
 const resp=await page.goto(base,{waitUntil:'load',timeout:30000});assert.equal(resp.status(),200);
 const opener=page.locator('[data-discovery-open]'),dialog=page.locator('#portfolio-discovery'),input=page.locator('#discovery-query');
 const layout=await page.evaluate(()=>({width:innerWidth,documentWidth:document.documentElement.scrollWidth,facilityTop:document.querySelector('.home-aster h2').getBoundingClientRect().top,proofBottom:document.querySelector('.home-experience').getBoundingClientRect().bottom,opener:document.querySelector('[data-discovery-open]').getBoundingClientRect().toJSON()}));
 assert.ok(layout.documentWidth<=p.width+1,JSON.stringify(layout));
 assert.ok(await page.locator('.home-position').getByRole('link',{name:'Try a business challenge'}).isVisible());
 if(!javascript){assert.equal(await opener.isVisible(),false);assert.equal(await dialog.isVisible(),false);await page.locator('.home-position').getByRole('link',{name:'View résumé'}).click();await page.waitForURL(base+'resume/');return {profile:p,theme,forcedColors,javascript,passed:true,layout,errors,requests:requests.length};}
 assert.ok(await opener.isVisible());
 assert.ok(layout.opener.bottom<=p.height+1,'finder opening viewport: '+JSON.stringify(layout));
 assert.ok(layout.facilityTop<p.height,'facility below opening viewport: '+JSON.stringify(layout));
 if(p.width===1440)assert.ok(layout.proofBottom<=p.height+1,'career proof below opening viewport');
 const before=await snap(page);const initialRequests=requests.length;
 if(engine==='chromium'&&theme==='light'&&forcedColors==='none'&&[390,1440].includes(p.width))await page.screenshot({path:path.join(out,'home-'+p.width+'.png'),animations:'disabled'});
 await opener.press('Enter');await dialog.waitFor({state:'visible'});assert.equal(await input.evaluate(e=>document.activeElement===e),true);
 assert.ok(await dialog.evaluate(d=>d.matches(':modal')));assert.equal(await page.locator('[data-discovery-item]').count(),65);
 const geometry=await dialog.evaluate(d=>{const b=d.getBoundingClientRect(),list=d.querySelector('.discovery-results');return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:innerWidth,height:innerHeight,listHeight:list.clientHeight,listScroll:list.scrollHeight};});
 assert.ok(geometry.left>=0&&geometry.right<=p.width+1&&geometry.top>=0&&geometry.bottom<=p.height+1,JSON.stringify(geometry));assert.ok(geometry.listScroll>geometry.listHeight);
 for(const [q,target] of queryCases){await input.fill(q);const result=dialog.locator('li:not([hidden]) a').filter({visible:true});const matches=await result.evaluateAll(xs=>xs.map(x=>x.getAttribute('href')));assert.ok(matches.includes(target),q+' missing '+target+' '+JSON.stringify(matches));steps.push({q,target,count:matches.length});}
 await input.fill('no_such_experience_000');assert.ok(await dialog.locator('[data-discovery-empty]').isVisible());assert.equal(await dialog.locator('li:not([hidden])').count(),0);
 await dialog.locator('[data-discovery-clear]').click();assert.equal(await input.inputValue(),'');assert.equal(await dialog.locator('li:not([hidden])').count(),65);
 await input.fill('workplace capacity');await input.press('Escape');await dialog.waitFor({state:'hidden',timeout:5000});await page.waitForFunction(()=>document.activeElement===document.querySelector('[data-discovery-open]'));
 await opener.press('Enter');assert.equal(await input.inputValue(),'workplace capacity');await dialog.locator('[data-discovery-close]').press('Escape');await dialog.waitFor({state:'hidden',timeout:5000});await page.waitForFunction(()=>document.activeElement===document.querySelector('[data-discovery-open]'));
 await opener.press('Enter');assert.equal(await input.inputValue(),'workplace capacity');await dialog.locator('[data-discovery-close]').click();await dialog.waitFor({state:'hidden',timeout:5000});await page.waitForFunction(()=>document.activeElement===document.querySelector('[data-discovery-open]'));
 if(p.width<=390)await opener.tap();else await opener.click();assert.equal(await input.inputValue(),'workplace capacity');await dialog.locator('[data-discovery-clear]').click();
 const axe=await screen(page);assert.deepEqual(axe,[]);
 if(engine==='chromium'&&theme==='light'&&forcedColors==='none'&&[390,1440].includes(p.width)){await page.screenshot({path:path.join(out,'finder-'+p.width+'.png'),animations:'disabled'});await input.fill('workplace');await page.screenshot({path:path.join(out,'finder-results-'+p.width+'.png'),animations:'disabled'});}
 await input.fill('credentials');assert.deepEqual(await snap(page),before);assert.ok(requests.slice(initialRequests).every(noScenes));assert.ok(requests.slice(initialRequests).every(x=>x.startsWith(base)));
 await dialog.locator('li:not([hidden]) a[href="about/#credentials"]').press('Enter');await page.waitForURL(base+'about/#credentials');assert.equal(await page.locator('#credentials').count(),1);
 await page.goBack({waitUntil:'domcontentloaded'});await page.waitForURL(base);assert.equal(await dialog.isVisible(),false);assert.deepEqual(await snap(page),before);
 assert.deepEqual(errors,[]);assert.ok(requests.every(noScenes));assert.ok(requests.every(x=>x.startsWith(base)));
 return {profile:p,theme,forcedColors,javascript,passed:true,layout,geometry,steps,axe,errors,requests:requests.length,storageUnchanged:true};
 }catch(e){await page.screenshot({path:path.join(out,'failure-'+engine+'-'+p.width+'-'+theme+'-'+forcedColors+'.png'),timeout:10000}).catch(()=>{});return {profile:p,theme,forcedColors,javascript,passed:false,error:String(e.message).slice(0,1200),steps,errors};}
 finally{await context.close();}
}
(async()=>{fs.mkdirSync(out,{recursive:true});const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
try{await once(server.stdout,'data');const browser=await playwright[engine].launch();const report=[];try{for(const p of profiles)report.push(await profile(browser,p));report.push(await profile(browser,profiles[1],'dark'));report.push(await profile(browser,profiles[1],'light','active'));report.push(await profile(browser,profiles[1],'light','none',false));}finally{await browser.close();}
fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({engine,report,limitations:['Scripted browser checks, not independent user testing or native AT','Known queries not human findability measurements']},null,2)+'\n');console.log(JSON.stringify(report.map(x=>({profile:x.profile,theme:x.theme,forcedColors:x.forcedColors,javascript:x.javascript,passed:x.passed,error:x.error,layout:x.layout}))));
assert.ok(report.every(x=>x.passed),'profile failures retained in report');console.log('PASS '+engine+' '+report.length+' discovery profiles');
}finally{server.kill();}})().catch(e=>{console.error(e);process.exitCode=1});
