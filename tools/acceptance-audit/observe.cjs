const {execFileSync}=require('node:child_process');
const {readFile,writeFile}=require('node:fs/promises');
const {performance}=require('node:perf_hooks');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const base='https://hfabro.github.io/operations-automation-portfolio/';
const ref='https://www.aboutamazon.com/amazon-ergo';
const out='tmp/acceptance/';
const files=execFileSync('git',['ls-files','*.html'],{encoding:'utf8'}).trim().split(/\r?\n/).filter(f=>!f.startsWith('tools/'));
const routes=files.map(f=>f.replace(/(^|\/)index\.html$/,'$1'));
const products=routes.filter(f=>/^demos\/[^/]+\/$/.test(f));
const key=['','work/','demos/','smart-factory/','business-intelligence/','about/','resume/','approach/','work/industrial-facility/','work/repair-or-replace/'];
const record={routes:[],issues:[],links:[],demos:[],tasks:[],engines:[],accessibility:[],perf:[],benchmark:[]};
const save=()=>writeFile(out+'observations.json',JSON.stringify(record,null,2));
const issue=(where,e)=>record.issues.push({where,message:e.message?.split('\n').slice(0,4).join(' ')||String(e)});
async function open(p,route) {
 const r=await p.goto(base+route,{waitUntil:'domcontentloaded',timeout:15000});
 if(r && r.status()>=400 && route!=='404.html') throw Error('HTTP '+r.status());
}
const tidy=s=>s.trim().replace(/\s+/g,' ');
async function checks(b) {
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
 const linkMap=new Map();
 for(const route of routes) {
  try{
   await open(p,route);
   const result=await p.evaluate(()=>({title:document.querySelector('h1')?.innerText??'',width:document.documentElement.scrollWidth,ids:[...document.querySelectorAll('[id]')].map(e=>e.id),links:[...document.links].map(x=>({href:x.href,label:x.textContent.trim().replace(/\s+/g,' ')}))}));
   record.routes.push({route,title:tidy(result.title),width:result.width});
   linkMap.set(new URL(route,base).pathname,result.ids);
   record.links.push(...result.links.map(x=>({route,...x})));
  }catch(e){issue(route,e);}
 }
 record.unresolved=record.links.filter(x=>x.href.startsWith(base)).filter(x=>{
  const u=new URL(x.href);
  return u.hash && linkMap.has(u.pathname) && !linkMap.get(u.pathname).includes(decodeURIComponent(u.hash.slice(1)));
 });
 record.uncatalogued=[...new Set(record.links.map(x=>x.href).filter(h=>h.startsWith(base)).map(h=>new URL(h).pathname))].filter(p=>!linkMap.has(p)&&!p.endsWith('/index.html')&&!/\.(pdf|csv|md|zip|json|webp)$/.test(p));
 await save();
 for(const route of products){
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});
  try{
   await open(p,'demos/');
   const locator=p.locator('main a[href="'+route.slice(6)+'"]').first();
   const parents=await locator.evaluate(node=>{let parts=[];for(let x=node.parentElement;x;x=x.parentElement){if(x.tagName==='DETAILS')parts.unshift([...document.querySelectorAll('main details')].indexOf(x));}return parts;});
   for(const index of parents){const d=p.locator('main details').nth(index);if(!await d.evaluate(x=>x.open))await d.locator(':scope > summary').click({timeout:5000});}
   await locator.click({timeout:5000});await p.waitForURL(base+route,{timeout:7000});
   await p.locator('.demo-support summary').first().press('Enter',{timeout:5000});
   const help=await p.locator('.demo-support details').first().getAttribute('open');
   if(route.includes('building-operations'))await p.locator('[data-view]').last().click();
   if(route.includes('telemetry-explorer'))await p.locator('[data-metric]').last().click();
   if(route.includes('compliance-workflow'))await p.locator('main button:visible').first().click();
   await p.goBack({waitUntil:'domcontentloaded'});
   record.demos.push({route,title:await p.title(),actions:2+parents.length,help:help!==null,back:p.url()===base+'demos/'});
  }catch(e){issue(route,e);}finally{await p.close();}
 }
 const tasks=[
  ['executive','Start management review','management-overview'],
  ['facilities','Open the facility explorer','industrial-facility'],
  ['manufacturing','Verify an inspection exception','ladder-inspection'],
  ['technology','Evaluate a Smart Factory pilot','smart-factory'],
  ['BI and automation','Review maintenance and spend','management-overview'],
  ['recruiter','View résumé','/resume/'],
  ['prospective client','Contact','#contact'],
  ['capital','Compare repair and replacement','repair-or-replace'],
  ['credentials','Education and credentials','#credentials']
 ];
 for(const [role,label,destination] of tasks){
  try{
   await open(p,'');
   const link=p.getByRole('link',{name:label,exact:true}).filter({visible:true}).first();
   const actual=role==='facilities'?p.locator('a.home-aster'):link;
   const top=Math.round((await actual.boundingBox())?.y??-1);
   const t=performance.now();await actual.click({timeout:5000});
   await p.waitForURL(u=>u.href.includes(destination),{timeout:8000});
   const landed=p.url();await p.goBack();const back=p.url()===base;
   await p.goForward();const forward=p.url()===landed;
   record.tasks.push({role,label,top,actions:1,landed:landed.replace(base,'/'),back,forward,ms:Math.round(performance.now()-t)});
  }catch(e){issue(role,e);}
 }
 await p.close();await save();
}
async function engine(name,b) {
 for(const [width,height] of [[320,844],[390,844],[768,1024],[1024,640],[1440,900],[1920,1080]]) {
  const p=await b.newPage({viewport:{width,height},hasTouch:width<=390,reducedMotion:'reduce',colorScheme:[320,768,1920].includes(width)?'dark':'light'});
  try{
   for(const route of (name==='chromium'?key:key.filter((_,i)=>i%2===0))){
    await open(p,route);await p.locator('h1').first().waitFor();
    const state=await p.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,heading:document.querySelector('h1')?.innerText.trim(),theme:document.documentElement.dataset.theme}));
    record.engines.push({name,width,height,route,...state});
    if(name==='chromium' && [390,1440].includes(width) && ['', 'work/','demos/','business-intelligence/','work/industrial-facility/'].includes(route)){
     const slug=route.split('/').filter(Boolean).at(-1)||'home';
     await p.screenshot({path:out+slug+'-'+width+'.jpg',quality:72});
     if(width===390 && process.env.AXE_CORE_PATH){
      await p.evaluate(await readFile(process.env.AXE_CORE_PATH,'utf8'));
      record.accessibility.push({route,violations:await p.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(x=>({id:x.id,targets:x.nodes.map(n=>n.target)})))});
     }
    }
   }
  }catch(e){issue(name+' '+width,e);}finally{await p.close();}
 }
 await save();
}
async function bench(b){
 for(const width of [390,1440]){
  const p=await b.newPage({viewport:{width,height:width===390?844:900},reducedMotion:'reduce'});
  try{
   await p.goto(ref,{waitUntil:'domcontentloaded',timeout:16000});
   const button=p.getByRole('button',{name:/Professional work/});await button.click({timeout:6500});
   await p.getByRole('heading',{name:'Ergo at work'}).scrollIntoViewIfNeeded();
   await p.screenshot({path:out+'ergo-'+width+'.jpg',quality:73});
   record.benchmark.push({width,pressed:await button.getAttribute('aria-pressed')});
  }catch(e){issue('Ergo '+width,e);}finally{await p.close();}
 }
 await save();
}
(async()=>{
 const edge=await pw.chromium.launch({channel:'msedge'});
 await Promise.all([checks(edge),engine('chromium',edge),bench(edge)]);
 console.log('Edge',edge.version(),'routes',record.routes.length,'links',record.links.length,'demo routes',record.demos.length,'paths',record.tasks.length);
 await edge.close();
 for(const name of ['firefox','webkit']){
  try{const browser=await pw[name].launch();await engine(name,browser);console.log(name,browser.version());await browser.close();}catch(e){issue(name,e);}
 }
 await save();console.log(JSON.stringify({issues:record.issues,unresolved:record.unresolved,overflows:record.engines.filter(x=>x.overflow),a11y:record.accessibility},null,2));
})().catch(async e=>{issue('runner',e);await save();console.error(e);process.exitCode=1;});
