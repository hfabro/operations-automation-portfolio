// Focused integration diagnostics, served through the existing public preview boundary.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {randomInt}=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const {once}=require('node:events');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'../..');
const out=process.env.VISUAL_OUTPUT||path.join(root,'tmp','bright-home');
const port=randomInt(7600,7900);
const mount='/operations-automation-portfolio';
const url='http://127.0.0.1:'+port+mount+'/';
const report={scope:'actual public homepage; unthrottled lab diagnostic; no field performance or full accessibility claim',revision:process.env.GITHUB_SHA||null,cases:[]};
const server=spawn(process.execPath,['tools/serve.mjs'],{cwd:root,env:{...process.env,PORT:String(port),BASE_PATH:mount},stdio:['ignore','pipe','pipe']});
let browser;
async function start(){
 for(let i=0;i<80;i++){
  if(server.exitCode!==null)throw Error('preview exited');
  try{const r=await fetch(url);if(r.ok)return;}catch{}
  await new Promise(r=>setTimeout(r,100));
 }
 throw Error('preview startup timeout');
}
async function run(){
 fs.mkdirSync(out,{recursive:true});
 try{
  if(process.env.GITHUB_ACTIONS==='true')assert.equal(fs.readFileSync(path.join(root,'.git','HEAD'),'utf8').trim(),report.revision);
  await start();browser=await pw.chromium.launch({timeout:30000});report.browser=browser.version();
  for(const [width,height] of [[320,844],[390,844],[720,900],[768,900],[1440,900]])for(const theme of ['light','dark']){
   const page=await browser.newPage({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce',deviceScaleFactor:1,hasTouch:width<500});
   const item={width,height,theme,issues:[],states:[],camera:[]};report.cases.push(item);
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)errors.push('HTTP '+r.status()+' '+r.url())});
   try{
    await page.addInitScript(()=>{window.__brightLab={lcp:0,cls:0};try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.__brightLab.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__brightLab.cls+=e.value}).observe({type:'layout-shift',buffered:true})}catch{}});
    await page.goto(url,{waitUntil:'load',timeout:20000});
    await page.evaluate(()=>document.fonts.ready);
    await page.locator('#home-assets-panel .bright-product img').evaluate(i=>i.decode());
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const initial=await page.evaluate(()=>({theme:document.documentElement.dataset.theme,scrollWidth:document.documentElement.scrollWidth,lab:window.__brightLab,resources:performance.getEntriesByType('resource').filter(x=>/skid-(?:studio|vessel-perspective)|industrial-gallery/.test(x.name)).map(x=>({name:x.name,encoded:x.encodedBodySize,transfer:x.transferSize}))}));
    item.initial=initial;
    const approvedAlloy={cobalt:'#2256D8',graphite:'#152B42',cyan:'#00B7D4',jade:'#00A67D',lime:'#B6DD42',metal:'#A9B9C9',slate:'#486074',glacier:'#E4EEF5',ceramic:'#F7FAFC'};
    item.alloy=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,getComputedStyle(document.documentElement).getPropertyValue('--alloy-'+k).trim()])),Object.keys(approvedAlloy));
    assert.deepEqual(Object.fromEntries(Object.entries(item.alloy).map(([k,v])=>[k,v.toLowerCase()])),Object.fromEntries(Object.entries(approvedAlloy).map(([k,v])=>[k,v.toLowerCase()])));

    const quick=page.locator('.home-intro').getByRole('navigation',{name:'Portfolio paths and contact'});
    assert.equal(await quick.count(),1);
    assert.equal(await quick.getByRole('link').count(),3);
    const production=page.getByRole('link',{name:'Try the production demo',exact:true});
    assert.equal(await production.count(),1);
    assert.equal(await production.getAttribute('href'),'enterprise/production-pilot/');
    assert.equal(await page.locator('.home-actions').getByRole('link',{name:'Try the production demo',exact:true}).count(),1);
    item.productionEntry=await production.boundingBox();
    assert.ok(item.productionEntry&&item.productionEntry.y>=0&&item.productionEntry.y+item.productionEntry.height<=Math.min(height,844),'production entry must be fully visible on arrival');
    item.secondaryPaths=[];
    for(const [name,href] of [['Read the Aster Works overview','enterprise/'],['Education and credentials','about/#credentials'],['Contact','#contact']]){
     const link=quick.getByRole('link',{name,exact:true});
     assert.equal(await link.count(),1);
     assert.equal(await link.getAttribute('href'),href);
     assert.ok(await link.isVisible());
     item.secondaryPaths.push({name,href});
    }
    assert.equal(initial.theme,theme);assert.ok(initial.scrollWidth<=width+1,'opening overflow');
    const aster=page.locator('a.home-aster');assert.equal(await aster.getAttribute('href'),'work/industrial-facility/#workbench');
    assert.equal(await aster.locator('img').getAttribute('src'),'assets/showcase/aster-hall-r2.jpg');
    const decisions=page.getByRole('navigation',{name:'More decisions and evidence',exact:true});
    assert.equal(await decisions.count(),1);
    assert.equal(await decisions.getByRole('link').count(),2);
    const moved=[['business challenge','Try a business challenge','demos/#demo-library'],['business performance','Review business performance','business-intelligence/management-overview.html?review=1#management-review-guide']];
    item.movedEntries=[];
    for(const [name,label,href] of moved){
     const link=decisions.getByRole('link',{name:label,exact:true});
     assert.equal(await page.getByRole('link',{name:label,exact:true}).count(),1);
     assert.equal(await link.getAttribute('href'),href);
     assert.ok(await link.isVisible());
     const box=await link.boundingBox();assert.ok(box&&box.height>=44&&box.x>=0&&box.x+box.width<=width+1);
     item.movedEntries.push({name,box});
     if(width<=600)assert.ok(box.y>=0&&box.y+box.height<=2*height,'secondary entry exceeds one additional viewport: '+name);
    }
    const openingEntries=[...(width>600?moved.map(([name,label])=>[name,decisions.getByRole('link',{name:label,exact:true})]):[]),['résumé',page.locator('.home-position').getByRole('link',{name:'View résumé'})],['native facility',aster.locator('h2')],...(width<=600?[['service decision',page.locator('.home-position').getByRole('link',{name:'Try the service decision',exact:true})],['direct factory',page.locator('.home-position').getByRole('link',{name:'Explore the 3D facility',exact:true})]]:[])];
    item.openingEntries=[];
    for(const [name,locator] of openingEntries){
     const box=await locator.boundingBox();
     item.openingEntries.push({name,box});
     if(!box||box.y<0||box.y+box.height>height+1)item.issues.push('opening entry not fully visible: '+name);
    }
    const artwork=await page.locator('#home-assets-panel .bright-product img').boundingBox();
    const visibleHeight=artwork?Math.max(0,Math.min(height,artwork.y+artwork.height)-Math.max(0,artwork.y)):0;
    const artworkLayout=await page.locator('#home-assets-panel .bright-product img').evaluate(i=>{
     const r=i.getBoundingClientRect(),scale=Math.min(r.width/i.naturalWidth,r.height/i.naturalHeight);
     return {objectFit:getComputedStyle(i).objectFit,fitWidth:i.naturalWidth*scale,fitHeight:i.naturalHeight*scale,sourceWidth:i.naturalWidth,sourceHeight:i.naturalHeight};
    });
    item.openingArtwork={box:artwork,visibleHeight,visibleFraction:artwork?visibleHeight/artwork.height:0,...artworkLayout};
    if(width===1440&&artworkLayout.fitWidth<680)item.issues.push('C6 unified desktop asset canvas below 680px target');
    if(width===390&&artworkLayout.fitWidth<315)item.issues.push('C6 unified mobile asset canvas below 315px target');
    if(width===390&&artwork&&artwork.y>445)item.issues.push('C6 unified mobile artwork begins too late: '+artwork.y);
    if(width===320&&artworkLayout.fitWidth<210)item.issues.push('C6 unified narrow asset canvas below 210px target');
    if(width===320&&item.openingArtwork.visibleFraction<.999)item.issues.push('C6 narrow original image not fully visible');
    const proofRail=page.locator('.home-intro-grid>.home-experience');
    assert.equal(await proofRail.count(),1);
    assert.equal(await proofRail.textContent(),'20 years in manufacturing and operations, including 15 years in direct production operations.');
    assert.ok(await proofRail.isVisible());
    item.proofRail=await proofRail.boundingBox();
    if(width===1440||width===390){if(item.openingArtwork.visibleFraction<.999)item.issues.push('C6 original image not fully visible in matched opening viewport');}
    if(width<=390&&(!artwork||visibleHeight<100||visibleHeight/artwork.height<.6))item.issues.push('mobile opening procedural image framing');
    await page.screenshot({path:path.join(out,'home-'+width+'-'+theme+'-assets.png'),animations:'disabled'});
    for(const [choice,href] of [['workflows','demos/#demo-library'],['evidence','enterprise/executive/'],['assets','work/industrial-facility/#workbench']]){
     await page.locator('label[for=home-'+choice+']').click();
     const panel=page.locator('#home-'+choice+'-panel');
     assert.ok(await page.locator('#home-'+choice).isChecked());
     assert.equal(await page.locator('.bright-panel:visible').count(),1);
     await panel.locator('.bright-product img').evaluate(i=>i.decode());
     assert.equal(await panel.locator('a').first().getAttribute('href'),href);
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
     await page.evaluate(()=>window.scrollTo(0,0));
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     const action=choice==='assets'?panel.locator('.home-aster-action'):panel.locator('.bright-copy a');
     const actionBox=await action.boundingBox();
     const controlBox=await page.locator('label[for=home-'+choice+']').boundingBox();
     const actionVisible=!!actionBox&&actionBox.y>=0&&actionBox.y+actionBox.height<=height+1;
     const controlVisible=!!controlBox&&controlBox.y>=0&&controlBox.y+controlBox.height<=height+1;
     const canvas=await page.locator('.home-canvas').evaluate(el=>({palette:getComputedStyle(el).getPropertyValue('--canvas').trim(),background:getComputedStyle(el).backgroundColor,ink:getComputedStyle(el).color,adaptive:CSS.supports('selector(:has(*))')}));
     item.states.push({choice,href,decoded:true,actionBox,controlBox,actionVisible,controlVisible,canvas});
     if(canvas.adaptive){
      const expected=theme==='dark'?{assets:'#244461',workflows:'#17423E',evidence:'#20354A'}:{assets:'#E4EEF5',workflows:'#E1F4ED',evidence:'#E4EEF5'};
      if(canvas.palette.toLowerCase()!==expected[choice].toLowerCase())item.issues.push('canvas perspective palette '+choice);
      const field=await panel.locator('.bright-product').evaluate(el=>({energy:getComputedStyle(el).getPropertyValue('--canvas-energy').trim(),wave:getComputedStyle(el).getPropertyValue('--canvas-wave').trim(),background:getComputedStyle(el,'::before').backgroundImage}));
      const hues={assets:['#2256D8','#00B7D4'],workflows:['#00684F','#00A67D'],evidence:['#152B42','#2256D8']};
      item.states[item.states.length-1].visualField=field;
      const lime=await panel.locator('.bright-product').evaluate(el=>getComputedStyle(el,'::after').backgroundColor);
      assert.equal(lime,'rgb(182, 221, 66)');
      if(field.energy.toLowerCase()!==hues[choice][0].toLowerCase()||field.wave.toLowerCase()!==hues[choice][1].toLowerCase()||!field.background.includes('linear-gradient'))item.issues.push('approved alloy field '+choice);
     }
     if(!actionVisible||!controlVisible)item.issues.push('selected perspective action/control not fully visible: '+choice);
     if(!controlBox||controlBox.width<44||controlBox.height<44)item.issues.push('selected perspective target below 44px: '+choice);
     if(actionVisible&&actionBox){const reachable=await action.evaluate(el=>{const r=el.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!hit&&(hit===el||el.contains(hit)||hit.contains(el));});if(!reachable)item.issues.push('selected perspective action obscured: '+choice);}
     const measured=await production.evaluate(button=>{
      const rgb=value=>{
       const m=value.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
       if(!m)throw Error('Expected an opaque button color: '+value);
       return m.slice(1).map(v=>Number(v)/255);
      };
      const luminance=value=>rgb(value).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
       .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
      const {color:foreground,backgroundColor:background}=getComputedStyle(button);
      const sorted=[luminance(foreground),luminance(background)].sort((a,b)=>b-a);
      return {foreground,background,ratio:(sorted[0]+.05)/(sorted[1]+.05)};
     });
     (item.productionContrast??=[]).push({perspective:choice,...measured});
     assert.ok(measured.ratio>=4.5,JSON.stringify({width,theme,choice,...measured,minimum:4.5}));
     if(process.env.AXE_CORE_PATH){
      if(!(await page.evaluate(()=>typeof window.axe==='object')))await page.evaluate(fs.readFileSync(process.env.AXE_CORE_PATH,'utf8'));
      const violations=await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(x=>({id:x.id,targets:x.nodes.map(n=>n.target)})));
      if(violations.length)item.issues.push({choice,violations});
     }
     if((width===320||width===390||width===1440)&&choice!=='assets'){await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(out,'home-'+width+'-'+theme+'-'+choice+'.png'),animations:'disabled'})}
    }
    await page.locator('#home-assets').focus();await page.keyboard.press('ArrowRight');assert.ok(await page.locator('#home-workflows').isChecked());await page.keyboard.press('ArrowLeft');assert.ok(await page.locator('#home-assets').isChecked());
    for(const choice of ['second','first']){
     await page.locator('label[for=home-camera-'+choice+']').click();
     const active=page.locator('#home-gallery-'+choice);await active.evaluate(i=>i.decode());
     assert.equal(await page.locator('.bright-gallery-frame img:visible').count(),1);
     assert.ok(await page.locator('#home-camera-'+choice).isChecked());
     const image=await active.boundingBox(),frame=await page.locator('.bright-gallery-frame').boundingBox();
     assert.ok(image&&frame&&image.x>=frame.x-1&&image.x+image.width<=frame.x+frame.width+1&&image.y>=frame.y-1&&image.y+image.height<=frame.y+frame.height+1);
     const control=await page.locator('label[for=home-camera-'+choice+']').boundingBox();
     assert.ok(control&&control.height>=44&&control.width>=44,'camera target');
     if(width===1440)assert.ok(image.width>=860,JSON.stringify({width,theme,choice,image,minimum:860}));
     if(width===390)assert.ok(image.width>=330,JSON.stringify({width,theme,choice,image,minimum:330}));
     item.camera.push({choice,image,frame,control});
     if((width===390||width===1440))await page.locator('.bright-gallery figure').screenshot({path:path.join(out,'home-'+width+'-'+theme+'-gallery-'+choice+'.png'),animations:'disabled'});
    }
    if(width===390||width===1440){await page.locator('.bright-gallery').evaluate(el=>el.scrollIntoView({block:'start'}));await page.screenshot({path:path.join(out,'home-'+width+'-'+theme+'-gallery-editorial.png'),animations:'disabled'})}
    await page.locator('#home-camera-first').focus();await page.keyboard.press('ArrowRight');assert.ok(await page.locator('#home-camera-second').isChecked());await page.keyboard.press('ArrowLeft');assert.ok(await page.locator('#home-camera-first').isChecked());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'full page overflow');
    if(width===390||width===1440){await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(out,'home-'+width+'-'+theme+'-full.png'),fullPage:true,animations:'disabled'})}
   }catch(e){item.issues.push(String(e))}finally{item.issues.push(...errors);await page.close()}
  }
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:844},javaScriptEnabled:false,colorScheme:'light',reducedMotion:'reduce'});
   const item={width,mode:'no-script',issues:[]};report.cases.push(item);
   try{await page.goto(url,{waitUntil:'load'});await page.locator('label[for=home-workflows]').click();assert.ok(await page.locator('#home-workflows-panel').isVisible());await page.locator('label[for=home-camera-second]').click();assert.ok(await page.locator('#home-gallery-second').isVisible());await page.locator('label[for=home-assets]').click();await page.locator('a.home-aster').click();await page.waitForURL(url+'work/industrial-facility/#workbench');}catch(e){item.issues.push(String(e))}finally{await page.close()}
  }
 }catch(e){report.fatal=String(e);throw e}
 finally{try{if(browser)await browser.close()}finally{if(server.exitCode===null){server.kill();await Promise.race([once(server,'exit'),new Promise(r=>setTimeout(r,1000))])}fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n')}}
 const failures=report.cases.filter(c=>c.issues.length);
 console.log(JSON.stringify({revision:report.revision,browser:report.browser,cases:report.cases.length,failures}));assert.equal(failures.length,0);
}
run().catch(e=>{console.error(e);process.exitCode=1});
