// Development-only browser proof; serves only exact, public composition inputs.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const crypto=require('node:crypto');
const cp=require('node:child_process');
const pw=require(process.env.PLAYWRIGHT_MODULE);
const root=path.resolve(__dirname,'../..');
const out=path.resolve(process.env.VISUAL_OUTPUT||path.join(root,'tmp','immersive-visual'));
const mount='/operations-automation-portfolio/';
const prefix='tools/immersive-experience/';
const pages=['a','b','c','d'].map(x=>prefix+'composition-'+x+'.html');
const inputs=[...pages,prefix+'offline-render/pump.webp',prefix+'offline-render/skid-studio.webp',prefix+'offline-render/industrial-gallery.webp',prefix+'offline-render/industrial-gallery-alt.webp','assets/showcase/aster-hall-r2.jpg','assets/showcase/maintenance.webp','assets/showcase/machine.webp','assets/showcase/ladder-assurance.svg'];
const bytes=new Map(inputs.map(p=>[p,fs.readFileSync(path.join(root,p))]));
const types={'.html':'text/html; charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const key=url.pathname.startsWith(mount)?url.pathname.slice(mount.length):'';
 if(req.method!=='GET'||!bytes.has(key)||url.search){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':types[path.extname(key)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
 res.end(bytes.get(key));
});
function checkedRevision(){
 // CI checkout is detached at the integration revision. Verify the actual HEAD
 // against the event SHA without changing Git ownership/trust configuration.
 if(process.env.GITHUB_ACTIONS==='true'){
  const expected=process.env.GITHUB_SHA;
  assert.match(expected||'',/^[0-9a-f]{40}$/);
  const actual=fs.readFileSync(path.join(root,'.git','HEAD'),'utf8').trim();
  assert.equal(actual,expected,'checkout HEAD differs from event integration SHA');
  return actual;
 }
 return cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
}
async function main(){
 fs.mkdirSync(out,{recursive:true});
 let browser;
 const report={revision:null,scope:'isolated composition fixture; destination navigation and reference sites not tested',files:Object.fromEntries(inputs.map(k=>[k,hash(bytes.get(k))])),cases:[]};
 try{
  report.revision=checkedRevision();
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  browser=await pw.chromium.launch({timeout:30000});
  report.browser=browser.version();
  let aDesktopLightProbe=null;
  for(const name of ['a','b','c','d'])for(const [width,height] of [[320,844],[390,844],[1440,900]])for(const theme of ['light','dark']){
   const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,colorScheme:theme,reducedMotion:'reduce'});
   const page=await context.newPage();
   page.setDefaultTimeout(10000);
   page.setDefaultNavigationTimeout(15000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400)errors.push('HTTP '+r.status()+' '+r.url());});
   const url='http://127.0.0.1:'+server.address().port+mount+prefix+'composition-'+name+'.html';
   const entry={name,width,height,theme,errors,issues:[]};
   report.cases.push(entry);
   try{
    const r=await page.goto(url,{waitUntil:'load'});
    assert.equal(r.status(),200);
    await page.evaluate(()=>document.fonts.ready);
    await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    entry.geometry=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,headings:document.querySelectorAll('h1').length,images:[...document.images].map(i=>({decoded:i.complete&&i.naturalWidth>0,width:i.naturalWidth,height:i.naturalHeight,renderedWidth:i.getBoundingClientRect().width,renderedHeight:i.getBoundingClientRect().height,visible:i.getClientRects().length>0}))}));
    if(entry.geometry.scrollWidth>width+1)entry.issues.push('horizontal overflow');
    if(entry.geometry.headings!==1)entry.issues.push('heading count');
    if(!entry.geometry.images.length||entry.geometry.images.some(i=>!i.decoded))entry.issues.push('image decode');
    if(!entry.geometry.images.some(i=>i.visible)||entry.geometry.images.some(i=>i.visible&&(i.renderedWidth<1||i.renderedHeight<1)))entry.issues.push('image has no rendered area');
    if(name==='a'&&width===1440){
     const probe=await page.locator('.scene img').evaluate(i=>{
      const r=i.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height*.35);
      return {x:x-24,y:y-24,width:48,height:48,hit:document.elementFromPoint(x,y)===i};
     });
     if(!probe.hit)entry.issues.push('facility image is not the top hit target in its unobscured area');
     const {hit,...clip}=probe;
     const png=await page.screenshot({clip,animations:'disabled'});
     entry.facilityProbeHash=hash(png);
     if(theme==='light')aDesktopLightProbe=entry.facilityProbeHash;
     else if(entry.facilityProbeHash!==aDesktopLightProbe)entry.issues.push('theme-invariant facility image probe differs');
    }
    if(width!==320){
     const target=path.join(out,name+'-'+width+'-'+theme+'.png');
     let previous=await page.screenshot({animations:'disabled'}),stable=false;
     for(let attempt=0;attempt<3;attempt++){
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const current=await page.screenshot({animations:'disabled'});
      stable=current.equals(previous);previous=current;
      if(stable)break;
     }
     entry.stableCapture=stable;
     fs.writeFileSync(target,previous);
     if(!stable)entry.issues.push('viewport screenshot did not stabilize');
    }
    await page.keyboard.press('Tab');
    if(await page.locator(':focus').getAttribute('class')!=='skip-link')entry.issues.push('first focus is not skip link');
    else{
     await page.keyboard.press('Enter');
     if(new URL(page.url()).hash!=='#main')entry.issues.push('skip link does not reach main');
    }
    if(name==='d'){
     await page.locator('#asset').focus();
     for(const [choice,panel] of [['work','work-panel'],['evidence','evidence-panel'],['asset','asset-panel']]){
      await page.keyboard.press('ArrowRight');
      if(!await page.locator('#'+choice).isChecked()||!await page.locator('#'+panel).isVisible()||await page.locator('.panel:visible').count()!==1)entry.issues.push('keyboard perspective '+choice);
     }
     await page.locator('label[for=work]').click();
     if(!await page.locator('#work-panel').isVisible())entry.issues.push('pointer perspective selection');
     entry.perspectives=[];
     for(const [choice,panel] of [['asset','asset-panel'],['work','work-panel'],['evidence','evidence-panel']]){
      await page.locator('label[for='+choice+']').click();
      await page.evaluate(()=>window.scrollTo(0,0));
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const bounds=await page.locator('#'+panel+' a').boundingBox();
      const active=page.locator('#'+choice+'-visual');
      const image=await active.locator('img').boundingBox();
      const visual=await active.boundingBox();
      const visualSource=await active.locator('img').getAttribute('src');
      const expectedSources={asset:'offline-render/skid-studio.webp',work:'../../assets/showcase/maintenance.webp',evidence:'../../assets/showcase/machine.webp'};
      entry.perspectives.push({choice,action:bounds,image,visual,visualSource});
      if(await page.locator('.visual:visible').count()!==1||!await active.isVisible()||visualSource!==expectedSources[choice])entry.issues.push('visual perspective '+choice);
      if(!bounds||!await page.locator('#'+choice).isChecked()||await page.locator('.panel:visible').count()!==1)entry.issues.push('perspective state '+choice);
      if(!bounds||bounds.y<0||bounds.y+bounds.height>height+1)entry.issues.push('action below opening viewport '+choice);
      if(!image||!visual||image.x<visual.x-1||image.y<visual.y-1||image.x+image.width>visual.x+visual.width+1||image.y+image.height>visual.y+visual.height+1)entry.issues.push('image framing '+choice);
      if(width!==320&&theme==='light'&&choice!=='asset')await page.screenshot({path:path.join(out,'d-'+width+'-'+choice+'.png'),animations:'disabled'});
     }
     // Preserve first-viewport checks above; inspect the complete narrative separately.
     await page.locator('label[for=asset]').click();
     await page.locator('.journey-link').click();
     if(new URL(page.url()).hash!=='#journey')entry.issues.push('journey navigation');
     entry.chapters=await page.evaluate(()=>[...document.querySelectorAll('.journey .chapter')].map(el=>{
      const r=el.getBoundingClientRect(),img=el.querySelector('img'),i=img.getBoundingClientRect();
      const a=el.querySelector('.primary-link'),ab=a.getBoundingClientRect();
      return {id:el.id,heading:el.querySelector('h3').textContent,href:a.getAttribute('href'),source:img.getAttribute('src'),decoded:img.complete&&img.naturalWidth>0,contained:r.left>=-1&&r.right<=innerWidth+1&&i.left>=r.left-1&&i.right<=r.right+1,actionHeight:ab.height};
     }));
     const expectedChapters={'chapter-facility':'../../work/industrial-facility/index.html#workbench','chapter-inspection':'../../demos/ladder-inspection/index.html','chapter-business':'../../business-intelligence/machine-intelligence.html'};
     if(entry.chapters.length!==3||entry.chapters.some(x=>!x.decoded||!x.contained||x.actionHeight<43||expectedChapters[x.id]!==x.href))entry.issues.push('chapter integrity');
     if(entry.chapters.find(x=>x.id==='chapter-facility')?.source!=='offline-render/industrial-gallery.webp')entry.issues.push('facility editorial asset identity');
     if(await page.locator('#professional a').count()!==3)entry.issues.push('professional navigation');
     entry.chapterNavigation=[];
     for(const id of ['chapter-facility','chapter-inspection','chapter-business']){
      await page.locator('.chapter-index a[href="#'+id+'"]').click();
      const target=await page.locator('#'+id).boundingBox();
      entry.chapterNavigation.push({id,hash:new URL(page.url()).hash,target});
      if(new URL(page.url()).hash!=='#'+id||!target||target.y< -1||target.y>=height)entry.issues.push('chapter anchor '+id);
     }
     const gallery=page.locator('.gallery-viewer');
     entry.galleryViews=[];
     for(const [choice,img,src] of [['second','gallery-second-image','offline-render/industrial-gallery-alt.webp'],['first','gallery-first-image','offline-render/industrial-gallery.webp']]){
      await gallery.locator('label[for=gallery-'+choice+']').click();
      const active=page.locator('#'+img);
      await active.evaluate(i=>i.decode());
      const rect=await active.boundingBox(),frame=await gallery.locator('.gallery-frame').boundingBox();
      entry.galleryViews.push({choice,source:await active.getAttribute('src'),rect,frame});
      if(!await gallery.locator('#gallery-'+choice).isChecked()||await gallery.locator('img:visible').count()!==1||!await active.isVisible()||await active.getAttribute('src')!==src||!rect||!frame||rect.x<frame.x-1||rect.x+rect.width>frame.x+frame.width+1||rect.y<frame.y-1||rect.y+rect.height>frame.y+frame.height+1)entry.issues.push('gallery view '+choice);
      if(choice==='second'&&width!==320&&theme==='light')await gallery.screenshot({path:path.join(out,'d-'+width+'-gallery-alternate.png'),animations:'disabled'});
     }
     await gallery.locator('#gallery-first').focus();
     await page.keyboard.press('ArrowRight');
     if(!await gallery.locator('#gallery-second').isChecked()||!await page.locator('#gallery-second-image').isVisible())entry.issues.push('gallery keyboard next');
     await page.keyboard.press('ArrowLeft');
     if(!await gallery.locator('#gallery-first').isChecked()||!await page.locator('#gallery-first-image').isVisible())entry.issues.push('gallery keyboard previous');
     const motionImage=page.locator('#gallery-first-image');
     entry.reducedMotion=await motionImage.evaluate(el=>({animation:getComputedStyle(el).animationName,transform:getComputedStyle(el).transform,opacity:getComputedStyle(el).opacity}));
     if(entry.reducedMotion.animation!=='none'||entry.reducedMotion.transform!=='none'||entry.reducedMotion.opacity!=='1')entry.issues.push('reduced motion chapter');
     // Run a real no-preference motion probe at both common viewport widths.
     if(theme==='light'&&width!==320){
      await page.emulateMedia({reducedMotion:'no-preference'});
      const support=await page.evaluate(()=>CSS.supports('animation-timeline','view()')&&CSS.supports('animation-range','entry 0% entry 100%'));
      entry.motion={supported:support};
      if(support){
       const sample=async position=>{
        await motionImage.evaluate((el,part)=>{const y=el.getBoundingClientRect().top+window.scrollY;window.scrollTo(0,Math.max(0,y-innerHeight*part));},position);
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        return motionImage.evaluate(el=>({name:getComputedStyle(el).animationName,transform:getComputedStyle(el).transform,opacity:getComputedStyle(el).opacity,top:el.getBoundingClientRect().top}));
       };
       entry.motion.entry=await sample(.96);entry.motion.later=await sample(.18);
       if(entry.motion.entry.name!=='editorial-arrival'||entry.motion.later.name!=='editorial-arrival'||entry.motion.entry.transform===entry.motion.later.transform||Number(entry.motion.later.opacity)<Number(entry.motion.entry.opacity))entry.issues.push('scroll motion did not progress');
       await page.screenshot({path:path.join(out,'d-'+width+'-motion.png'),animations:'allow'});
      }
      await page.emulateMedia({reducedMotion:'reduce'});
     }
     await page.evaluate(()=>window.scrollTo(0,0));
     if(width!==320&&theme==='light')await page.screenshot({path:path.join(out,'d-'+width+'-full.png'),fullPage:true,animations:'disabled'});

    }
   }catch(e){entry.issues.push(String(e));}
   finally{await context.close();}
  }
 }catch(e){report.fatal=String(e);throw e;}
 finally{
  try{if(browser)await browser.close();}
  finally{
   try{if(server.listening)await new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});}
   finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');}
  }
 }
 const failures=report.cases.filter(c=>c.issues.length||c.errors.length);
 console.log(JSON.stringify({revision:report.revision,browser:report.browser,cases:report.cases.length,failures}));
 assert.equal(failures.length,0,'composition checks failed; inspect report and captures');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
