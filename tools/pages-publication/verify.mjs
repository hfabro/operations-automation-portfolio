// Reproducible HTTP inventory; tests the emitted site, not the source checkout.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFile, readdir, lstat } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const [out, mode, ...extra]=process.argv.slice(2);
const biVisualStaging = mode === '--bi-visual-staging';
const experienceVisualStaging = biVisualStaging || mode === '--experience-visual-staging';
const experienceStaging = experienceVisualStaging || mode === '--experience-staging';
const routeEditorialStaging = experienceStaging || mode === '--route-editorial-staging';
const walkthroughStaging = routeEditorialStaging || mode === '--cinematic-walkthrough-staging';
const filmStaging = walkthroughStaging || mode === '--portfolio-film-staging';
const editorialStaging = filmStaging || mode === '--portfolio-editorial-staging';
const asterOverviewStaging = editorialStaging || mode === '--aster-overview-preview-staging';
const previewStaging = asterOverviewStaging || mode === '--living-plant-preview-staging';
const livingStaging = previewStaging || mode === '--living-plant-staging';
const customerStaging = mode === '--pilot-customer-delivery-staging' || livingStaging;
const deliveryStaging = mode === '--pilot-delivery-risk-staging' || customerStaging;
const disruptionStaging = mode === '--pilot-disruption-staging' || deliveryStaging;
const pilotStaging = mode === '--pilot-staging' || disruptionStaging;
assert.ok(out && (mode === undefined || pilotStaging) && !extra.length,
 'usage: node tools/pages-publication/verify.mjs OUTPUT_DIR [--pilot-staging|--pilot-disruption-staging|--pilot-delivery-risk-staging|--pilot-customer-delivery-staging|--living-plant-staging|--living-plant-preview-staging|--aster-overview-preview-staging|--portfolio-editorial-staging|--portfolio-film-staging|--cinematic-walkthrough-staging|--route-editorial-staging|--experience-staging|--experience-visual-staging|--bi-visual-staging]');
const overlay = pilotStaging ? JSON.parse(await readFile(new URL('production-pilot-staging.json', import.meta.url),'utf8')) : null;
const extraOverlay = disruptionStaging ? JSON.parse(await readFile(
 new URL('production-pilot-disruption-staging.json', import.meta.url),'utf8')) : null;
const deliveryOverlay = deliveryStaging ? JSON.parse(await readFile(
 new URL('production-pilot-delivery-risk-staging.json', import.meta.url),'utf8')) : null;
const customerOverlay = customerStaging ? JSON.parse(await readFile(
 new URL('production-pilot-customer-delivery-staging.json', import.meta.url),'utf8')) : null;
const livingPaths=livingStaging ? JSON.parse(await readFile(new URL(experienceVisualStaging ? 'living-plant-visual-staging.json' : 'living-plant-staging.json', import.meta.url),'utf8')).files : [];
const previewPaths=previewStaging ? JSON.parse(await readFile(new URL('living-plant-preview-staging.json',import.meta.url),'utf8')).files : [];
const asterOverviewPaths=asterOverviewStaging ? JSON.parse(await readFile(new URL('aster-overview-preview-staging.json',import.meta.url),'utf8')).files : [];
const editorialPaths=editorialStaging ? JSON.parse(await readFile(new URL('portfolio-editorial-staging.json',import.meta.url),'utf8')).files : [];
const filmPaths=filmStaging ? JSON.parse(await readFile(new URL('portfolio-film-staging.json',import.meta.url),'utf8')).files : [];
const routeEditorialPaths=routeEditorialStaging ? JSON.parse(await readFile(new URL('route-editorial-staging.json',import.meta.url),'utf8')).files : [];
const walkthroughPaths=walkthroughStaging ? JSON.parse(await readFile(new URL('cinematic-walkthrough-staging.json',import.meta.url),'utf8')).files : [];
if(editorialStaging)assert.deepEqual(editorialPaths,['assets/portfolio-editorial.css','scripts/home-editorial.js']);
if(asterOverviewStaging)assert.deepEqual(asterOverviewPaths,['enterprise/gameplay-preview.js']);
const experiencePaths=experienceStaging ? JSON.parse(await readFile(new URL('experience-staging.json',import.meta.url),'utf8')).files : [];
const biVisualPaths=biVisualStaging ? JSON.parse(await readFile(new URL('bi-visual-staging.json',import.meta.url),'utf8')).files : [];
if(biVisualStaging)assert.deepEqual(biVisualPaths,['assets/showcase/bi-process-pump.webp']);
const modulePaths = [...(overlay?.files ?? []), ...(extraOverlay?.files ?? []), ...(deliveryOverlay?.files ?? []), ...(customerOverlay?.files ?? [])].filter(p=>p.endsWith('.mjs')).concat([...livingPaths,...previewPaths,...asterOverviewPaths,...editorialPaths,...filmPaths,...walkthroughPaths,...experiencePaths].filter(p=>p.endsWith('.js')||p.endsWith('.mjs')));
const manifest=JSON.parse(await readFile(resolve(out,'manifest.json'),'utf8'));
const root=resolve(out,'site');
const sha=data=>createHash('sha256').update(data).digest('hex');
async function walk(dir) {
 const rows=await Promise.all((await readdir(dir)).map(async n=>{
   const p=resolve(dir,n), s=await lstat(p);
   assert.ok(s.isFile()||s.isDirectory(),'unexpected nonregular output: '+p);
   return s.isDirectory()?walk(p):[relative(root,p).split(sep).join('/')];
 }));
 return rows.flat();
}
assert.deepEqual((await walk(root)).sort(),manifest.files.map(f=>f.path));
assert.equal(sha(JSON.stringify(manifest.files)),manifest.payloadSha256);
const html=manifest.files.filter(f=>f.path.endsWith('.html'));
assert.equal(html.length,experienceStaging ? 67 : walkthroughStaging ? 64 : livingStaging ? 63 : customerStaging ? 62 : deliveryStaging ? 61 : disruptionStaging ? 60 : pilotStaging ? 59 : 58);
assert.equal(manifest.files.length,biVisualStaging ? 454 : experienceStaging ? 453 : routeEditorialStaging ? 416 : walkthroughStaging ? 415 : filmStaging ? 406 : editorialStaging ? 400 : asterOverviewStaging ? 398 : previewStaging ? 397 : livingStaging ? 393 : customerStaging ? 381 : deliveryStaging ? 378 : disruptionStaging ? 375 : pilotStaging ? 371 : 367);
assert.equal(manifest.fileCount,manifest.files.length);
assert.equal(manifest.htmlPages,html.length);
assert.equal(manifest.omittedToolHtml.length,pilotStaging ? 20 : 19);
if (pilotStaging) {
 const accepted = JSON.parse(await readFile(new URL('evidence/pr134-manifest.json', import.meta.url),'utf8'));
 assert.deepEqual(manifest.files.map(f=>f.path),[...accepted.files.map(f=>f.path),...overlay.files,...(extraOverlay?.files ?? []), ...(deliveryOverlay?.files ?? []), ...(customerOverlay?.files ?? []),...livingPaths,...previewPaths,...asterOverviewPaths,...editorialPaths,...filmPaths,...walkthroughPaths,...routeEditorialPaths,...experiencePaths,...biVisualPaths].sort());
 assert.deepEqual(manifest.omittedToolHtml,[...accepted.omittedToolHtml,overlay.omitToolHtml].sort());
}
const server=spawn(process.execPath,[fileURLToPath(new URL('serve.mjs',import.meta.url)),out],{stdio:['ignore','pipe','inherit']});
try {
 const [line]=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('preview failed: '+code);})]);
 const base=line.toString().trim();
 const planned=[
  ...manifest.files.map(e=>({path:e.path,status:200,sha256:e.sha256})),
  ...html.filter(f=>f.path==='index.html'||f.path.endsWith('/index.html')).map(e=>({path:e.path.replace(/index\.html$/,''),status:200,sha256:e.sha256})),
  ...manifest.omittedToolHtml.map(path=>({path,status:404})),
  ...(walkthroughStaging?['walkthrough/art/supervisor.webp','tools/immersive-experience/cinematic-walkthrough/INDUSTRIAL-CREDIBILITY.md','tools/pages-publication/cinematic-walkthrough-staging.json'].map(path=>({path,status:404})):['walkthrough/','walkthrough/art/arrival.webp'].map(path=>({path,status:404}))),
  ...(pilotStaging ? [
   ...['README.md','browser.test.cjs','model.test.mjs','serve.cjs','model.mjs','pilot.css','pilot.mjs'].map(name=>'tools/aster-enterprise/production-pilot/'+name),
   'enterprise/production-pilot/browser.test.cjs','enterprise/production-pilot/README.md',
   'tools/pages-publication/production-pilot-staging.json','tools/pages-publication/evidence/production-pilot-staging-delta.json',
  ].map(path=>({path,status:404})) : ['enterprise/production-pilot/'].map(path=>({path,status:404}))),
  ...(disruptionStaging ? [
   ...['README.md','browser.test.mjs','model.test.mjs','model.mjs','serve.mjs','view.mjs','preview.css','preview.html.in']
     .map(name=>'tools/aster-enterprise/production-pilot/disruption/'+name),
   'tools/pages-publication/production-pilot-disruption-staging.json',
   ...['README.md','browser.test.mjs','verify-delta.mjs'].map(name=>'tools/pages-publication/disruption-staging/'+name),
   'enterprise/production-pilot/disruption/README.md','enterprise/production-pilot/disruption/serve.mjs',
  ].map(path=>({path,status:404})) : []),
  ...(deliveryStaging ? [
  ...['README.md','serve.mjs','browser.test.mjs','model.test.mjs','model.mjs','view.mjs','preview.html.in']
    .map(name=>({path:'tools/aster-enterprise/production-pilot/delivery-risk/'+name,status:404})),
  ...['README.md','serve.mjs','unknown.mjs'].map(name=>({path:'enterprise/production-pilot/delivery-risk/'+name,status:404})),
  {path:'tools/pages-publication/production-pilot-delivery-risk-staging.json',status:404},
  ] : []),
  ...(customerStaging ? [
    ...['README.md','serve.mjs','browser.test.mjs','model.test.mjs','preview.html.in','view.mjs','model.mjs']
      .map(name=>({path:'tools/aster-enterprise/production-pilot/customer-delivery/'+name,status:404})),
    {path:'tools/pages-publication/production-pilot-customer-delivery-staging.json',status:404},
    {path:'enterprise/production-pilot/customer-delivery/unknown.mjs',status:404},
  ] : []),
  ...(livingStaging ? ['tools/pages-publication/living-plant-staging.json','enterprise/living-plant/src/main.tsx','enterprise/living-plant/package.json','enterprise/living-plant/package-lock.json'].map(path=>({path,status:404})) : []),
  ...(experienceStaging ? [{path:'tools/pages-publication/experience-staging.json',status:404}] : []),
  ...(experienceVisualStaging ? [{path:'tools/pages-publication/living-plant-visual-staging.json',status:404}] : []),
  ...['tools/pages-publication/build.mjs','tools/bi-prototype/preview/aster-hall-workspace.js','.github/workflows/validate.yml','README.md','resume/david-h-fabro-resume.pdf','manifest.json','a-missing-page'].map(path=>({path,status:404})),
 ];
 let index=0;
 const results=new Array(planned.length);
 await Promise.all(Array.from({length:8},async()=>{
  while(index<planned.length) {
   const i=index++, test=planned[i], r=await fetch(base+test.path);
   assert.equal(r.status,test.status,test.path);
   if (modulePaths.includes(test.path)) {
    assert.match(r.headers.get('content-type') ?? '', /^(?:text|application)\/javascript\b/);
   }
   if([...livingPaths,...previewPaths,...editorialPaths,...filmPaths,...walkthroughPaths,...routeEditorialPaths,...experiencePaths].includes(test.path)&&test.path.endsWith('.css'))assert.match(r.headers.get('content-type') ?? '',/^text\/css\b/);
   if([...previewPaths,...filmPaths].includes(test.path)&&test.path.endsWith('.mp4'))assert.match(r.headers.get('content-type') ?? '',/^video\/mp4\b/);
   if([...previewPaths,...filmPaths,...walkthroughPaths,...experiencePaths].includes(test.path)&&test.path.endsWith('.webp'))assert.match(r.headers.get('content-type') ?? '',/^image\/webp\b/);
   const data=Buffer.from(await r.arrayBuffer());
   if(test.sha256)assert.equal(sha(data),test.sha256,test.path);
   results[i]={path:'/'+test.path,status:r.status};
  }
 }));
 console.log(JSON.stringify({revision:manifest.revision,payloadSha256:manifest.payloadSha256,files:manifest.fileCount,
  visitorHtml:html.length,toolPages404:manifest.omittedToolHtml.length,results},null,2));
} finally {server.kill();}
