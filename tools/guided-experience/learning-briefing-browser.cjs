'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{randomInt}=require('node:crypto'),{join}=require('node:path'),{readFile,mkdir}=require('node:fs/promises'),{pathToFileURL}=require('node:url');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright'),port=randomInt(9601,9799),base='http://127.0.0.1:'+port+'/operations-automation-portfolio',route='/demos/toolbox-talks/';
(async()=>{
 const model=await import('../../scripts/learning-assurance.mjs');const topic=model.topics[0];
 const server=spawn(process.execPath,[join(__dirname,'../serve.mjs')],{env:{...process.env,PORT:String(port),BASE_PATH:'/operations-automation-portfolio'},stdio:['ignore','pipe','inherit']});let browser;
 const value=(p,i)=>p.locator('.ops-kpi').nth(i).locator('strong').innerText(),click=(p,x)=>p.locator('[data-la-'+x+']').click();
 const audit=async p=>{assert.ok(process.env.AXE_CORE_PATH);await p.evaluate(await readFile(process.env.AXE_CORE_PATH,'utf8'));const v=await p.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));assert.deepEqual(v,[])};
 const journey=async(p,width,out=null,portable=false)=>{
  await p.locator('[data-la-mounted=true]').waitFor();assert.ok(await p.locator('[data-la-launch]').isVisible());assert.equal(await p.locator('[data-la-answer]').count(),0);
  const photo=p.locator('.la-brief-image img');await photo.evaluate(e=>e.decode());assert.ok(await photo.evaluate(e=>e.naturalWidth>0));if(!portable)assert.match(await photo.evaluate(e=>e.currentSrc),width<=650?/crew-briefing-phone\.webp$/:/crew-briefing-desktop\.webp$/);else assert.match(await photo.evaluate(e=>e.currentSrc),/^data:image\/webp;base64,/);
  if(out)await p.locator('[data-la-launch]').screenshot({path:join(out,'crew-opening-'+width+'.png')});
  if(!portable)await audit(p);
  await p.locator('[data-la-brief-action="crew"]').press('Enter');assert.ok(await p.locator('[data-la-group]').isVisible());assert.ok(await p.locator('#la-group-heading').evaluate(e=>e===document.activeElement));
  assert.equal(await p.locator('[data-la-group-reading] article[lang=en] p').last().innerText(),topic.reading.en);assert.equal(await p.locator('[data-la-group-reading] article[lang=es] p').last().innerText(),topic.reading.es);
  await p.locator('#la-brief-topic').selectOption(model.topics[1].id);assert.equal(await p.locator('[data-la-group-reading] article[lang=es] p').last().innerText(),model.topics[1].reading.es);await p.locator('#la-brief-topic').selectOption(topic.id);
  if(out)await p.locator('[data-la-group]').screenshot({path:join(out,'crew-bilingual-'+width+'.png')});
  if(!portable)await audit(p);
  await p.locator('#admin').click();assert.equal(await value(p,1),'3');assert.match(await p.locator('[data-la-freshness]').innerText(),/Snapshot revision 0.*Operational revision 0/);await click(p,'refresh');assert.equal(await value(p,1),'3');
  await p.goBack();await p.locator('[data-la-group]').waitFor();assert.equal(await p.locator('[data-la-answer]').count(),0);
  await p.locator('[data-la-group] [data-la-brief-action="individual"]').click();assert.ok(await p.locator('[data-la-open]').isVisible());assert.equal(await p.locator('[data-la-answer]').count(),0);assert.equal(await p.locator('#la-topic').inputValue(),topic.id);await p.locator('[data-la-brief-back]').click();assert.ok(await p.locator('[data-la-launch]').isVisible());
  await p.locator('[data-la-launch] [data-la-brief-action="individual"]').press('Enter');assert.ok(await p.locator('[data-la-open]').isVisible());assert.equal(await p.locator('[data-la-answer]').count(),0);await p.locator('#la-language').selectOption(width<=768?'es':'en');await click(p,'open');assert.equal(await p.locator('[data-la-answer]').count(),15);
  for(const [i,q] of topic.questions.entries())await p.locator('[data-la-answer="'+i+'"][value="'+q.correct+'"]').check();
  await p.locator('[data-la-ack]').check();await click(p,'prepare');await click(p,'cancel');assert.ok(await p.locator('[data-la-ack]').isChecked());await click(p,'prepare');await click(p,'confirm');assert.match(await p.locator('#la-stage').innerText(),/Completion recorded|Finalización registrada/);assert.match(await p.locator('article[lang]').innerText(),/100%/);
  await p.locator('#admin').click();assert.equal(await value(p,1),'3');assert.match(await p.locator('[data-la-freshness]').innerText(),/Stale/);await click(p,'refresh');assert.equal(await value(p,1),'4');assert.equal(await value(p,6),'95.0%');assert.match(await p.locator('[data-la-freshness]').innerText(),/Current/);const seat=p.locator('tbody tr').filter({hasText:'LA-SEAT-A'});assert.match(await seat.innerText(),/Complete.*100%.*1\s*(English|Español)/s);
  if(out&&width===1440)await p.locator('[data-la-stage]').screenshot({path:join(out,'crew-completion-'+width+'.png')});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 };
 try{await new Promise((ok,no)=>{server.stdout.once('data',ok);server.once('error',no);server.once('exit',c=>no(Error('server '+c)))});
 const out=process.env.BRIEF_CAPTURE;if(out)await mkdir(out,{recursive:true});
 for(const engine of ['chromium','firefox','webkit']){
 browser=await pw[engine].launch(engine==='chromium'&&process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{});
 for(const width of [320,390,768,1440])for(const colorScheme of ['light','dark']){
 const c=await browser.newContext({viewport:{width,height:900},colorScheme,reducedMotion:'reduce',hasTouch:width<768}),p=await c.newPage(),errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));await p.goto(base+route);await journey(p,width,out&&engine==='chromium'&&colorScheme==='light'&&[390,1440].includes(width)?out:null);assert.deepEqual(errors,[]);assert.ok(requests.every(u=>u.startsWith(base+'/')));await p.reload();await p.locator('#admin[aria-pressed=true]').waitFor();assert.equal(await value(p,1),'3');console.log('BRIEFING_PASS '+engine+' '+width+' '+colorScheme);await c.close();
 }
 const plain=await browser.newPage({javaScriptEnabled:false});await plain.goto(base+route+'#admin');assert.match(await plain.locator(':target').innerText(),/No record has been created/);assert.equal(await plain.locator('[data-la-briefing]').isVisible(),false);await plain.close();
 if(engine==='chromium'&&process.env.BRIEF_PORTABLE){const c=await browser.newContext({offline:true,viewport:{width:390,height:844}}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(process.env.BRIEF_PORTABLE).href);await journey(p,390,null,true);assert.deepEqual(errors,[]);await c.close();console.log('BRIEFING_OFFLINE_PASS')}
 await browser.close();browser=null;
 }
 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});

