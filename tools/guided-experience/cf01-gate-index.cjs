'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFileSync,spawnSync}=require('node:child_process'),{createHash}=require('node:crypto'),assert=require('node:assert/strict');
const root=process.cwd(),out=process.env.CF01_EVIDENCE_OUTPUT,freeze='a66258f2248375021ebc3ad74c9392580bada6f7',main='1b66281b7760702d504e19bb0ed142906dfaa336';
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:10*1024*1024}).trim();
assert.equal(git('rev-parse','HEAD'),freeze);
const manifest=JSON.parse(fs.readFileSync('tools/bi-public-manifest.json')),mapped=new Map(manifest.files.map(f=>[f.output,f.source]));
const runtime='business-intelligence/',preview='tools/bi-prototype/preview/';
const tests=[
 ['public','86c2d08ef08027d2d11ea7e4b671e2e8918e3d34',49560722112,['*']],
 ['invoice-trail-browser','86c2d08ef08027d2d11ea7e4b671e2e8918e3d34',49560722112,['connected-journey','business-report','document-inbox']],
 ['finance-resolution-browser','86c2d08ef08027d2d11ea7e4b671e2e8918e3d34',49560722112,['finance-resolution','policy-review','connected-journey','management-overview','business-report']],
 ['trends','09f90b7130efbbbf75123615ec20378b49f1a6ab',49531564033,['business-trends','management-overview']],
 ['report-handoff','525d0846cd19ba3de52003048fce07a38d00a52f',49543775629,['business-report','connected-journey']],
 ['management-invoices','bd4e9e706453be624c476055f125ad28ff9880a1',49553588488,['management-overview','finance-resolution','policy-review','connected-journey','business-report']],
 ['management-source-invoices-browser','bd4e9e706453be624c476055f125ad28ff9880a1',49553588488,['management-overview','connected-journey','business-report','document-inbox']],
 ['table-export-browser','361e0ebe47550864d01fd8299526f3a056a0cced',49554759377,['data-and-methods']],
 ['purchasing-recovery','558ea0949c1bcb934f3198c8e511e70975605f48',49556923583,['connected-journey']],
 ['policy-review','38d9dd645b58abff7a161da86d3252aa78f3244d',49557886972,['policy-review','index','guided-entry']],
 ['maintenance-work-source','84594ef153c57b6284052546491711887293e880',49559418275,['machine-intelligence','work-execution']],
 ...['inbox-browser','inbox-context-browser','inbox-staging-browser','ubl-inbox','batch-source'].map(n=>[n,'674de0dccd4d186e03f25178c7605881c772efec',49572900394,['*']])
];
const exists=p=>fs.existsSync(p)&&fs.statSync(p).isFile();
const deps=(seeds)=>{
 const set=new Set();function visit(p){if(set.has(p)||!exists(p))return;set.add(p);if(mapped.has(p))visit(mapped.get(p));if(!/\.(m?js|cjs|html|css)$/.test(p))return;const s=fs.readFileSync(p,'utf8');
 for(const m of s.matchAll(/(?:\bsrc\s*=\s*|\bhref\s*=\s*|(?:require|import)\s*\(\s*|from\s+|url\(\s*)["']([^"']+)["']/g)){
  const ref=m[1].split(/[?#]/)[0];if(!ref||/^(?:[a-z]+:|\/)/i.test(ref)||!/(\.m?js|\.cjs|\.css|\.json|\.csv|\.svg|\.webp|\.png)$/i.test(ref))continue;visit(path.posix.normalize(path.posix.join(path.posix.dirname(p),ref)));
 }
 }for(const p of seeds)visit(p);return set;
};
const files=git('ls-files').split('\n');
const records=[];
for(const [name,prior,run,routes] of tests){
 const test='tools/test-bi-'+name+'.mjs';assert.ok(exists(test),test);
 const seeds=[test,'tools/browser-engine.mjs','tools/serve.mjs','tools/build-bi-pages.mjs','tools/guided-experience/cf01-inbox-observer.mjs',...routes.flatMap(n=>n==='*'?files.filter(p=>p.startsWith(runtime)||p.startsWith(preview)):[runtime+n+'.html'])];
 const scope=deps(seeds); // conservative include changed pure shared rule dependencies where source paths are assembled dynamically
 // Resolve the maintained test convention require(p+'module.js') where p denotes the canonical preview root.
 for(const m of fs.readFileSync(test,'utf8').matchAll(/require\(p\s*\+\s*['"]([^'"]+)['"]\)/g))for(const p of deps([preview+m[1]]))scope.add(p);
 // Observer is used only by the four migrated inbox suites, not previous public/shared tests.
 if(!['inbox-browser','inbox-context-browser','inbox-staging-browser','ubl-inbox'].includes(name))scope.delete('tools/guided-experience/cf01-inbox-observer.mjs');
 const diff=git('diff','--name-only',prior,freeze).split('\n').filter(p=>scope.has(p));
 const row={test,priorProjection:prior,run,routes,scope:[...scope].sort(),changed:diff,disposition:diff.length?'rerun':'reuse'};records.push(row);
 if(diff.length){console.log('RERUN '+test+' '+diff.join(' '));const result=spawnSync(process.execPath,[test],{cwd:root,env:process.env,stdio:'inherit',timeout:180000});row.exitCode=result.status;row.passed=result.status===0;}else console.log('REUSE '+test+' '+run+' '+scope.size+' unchanged paths');
}
const catalog=JSON.parse(fs.readFileSync('enterprise/catalog-v1.json'));const changed=git('diff','--name-only',main,freeze).split('\n').filter(Boolean);
const identityIndex={main,freeze,changedPaths:changed,changedProjectionEntries:manifest.files.filter(f=>changed.includes(f.output)||changed.includes(f.source)).map(f=>({source:f.source,output:f.output,sha256:f.sha256,sourceSha256:f.sourceSha256})),company:catalog.company,sites:catalog.sites.map(s=>({id:s.id,name:s.name,key:s.key})),families:catalog.families.filter(f=>f.authority.some(p=>changed.includes(p))||catalog.routes.some(r=>r.family===f.id&&changed.some(p=>p===r.url||p===r.url+'index.html'))).map(f=>({id:f.id,siteId:f.siteId,mapping:f.mapping,scope:f.scope,authority:f.authority,dependencies:f.dependencies,journals:f.journals})),attributionPaths:files.filter(p=>/(?:^|\/)(?:copyright|license|data-attribution|security|readme)\.(?:md|txt)$/i.test(p)),boundary:'Public source identity inventory only; director independently reviews confidentiality, combined identity and attribution. No employer data or private comparisons included.'};
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'shared-journey-index.json'),JSON.stringify(records,null,2)+'\n');fs.writeFileSync(path.join(out,'identity-index.json'),JSON.stringify(identityIndex,null,2)+'\n');console.log(JSON.stringify({shared:records.map(({test,priorProjection,run,changed,disposition,passed})=>({test,priorProjection,run,changed,disposition,passed})),changedPaths:changed.length,projectionEntries:identityIndex.changedProjectionEntries.length,identityFamilies:identityIndex.families.map(f=>({id:f.id,siteId:f.siteId,mapping:f.mapping}))}));if(records.some(r=>r.disposition==='rerun'&&!r.passed))process.exitCode=1;
