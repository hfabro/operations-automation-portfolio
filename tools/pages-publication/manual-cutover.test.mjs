import assert from 'node:assert/strict';
import { spawn,spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync } from 'node:fs';
import { dirname,join } from 'node:path';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { connectedBIProfile,connectedBIRecoveryProfile,connectedBIRelease,connectedBIRecovery,visualProfile,visualRecoveryProfile,visualRelease,visualRecovery,experienceProfile,experienceRecoveryProfile,experienceRelease,experienceRecovery,cinematicProfile,cinematicRelease,filmProfile,filmRelease,editorialProfile,editorialRelease,asterOverviewProfile,asterOverviewRelease,biFirstVisitProfile,customerProfile,deliveryProfile,disruptionProfile,entryPlacementHomeCss,entryPlacementProfile,firstVisitHomeCss,firstVisitProfile,homeFocus,homeFocusProfile,journeyCardsProfile,livingPlant,livingPlantProfile,livingPreviewCtaProfile,livingPreviewProfile,mobilePreview,mobilePreviewProfile,navigationProfile,navigationRelease,pilotProfile,profiles,select,verifyManifest } from './manual-gate.mjs';
import { probe, probeAsterOverview, probeLivingPlant, probeLivingPreview, probeExperience, probeRemainingVisual, probeConnectedBI } from './manual-live.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const current=profiles['pr134-cutover'], recovery=profiles['pr133-recovery'];
const known=JSON.parse(readFileSync(join(here,'evidence/pr134-manifest.json'),'utf8'));
const bogus='0'.repeat(64);
const disruptionRoot='enterprise/production-pilot/disruption/';
const customerRoot='enterprise/production-pilot/customer-delivery/';
const customerModules=[customerRoot+'model.mjs',customerRoot+'view.mjs'];
const deliveryRoot='enterprise/production-pilot/delivery-risk/';
const deliveryModules=[deliveryRoot+'model.mjs',deliveryRoot+'view.mjs'];
const disruptionModules=[disruptionRoot+'model.mjs',disruptionRoot+'view.mjs'];

test('the owner must supply the exact profile/source/digest tuple',()=>{
  assert.equal(select(connectedBIProfile,connectedBIRelease.revision,connectedBIRelease.payloadSha256),profiles[connectedBIProfile]);
  assert.equal(select(connectedBIRecoveryProfile,connectedBIRecovery.revision,connectedBIRecovery.payloadSha256),profiles[connectedBIRecoveryProfile]);
  assert.throws(()=>select(connectedBIProfile,connectedBIRecovery.revision,connectedBIRelease.payloadSha256),/Source commit/);
  assert.throws(()=>select(connectedBIRecoveryProfile,connectedBIRecovery.revision,connectedBIRelease.payloadSha256),/Payload digest/);
  assert.equal(select(visualProfile,visualRelease.revision,visualRelease.payloadSha256),profiles[visualProfile]);
  assert.equal(select(visualRecoveryProfile,visualRecovery.revision,visualRecovery.payloadSha256),profiles[visualRecoveryProfile]);
  assert.throws(()=>select(visualProfile,visualRecovery.revision,visualRelease.payloadSha256),/Source commit/);
  assert.throws(()=>select(visualRecoveryProfile,visualRecovery.revision,visualRelease.payloadSha256),/Payload digest/);
  assert.equal(select(filmProfile,filmRelease.revision,filmRelease.payloadSha256),profiles[filmProfile]);
  assert.equal(select(cinematicProfile,cinematicRelease.revision,cinematicRelease.payloadSha256),profiles[cinematicProfile]);
  assert.throws(()=>select(cinematicProfile,filmRelease.revision,cinematicRelease.payloadSha256),/Source commit/);
  assert.throws(()=>select(cinematicProfile,cinematicRelease.revision,filmRelease.payloadSha256),/Payload digest/);
  assert.throws(()=>select(filmProfile,editorialRelease.revision,filmRelease.payloadSha256),/Source commit/);
  assert.throws(()=>select(filmProfile,filmRelease.revision,editorialRelease.payloadSha256),/Payload digest/);
  assert.equal(select(experienceProfile,experienceRelease.revision,experienceRelease.payloadSha256),profiles[experienceProfile]);
  assert.equal(select(experienceRecoveryProfile,experienceRecovery.revision,experienceRecovery.payloadSha256),profiles[experienceRecoveryProfile]);
  assert.throws(()=>select(experienceProfile,experienceRecovery.revision,experienceRelease.payloadSha256),/Source commit/);
  assert.throws(()=>select(experienceProfile,experienceRelease.revision,experienceRecovery.payloadSha256),/Payload digest/);
  assert.throws(()=>select(experienceRecoveryProfile,experienceRelease.revision,experienceRecovery.payloadSha256),/Source commit/);
  assert.throws(()=>select(experienceRecoveryProfile,experienceRecovery.revision,experienceRelease.payloadSha256),/Payload digest/);
  assert.throws(()=>select('--experience-staging',experienceRelease.revision,experienceRelease.payloadSha256),/Unreviewed release profile/);
  const aster=profiles[asterOverviewProfile];
  assert.equal(select(asterOverviewProfile,aster.revision,aster.payloadSha256),aster);
  assert.throws(()=>select(asterOverviewProfile,navigationRelease.revision,aster.payloadSha256),/Source commit/);
  assert.throws(()=>select(asterOverviewProfile,aster.revision,navigationRelease.payloadSha256),/Payload digest/);
  assert.throws(()=>select(asterOverviewProfile,'c5fc38bdda22cc0e6a827bbb533652459c5c17cc',aster.payloadSha256),/Source commit/);
  assert.throws(()=>select(asterOverviewProfile,aster.revision,'4fa748ec191a07b327b1b5b75868d5e77320502398344f56f63bf18305da8972'),/Payload digest/);
  const copy=profiles['visitor-copy-release'];
  const pilot=profiles[pilotProfile], strategy=profiles['strategy-clarity-release'];
  const delivery=profiles[deliveryProfile], disruption=profiles[disruptionProfile];
  assert.equal(select(deliveryProfile,delivery.revision,delivery.payloadSha256),delivery);
  const simulator=profiles[livingPlantProfile], cardsRollback=profiles[journeyCardsProfile];
  assert.equal(select(livingPlantProfile,simulator.revision,simulator.payloadSha256),simulator);
  assert.throws(()=>select(livingPlantProfile,'ced3ab1f0b42a30ad549c49140e64cf132af3f0c',simulator.payloadSha256),/Source commit/);
  assert.throws(()=>select(livingPlantProfile,'a7a96190cc5af0152a76fcbff900ff36c2c14b0f',simulator.payloadSha256),/Source commit/);
  assert.throws(()=>select(livingPlantProfile,simulator.revision,'3d7781ce564f0bcf43980825a7e7e92ee6a41bb59fa0ad12f3ce3d162805521a'),/Payload digest/);
  assert.throws(()=>select(livingPlantProfile,simulator.revision,cardsRollback.payloadSha256),/Payload digest/);
  assert.throws(()=>select(journeyCardsProfile,cardsRollback.revision,simulator.payloadSha256),/Payload digest/);
  const customer=profiles[customerProfile], firstVisit=profiles[firstVisitProfile];
  assert.equal(select(firstVisitProfile,firstVisit.revision,firstVisit.payloadSha256),firstVisit);
  const bi=profiles[biFirstVisitProfile], entry=profiles[entryPlacementProfile], cards=profiles[journeyCardsProfile];
  assert.equal(select(journeyCardsProfile,cards.revision,cards.payloadSha256),cards);
  assert.equal(select(entryPlacementProfile,entry.revision,entry.payloadSha256),entry);
  assert.equal(select(biFirstVisitProfile,bi.revision,bi.payloadSha256),bi);
  assert.equal(select(customerProfile,customer.revision,customer.payloadSha256),customer);
  assert.throws(()=>select('--pilot-customer-delivery-staging',customer.revision,customer.payloadSha256),/Unreviewed release profile/);
  const supersededDeliverySource='06e8e69a98027682144c246f5db05d54464fcd6c';
  const supersededDeliveryDigest='1c59419fa3a3300a4b5a927ab06fb810301c6f2efffd955bda85ac7ae5e04d07';
  assert.throws(()=>select(deliveryProfile,supersededDeliverySource,supersededDeliveryDigest),/Source commit/);
  assert.throws(()=>select(deliveryProfile,delivery.revision,supersededDeliveryDigest),/Payload digest/);
  assert.throws(()=>select(deliveryProfile,supersededDeliverySource,delivery.payloadSha256),/Source commit/);
  assert.throws(()=>select('--pilot-delivery-risk-staging',delivery.revision,delivery.payloadSha256),/Unreviewed release profile/);
  assert.equal(select(disruptionProfile,disruption.revision,disruption.payloadSha256),disruption);
  assert.throws(()=>select('--pilot-disruption-staging',disruption.revision,disruption.payloadSha256),/Unreviewed release profile/);
  assert.equal(select(pilotProfile,pilot.revision,pilot.payloadSha256),pilot);
  // The original hosted proof is historical, not a second eligible pilot.
  assert.throws(()=>select(pilotProfile,'6dbc1ca188ca6f7aeadf026631db7e330f7f496f',
    '5efadb4ecf2c9b9d5b1c0c5d5d1c71e2ebe89311749a216ee8a280e753c13e1b'),/Source commit/);
  assert.throws(()=>select(pilotProfile,pilot.revision,
    '5efadb4ecf2c9b9d5b1c0c5d5d1c71e2ebe89311749a216ee8a280e753c13e1b'),/Payload digest/);
  for (const [profile, cross] of [[pilotProfile,strategy],['strategy-clarity-release',pilot],
    [disruptionProfile,pilot],[pilotProfile,disruption],[disruptionProfile,strategy],
    [deliveryProfile,disruption],[disruptionProfile,delivery],[deliveryProfile,pilot],[customerProfile,delivery],[deliveryProfile,customer],
    [firstVisitProfile,customer],[customerProfile,firstVisit],[biFirstVisitProfile,firstVisit],[firstVisitProfile,bi],[entryPlacementProfile,bi],[biFirstVisitProfile,entry],[journeyCardsProfile,entry],[entryPlacementProfile,cards]]) {
    assert.throws(()=>select(profile,cross.revision,cross.payloadSha256),/Source commit/);
    assert.throws(()=>select(profile,profiles[profile].revision,cross.payloadSha256),/Payload digest/);
  }
  assert.throws(()=>select('--pilot-staging',pilot.revision,pilot.payloadSha256),/Unreviewed release profile/);
  assert.equal(select('visitor-copy-release',copy.revision,copy.payloadSha256),copy);
  assert.throws(()=>select('visitor-copy-release',current.revision,copy.payloadSha256),/Source commit/);
  assert.throws(()=>select('visitor-copy-release',copy.revision,current.payloadSha256),/Payload digest/);
  assert.equal(select('pr134-cutover',current.revision,current.payloadSha256),current);
  assert.equal(select('pr133-recovery',recovery.revision,recovery.payloadSha256),recovery);
  assert.throws(()=>select('unknown',current.revision,current.payloadSha256),/Unreviewed release profile/);
  assert.throws(()=>select('pr134-cutover',recovery.revision,current.payloadSha256),/Source commit/);
  assert.throws(()=>select('pr134-cutover',current.revision,recovery.payloadSha256),/Payload digest/);
  assert.throws(()=>select('pr133-recovery',recovery.revision,current.payloadSha256),/Payload digest/);
  assert.throws(()=>select('__proto__',current.revision,current.payloadSha256),/Unreviewed release profile/);
  assert.throws(()=>select('pr134-cutover','HEAD',current.payloadSha256),/full approved source/);
});

test('a false manifest cannot reach archive sealing',()=>{
  const gate=m=>verifyManifest('pr134-cutover',current.revision,current.payloadSha256,m);
  assert.equal(gate(known),known);
  assert.throws(()=>gate({...known,revision:recovery.revision}),/Manifest mismatch: revision/);
  assert.throws(()=>gate({...known,tree:recovery.tree}),/Manifest mismatch: tree/);
  assert.throws(()=>gate({...known,allowlistSha256:bogus}),/Manifest mismatch: allowlist/);
  assert.throws(()=>gate({...known,omittedToolHtml:known.omittedToolHtml.slice(1)}),/19 tool URL probes/);
  const files=structuredClone(known.files);files[0].sha256=bogus;
  assert.throws(()=>gate({...known,files}),/do not hash to approved payload/);
});

const python=process.env.PYTHON3 || 'python3';
const command=(tool,args)=>spawnSync(tool,tool==='tar'&&process.platform==='win32'?['--force-local',...args.map(arg=>arg.replaceAll('\\','/'))]:args,{encoding:'utf8'});
function run(tool,args) {
  const r=command(tool,args);
  if(r.error)throw r.error;
  assert.equal(r.status,0,r.stderr);
  return r.stdout;
}
async function wrongModuleMime(base,manifest,paths) {
  const loopback=createServer(async(req,res)=>{
    try {
      const incoming=await fetch(new URL(req.url,base),{redirect:'manual'});
      const bad=paths.some(path=>req.url.endsWith('/'+path));
      res.writeHead(incoming.status,{'Content-Type':bad?'text/plain':incoming.headers.get('content-type')??'application/octet-stream'});
      res.end(Buffer.from(await incoming.arrayBuffer()));
    } catch { res.writeHead(502).end(); }
  });
  loopback.listen(0,'127.0.0.1');
  await once(loopback,'listening');
  try {
    const root=new URL(base);
    root.port=loopback.address().port;
    const result=await probe(root.href,manifest);
    const failed=result.results.filter(r=>!r.ok);
    assert.deepEqual(failed.map(r=>r.path),paths);
    assert.ok(failed.every(r=>r.status===200&&r.actualSha256===r.expectedSha256&&r.contentType==='text/plain'));
  } finally { await new Promise(resolve=>loopback.close(resolve)); }
}

test('all exact filtered payloads pass; bad bytes, headers and archive members fail', async()=>{
  const scratch=mkdtempSync(join(tmpdir(),'cutover-tests-'));
  try{
    for(const [profile,p] of Object.entries(profiles)){
      const out=join(scratch,profile);
      try{run(process.execPath,[join(here,'release-package.mjs'),profile,p.revision,p.payloadSha256,out]);}
      catch(error){throw new Error('Profile rebuild failed: '+profile,{cause:error});}
      const pilot=profile===pilotProfile;
      const disruption=profile===disruptionProfile;
      const delivery=profile===deliveryProfile;
      const cta=profile===livingPreviewCtaProfile;
      const larger=profile===mobilePreviewProfile;
      const navigation=profile===navigationProfile;
      const biArtwork=profile===connectedBIProfile,biRecovery=profile===connectedBIRecoveryProfile;
      const priorVisual=profile===visualProfile, visualRollback=profile===visualRecoveryProfile;
      const visual=priorVisual||biArtwork||biRecovery,visualPins=biArtwork?connectedBIRelease:biRecovery?connectedBIRecovery:visualRelease;
      const experience=profile===experienceProfile||visualRollback||visual, exactRecovery=profile===experienceRecoveryProfile;
      const cinematic=profile===cinematicProfile||experience||exactRecovery||visual;
      const film=profile===filmProfile||cinematic;
      const editorial=profile===editorialProfile||film;
      const aster=profile===asterOverviewProfile||editorial;
      const focus=visual?{...cinematicRelease,...Object.fromEntries(['factoryBootstrap','factoryOverview','overviewCss'].map(k=>[k,visualPins[k]])),newRefs:cinematicRelease.newRefs.map(([url,kind])=>[url.startsWith('assets/route-editorial.css?')?visualPins.routeEditorial:url.startsWith('business-intelligence/workspace.css?')&&(biArtwork||biRecovery)?visualPins.workspaceCss:url,kind])}:cinematic?cinematicRelease:aster?asterOverviewRelease:navigation?navigationRelease:larger?mobilePreview:profile===homeFocusProfile?homeFocus:null;
      const preview=Boolean(focus)||cta||profile===livingPreviewProfile;
      const living=preview||profile===livingPlantProfile;
      const cards=living||profile===journeyCardsProfile;
      const entry=cards||profile===entryPlacementProfile;
      const bi=entry||profile===biFirstVisitProfile;
      const firstVisit=bi||profile===firstVisitProfile;
      const customer=firstVisit||profile===customerProfile;
      const counts=living?{files:biArtwork?454:(experience||visual)?453:cinematic?416:film?406:editorial?400:aster?398:preview?397:393,aliases:(experience||visual)?48:cinematic?46:45,omits:20}:customer?{files:381,aliases:44,omits:20}:delivery?{files:378,aliases:43,omits:20}:disruption?{files:375,aliases:42,omits:20}:pilot?{files:371,aliases:41,omits:20}:{files:367,aliases:40,omits:19};
      const file=join(out,'manifest.json');
      const manifest=verifyManifest(profile,p.revision,p.payloadSha256,JSON.parse(readFileSync(file,'utf8')));
      if(living){
        assert.equal(manifest.files.filter(x=>x.path.startsWith('enterprise/living-plant/')).length,12);
        const gate=m=>verifyManifest(profile,p.revision,p.payloadSha256,m);
        assert.throws(()=>gate({...manifest,allowlistSha256:bogus}),/Manifest mismatch: allowlist/);
        const paths=structuredClone(manifest.files);
        paths.find(row=>row.path===(visual?visualPins.entryScript:livingPlant.entryScript)).path='enterprise/living-plant/src/main.tsx';
        assert.throws(()=>gate({...manifest,files:paths}),/Manifest path set differs/);
        const catalog=JSON.parse(readFileSync(join(out,'site','enterprise/catalog-v1.json'),'utf8'));
        assert.deepEqual(catalog.routes.filter(x=>x.url==='enterprise/living-plant/'),[{family:'enterprise',url:'enterprise/living-plant/'}]);
        assert.ok(!readFileSync(join(out,'site/sitemap.xml'),'utf8').includes('enterprise/living-plant/'));
        const raw=command(process.execPath,[join(here,'build.mjs'),p.revision,join(out,'old-mode-should-fail'),'--pilot-customer-delivery-staging']);
        assert.notEqual(raw.status,0);
        assert.match(raw.stderr,/unreviewed file in publication scope/);
      }
      if(pilot){
        const gate=m=>verifyManifest(profile,p.revision,p.payloadSha256,m);
        const catalogPath='enterprise/catalog-v1.json';
        assert.equal(manifest.files.find(row=>row.path===catalogPath)?.sha256,
          'c3f0a1c06dd0629c795ff1b63153fd1e500c46bc2564febea8a059014bba99ed');
        const catalog=JSON.parse(readFileSync(join(out,'site',catalogPath),'utf8'));
        assert.deepEqual(catalog.routes.filter(row=>row.url==='enterprise/production-pilot/'),
          [{family:'enterprise',url:'enterprise/production-pilot/'}]);
        assert.match(readFileSync(join(out,'site/enterprise/production-pilot/index.html'),'utf8'),
          /<meta name="robots" content="noindex, nofollow">/);
        assert.doesNotMatch(readFileSync(join(out,'site/sitemap.xml'),'utf8'),
          /enterprise\/production-pilot\//);
        for(const field of ['revision','tree','allowlistSha256','payloadSha256'])
          assert.throws(()=>gate({...manifest,[field]:bogus}),new RegExp('Manifest mismatch: '+field));
        assert.throws(()=>gate({...manifest,omittedToolHtml:manifest.omittedToolHtml.slice(0,-1)}),/20 tool URL probes/);
        assert.throws(()=>gate({...manifest,files:manifest.files.slice().reverse()}),/Manifest path set differs/);
        assert.throws(()=>gate({...manifest,fileCount:367,htmlPages:58}),/visitor page count/);
        const strategy=profiles['strategy-clarity-release'];
        assert.throws(()=>verifyManifest('strategy-clarity-release',strategy.revision,strategy.payloadSha256,manifest),/revision/);
        const raw=command(process.execPath,[join(here,'build.mjs'),p.revision,join(out,'default-should-fail')]);
        assert.notEqual(raw.status,0);assert.match(raw.stderr,/unreviewed file in publication scope/);
      }
      if(disruption||delivery||customer){
        const exercise=customer?customerRoot:delivery?deliveryRoot:disruptionRoot;
        const gate=m=>verifyManifest(profile,p.revision,p.payloadSha256,m);
        for(const field of ['revision','tree','allowlistSha256','payloadSha256'])
          assert.throws(()=>gate({...manifest,[field]:bogus}),new RegExp('Manifest mismatch: '+field));
        assert.throws(()=>gate({...manifest,files:manifest.files.slice(0,-1)}),/file row count/);
        assert.throws(()=>gate({...manifest,omittedToolHtml:manifest.omittedToolHtml.slice(0,-1)}),/20 tool URL probes/);
        const rollbackProfile=aster?navigationProfile:larger?homeFocusProfile:(focus||cta)?livingPreviewProfile:preview?livingPlantProfile:cards?entryPlacementProfile:entry?biFirstVisitProfile:bi?firstVisitProfile:firstVisit?customerProfile:customer?deliveryProfile:delivery?disruptionProfile:pilotProfile;
        const rollback=profiles[rollbackProfile];
        assert.throws(()=>verifyManifest(rollbackProfile,rollback.revision,rollback.payloadSha256,manifest),/revision/);
        const catalog=JSON.parse(readFileSync(join(out,'site','enterprise/catalog-v1.json'),'utf8'));
        assert.deepEqual(catalog.routes.filter(row=>row.url===exercise),[{family:'enterprise',url:exercise}]);
        assert.match(readFileSync(join(out,'site',exercise,'index.html'),'utf8'),/<meta name="robots" content="noindex, nofollow">/);
        assert.ok(!readFileSync(join(out,'site','sitemap.xml'),'utf8').includes(exercise));
      }
      const download=join(out,'download');
      mkdirSync(download);
      const tar=join(download,'artifact.tar');
      run('tar',['--dereference','--hard-dereference','--directory',join(out,'site'),'-cf',tar,'.']);
      const r=JSON.parse(run(python,[join(here,'manual-verify-tar.py'),file,download]));
      assert.equal(r.regularFiles,counts.files);assert.equal(r.authorTestPagesExcluded,counts.omits);
      assert.deepEqual(r.hiddenFilesVerified,['.nojekyll','.well-known/security.txt']);assert.equal(r.result,'pass');
      if(pilot||disruption||delivery||customer){
        const modulePath=customer?customerModules[0]:delivery?deliveryModules[0]:disruption?disruptionModules[0]:'enterprise/production-pilot/model.mjs';
        const module=join(out,'site',modulePath);
        const bytes=readFileSync(module);
        const corrupt=Buffer.from(bytes);corrupt[0]^=1;
        writeFileSync(module,corrupt);
        run('tar',['--dereference','--hard-dereference','--directory',join(out,'site'),'-cf',tar,'.']);
        const badBytes=command(python,[join(here,'manual-verify-tar.py'),file,download]);
        assert.notEqual(badBytes.status,0);assert.ok(badBytes.stderr.includes('Byte mismatch: '+modulePath));
        writeFileSync(module,bytes);
        run('tar',['--dereference','--hard-dereference','--directory',join(out,'site'),'-cf',tar,'.']);
      }
      if(pilot||disruption||delivery||customer||profile==='strategy-clarity-release'){
        const removed=customer?'./'+customerModules[1]:delivery?'./'+deliveryModules[1]:disruption?'./'+disruptionModules[1]:
          pilot?'./enterprise/production-pilot/model.mjs':'./.well-known/security.txt';
        run('tar',['--delete','-f',tar,removed]);
        const missing=command(python,[join(here,'manual-verify-tar.py'),file,download]);
        assert.notEqual(missing.status,0);assert.match(missing.stderr,/Archive inventory incomplete/);
        run('tar',['--dereference','--hard-dereference','--directory',join(out,'site'),'-cf',tar,'.']);
      }
      const server=spawn(process.execPath,[join(here,'serve.mjs'),out],{stdio:['ignore','pipe','inherit']});
      try{
        const [line]=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('staging server exited');})]);
        const base=line.toString().trim();
        const good=await probe(base,manifest);
        assert.equal(good.failures,0);assert.equal(good.files,counts.files);assert.equal(good.aliases,counts.aliases);
        assert.equal(good.exclusions,counts.omits);assert.equal(good.retiredRoutes,customer?0:(delivery||disruption||pilot)?2:1);
        assert.equal(good.javascriptMimeChecks,cinematic?25:film?24:editorial?23:aster?22:living?21:bi?15:firstVisit?12:customer?10:delivery?8:disruption?6:pilot?4:0);
        assert.equal(good.results.find(e=>e.path==='enterprise/production-pilot/').status,pilot||disruption||delivery||customer?200:404);
        if(pilot||disruption||delivery||customer) for(const path of [disruptionRoot,disruptionRoot+'index.html'])
          assert.equal(good.results.find(row=>row.path===path).status,disruption||delivery||customer?200:404);
        if(disruption||delivery||customer) for(const path of [deliveryRoot,deliveryRoot+'index.html'])
          assert.equal(good.results.find(row=>row.path===path).status,delivery||customer?200:404);
        if(delivery||customer) for(const path of [customerRoot,customerRoot+'index.html'])
          assert.equal(good.results.find(row=>row.path===path).status,customer?200:404);
        if(disruption||delivery||customer) await wrongModuleMime(base,manifest,
          customer?customerModules:delivery?deliveryModules:disruptionModules);
        if(experience||exactRecovery){
          const proof=await probeExperience(base,manifest);
          assert.equal(proof.active,experience);
          assert.equal(proof.checks,experience?[...experienceRelease.addedPaths,...experienceRelease.changedPaths].filter(p=>/\.(js|mjs|css|webp)$/.test(p)).length:39);
        }
        if(priorVisual||visualRollback){
          const proof=await probeRemainingVisual(base,manifest);
          assert.equal(proof.active,priorVisual);
          assert.equal(proof.results.filter(r=>r.status===404).length,4);
          assert.equal(proof.results.filter(r=>r.status===200).length,visualRelease.changedPaths.filter(p=>/\.(js|mjs|css)$/.test(p)).length+4);
        }
        if(biArtwork||biRecovery){
          const proof=await probeConnectedBI(base,manifest);
          assert.equal(proof.active,biArtwork);
          assert.equal(proof.results.filter(r=>r.status===404).length,biRecovery?1:0);
          assert.equal(proof.results.filter(r=>r.status===200).length,connectedBIRelease.changedPaths.filter(p=>/\.(js|mjs|css)$/.test(p)).length+8+(biArtwork?8:0));
          if(biArtwork)assert.ok(proof.results.some(r=>r.path.startsWith('assets/showcase/bi-process-pump.webp?v=')&&/^image\/webp/.test(r.contentType)));
        }
        if(firstVisit){
          assert.equal(good.cssMimeChecks,cinematic?11:film?8:editorial?7:aster?6:navigation?5:living?3:cards?2:1);
          const versions=[deliveryModules[1],customerModules[1]].map(path=>{
            const {sha256}=manifest.files.find(f=>f.path===path);
            const url=path+'?v='+sha256.slice(0,16);
            assert.ok(readFileSync(join(out,'site',path.replace('view.mjs','index.html')),'utf8')
              .includes('src="./'+url.split('/').at(-1)+'"'));
            return url;
          });
          const homeCss=living?(focus?.homeStylesheet??livingPlant.homeStylesheet):entry?entryPlacementHomeCss:firstVisitHomeCss;
          assert.ok(readFileSync(join(out,'site/index.html'),'utf8').includes('href="'+homeCss+'"'));
          const versionedBi=[];
          if(bi){
            const query=path=>path+'?v='+manifest.files.find(row=>row.path===path).sha256.slice(0,16);
            const contains=(source,reference)=>assert.ok(readFileSync(join(out,'site',source),'utf8')
              .includes(reference),source+' must request '+reference);
            const bootstrap=query('scripts/factory-bootstrap.js');
            const mount=query('scripts/factory-mounted-routes.js');
            const view=query('scripts/factory-views/showcase.js');
            const controller=query('business-intelligence/showcase-controller.js');
            contains('business-intelligence/index.html','src="../'+bootstrap+'"');
            contains('business-intelligence/index.html','href="'+controller.split('/').at(-1)+'"');
            contains('scripts/factory-bootstrap.js',"'./"+mount.slice('scripts/'.length)+"'");
            contains('scripts/factory-bootstrap.js',"'./"+view.slice('scripts/'.length)+"'");
            contains('scripts/factory-mounted-routes.js',"'../"+controller+"'");
            versionedBi.push(mount,view,controller);
          }
          const cardCss=[];
          if(cards){
            const cssPath='enterprise/production-pilot/pilot.css';
            const key=manifest.files.find(row=>row.path===cssPath).sha256.slice(0,16);
            cardCss.push(cssPath+'?v='+key);
            const receipt=JSON.parse(run(process.execPath,[join(here,'verify-pilot-stylesheet.mjs'),file,base]));
            assert.equal(receipt.path,cardCss[0]);
            assert.match(receipt.contentType,/^text\/css/);
          }
          const navigationCss=(navigation||aster)?Object.values(focus.navigationStyles):[];
          if(navigation||aster){
            for(const html of Object.keys(focus.navigationStyles)){
              const proof=good.results.find(x=>x.path===html);
              assert.equal(proof.stylesheetReferenceVerified,true,html);
            }
          }
          await wrongModuleMime(base,manifest,[...versions,homeCss,...cardCss,...(aster?[visual?visualPins.overviewCss:asterOverviewRelease.overviewCss,asterOverviewRelease.player]:[]),...(editorial?[editorialRelease.editorialCss,editorialRelease.editorialScript]:[]),...(film?(cinematic?cinematicRelease:filmRelease).filmRefs.map(([,ref])=>ref):[]),...(cinematic?focus.newRefs.map(([ref])=>ref):[]),...navigationCss,...versionedBi]);
          if(film)assert.equal(good.filmMediaChecks,cinematic?10:4);
          if(cinematic){assert.equal(good.results.find(row=>row.path==='walkthrough/').status,200);assert.equal(good.results.find(row=>row.path==='assets/route-editorial.css').status,200);}
          if(aster||navigation){
            const overview=await probeAsterOverview(base,manifest);
            assert.equal(overview.active,aster);
            if(!aster) assert.equal(overview.player404,2);
          }
          if(cards){
            const proof=await probeLivingPlant(base,manifest);
            assert.equal(proof.active,living);
            assert.equal(proof.homeStylesheet.path,homeCss);
            assert.equal(proof.homeStylesheet.sha256,manifest.files.find(x=>x.path===homeCss.split('?')[0]).sha256);
            if(living){
              assert.equal(proof.routesVerified.length,4);
              assert.ok(proof.routesVerified.every(row=>row.sha256===manifest.files.find(x=>x.path==='enterprise/living-plant/index.html').sha256));
              assert.equal(proof.assets.length,7);
                const clip=await probeLivingPreview(base,manifest);
                assert.equal(clip.active,preview);
                assert.equal(clip.proof.length,4);
                  assert.deepEqual(clip.factoryModules.map(x=>x.url),focus?[focus.factoryBootstrap,focus.factoryOverview]:[]);
                  if(focus)assert.ok(clip.proof.some(x=>x.path===focus.previewStylesheet));
                assert.ok(clip.proof.every(row=>row.status===(preview?200:404)));
              await wrongModuleMime(base,manifest,(visual?[visualPins.entryStylesheet,visualPins.entryScript]:[livingPlant.entryStylesheet,livingPlant.entryScript]).sort());
            }else assert.equal(proof.routeAndAsset404,17);
          }
        }
        if(profile==='pr134-cutover'){
          writeFileSync(join(out,'site','styles.css'),'unapproved bytes\n');
          const bad=await probe(base,manifest);
          assert.deepEqual(bad.results.filter(e=>!e.ok).map(e=>e.path),['styles.css']);
        }
      }finally{server.kill();}
      if(pilot||disruption||delivery||customer||profile==='pr134-cutover'){
        writeFileSync(join(out,'extra'),'not allowed');
        run('tar',['-rf',tar,'-C',out,'extra']);
        const bad=command(python,[join(here,'manual-verify-tar.py'),file,download]);
        assert.notEqual(bad.status,0);
        assert.match(bad.stderr,/Unexpected, duplicate, or nonregular payload entry: extra/);
      }
    }
    for(const [want,other] of [[connectedBIProfile,connectedBIRecoveryProfile],[connectedBIRecoveryProfile,connectedBIProfile],[visualProfile,visualRecoveryProfile],[visualRecoveryProfile,visualProfile],[experienceProfile,experienceRecoveryProfile],[experienceRecoveryProfile,experienceProfile],[firstVisitProfile,customerProfile],[customerProfile,firstVisitProfile],
      [biFirstVisitProfile,firstVisitProfile],[firstVisitProfile,biFirstVisitProfile],
      [entryPlacementProfile,biFirstVisitProfile],[biFirstVisitProfile,entryPlacementProfile],
      [journeyCardsProfile,entryPlacementProfile],[entryPlacementProfile,journeyCardsProfile],[livingPlantProfile,journeyCardsProfile],[journeyCardsProfile,livingPlantProfile],[livingPreviewProfile,livingPlantProfile],[livingPlantProfile,livingPreviewProfile],[livingPreviewCtaProfile,livingPreviewProfile],[livingPreviewProfile,livingPreviewCtaProfile],[homeFocusProfile,livingPreviewProfile],[livingPreviewProfile,homeFocusProfile],[mobilePreviewProfile,homeFocusProfile],[homeFocusProfile,mobilePreviewProfile],[navigationProfile,mobilePreviewProfile],[mobilePreviewProfile,navigationProfile],[asterOverviewProfile,navigationProfile],[navigationProfile,asterOverviewProfile]]){
      const p=profiles[want], manifest=JSON.parse(readFileSync(join(scratch,other,'manifest.json'),'utf8'));
      const own=JSON.parse(readFileSync(join(scratch,want,'manifest.json'),'utf8'));
      assert.throws(()=>verifyManifest(want,p.revision,p.payloadSha256,manifest),/Manifest mismatch: revision/);
      const mismatch=want===visualProfile||want===visualRecoveryProfile?/Manifest path set differs/:own.files.length===manifest.files.length?/Manifest total byte count|do not hash/:/Manifest file row count differs/;
      assert.throws(()=>verifyManifest(want,p.revision,p.payloadSha256,{...own,files:manifest.files}),mismatch);
    }
    for(const [manifestProfile,archiveProfile] of [[connectedBIProfile,connectedBIRecoveryProfile],[connectedBIRecoveryProfile,connectedBIProfile],[visualProfile,visualRecoveryProfile],[visualRecoveryProfile,visualProfile],[experienceProfile,experienceRecoveryProfile],[experienceRecoveryProfile,experienceProfile],[pilotProfile,'strategy-clarity-release'],['strategy-clarity-release',pilotProfile],
      [disruptionProfile,pilotProfile],[pilotProfile,disruptionProfile],
      [deliveryProfile,disruptionProfile],[disruptionProfile,deliveryProfile],[customerProfile,deliveryProfile],[deliveryProfile,customerProfile],
      [firstVisitProfile,customerProfile],[customerProfile,firstVisitProfile],
      [biFirstVisitProfile,firstVisitProfile],[firstVisitProfile,biFirstVisitProfile],
      [entryPlacementProfile,biFirstVisitProfile],[biFirstVisitProfile,entryPlacementProfile],
      [journeyCardsProfile,entryPlacementProfile],[entryPlacementProfile,journeyCardsProfile],[livingPlantProfile,journeyCardsProfile],[journeyCardsProfile,livingPlantProfile],[livingPreviewProfile,livingPlantProfile],[livingPlantProfile,livingPreviewProfile],[livingPreviewCtaProfile,livingPreviewProfile],[livingPreviewProfile,livingPreviewCtaProfile],[homeFocusProfile,livingPreviewProfile],[livingPreviewProfile,homeFocusProfile],[mobilePreviewProfile,homeFocusProfile],[homeFocusProfile,mobilePreviewProfile],[navigationProfile,mobilePreviewProfile],[mobilePreviewProfile,navigationProfile],[asterOverviewProfile,navigationProfile],[navigationProfile,asterOverviewProfile]]){
      const clean=join(scratch,'cross-'+manifestProfile+'-'+archiveProfile);
      mkdirSync(clean);
      run('tar',['--dereference','--hard-dereference','--directory',join(scratch,archiveProfile,'site'),'-cf',join(clean,'artifact.tar'),'.']);
      const cross=command(python,[join(here,'manual-verify-tar.py'),join(scratch,manifestProfile,'manifest.json'),clean]);
      assert.notEqual(cross.status,0);
    }
  }finally{rmSync(scratch,{recursive:true,force:true});}
});
