import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { connectedBIProfile, connectedBIRecoveryProfile, connectedBIRelease, connectedBIRecovery, visualProfile, visualRecoveryProfile, visualRelease, visualRecovery, experienceProfile, experienceRecoveryProfile, experienceRelease, experienceRecovery, cinematicProfile, cinematicRelease, filmProfile, filmRelease, editorialProfile, editorialRelease, asterOverviewProfile, asterOverviewRelease, biFirstVisitProfile, entryPlacementHomeCss, entryPlacementProfile, firstVisitHomeCss, firstVisitProfile, homeFocus, homeFocusProfile, journeyCardsProfile, livingPlant, livingPlantProfile, livingPreview, livingPreviewCtaProfile, livingPreviewProfile, mobilePreview, mobilePreviewProfile, navigationProfile, navigationRelease, profiles, verifyManifest } from './manual-gate.mjs';

import { verifyPilotStylesheet } from './verify-pilot-stylesheet.mjs';

export const liveBase='https://hfabro.github.io/operations-automation-portfolio/';
const hash=data=>createHash('sha256').update(data).digest('hex');
const isPreviewCta=m=>m.revision===profiles[livingPreviewCtaProfile].revision;
const isNavigation=m=>m.revision===navigationRelease.revision;
const isVisual=m=>m.revision===visualRelease.revision;
const isVisualRecovery=m=>m.revision===visualRecovery.revision;
const isConnectedBIRelease=m=>m.revision===connectedBIRelease.revision;
const isConnectedBIRecovery=m=>m.revision===connectedBIRecovery.revision;
const isConnectedBI=m=>isConnectedBIRelease(m)||isConnectedBIRecovery(m);
const visualNativePin=m=>isConnectedBIRelease(m)?connectedBIRelease:isConnectedBIRecovery(m)?connectedBIRecovery:isVisual(m)?visualRelease:null;
const nativePin=m=>visualNativePin(m)?{addedPaths:visualNativePin(m).nativePaths,entryScript:visualNativePin(m).entryScript,entryStylesheet:visualNativePin(m).entryStylesheet}:livingPlant;
const cinematicPin=m=>visualNativePin(m)?{...cinematicRelease,...Object.fromEntries(['factoryBootstrap','factoryOverview','overviewCss'].map(k=>[k,visualNativePin(m)[k]])),newRefs:cinematicRelease.newRefs.map(([url,kind])=>[url.startsWith('assets/route-editorial.css?')?visualNativePin(m).routeEditorial:url.startsWith('business-intelligence/workspace.css?')&&isConnectedBI(m)?visualNativePin(m).workspaceCss:url,kind]),entryReferences:{...cinematicRelease.entryReferences,'work/index.html':['href="../'+visualNativePin(m).routeEditorial+'"'],...(isConnectedBI(m)?{'business-intelligence/index.html':['href="'+visualNativePin(m).workspaceCss.split('/').at(-1)+'"']}: {})}}:cinematicRelease;
const isExperience=m=>m.revision===experienceRelease.revision||isVisualRecovery(m)||isVisual(m)||isConnectedBI(m);
const isExperienceRecovery=m=>m.revision===experienceRecovery.revision;
const isCinematic=m=>m.revision===cinematicRelease.revision||isExperience(m)||isExperienceRecovery(m)||isVisual(m);
const filmPin=m=>isCinematic(m)?cinematicRelease:filmRelease;
const isFilm=m=>m.revision===filmRelease.revision||isCinematic(m);
const isEditorial=m=>m.revision===editorialRelease.revision||isFilm(m);
const isAsterOverview=m=>m.revision===asterOverviewRelease.revision||isEditorial(m);
const focusedPreview=m=>isCinematic(m)?cinematicPin(m):isAsterOverview(m)?asterOverviewRelease:isNavigation(m)?navigationRelease:m.revision===mobilePreview.revision?mobilePreview:m.revision===homeFocus.revision?homeFocus:null;
const hasPreview=m=>Boolean(focusedPreview(m))||isPreviewCta(m)||m.revision===profiles[livingPreviewProfile].revision;
const isLivingRelease=m=>hasPreview(m)||m.revision===profiles[livingPlantProfile].revision;
const pilotRoot='enterprise/production-pilot/';
const disruptionRoot=pilotRoot+'disruption/';
const deliveryRoot=pilotRoot+'delivery-risk/';
const customerRoot=pilotRoot+'customer-delivery/';
const customerMime=new Set([customerRoot+'model.mjs',customerRoot+'view.mjs']);
const pilotMime=new Set([pilotRoot+'model.mjs',pilotRoot+'pilot.mjs']);
const disruptionMime=new Set([disruptionRoot+'model.mjs',disruptionRoot+'view.mjs']);
const deliveryMime=new Set([deliveryRoot+'model.mjs',deliveryRoot+'view.mjs']);
const pilotSupport=['scripts/factory-bootstrap.js','scripts/factory-views/overview.js'];

export async function probe(base, manifest) {
  const files=manifest.files.map(e=>({path:e.path,status:200,expected:e.sha256}));
  const aliases=files.filter(f=>f.path==='index.html'||f.path.endsWith('/index.html'))
    .map(e=>({...e,path:e.path.replace(/index\.html$/,'')}));
  const exclusions=manifest.omittedToolHtml.map(path=>({path,status:404}));
  const includesPilot=files.some(file=>file.path===pilotRoot+'index.html');
  const includesDisruption=files.some(file=>file.path===disruptionRoot+'index.html');
  const includesDelivery=files.some(file=>file.path===deliveryRoot+'index.html');
  const includesCustomer=files.some(file=>file.path===customerRoot+'index.html');
  // On a rollback, prove the next newer exercise has disappeared from both URL forms.
  const retiredRoot=!includesPilot?pilotRoot:!includesDisruption?disruptionRoot:!includesDelivery?deliveryRoot:!includesCustomer?customerRoot:null;
  const retirement=retiredRoot?(includesPilot?[retiredRoot,retiredRoot+'index.html']:[retiredRoot])
    .map(path=>({path,status:404})):[];
  const versioned=includesPilot?pilotSupport.map(path=>{
    const file=files.find(row=>row.path===path);
    assert.ok(file,'Pilot bootstrap dependency missing: '+path);
    return {...file,path:path+'?v='+file.expected.slice(0,16),javascript:true};
  }):[];
  const isLiving=isLivingRelease(manifest);
  const journeyCards=isLiving||manifest.revision===profiles[journeyCardsProfile].revision;
  const entryPlacement=journeyCards||manifest.revision===profiles[entryPlacementProfile].revision;
  const biFirstVisit=entryPlacement||manifest.revision===profiles[biFirstVisitProfile].revision;
  const firstVisit=biFirstVisit||manifest.revision===profiles[firstVisitProfile].revision;
  const pinnedQuery=(path,kind,query)=>{
    const file=files.find(row=>row.path===path);
    assert.ok(file,'Versioned release resource missing: '+path);
    return {...file,path:path+(query??'?v='+file.expected.slice(0,16)),[kind]:true};
  };
  const [homePath,homeVersion]=(isLiving?(focusedPreview(manifest)?.homeStylesheet??livingPlant.homeStylesheet):entryPlacement?entryPlacementHomeCss:firstVisitHomeCss).split('?');
  const newVersions=firstVisit?[
    pinnedQuery(deliveryRoot+'view.mjs','javascript'),pinnedQuery(customerRoot+'view.mjs','javascript'),
    pinnedQuery(homePath,'css','?'+homeVersion),
  ]:[];
  const biVersions=biFirstVisit?[
    'scripts/factory-mounted-routes.js','scripts/factory-views/showcase.js','business-intelligence/showcase-controller.js',
  ].map(path=>pinnedQuery(path,'javascript')):[];
  if(journeyCards)newVersions.push(pinnedQuery(pilotRoot+'pilot.css','css'));
  if(isAsterOverview(manifest))for(const [ref,kind] of [[visualNativePin(manifest)?visualNativePin(manifest).overviewCss:asterOverviewRelease.overviewCss,'css'],[asterOverviewRelease.player,'javascript']]){
    const [path,query]=ref.split('?');newVersions.push(pinnedQuery(path,kind,'?'+query));
  }
  if(isEditorial(manifest))for(const [ref,kind] of [[editorialRelease.editorialCss,'css'],[editorialRelease.editorialScript,'javascript']]){
    const [path,query]=ref.split('?');newVersions.push(pinnedQuery(path,kind,'?'+query));
  }
  if(isFilm(manifest))for(const [,ref,kind] of filmPin(manifest).filmRefs){
    const [path,query]=ref.split('?');newVersions.push(pinnedQuery(path,kind,'?'+query));
  }
  if(isCinematic(manifest))for(const [ref,kind] of cinematicPin(manifest).newRefs){
    const [path,query]=ref.split('?');newVersions.push(pinnedQuery(path,kind,'?'+query));
  }
  const retiredWalkthrough=manifest.revision===filmRelease.revision?['walkthrough/','walkthrough/art/arrival.webp','walkthrough/walk.js','assets/route-editorial.css'].map(path=>({path,status:404})):[];
  const navigationStyles=isAsterOverview(manifest)?asterOverviewRelease.navigationStyles:isNavigation(manifest)?navigationRelease.navigationStyles:{};
  for(const url of Object.values(navigationStyles)){
    const [path,query]=url.split('?');
    newVersions.push(pinnedQuery(path,'css','?'+query));
  }
  const editorialReferences=isEditorial(manifest)?{'index.html':['href="'+editorialRelease.editorialCss+'"','src="'+editorialRelease.editorialScript+'"',...(isFilm(manifest)?filmPin(manifest).filmRefs.map(([attr,url])=>attr+'="'+url+'"'):[])],'work/index.html':['href="../'+editorialRelease.editorialCss+'"']}:{};
  const planned=[...files.map(file=>({...file,
    editorialReferences:[...(editorialReferences[file.path]??[]),...(isCinematic(manifest)?cinematicPin(manifest).entryReferences[file.path]??[]:[])],
    reference:navigationStyles[file.path]?'href="../'+navigationStyles[file.path]+'"':undefined,
    javascript:includesPilot&&pilotMime.has(file.path)
      || includesDisruption&&disruptionMime.has(file.path) || includesDelivery&&deliveryMime.has(file.path)
      || includesCustomer&&customerMime.has(file.path)||isLiving&&nativePin(manifest).addedPaths.includes(file.path)&&file.path.endsWith('.js'),
    css:isLiving&&file.path===nativePin(manifest).entryStylesheet})),
    ...aliases,...exclusions,...retirement,...retiredWalkthrough,...versioned,...newVersions,...biVersions];
  const results=new Array(planned.length);
  const deadline=AbortSignal.timeout(90000);
  let i=0;
  await Promise.all(Array.from({length:8},async()=>{
    while(i<planned.length){
      const j=i++, s=planned[j], url=new URL(s.path,base);
      try{
        const r=await fetch(url,{redirect:'manual',signal:AbortSignal.any([deadline,AbortSignal.timeout(8000)]),
          headers:{'Cache-Control':'no-cache','Accept-Encoding':'identity'}});
        const data=Buffer.from(await r.arrayBuffer());
        const actual=s.expected?hash(data):undefined;
        const contentType=s.javascript||s.css||s.mp4||s.webp?r.headers.get('content-type'):undefined;
        results[j]={path:s.path,status:r.status,expectedStatus:s.status,actualSha256:actual,
          expectedSha256:s.expected,contentType,
          ...(s.reference?{stylesheetReference: s.reference, stylesheetReferenceVerified:data.toString('utf8').includes(s.reference)}:{}),
          ok:r.status===s.status&&(!s.expected||actual===s.expected)&&(!s.editorialReferences||s.editorialReferences.every(ref=>data.toString('utf8').includes(ref)))&&(!s.reference||data.toString('utf8').includes(s.reference))&&
          (!s.javascript||/^(?:text|application)\/javascript(?:\s*;|$)/i.test(contentType??''))&&
          (!s.css||/^text\/css(?:\s*;|$)/i.test(contentType??''))&&
          (!s.mp4||/^video\/mp4(?:\s*;|$)/i.test(contentType??''))&&(!s.webp||/^image\/webp(?:\s*;|$)/i.test(contentType??''))};
      }catch(e){
        results[j]={path:s.path,status:null,expectedStatus:s.status,ok:false,error:e.message};
      }
    }
  }));
  return {revision:manifest.revision,payloadSha256:manifest.payloadSha256,base,
    files:files.length,aliases:aliases.length,exclusions:exclusions.length,
    retiredRoutes:retirement.length,javascriptMimeChecks:planned.filter(row=>row.javascript).length,
    ...(firstVisit?{cssMimeChecks:planned.filter(row=>row.css).length}:{}),
    ...(isFilm(manifest)?{filmMediaChecks:planned.filter(row=>row.mp4||row.webp).length}:{}),
    failures:results.filter(r=>!r.ok).length,results};
}
export async function probeLivingPlant(base,manifest) {
  const prefix='enterprise/living-plant/', pilot='enterprise/production-pilot/';
  const active=isLivingRelease(manifest);
  assert.ok(active||manifest.revision===profiles[journeyCardsProfile].revision,'Expected Living Plant or Cards manifest');
  const get=path=>fetch(new URL(path,base),{redirect:'manual',signal:AbortSignal.timeout(12000)});
  const expected=path=>manifest.files.find(file=>file.path===path);
  async function exact(path,entry=expected(path)) {
    const res=await get(path);
    assert.equal(res.status,200,path);
    const body=Buffer.from(await res.arrayBuffer());
    const mime=res.headers.get('content-type')??'';
    assert.equal(hash(body),entry?.sha256,path);
    return {body,mime};
  }
  const html=(await exact(pilot,expected(pilot+'index.html'))).body.toString('utf8');
  const links=html.match(/href="\.\.\/living-plant\/"/g)??[];
  assert.equal(links.length,active?1:0);
  const cardsStylesheet=await verifyPilotStylesheet(manifest,base);
  const homeStyle=active?(focusedPreview(manifest)?.homeStylesheet??livingPlant.homeStylesheet):entryPlacementHomeCss;
  const home=(await exact('',expected('index.html'))).body.toString('utf8');
  assert.equal(home.split('href="'+homeStyle+'"').length,2,'Home must reference the approved stylesheet version once');
  assert.equal((home.match(/href="enterprise\/living-plant\/"/g)??[]).length,active?1:0,'Home simulator launch must match the package');
  if(isFilm(manifest)){
    const tutorial=home.match(/<section class="aster-tutorial"[^>]*>([\s\S]*?)<\/section>/)?.[1]??'';
    assert.match(tutorial,/<a class="launch" href="enterprise\/living-plant\/"[^>]*>Play Aster Works Living Plant/);
    assert.match(tutorial,/<figure class="living-teaser"/);
    assert.ok(home.indexOf('<figure class="portfolio-film-feature"')>=0&&home.indexOf('<figure class="portfolio-film-feature"')<home.indexOf('id="how-to-play"'));
  }else if(isEditorial(manifest)){
    const opening=home.match(/<section class="opening"[^>]*>([\s\S]*?)<\/section>/)?.[1]??'';
    const launch=opening.match(/<a class="launch" href="enterprise\/living-plant\/"[^>]*>([\s\S]*?)<\/a>/);
    const label=match=>match?.[1].replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/g,'').trim();
    assert.equal(label(launch),'Play Aster Works Living Plant');
    assert.ok(opening.indexOf('<figure class="living-teaser"')>launch.index,'The opening preview must follow the Play link');
    const service=home.match(/<a href="business-intelligence\/aster-hall-service\.html"[^>]*>([\s\S]*?)<\/a>/);
    assert.equal(label(service),'Try a service decision');
    assert.ok(!home.includes('class="home-simulation"'));
  }else{
    if(active)assert.match(home,/href="enterprise\/living-plant\/"[^>]*>Play Aster Works Living Plant<\/a>/);
    if(isPreviewCta(manifest)||focusedPreview(manifest)){
      assert.match(home,/<section class="living-preview-band"[\s\S]*?href="enterprise\/living-plant\/">Play Aster Works Living Plant<\/a>[\s\S]*?<figure class="living-teaser"/);
      assert.match(home,/href="business-intelligence\/aster-hall-service.html">Try a service decision<\/a>/);
      assert.ok(!home.includes('class="home-simulation"'));
    }
  }
  const homeCss=await exact(homeStyle,expected(homeStyle.split('?')[0]));
  assert.match(homeCss.mime,/^text\/css(?:\s*;|$)/i);
  const homeStylesheet={path:homeStyle,mime:homeCss.mime,sha256:hash(homeCss.body)};
  const guided='?start=guided';
  const simulatorRoutes=[prefix,prefix+'index.html',prefix+guided,prefix+'index.html'+guided];
  const routes=[prefix,prefix.slice(0,-1),...nativePin(manifest).addedPaths,...simulatorRoutes.slice(2),prefix.slice(0,-1)+guided];
  if(!active){
    for(const route of routes){
      const r=await get(route);
      assert.equal(r.status,404,route);
      await r.arrayBuffer();
    }
    return {active,routeAndAsset404:routes.length,homeStylesheet,cardsStylesheet};
  }
  const routesVerified=[];
  let app;
  for(const route of simulatorRoutes){
    const entry=await exact(route,expected(prefix+'index.html'));
    assert.match(entry.mime,/^text\/html(?:\s*;|$)/i);
    app=entry.body.toString('utf8');
    routesVerified.push({path:route,mime:entry.mime,sha256:hash(entry.body)});
  }
  assert.ok(app.includes('src="./'+nativePin(manifest).entryScript.slice(prefix.length)+'"'));
  assert.ok(app.includes('href="./'+nativePin(manifest).entryStylesheet.slice(prefix.length)+'"'));
  assert.match(app,/<noscript>[\s\S]*href="\.\.\/production-pilot\/"/);
  const assets=[];
  for(const path of nativePin(manifest).addedPaths.filter(path=>path.startsWith(prefix+'assets/'))){
    const {mime}=await exact(path);
    assert.match(mime,path.endsWith('.css')?/^text\/css\b/:/^(?:text|application)\/javascript\b/,path);
    assets.push({path,mime});
  }
  return {active,entry:prefix,routesVerified,assets,homeStylesheet,cardsStylesheet};
}
export async function probeLivingPreview(base,manifest) {
  const active=hasPreview(manifest);
  assert.ok(isLivingRelease(manifest),'Expected preview or its immediate Living Plant rollback');
  const get=path=>fetch(new URL(path,base),{redirect:'manual',signal:AbortSignal.timeout(10000)});
  const homeResponse=await get('');
  assert.equal(homeResponse.status,200);
  const home=await homeResponse.text();
  assert.equal(hash(home),manifest.files.find(file=>file.path==='index.html').sha256);
  const proof=[];
  const focus=focusedPreview(manifest);
  for(const path of livingPreview.addedPaths){
    const url=focus&&path==='assets/living-plant-preview.css'?focus.previewStylesheet:path;
    assert.equal(home.includes('"'+url+'"'),active&&(!isFilm(manifest)||path.endsWith('.css')),'Home preview reference: '+url);
    const r=await get(url);
    assert.equal(r.status,active?200:404,path);
    const bytes=Buffer.from(await r.arrayBuffer());
    const mime=r.headers.get('content-type')?.split(';')[0].toLowerCase();
    if(active){
      const expected=manifest.files.find(file=>file.path===path);
      assert.equal(hash(bytes),expected?.sha256,path);
      const mimes={css:['text/css'],js:['text/javascript','application/javascript'],mp4:['video/mp4'],webp:['image/webp']};
      assert.ok(mimes[path.split('.').at(-1)].includes(mime),'Preview MIME: '+path+' '+mime);
    }
    proof.push({path:url,status:r.status,mime});
  }
  const factoryModules=[];
  if(focus){
    const overviewPage=await get('enterprise/');
    assert.equal(overviewPage.status,200);
    const html=await overviewPage.text();
    assert.equal(hash(html),manifest.files.find(file=>file.path==='enterprise/index.html').sha256);
    assert.ok(html.includes('src="../'+focus.factoryBootstrap+'"'),'Versioned bootstrap reference');
    for(const url of [focus.factoryBootstrap,focus.factoryOverview]){
      const r=await get(url);
      assert.equal(r.status,200,url);
      const body=Buffer.from(await r.arrayBuffer());
      const mime=r.headers.get('content-type');
      assert.match(mime,/^(?:text|application)\/javascript\b/,url);
      assert.equal(hash(body),manifest.files.find(file=>file.path===url.split('?')[0]).sha256,url);
      if(url===focus.factoryBootstrap)
        assert.ok(body.toString('utf8').includes("'./"+focus.factoryOverview.slice('scripts/'.length)+"'"),'Versioned overview reference');
      factoryModules.push({url,mime,sha256:hash(body)});
    }
  }
  return {active,proof,factoryModules};
}
export async function probeAsterOverview(base,manifest){
  const current=isAsterOverview(manifest);
  assert.ok(current||isNavigation(manifest),'Expected Aster overview or its immediate rollback');
  const get=ref=>fetch(new URL(ref,base),{redirect:'manual',signal:AbortSignal.timeout(10000)});
  const exact=async(ref,path,mime)=>{
    const r=await get(ref);
    assert.equal(r.status,200,ref);
    assert.match(r.headers.get('content-type')??'',mime,ref);
    const body=Buffer.from(await r.arrayBuffer());
    assert.equal(hash(body),manifest.files.find(f=>f.path===path)?.sha256,ref);
    return body.toString('utf8');
  };
  const html=await exact('enterprise/','enterprise/index.html',/^text\/html\b/);
  const pin=isCinematic(manifest)?cinematicPin(manifest):asterOverviewRelease, playerPath=pin.player.split('?')[0];
  if(!current){
    assert.doesNotMatch(html,/enterprise-gameplay|enterprise-play|gameplay-preview\.js/);
    for(const ref of [playerPath,pin.player]){
      const absent=await get(ref);assert.equal(absent.status,404,ref);await absent.arrayBuffer();
    }
    const rollbackCss='enterprise/enterprise.css?v=20261216.cf03';
    assert.ok(html.includes('href="'+rollbackCss.split('/').at(-1)+'"'));
    await exact(rollbackCss,'enterprise/enterprise.css',/^text\/css\b/);
    return {active:false,player404:2,overviewCss:rollbackCss};
  }
  assert.match(html,/href="living-plant\/"[^>]*>Play Aster Works Living Plant<\/a>/);
  assert.match(html,/<video muted loop playsinline preload="none" aria-hidden="true"><\/video>/);
  assert.match(html,/Leaving ends any temporary evidence session/);
  assert.ok(html.includes('href="'+pin.overviewCss.split('/').at(-1)+'"'));
  assert.ok(html.includes('src="'+pin.player.split('/').at(-1)+'"'));
  await exact(pin.overviewCss,'enterprise/enterprise.css',/^text\/css\b/);
  await exact(pin.player,playerPath,/^(text|application)\/javascript\b/);
  const mounted=await exact(pin.factoryOverview,'scripts/factory-views/overview.js',/^(text|application)\/javascript\b/);
  assert.match(mounted,/Leaving ends any temporary evidence session/);
  return {active:true,overviewCss:pin.overviewCss,player:pin.player,mounted:pin.factoryOverview};
}

// Check new/revised resources' MIME types and exact retirement paths on the pinned recovery.
export async function probeExperience(base,manifest){
  assert.ok(isExperience(manifest)||isExperienceRecovery(manifest),'Expected experience or exact recovery manifest');
  const active=isExperience(manifest),files=new Map(manifest.files.map(f=>[f.path,f]));
  const types={'.js':/^(?:text|application)\/javascript\b/i,'.mjs':/^(?:text|application)\/javascript\b/i,'.css':/^text\/css\b/i,'.webp':/^image\/webp\b/i};
  const mime=path=>types[path.slice(path.lastIndexOf('.'))];
  const added=experienceRelease.addedPaths;
  const checks=active?[...added,...experienceRelease.changedPaths].filter(p=>mime(p)).map(path=>({path,status:200})):
    [...added,...added.filter(p=>p.endsWith('/index.html')).map(p=>p.replace(/index\.html$/,''))].map(path=>({path,status:404}));
  const results=[];
  for(const check of checks){
    const resp=await fetch(new URL(check.path,base),{redirect:'manual',signal:AbortSignal.timeout(12000),headers:{'Cache-Control':'no-cache','Accept-Encoding':'identity'}});
    const bytes=Buffer.from(await resp.arrayBuffer()),contentType=resp.headers.get('content-type')??'';
    assert.equal(resp.status,check.status,check.path);
    if(active){assert.match(contentType,mime(check.path),check.path);assert.equal(hash(bytes),files.get(check.path)?.sha256,check.path);}
    results.push({...check,contentType});
  }
  return {active,checks:results.length,results};
}

export async function probeRemainingVisual(base,manifest){
  assert.ok(isVisual(manifest)||isVisualRecovery(manifest),'Expected exact visual release or recovery');
  const active=isVisual(manifest),files=new Map(manifest.files.map(f=>[f.path,f]));
  const changed=[...visualRelease.changedPaths,...(active?visualRelease.addedPaths:visualRelease.removedPaths)];
  const retired=active?visualRelease.removedPaths:visualRelease.addedPaths;
  const types={js:/^(?:text|application)\/javascript\b/i,mjs:/^(?:text|application)\/javascript\b/i,css:/^text\/css\b/i};
  const checks=[...changed.filter(p=>types[p.split('.').at(-1)]).map(path=>({path,status:200})),...retired.map(path=>({path,status:404}))];
  const results=[];
  for(const check of checks){
    const response=await fetch(new URL(check.path,base),{redirect:'manual',signal:AbortSignal.timeout(12000),headers:{'Cache-Control':'no-cache','Accept-Encoding':'identity'}});
    const bytes=Buffer.from(await response.arrayBuffer()),contentType=response.headers.get('content-type')??'';
    assert.equal(response.status,check.status,check.path);
    if(check.status===200){assert.match(contentType,types[check.path.split('.').at(-1)],check.path);assert.equal(hash(bytes),files.get(check.path)?.sha256,check.path);}
    results.push({...check,contentType});
  }
  return {active,checks:results.length,results};
}

export async function probeConnectedBI(base,manifest){
  assert.ok(isConnectedBI(manifest),'Expected exact Connected BI release or recovery');
  const active=isConnectedBIRelease(manifest),files=new Map(manifest.files.map(f=>[f.path,f])),results=[];
  const exact=async(ref,path,mime,status=200)=>{
    const response=await fetch(new URL(ref,base),{redirect:'manual',signal:AbortSignal.timeout(12000),headers:{'Cache-Control':'no-cache','Accept-Encoding':'identity'}});
    const bytes=Buffer.from(await response.arrayBuffer()),contentType=response.headers.get('content-type')??'';
    assert.equal(response.status,status,ref);
    if(status===200){assert.match(contentType,mime,ref);assert.equal(hash(bytes),files.get(path)?.sha256,ref);}
    results.push({path:ref,status,contentType});return bytes.toString('utf8');
  };
  const types={js:/^(?:text|application)\/javascript\b/i,mjs:/^(?:text|application)\/javascript\b/i,css:/^text\/css\b/i};
  for(const path of connectedBIRelease.changedPaths.filter(p=>types[p.split('.').at(-1)])){
    const row=files.get(path);assert.ok(row,path);
    await exact(path+'?v='+row.sha256.slice(0,16),path,types[path.split('.').at(-1)]);
  }
  for(const [page,ref] of connectedBIRelease.artworkRefs){
    const html=await exact(page,page,/^text\/html\b/i);
    if(active){assert.ok(html.includes('src="../'+ref+'"'),page+' artwork pin');await exact(ref,ref.split('?')[0],/^image\/webp\b/i);}
    else assert.ok(!html.includes('class="bi-context-art'),page+' must return to accepted presentation');
  }
  if(!active)for(const path of connectedBIRelease.addedPaths)await exact(path,path,/^image\/webp\b/i,404);
  return {active,checks:results.length,results};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [profile,source,digest,file,reportedUrl,...extra]=process.argv.slice(2);
  assert.equal(extra.length,0,'Unexpected arguments');
  assert.ok(reportedUrl===liveBase||reportedUrl+'/'===liveBase,'Deployment URL is not the approved site');
  const manifest=verifyManifest(profile,source,digest,JSON.parse(readFileSync(file,'utf8')));
  const result=await probe(liveBase,manifest);
  if((profile===journeyCardsProfile||profile===livingPlantProfile||profile===livingPreviewProfile||profile===livingPreviewCtaProfile||profile===homeFocusProfile||profile===mobilePreviewProfile||profile===navigationProfile||profile===asterOverviewProfile||profile===editorialProfile||profile===filmProfile||profile===cinematicProfile||profile===experienceProfile||profile===experienceRecoveryProfile||profile===visualProfile||profile===visualRecoveryProfile||profile===connectedBIProfile||profile===connectedBIRecoveryProfile)&&!result.failures){
    try{
      result.livingPlant=await probeLivingPlant(liveBase,manifest);
      result.pilotStylesheet=result.livingPlant.cardsStylesheet;
      if(isLivingRelease(manifest))result.preview=await probeLivingPreview(liveBase,manifest);
      if(profile===asterOverviewProfile||profile===editorialProfile||profile===filmProfile||profile===cinematicProfile||profile===navigationProfile||profile===experienceProfile||profile===experienceRecoveryProfile||profile===visualProfile||profile===visualRecoveryProfile||profile===connectedBIProfile||profile===connectedBIRecoveryProfile)result.asterOverview=await probeAsterOverview(liveBase,manifest);
      if(profile===experienceProfile||profile===experienceRecoveryProfile||profile===visualRecoveryProfile||profile===visualProfile||profile===connectedBIProfile||profile===connectedBIRecoveryProfile)result.experience=await probeExperience(liveBase,manifest);
      if(profile===visualProfile||profile===visualRecoveryProfile)result.visual=await probeRemainingVisual(liveBase,manifest);
       if(profile===connectedBIProfile||profile===connectedBIRecoveryProfile)result.connectedBI=await probeConnectedBI(liveBase,manifest);
    }
    catch(error){result.livingPlant={ok:false,error:error.message};result.failures++;}
  }
  console.log(JSON.stringify(result,null,2));
  process.exitCode=result.failures?1:0;
}
