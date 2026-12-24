import {themeMeta,brandStyleRefs,brand} from './design-system/brand.mjs';
// Canonical simulations stay in bi-prototype/preview; publish only this explicit static projection.
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs';
import {resolve,dirname,basename,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import factoryBootstrapPath from './factory-bootstrap-path.cjs';

export const BI_PAGES=[
 {source:'aster-hall-service.html',output:'aster-hall-service.html',label:'Aster Works CA-01 service',title:'Aster Works · CA-01 service journey'},
 {source:'showcase.html',output:'index.html',label:'Business Intelligence',title:'Connected Business Intelligence'},
 {source:'policy-review.html',output:'policy-review.html',label:'Finance policy review',title:'Finance policy review — controlled coding changes'},
 {source:'finance-resolution.html',output:'finance-resolution.html',label:'Resolve a coding hold',title:'Resolve a coding hold — reviewed mapping to purchasing'},
 {source:'document-inbox.html',output:'document-inbox.html',label:'Document inbox',title:'Document inbox — invoice source to governed review'},
 {source:'business-trends.html',output:'business-trends.html',label:'Business trends',title:'Business trends — activity, aging and source evidence'},
 {source:'management-overview.html',output:'management-overview.html',label:'Management overview',title:'Management overview — position, ownership and evidence'},
 {source:'machine-intelligence.html',output:'machine-intelligence.html',label:'Machine intelligence',title:'Machine intelligence — signal to business action'},
 {source:'connected-journey.html',output:'connected-journey.html',label:'Connected purchasing',title:'Connected purchasing — one coding trail'},
 {source:'business-report.html',output:'business-report.html',label:'Purchasing intelligence',title:'Purchasing intelligence — inspectable BI'},
 {source:'work-execution.html',output:'work-execution.html',label:'Work completion',title:'Work execution — completion and verification'},
 {source:'invoice-batch.html',output:'invoice-batch.html',label:'Connected invoice intake',title:'Connected invoice intake — multi-line batch'},
 {source:'data-and-methods.html',output:'data-and-methods.html',label:'Data and methods',title:'Data and methods — inspect the business model'},
 {source:'guided-entry.html',output:'guided-entry.html',label:'Governed coding',title:'Governed purchasing — consistent cost coding'},
 {source:'invoice-intake.html',output:'invoice-intake.html',label:'Invoice sorting',title:'Invoice sorting — owned review queues'},
 {source:'erp-controls.html',output:'erp-controls.html',label:'ERP cost controls',title:'ERP cost controls — allocations and approvals'},
 {source:'index.html',output:'historical-analysis.html',label:'Historical P2P research',title:'Historical purchasing analysis — BPI Challenge 2019'}
];
// Preserve former public module URLs as transport-free compatibility entries.
// Raw preview wrappers remain author-side fixtures until their separate harnesses migrate.
const factoryEntryAssets=new Set(["aster-hall-workspace.js","machine-intelligence.js","business-report.js","work-execution.js","document-inbox.js","invoice-batch.js","management-overview.js","finance-resolution.js","data-and-methods.js","showcase.js","connected-journey.js"]);
const origin='https://hfabro.github.io/operations-automation-portfolio/';
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const hash=s=>createHash('sha256').update(s).digest('hex');
const text=p=>readFileSync(p,'utf8').replaceAll('\r\n','\n');
const routeMap=new Map(BI_PAGES.map(p=>[p.source,p.output]));
const rewriteRoute=ref=>{const m=ref.match(/^([^?#]+)([?#].*)?$/);return m&&routeMap.has(m[1])?routeMap.get(m[1])+(m[2]||''):ref;};

// Visitor guidance is presentation-only; every action uses the existing simulation commands.
export const BI_STORY=[
 {route:'machine-intelligence.html',label:'Observe and review',instruction:'Review the pump condition as Maintenance reviewer, release it, then switch to Maintenance planner and stage the governed request. The repair work package supplies the coding; no PO or expense is created by a signal alone.'},
 {route:'connected-journey.html',label:'Purchase and resolve',instruction:'Continue the staged condition request. As Purchasing approver, approve its PO. For a fresh one-pump request, import a one-unit invoice as AP before receiving: inspect the hold. As Receiving, accept one unit against that PO. The same invoice becomes ready. As AP, post it; as Payment approver, authorize; as Treasury, simulate payment.'},
 {route:'business-report.html?source=current&measure=paid',label:'Explain the cost',instruction:'Use My workflow journal for this story. Inspect the cash-paid measure, cost allocation and originating condition request. Guided report examples are separate read-only scenarios until explicitly opened in the workflow.'},
 {route:'work-execution.html',label:'Perform and verify',instruction:'Continue the same condition and accepted material. Record the technician task, then switch to Maintenance verifier and explicitly accept or return the work after reviewing the fictional post-work evidence. Check that its source context is linked to the current journals.'}
];
function connectedGuide(page){
 const index=BI_STORY.findIndex(step=>step.route.split('?')[0]===page.output),hub=page.output==='index.html';if(index<0&&!hub)return '';
 const step=BI_STORY[index],next=BI_STORY[index+1],title=hub?'Follow one connected story.':'Step '+(index+1)+' of '+BI_STORY.length+' · '+step.label;
 const instruction=hub?'Start with a fictional pump condition and follow the same request through purchasing, an invoice hold, payment, BI and verified work. Continue at any step within this temporary factory session.':step.instruction;
 const target=hub?BI_STORY[0].route:index===2?step.route:next?.route||'./',cta=hub?'Start or continue with the machine condition →':index===2?'Inspect your current purchasing journal →':next?'Continue: '+next.label+' →':'Return to your simulation overview →';
 return `<section class="bi-story-guide" aria-labelledby="bi-story-heading"><p class="eyebrow">Connected story / Use your current journal</p><h2 id="bi-story-heading">${escape(title)}</h2>${hub?`<p>${escape(instruction)}</p>`:``}<nav aria-label="Connected story steps"><ol>${BI_STORY.map((item,i)=>`<li><a href="${escape(item.route)}"${i===index?' aria-current="step"':''}><span>${String(i+1).padStart(2,'0')}</span>${escape(item.label)}</a></li>`).join('')}</ol></nav>${hub?'':`<a class="bi-story-start" href="${escape(target)}">${escape(cta)}</a>`}${index===2?'<p><a class="bi-story-continue" href="work-execution.html">Continue: Perform and verify →</a></p>':index===3?'<p><a class="bi-story-continue" href="management-overview.html?source=current#work-heading">Review current work in management →</a></p>':''}${hub?'':`<details class="bi-story-instructions"><summary>How to complete this workflow step</summary><p>${escape(instruction)}</p><p class="boundary">Use your current temporary journals. Separate examples require the applicable safeguards. Step labels describe your location; evidence establishes completion.</p></details>`}</section>`;
}

function header(page){return `<header class="site-header" data-header><div class="container header-inner">
<a class="brand" href="../"><span class="brand-mark" aria-hidden="true">DF</span><span class="brand-copy"><strong>David H. Fabro</strong><small>Operations Automation &amp; Digital Transformation</small></span></a>
<nav class="primary-nav" id="primary-nav" aria-label="Primary navigation" data-nav><a href="../work/">Work</a><a href="../demos/">Demos</a><a href="../smart-factory/">Smart Factory</a><a href="./" aria-current="${page.output==='index.html'?'page':'location'}">Business Intelligence</a><a href="../about/">About</a><a href="../resume/">Resume</a><a href="../#contact">Contact</a></nav>
<button class="nav-toggle" type="button" data-nav-toggle aria-controls="primary-nav" aria-expanded="false" aria-label="Open navigation menu"><span class="nav-toggle-icon" aria-hidden="true"><i></i><i></i></span><span class="nav-toggle-label" data-nav-label>Menu</span></button>
<button class="theme-toggle" type="button" data-theme-toggle aria-label="Switch color theme" aria-pressed="false"><span aria-hidden="true">◐</span><span class="theme-label">Theme</span></button>
</div></header>`;}
function footer(){return `<footer class="site-footer"><div class="container bi-footer"><a href="../">David H. Fabro · Portfolio</a><nav aria-label="Business intelligence footer"><a href="./">All BI demonstrations</a><a href="management-overview.html">Management overview</a><a href="data-and-methods.html">Data model and methods</a><a href="historical-analysis.html#methods">Historical source and methods</a><a href="data-attribution.txt">Research data license</a></nav><p>Company records and outcomes are simulated. Historical research is separately attributed.</p><p>© 2026 David H. Fabro · Original portfolio material. Third-party data retain their own license.</p></div></footer>`;}

const staticBIThemePages=new Set(["policy-review.html","business-trends.html","guided-entry.html","invoice-intake.html","erp-controls.html","historical-analysis.html"]);
const staticThemeTag="<script src=\"../scripts/theme.js?v=20261203.4\"></script>";
const staticShellVersion="20261224.visual1";
function staticThemeFallback(root,shell){
 const blocks=[...brand(root).matchAll(/:root:is\(\[data-theme="dark"\], \[data-brand-theme="dark"\]\)\s*\{([^{}]+)\}/g)];
 if(blocks.length!==1)throw Error("Expected exactly one canonical brand dark block");
 const declarations=blocks[0][1];
 if([...declarations.matchAll(/--brand-[\w-]+\s*:/g)].length!==9||!declarations.includes("--brand-canvas:")||!declarations.includes("--brand-ink:"))throw Error("Unexpected canonical dark roles");
 const warm=[...shell.matchAll(/:root\[data-theme="dark"\]\s*\{([^{}]+)\}/g)];
 if(warm.length!==1||!warm[0][1].includes("color-scheme: dark;"))throw Error("Unexpected canonical shell dark roles");
 return "\n/* Generated static BI system appearance from canonical brand and shell roles. */\n@media (prefers-color-scheme: dark) {\n:root[data-static-bi]:not([data-theme]):not([data-brand-theme]) {"+declarations+warm[0][1].trimEnd()+"\n}\n}\n";
}
export function buildPlan(root){
 const paletteMeta=themeMeta(root);
 const sourceRoot=resolve(root,'tools/bi-prototype/preview'),plan=new Map(),entries=[],assets=new Set();
 const add=(source,output,original,content)=>{if(plan.has(output))throw Error('Duplicate generated path: '+output);plan.set(output,content);entries.push({source,output,sourceSha256:hash(original),sha256:hash(content)});};
 for(const page of BI_PAGES){
  const source='tools/bi-prototype/preview/'+page.source,original=text(resolve(root,source));
  for(const [,ref]of original.matchAll(/(?:href|src)="([^\"]+\.(?:js|css|csv))"/g)){if(!/^[a-z0-9-]+\.(?:js|css)$/.test(ref)&&ref!=='invoice-sample.csv')throw Error('Unexpected simulation asset: '+ref);assets.add(ref);}
  if(page.output==='aster-hall-service.html')for(const name of ['aster-hall-service.css','aster-hall-controller.js']){
   const ref=name+'?v='+hash(text(resolve(sourceRoot,name))).slice(0,16);
   if(original.split('href="'+ref+'"').length!==2)throw Error('Hall asset version differs: '+name);
   assets.add(name);
  }
  if((original.match(/<header>/g)||[]).length!==1||(original.match(/<footer>/g)||[]).length!==1)throw Error('Unexpected simulation framing: '+page.source);
  let html=original.replace(/\b(href|src)="([^\"]+)"/g,(_,attribute,ref)=>`${attribute}="${rewriteRoute(ref)}"`);
  if(page.output==='aster-hall-service.html'){
   html=html.replace(/href="\.\.\/\.\.\/\.\.\/(?=work\/industrial-facility\/|enterprise\/)/g,'href="../')
    .replace(/^[ \t]*(?:<link rel="canonical"[^>]+>|<meta property="og:(?:url|image)"[^>]+>)\n/gm,'');
  }
  html=html.replace(/<meta name="robots"[^>]+>/,'').replace(/<title>[\s\S]*?<\/title>/,`<title>${escape(page.title)} | David H. Fabro</title>`);
  html=html.replace('<link rel="stylesheet"',`${paletteMeta}<script src="../scripts/theme.js?v=20261203.4"></script><link rel="stylesheet" href="../styles.css?v=20261203.4"><link rel="stylesheet"`);
  const canonical=origin+'business-intelligence/'+(page.output==='index.html'?'':page.output),description=html.match(/<meta name="description" content="([^\"]+)"/)?.[1];
  if(!description)throw Error('Missing source description: '+page.source);
  html=html.replace('</head>',`<meta name="robots" content="index, follow"><meta name="referrer" content="no-referrer"><meta name="color-scheme" content="light dark"><link rel="canonical" href="${canonical}"><link rel="icon" href="../assets/favicon.svg" type="image/svg+xml"><meta property="og:type" content="website"><meta property="og:title" content="${escape(page.title)} | David H. Fabro"><meta property="og:description" content="${description}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${origin}assets/og.png"><meta name="twitter:card" content="summary_large_image"><link rel="stylesheet" href="../assets/bi-discovery.css?v=20261115.1"><link rel="stylesheet" href="bi-shell.css?v=20261224.visual1">${page.output==='index.html'?'<link rel="stylesheet" href="../assets/showcase.css?v=20261203.4">':''}<script src="../scripts/app.js?v=20261203.4" defer></script></head>`);
  html=html.replace(page.output==='index.html'?'<body class="bi-public-page" data-bi-page="index.html">':'<body>',`<body class="bi-public-page" data-bi-page="${page.output}">`).replace(/<header>[\s\S]*?<\/header>/,header(page)).replace(/<footer>[\s\S]*?<\/footer>/,footer());
  const crumbs=`<nav class="bi-breadcrumbs" aria-label="Breadcrumb"><ol><li><a href="../">Home</a></li>${page.output==='index.html'?'<li aria-current="page">Business Intelligence</li>':`<li><a href="./">Business Intelligence</a></li><li aria-current="page">${escape(page.label)}</li>`}</ol></nav>`;
  const fallback=page.output==='index.html'?'':page.output==='aster-hall-service.html'
   ?`<noscript><p class="bi-noscript">JavaScript is required to run the guided CA-01 decisions. The service case, source observations and methods remain readable: open “Case sources, completed decisions and full reconciliation” below. No journal action runs without your confirmation.</p></noscript>`
   :`<noscript><p class="bi-noscript">JavaScript is needed to operate this simulation. The business scenario and methods remain readable. <a href="./">Explore all BI demonstrations</a>.</p></noscript>`;
  if(!html.includes('<main id="main">'))throw Error('Unexpected main landmark: '+page.source);
  html=html.replace('<main id="main">','<main id="main">'+crumbs+fallback);
  const guide=connectedGuide(page);if(guide){if(page.output==='index.html'){const anchor='<!-- native-story-guide-anchor -->';if(html.split(anchor).length!==2)throw Error('Unexpected showcase guide anchor');html=html.replace(anchor,guide);}else html=html.replace('</section>','</section>'+guide);}
  if(page.output==='connected-journey.html')html=html.replace('<script type="module" src="connected-journey.js"></script>','<link rel="stylesheet" href="../scripts/factory-session.css"><script type="module" src="../'+factoryBootstrapPath+'"></script>');
  const factoryEntries={'aster-hall-service.html':'aster-hall-workspace.js','machine-intelligence.html':'machine-intelligence.js','business-report.html':'business-report.js','work-execution.html':'work-execution.js','document-inbox.html':'document-inbox.js','invoice-batch.html':'invoice-batch.js','management-overview.html':'management-overview.js','finance-resolution.html':'finance-resolution.js','data-and-methods.html':'data-and-methods.js','index.html':'showcase.js'};
  if(Object.hasOwn(factoryEntries,page.output)){
   const entry='<script type="module" src="'+factoryEntries[page.output]+'"></script>';
   if(html.split(entry).length!==2)throw Error('Unexpected factory entry: '+page.output);
   // Project native dependencies as inert, ordered metadata. The shared bootstrap loads the common native foundation first.
   html=html.replace(/<script src="([a-z0-9-]+\.js)" defer><\/script>/g,'<meta name="factory-native-script" content="$1">').replace(entry,'<link rel="stylesheet" href="../scripts/factory-session.css"><script type="module" src="../'+factoryBootstrapPath+'"></script>');
  }
  if(/(?:href|src)="[^\"]*tools\//.test(html))throw Error('Development route leaked into public page: '+page.source);
  if(page.output==='index.html'){
   html=html.replace('src="../../../assets/showcase/machine.webp','src="../assets/showcase/machine.webp').replace('</head>', '<link rel="stylesheet" href="../assets/route-editorial.css?v='+hash(text(resolve(root,'assets/route-editorial.css'))).slice(0,16)+'"></head>');
   const controller=text(resolve(sourceRoot,'showcase-controller.js'));
   const reference='href="showcase-controller.js"';
   if(html.split(reference).length!==2)throw Error('Unexpected showcase controller preload.');
   html=html.replace(reference,'href="showcase-controller.js?v='+hash(controller.trimEnd()+'\n').slice(0,16)+'"');
   html=html.replace('href="showcase.css"','href="showcase.css?v='+hash(text(resolve(sourceRoot,'showcase.css')).trimEnd()+'\n').slice(0,16)+'"');
  }
  // Cache the shared workspace stylesheet by its exact projected visitor bytes.
  if(['machine-intelligence.html','work-execution.html','business-report.html','management-overview.html','document-inbox.html'].includes(page.output)){const name=page.output.replace('.html','-controller.js');html=html.replace('href="'+name+'"','href="'+name+'?v='+hash(text(resolve(sourceRoot,name)).trimEnd()+'\n').slice(0,16)+'"');}
  if(page.output==='business-report.html')html=html.replace('href="business-report.css"','href="business-report.css?v='+hash(text(resolve(sourceRoot,'business-report.css')).trimEnd()+'\n').slice(0,16)+'"');
  if(page.output==='connected-journey.html')html=html.replace('href="connected-journey.css"','href="connected-journey.css?v='+hash(text(resolve(sourceRoot,'connected-journey.css')).trimEnd()+'\n').slice(0,16)+'"');
     for(const name of ['management-overview.css','document-inbox.css','business-trends.css'])if(html.includes('href="'+name+'"'))html=html.replace('href="'+name+'"','href="'+name+'?v='+hash(text(resolve(sourceRoot,name)).trimEnd()+'\n').slice(0,16)+'"');
   if(page.output==='business-trends.html')html=html.replace('src="business-trends.js"','src="business-trends.js?v='+hash(text(resolve(sourceRoot,'business-trends.js')).trimEnd()+'\n').slice(0,16)+'"');
const workspaceVersion=hash(text(resolve(sourceRoot,'workspace.css')).trimEnd()+'\n').slice(0,16);
  html=html.replace('href="workspace.css"','href="workspace.css?v='+workspaceVersion+'"');
  const mounted=html.includes('src="../'+factoryBootstrapPath+'"');
  if(staticBIThemePages.has(page.output)===mounted)throw Error("Unexpected static/mounted BI theme classification: "+page.output);
  if(!mounted){
   if(html.split('<html lang="en">').length!==2||html.split(staticThemeTag).length!==2||html.split("</head>").length!==2||html.split('bi-shell.css?v=20261224.visual1').length!==2)throw Error("Unexpected static BI theme projection: "+page.output);
   html=html.replace('<html lang="en">'," <html lang=\"en\" data-static-bi>".trimStart()).replace(staticThemeTag,"").replace("</head>",staticThemeTag+"</head>").replace("bi-shell.css?v=20261224.visual1","bi-shell.css?v="+staticShellVersion);
  }
  const contextArtwork=new Set(["assets/showcase/bi-process-pump.webp","walkthrough/art/office.webp","demos/smart-factory-roadmap/art/transformation-review.webp","walkthrough/art/receiving.webp","demos/contractor-intake/art/service-desk.webp","work/repair-or-replace/art/capital-review-desktop.webp","walkthrough/art/production.webp","demos/compliance-workflow/art/assurance-bench.webp"]);
  html=html.replace(/src="\.\.\/\.\.\/\.\.\/([^"]+\.webp)"/g,(match,path)=>contextArtwork.has(path)?'src="../'+path+'?v='+hash(readFileSync(resolve(root,path))).slice(0,16)+'"':match);
  add(source,'business-intelligence/'+page.output,original,'<!-- Generated by tools/build-bi-pages.mjs; edit the canonical simulation source. -->\n'+brandStyleRefs(html.trimEnd())+'\n');
 }
 // The native enterprise replenishment route consumes this approved policy projection.
 assets.add('aster-stock-policy.js');
 // Retain the canonical invoice sorting fixture for maintained reference checks, not a visitor download link.
 assets.add('invoice-sample.csv');
 // The trend worker imports only these explicit fictional source/model dependencies.
 if(assets.has('business-trends.js'))for(const name of ['business-trends-worker.js','business-time-rules.js','business-time-data.js'])assets.add(name);
 for(const name of [...assets].sort()){
  const source='tools/bi-prototype/preview/'+name,original=text(resolve(sourceRoot,name));
  const content=factoryEntryAssets.has(name)?"// Generated compatibility entry; factory bootstrap owns the temporary session.\nimport '../"+factoryBootstrapPath+"';\n":extname(name)==='.js'?original.replace(/(["'])([a-z0-9-]+\.html(?:[?#][^"']*)?)\1/g,(_,quote,ref)=>quote+rewriteRoute(ref)+quote):original;
  add(source,'business-intelligence/'+name,original,content.trimEnd()+'\n');
 }
 const shell=text(resolve(root,'tools/bi-shell.css'));add('tools/bi-shell.css','business-intelligence/bi-shell.css',shell,shell+staticThemeFallback(root,shell));entries.at(-1).dependencies=[{source:'styles.css',sourceSha256:hash(text(resolve(root,'styles.css')))}];
 const attribution=text(resolve(root,'tools/bi-prototype/THIRD-PARTY-DATA.md'));
 const notice='Public research-data notice\n\nThe source-derived file on this route is p2p-data.js; historical-analysis.html presents the attributed analysis. The remaining company simulations are independently fictional.\n\n'+attribution;
 add('tools/bi-prototype/THIRD-PARTY-DATA.md','business-intelligence/data-attribution.txt',attribution,notice.trimEnd()+'\n');
 plan.set('tools/bi-public-manifest.json',JSON.stringify({version:1,generator:'tools/build-bi-pages.mjs',normalization:'UTF-8 without BOM; LF line endings',pages:BI_PAGES,files:entries.sort((a,b)=>a.output.localeCompare(b.output))},null,2)+'\n');
 return plan;
}

export function checkPlan(root,plan){const errors=[];for(const [name,expected]of plan)if(!existsSync(resolve(root,name))||text(resolve(root,name))!==expected)errors.push(name);const output=resolve(root,'business-intelligence');if(existsSync(output))for(const name of readdirSync(output))if(!plan.has('business-intelligence/'+name))errors.push('Unexpected generated file: business-intelligence/'+name);return errors;}
export function writePlan(root,plan){for(const [name,content]of plan){const target=resolve(root,name);if(!target.startsWith(resolve(root)+sep))throw Error('Output escaped root.');mkdirSync(dirname(target),{recursive:true});writeFileSync(target,content,'utf8');}}
const ownFile=fileURLToPath(import.meta.url);
if(process.argv[1]&&resolve(process.argv[1])===ownFile){
 const root=resolve(dirname(ownFile),'..'),plan=buildPlan(root);
 if(process.argv.includes('--check')){const errors=checkPlan(root,plan);if(errors.length){console.error('BI generated output differs: '+errors.join(', '));process.exitCode=1;}else console.log('BI projection current: '+BI_PAGES.length+' pages and '+(plan.size-BI_PAGES.length-1)+' approved assets/notices.');}
 else{writePlan(root,plan);console.log('Generated '+BI_PAGES.length+' BI portfolio pages; canonical business rules preserved.');}
}
