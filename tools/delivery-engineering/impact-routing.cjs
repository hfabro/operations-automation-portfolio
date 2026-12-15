'use strict';
// Diagnostic ordering only; never a release authority or a reason to skip CI.
const assert=require('node:assert/strict');
const safe=p=>typeof p==='string'&&/^[A-Za-z0-9._/-]+$/.test(p)&&!p.startsWith('/')&&p.split('/').every(x=>x&&x!=='.'&&x!=='..');
const full=['static','workflow-integrity','chromium','firefox-shell','firefox-enterprise','firefox-bi','webkit-shell','webkit-enterprise','webkit-bi','connected-bi','review-scope'];
const routes=[
 {id:'release-infrastructure',match:p=>p.startsWith('.github/')||p.startsWith('tools/delivery-engineering/')||['RELEASE.md','AGENTS.md','SECURITY.md','COPYRIGHT.md'].includes(p),first:['static','workflow-integrity','review-scope']},
 {id:'shared-runtime',match:p=>['index.html','styles.css','scripts/app.js','sitemap.xml','tools/build-system-pages.mjs','tools/build-bi-pages.mjs'].includes(p)||p.startsWith('scripts/'),first:['static','chromium','workflow-integrity']},
 {id:'bi-source',match:p=>p.startsWith('tools/bi-prototype/')||p.startsWith('business-intelligence/')||p.startsWith('tools/test-bi-'),first:['static','connected-bi','workflow-integrity']},
 {id:'guided-native',match:p=>p.startsWith('tools/guided-experience/')||p.startsWith('tools/aster-enterprise/')||p.startsWith('enterprise/'),first:['static','workflow-integrity','chromium']},
 {id:'spatial',match:p=>p.startsWith('tools/immersive-experience/')||p.startsWith('tools/immersive/')||p.startsWith('tools/workplace-planning/')||p.startsWith('work/industrial-facility/')||p.startsWith('work/workplace-planning/'),first:['static','chromium','firefox-shell','webkit-shell']},
 {id:'documentation',match:p=>p.endsWith('.md'),first:['static','review-scope']}
];
function classify(files){
 assert.ok(Array.isArray(files)&&files.length>0,'nonempty complete diff required');
 const paths=[],classes=new Set(),first=new Set(['static']);
 for(const f of files){
  assert.ok(f&&safe(f.filename),'invalid path');
  assert.ok(['added','modified','removed','renamed','copied','changed'].includes(f.status),'unknown status');
  if(['renamed','copied'].includes(f.status))assert.ok(safe(f.previous_filename),'previous path required');
  for(const p of [f.filename,...(f.previous_filename?[f.previous_filename]:[])]){
   assert.ok(safe(p),'invalid old path');paths.push(p);
   const hits=routes.filter(r=>r.match(p));
   if(!hits.length){classes.add('unclassified');full.forEach(x=>first.add(x));}
   for(const hit of hits){classes.add(hit.id);hit.first.forEach(x=>first.add(x));}
  }
 }
 if(classes.has('release-infrastructure')||classes.has('shared-runtime')||classes.has('unclassified'))full.forEach(x=>first.add(x));
 return {version:1,paths:[...new Set(paths)].sort(),classes:[...classes].sort(),earlyDiagnosticOrder:[...first],completeReleaseSuiteRequired:true,requiredStandardResults:12,requiredAdditionalChecks:'per release contract',maySkipReleaseGate:false,mayMerge:false,limitations:'Path-based preliminary routing; not dependency proof, risk acceptance, confidentiality review or release readiness'};
}
module.exports={classify};
