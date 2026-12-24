import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,copyFileSync,cpSync,readFileSync,writeFileSync,rmSync,existsSync,unlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import factoryBootstrapPath from './factory-bootstrap-path.cjs';
import {buildPlan,writePlan,checkPlan,BI_PAGES,BI_STORY} from './build-bi-pages.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)),expected=buildPlan(root);
assert.deepEqual(checkPlan(root,expected),[],'Checked-in BI artifacts must match canonical source.');
assert.equal(BI_PAGES.length,17);assert.equal(BI_STORY.length,4);
const digest=createHash('sha256').update(readFileSync(join(root,'scripts/factory-bootstrap.js'))).digest('hex');
assert.equal(digest,'9eca632b2a9fc6eb98ae25a1560eb61f6e2407af6b94e337115188e12d46f1c9');
assert.equal(factoryBootstrapPath,'scripts/factory-bootstrap.js?v='+digest.slice(0,16));
const managementView=readFileSync(join(root,'scripts/factory-views/management.js'),'utf8'),managementDigest=createHash('sha256').update(managementView).digest('hex');
assert.equal(managementDigest,'9de959be5d7292ee8bcccb01ed0f876aaab9ab71b25fedccdb3befaa8488f57d');
const bootSource=readFileSync(join(root,'scripts/factory-bootstrap.js'),'utf8'),viewRefs=[...bootSource.matchAll(/import\('\.\/factory-views\/management\.js([^']*)'\)/g)].map(m=>m[1]);
const assetVersion=path=>createHash('sha256').update(readFileSync(join(root,path))).digest('hex').slice(0,16);
const hallView=assetVersion('scripts/factory-views/hall.js'),mounts=assetVersion('scripts/factory-mounted-routes.js');
const viewImports=[...bootSource.matchAll(/import\('\.\/factory-views\/([a-z]+)\.js\?v=([a-f0-9]{16})'\)/g)];
assert.equal(viewImports.length,15);for(const [,name,version] of viewImports)assert.equal(version,assetVersion('scripts/factory-views/'+name+'.js'));
const workspaceVersion=assetVersion('business-intelligence/workspace.css');for(const page of BI_PAGES){const html=expected.get('business-intelligence/'+page.output);if(html.includes('workspace.css'))assert.ok(html.includes('href="workspace.css?v='+workspaceVersion+'"'));}
const overviewRefs=[...bootSource.matchAll(/import\('\.\/factory-views\/overview\.js([^']*)'\)/g)].map(m=>m[1]);
assert.deepEqual(overviewRefs,['?v='+assetVersion('scripts/factory-views/overview.js')]);
const hallController=assetVersion('tools/bi-prototype/preview/aster-hall-controller.js');
assert.ok(bootSource.includes("import('./factory-views/hall.js?v="+hallView+"')"));
assert.ok(bootSource.includes("from './factory-mounted-routes.js?v="+mounts+"'"));
assert.ok(readFileSync(join(root,'scripts/factory-mounted-routes.js'),'utf8').includes("import('../business-intelligence/aster-hall-controller.js?v="+hallController+"')"));
const showcaseView=assetVersion('scripts/factory-views/showcase.js');
const showcaseController=assetVersion('business-intelligence/showcase-controller.js');
assert.ok(bootSource.includes("import('./factory-views/showcase.js?v="+showcaseView+"')"));
assert.ok(readFileSync(join(root,'scripts/factory-mounted-routes.js'),'utf8').includes("import('../business-intelligence/showcase-controller.js?v="+showcaseController+"')"));
assert.ok(expected.get('business-intelligence/index.html').includes('href="showcase-controller.js?v='+showcaseController+'"'));
const verifyManagementRef=refs=>assert.deepEqual(refs,['?v='+managementDigest.slice(0,16)]);
verifyManagementRef(viewRefs);assert.throws(()=>verifyManagementRef(['']));assert.throws(()=>verifyManagementRef(['?v=wrong']));assert.throws(()=>verifyManagementRef([...viewRefs,...viewRefs]));
assert.match(managementView,/id=\\"management-review-guide\\"[>]/);
assert.doesNotMatch(managementView,/id=\\"management-review-guide\\" tabindex=/);
const mounted=BI_PAGES.map(p=>expected.get('business-intelligence/'+p.output)).filter(html=>html.includes('factory-bootstrap.js'));
assert.equal(mounted.length,11);
for(const html of mounted)assert.deepEqual([...html.matchAll(/<script type="module" src="([^"]*factory-bootstrap\.js[^"]*)"><\/script>/g)].map(m=>m[1]),['../'+factoryBootstrapPath]);
const compatibility=[...expected].filter(([path,body])=>path.endsWith('.js')&&body.includes('Generated compatibility entry; factory bootstrap owns the temporary session.'));
assert.equal(compatibility.length,11);
for(const [path,body] of compatibility)assert.equal(body,"// Generated compatibility entry; factory bootstrap owns the temporary session.\nimport '../"+factoryBootstrapPath+"';\n",path);

const parent=resolve(tmpdir()),temporary=mkdtempSync(join(parent,'portfolio-bi-build-'));
try{
 mkdirSync(join(temporary,'tools/bi-prototype'),{recursive:true});
 cpSync(join(root,'tools/bi-prototype/preview'),join(temporary,'tools/bi-prototype/preview'),{recursive:true});
 copyFileSync(join(root,'tools/bi-prototype/THIRD-PARTY-DATA.md'),join(temporary,'tools/bi-prototype/THIRD-PARTY-DATA.md'));
 copyFileSync(join(root,'tools/bi-shell.css'),join(temporary,'tools/bi-shell.css'));
 copyFileSync(join(root,'styles.css'),join(temporary,'styles.css'));
 mkdirSync(join(temporary,'assets'),{recursive:true});
 copyFileSync(join(root,'assets/route-editorial.css'),join(temporary,'assets/route-editorial.css'));
 const contextArtwork=['assets/showcase/bi-process-pump.webp','walkthrough/art/office.webp','demos/smart-factory-roadmap/art/transformation-review.webp','walkthrough/art/receiving.webp','demos/contractor-intake/art/service-desk.webp','work/repair-or-replace/art/capital-review-desktop.webp','walkthrough/art/production.webp','demos/compliance-workflow/art/assurance-bench.webp'];
 for(const asset of contextArtwork){mkdirSync(dirname(join(temporary,asset)),{recursive:true});copyFileSync(join(root,asset),join(temporary,asset));const version=createHash('sha256').update(readFileSync(join(root,asset))).digest('hex').slice(0,16);assert.ok([...expected.values()].some(body=>body.includes('src="../'+asset+'?v='+version+'"')),asset+' must be content-versioned');}
 const plan=buildPlan(temporary);assert.deepEqual([...plan],[...expected]);writePlan(temporary,plan);assert.deepEqual(checkPlan(temporary,plan),[]);
 for(const page of BI_PAGES){const html=readFileSync(join(temporary,'business-intelligence',page.output),'utf8');assert.match(html,/name="robots" content="index, follow"/);assert.match(html,/rel="canonical"/);assert.match(html,/primary-nav/);assert.match(html,/connect-src 'none'/);assert.doesNotMatch(html,/(?:href|src)="[^\"]*tools\//);if(page.output!=='index.html')assert.match(html,/<noscript>/);if(page.output==='aster-hall-service.html'){assert.match(html,/JavaScript is required to run the guided CA-01 decisions/);assert.match(html,/open “Case sources, completed decisions and full reconciliation” below/);assert.match(html,/No journal action runs without your confirmation/);assert.match(html,/<details id="hall-case-record"/);}}
 const staticThemePages=new Set(["policy-review.html","business-trends.html","guided-entry.html","invoice-intake.html","erp-controls.html","historical-analysis.html"]);
 for(const page of BI_PAGES){const html=plan.get("business-intelligence/"+page.output);const tag="<script src=\"../scripts/theme.js?v=20261203.4\"></script>";assert.equal(html.split(tag).length,2);if(staticThemePages.has(page.output)){assert.match(html,/<html lang="en" data-static-bi>/);assert.ok(html.includes(tag+"</head>"));assert.match(html,/bi-shell\.css\?v=20261224\.visual1/);}else{assert.doesNotMatch(html,/data-static-bi/);assert.match(html,/bi-shell\.css\?v=20261224\.visual1/);}}
 const generatedShell=plan.get("business-intelligence/bi-shell.css"),canonicalShell=readFileSync(join(temporary,"tools/bi-shell.css"),"utf8");assert.ok(generatedShell.startsWith(canonicalShell));assert.match(generatedShell,/@media \(prefers-color-scheme: dark\) \{\n:root\[data-static-bi\]:not\(\[data-theme\]\):not\(\[data-brand-theme\]\)/);
 const manifest=JSON.parse(plan.get("tools/bi-public-manifest.json")),shellEntry=manifest.files.find(v=>v.output==="business-intelligence/bi-shell.css");assert.equal(shellEntry.dependencies.length,1);assert.equal(shellEntry.dependencies[0].source,"styles.css");assert.match(shellEntry.dependencies[0].sourceSha256,/^[0-9a-f]{64}$/);
 for(const step of BI_STORY){const html=readFileSync(join(temporary,'business-intelligence',step.route.split('?')[0]),'utf8');assert.match(html,/aria-label="Connected story steps"/);assert.equal((html.match(/aria-current="step"/g)||[]).length,1);assert.match(html,/Step [1-4] of 4/);assert.match(html,/workflows?|workflow/i);assert.match(html,/business-report\.html\?source=current&amp;measure=paid|business-report\.html\?source=current&measure=paid/);}
 const historical=readFileSync(join(temporary,'business-intelligence/historical-analysis.html'),'utf8');assert.match(historical,/creativecommons\.org\/licenses\/by\/4\.0/);assert.match(historical,/Boudewijn van Dongen/);
 const hub=readFileSync(join(temporary,'business-intelligence/index.html'),'utf8');assert.match(hub,/href="historical-analysis\.html"/);assert.doesNotMatch(hub,/href="showcase\.html"/);assert(existsSync(join(temporary,'business-intelligence/invoice-sample.csv')));
 const output=join(temporary,'business-intelligence/journey-rules.js'),original=readFileSync(output,'utf8');writeFileSync(output,original+'\n// accidental output edit\n');assert(checkPlan(temporary,plan).includes('business-intelligence/journey-rules.js'));assert.match(readFileSync(output,'utf8'),/accidental output edit/,'Check mode must not silently overwrite edited output.');writePlan(temporary,plan);assert.equal(readFileSync(output,'utf8'),original);
 const source=join(temporary,'tools/bi-prototype/preview/journey-rules.js');writeFileSync(source,readFileSync(source,'utf8')+'\n// admitted source change\n');const next=buildPlan(temporary);assert(checkPlan(temporary,next).includes('business-intelligence/journey-rules.js'));assert.equal(readFileSync(output,'utf8'),original,'Planning must not mutate generated files.');writePlan(temporary,next);assert.match(readFileSync(output,'utf8'),/admitted source change/);
 const extra=join(temporary,'business-intelligence/unreviewed.js');writeFileSync(extra,'');assert(checkPlan(temporary,next).some(p=>p.includes('Unexpected generated file')));assert(existsSync(extra),'Verification must preserve unexpected files for review.');unlinkSync(extra);
 const pageSource=join(temporary,'tools/bi-prototype/preview/showcase.html'),good=readFileSync(pageSource,'utf8');writeFileSync(pageSource,good.replace('</head>','<script src="../unapproved.js"></script></head>'));assert.throws(()=>buildPlan(temporary),/Unexpected simulation asset/);assert.match(readFileSync(output,'utf8'),/admitted source change/);
 console.log('PASS: deterministic BI projection, route remapping, metadata/license, complete downloads, drift rejection, source propagation and bounded asset admission.');
}finally{
 const target=resolve(temporary);assert.equal(dirname(target),parent);assert(basename(target).startsWith('portfolio-bi-build-'));rmSync(target,{recursive:true,force:true});
}
