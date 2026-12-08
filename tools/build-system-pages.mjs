// Dependency-free page assembly. Run after changing page metadata or static portal content.
import {fileURLToPath} from 'node:url';
import {demoTheme} from './design-system/brand.mjs';
import {renderPlantHub} from './plant-hub-markup.mjs';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const check=process.argv.includes('--check');
const stale=[];
const brand=demoTheme(fileURLToPath(root));
const normalize=text=>text.replace(/\r\n/g,'\n');
const pages=[
 ['plant-operations-hub','Plant Operations Hub','Independent decision directory','Choose the next operating decision across separately scoped fictional workflow examples.'],
 ['facility-leaks','Facility Leak Management','Independent condition-response guide','Review a seeded annex observation, accept ownership, record a fictional response and verify its outcome.'],
 ['toolbox-talks','Toolbox Talks','SharePoint + Forms + Power BI','Open bilingual material, complete a five-question quiz and acknowledgment, and review the completion snapshot.'],
 ['electrical-analytics','Electrical Usage Analytics','Power BI-style report','Explore energy, interval demand, matched evidence, weather context, and billing boundaries.','Choose a date range, compare demand, and inspect the evidence behind the figures.'],
 ['forklift-fleet','Forklift Fleet & Battery Decision Support','Power BI-style report','Review a fictional 24-truck campus fleet through shipping, energy, readiness, and charging-pilot views.'],
 ['service-intake','Service Issue Report','Independent intake guide','Confirm a fictional receiving or qualification observation, route it to an accountable role and record a request.'],
 ['ehs-control','EHS Compliance Control','SharePoint + Lists + Power BI','Move from scheduled requirement through execution evidence to a dated management snapshot.']
];
const entryFragments={'facility-leaks':'admin','toolbox-talks':'admin','ehs-control':'report'};
for(const [slug,title,platform,description,lead=description] of pages){
 const fragment=entryFragments[slug];
 const isHub=slug==='plant-operations-hub';
 const annexKind=slug==='facility-leaks'?'condition':slug==='service-intake'?'intake':null;
 const recreationVersion=fragment==='admin'?'20261203.1':'20261103.2';
 const systemVersion='20261203.5';
 const url=`https://hfabro.github.io/operations-automation-portfolio/demos/${slug}/`;
 const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; base-uri 'self'; object-src 'none'; frame-src 'none'; form-action 'none'; img-src 'self' data:; font-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'${brand.policy}; connect-src 'none'; media-src 'none'; worker-src 'none'">
<meta name="referrer" content="no-referrer"><meta name="color-scheme" content="light">${brand.markup}<meta name="description" content="${description}"><title>${title} | David H. Fabro</title>
<meta property="og:title" content="${title} | David H. Fabro"><meta property="og:description" content="${description}"><meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:image" content="https://hfabro.github.io/operations-automation-portfolio/assets/og.png"><link rel="canonical" href="${url}"><link rel="icon" href="../../assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../../assets/operations-systems.css?v=20261103.1"><link rel="stylesheet" href="../../assets/demo-series.css?v=20261112.3">
${annexKind?`<link rel="stylesheet" href="../../assets/annex-guide.css?v=20261207.annexr2"><script type="module" src="../../scripts/annex-entry.js?v=20261207.annexr3"></script>`:isHub?'':`<script src="../../scripts/operations-data.js?v=20261103.1" defer></script><script src="../../scripts/workflow-contracts.js?v=20260926.2" defer></script><script src="../../scripts/workflow-recreations.js?v=${recreationVersion}" defer></script><script src="../../scripts/operations-systems.js?v=${systemVersion}" defer></script>`}<script src="../../scripts/demo-series.js?v=20261207.annexr2" defer></script>  <link rel="stylesheet" href="../../assets/microsoft-surfaces.css?v=20261203.4">
<link rel="stylesheet" href="../../assets/demo-polish.css?v=20261103.4">
<link rel="stylesheet" href="../../assets/demo-workspace.css?v=20261203.4">
</head>
<body class="demo-workspace-page" data-brand-shell data-series-position="footer" data-system="${slug}"><a class="skip-link" href="#main">Skip to system</a><header class="ops-header"><a href="../../">DF <strong>David H. Fabro</strong></a><nav aria-label="Portfolio">${slug!=='electrical-analytics'?'<a href="../../work/">Work</a>':''}${slug==='electrical-analytics'?'<a href="../../work/facilities-decision-support/">Energy case study</a>':''}<a href="../">All systems</a><a href="../plant-operations-hub/">Plant hub</a></nav></header>
<main id="main"><section class="ops-intro"><span class="ops-eyebrow">${isHub?'Independent navigation design':annexKind?'Independent guided teaching example':'Implemented workflow · synthetic recreation'}</span><h1>${title}</h1><p>${lead}</p><p class="ops-caption">${platform} · ${isHub?'Read-only directory. No shared plant data or production connections.':annexKind?'Fictional browser session. No production connections. Reload resets both cases; restart affects only the selected case.':'Browser simulation, not an embedded Microsoft application. No production connections. Changes reset on reload.'}</p>${isHub?'<details class="ops-disclosure"><summary>Directory scope and privacy</summary><p>This independently authored directory and planning example do not recreate a particular employer portal. Linked applications retain their individual provenance and separate fictional records. No production connections, shared journal, uploads, or employer information.</p></details>':annexKind?'<details class="ops-disclosure"><summary>Independent example scope and privacy</summary><p>Source: annex-workflows-r1. Independently authored fictional receiving and qualification annex, not a mapped site or recreation of a particular employer application. No real person, actual incident, shared journal, uploads or production connections. Role choices demonstrate separation of duties, not authentication or equipment clearance.</p></details>':`<details class="ops-disclosure"><summary>Recreation boundary and privacy</summary><p>This demonstration recreates the workflow structure, screen hierarchy, controls, and operating logic of an implemented Microsoft 365 solution. Employer branding, records, URLs, identifiers, drawings, and production data have been replaced with synthetic equivalents.</p><p>Only use fictional information. Nothing is transmitted or uploaded. The interface stays light, like its source platform, independently of the portfolio theme.</p></details>`}${isHub?`<div class="demo-support"><details><summary>How to try this demo</summary><p>Choose the next operating decision. The destination opens its own fictional workflow; links and the calendar do not write records.</p><p>This directory is read-only and needs no restart.</p></details></div>`:annexKind?`<div class="demo-support"><details><summary>How to try this demo</summary><p>${annexKind==='intake'?'Choose a seeded case, confirm the observation, choose its owner, then review and confirm.':'Choose a seeded observation and open its review. Record ownership, response and an independent check.'} Restart this case clears only its own fictional history after confirmation.</p></details></div>`:""}</section>
<section class="ops-app" id="system"${slug==='facility-leaks'?' tabindex="0"':''} aria-label="${title}"${fragment?` data-entry-fragment="${fragment}"`:""}>${isHub?renderPlantHub():annexKind?`<div data-annex-root data-kind="${annexKind}">${annexKind==='condition'?'<div class="annex-content"><nav class="annex-views" aria-label="Condition views"><button type="button" data-annex-view="observe" data-tab="0" hidden disabled>Observation</button><button id="admin" type="button" data-annex-view="review" data-tab="1" disabled>JavaScript is needed to operate this simulation. No record has been created. If the guide does not load, reload this page to retry.</button></nav><div data-annex-stage-body><p><a href="../plant-operations-hub/">Return to the decision directory</a></p></div></div>':'<p>JavaScript is needed to operate this simulation. No record has been created. If the guide does not load, reload this page to retry.</p><p><a href="../plant-operations-hub/">Return to the decision directory</a></p>'}</div>`:`<noscript><p${fragment?` id="${fragment}"`:""}>JavaScript is needed to operate this simulation. ${description} All records and diagrams are fictional.</p><a href="../../work/">Read the static case studies</a></noscript>`}</section>
<p id="ops-live" class="ops-message" role="status" aria-live="polite"></p>${slug==='forklift-fleet'?`<aside class="system-relationship" aria-label="System context"><p>Related implemented analytics case study.</p><nav class="system-context" aria-label="Related systems"><a href="../../work/telemetry-energy/">Read related case study</a><a href="../">View all systems</a></nav></aside>`:slug==='ehs-control'?`<aside class="system-relationship" aria-label="System context"><p>Primary implemented recreation of the compliance operating model.</p><nav class="system-context" aria-label="Related systems"><a href="../../work/compliance-automation/">Read Compliance Automation case study</a><a href="../">View all systems</a></nav></aside>`:''}${slug==='forklift-fleet'||slug==='ehs-control'?'\n':''}</main><footer class="ops-footer"><a href="../">Back to systems</a><p>${isHub||annexKind?'Independent fictional examples. No equipment commands, uploads, or external services.':'Synthetic manufacturing campus. No equipment commands, uploads, or external services.'}</p></footer><script src="../../scripts/demo-workspace.js?v=20261203.5" defer></script>
</body></html>`;
 const target=new URL(`demos/${slug}/index.html`,root);
 const expected=html+'\n';
 if(check){
   if(!existsSync(target)||normalize(readFileSync(target,'utf8'))!==normalize(expected))stale.push(slug);
 }else{
   mkdirSync(new URL(`demos/${slug}/`,root),{recursive:true});writeFileSync(target,expected);
 }
}
if(check){
 if(stale.length){console.error('Generated system pages are out of date: '+stale.join(', '));process.exitCode=1;}
 else console.log(`PASS: ${pages.length} generated system pages match their source template.`);
}else console.log(`Assembled ${pages.length} static system pages.`);
