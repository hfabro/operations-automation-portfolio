'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn,execFileSync}=require('node:child_process'),{once}=require('node:events'),{createHash,randomInt}=require('node:crypto');
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),engine=process.env.BROWSER_ENGINE,sha='93b31288a15bf4bfd67f5264d29651913f435469',tree='988e0a2784097be4424907372bf18d4a0300033f';
const git=(...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),sha);assert.equal(git('rev-parse','HEAD^{tree}'),tree);
const playwright=require(process.env.PLAYWRIGHT_MODULE),hash=s=>createHash('sha256').update(s).digest('hex'),expected='89568aeef8f5e0821dd075f329c588648637ca51474017c394e06433903b41b1',port=randomInt(7300,7600),mount='/operations-automation-portfolio',base='http://127.0.0.1:'+port+mount+'/';
const profiles=[{width:320,height:844},{width:390,height:844},{width:768,height:900},{width:1440,height:900}];
async function inspect(browser,p,javaScriptEnabled=true,colorScheme='light'){
 const ctx=await browser.newContext({viewport:p,javaScriptEnabled,colorScheme,reducedMotion:'reduce',acceptDownloads:false}),page=await ctx.newPage(),errors=[],downloads=[],records=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('download',d=>downloads.push(d.suggestedFilename()));
 try{
 for(const route of ['resume/','enterprise/']){
  const res=await page.goto(base+route,{waitUntil:'domcontentloaded'});assert.equal(res.status(),200,route);
  await page.evaluate(()=>document.fonts.ready);
  const info=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,h1:document.querySelector('h1')?.textContent,transfers:[...document.querySelectorAll('a[download],input[type=file],a[href$=".pdf"],a[href$="catalog-v1.json"]')].map(e=>e.outerHTML)}));
  assert.ok(info.h1);assert.ok(info.scroll<=info.width+1,JSON.stringify(info));assert.deepEqual(info.transfers,[]);
  if(route==='resume/'){const article=page.locator('#resume-content');assert.ok(await article.isVisible());assert.equal(hash((await article.textContent()).replace(/\s+/g,' ').trim()),expected);assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex');}
  else assert.ok(await page.getByRole('link',{name:'Inspect source records and methods'}).isVisible());
  let violations=[];
  if(javaScriptEnabled&&process.env.AXE_CORE_PATH){await page.evaluate(fs.readFileSync(process.env.AXE_CORE_PATH,'utf8'));violations=await page.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})));assert.deepEqual(violations,[]);}
  if(engine==='chromium'&&javaScriptEnabled&&colorScheme==='light'&&[390,1440].includes(p.width)){await page.screenshot({path:path.join(out,route.replace('/','')+'-'+p.width+'.png'),animations:'disabled'});if(route==='resume/'){await page.locator('#resume-history').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,'resume-history-'+p.width+'.png'),animations:'disabled'});}}
  records.push({route,...info,violations});
 }
 assert.deepEqual(errors,[]);assert.deepEqual(downloads,[]);return {p,javaScriptEnabled,colorScheme,passed:true,records,errors,downloads};
 }catch(e){return {p,javaScriptEnabled,colorScheme,passed:false,records,errors,downloads,error:e.message};}finally{await ctx.close();}
}
(async()=>{fs.mkdirSync(out,{recursive:true});const server=spawn(process.execPath,[path.join(root,'tools/serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','inherit']});
try{await once(server.stdout,'data');const browser=await playwright[engine].launch(),results=[];try{for(const p of profiles)results.push(await inspect(browser,p));results.push(await inspect(browser,profiles[1],false));results.push(await inspect(browser,profiles[1],true,'dark'));}finally{await browser.close();}
const report={sha,tree,engine,results,limitations:['Two scoped visitor routes only; not global transfer or storage retirement','Automated responsive, text and axe checks do not establish human or physical-device acceptance']};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(results.map(x=>({p:x.p,javaScriptEnabled:x.javaScriptEnabled,colorScheme:x.colorScheme,passed:x.passed,error:x.error}))));assert.ok(results.every(x=>x.passed));console.log('PASS '+engine+' '+results.length+' two-route profiles');
}finally{server.kill();}})().catch(e=>{console.error(e);process.exitCode=1});
