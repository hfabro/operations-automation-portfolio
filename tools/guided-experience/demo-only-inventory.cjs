'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),sha='1b66281b7760702d504e19bb0ed142906dfaa336';
const git=(...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(git('rev-parse','HEAD').trim(),sha);
assert.equal(git('rev-parse','HEAD^{tree}').trim(),'f9eba5853d9ca296fde2e3a81089317828a93516');
const paths=git('ls-files','-z').split('\0').filter(Boolean);
const scope=p=>p.startsWith('tools/bi-prototype/preview/')?'bi-canonical':p.startsWith('tools/')||p.startsWith('.github/')?'maintainer':p.startsWith('vendor/')||p.includes('/vendor/')||p.endsWith('.bundle.js')||p.endsWith('.min.js')?'dependency-or-bundle':'visitor';
const patterns=[
 ['file-input',/<input\b[^>]*\btype\s*=\s*["']?file\b/gi],
 ['download-attribute',/<a\b[^>]*\bdownload(?:\s|=|>)/gi],
 ['file-picker',/\b(?:showOpenFilePicker|showSaveFilePicker|showDirectoryPicker|FileReader|DataTransfer|FileList)\b/g],
 ['download-runtime',/\b(?:createObjectURL|saveAs|msSaveBlob|downloadFile|downloadJson|downloadJSON|downloadCsv|downloadCSV|downloadBlob)\b|\.\s*download\s*=/g],
 ['storage-access',/\b(?:localStorage|sessionStorage|indexedDB|caches\.open|navigator\.storage|document\.cookie)\b/g],
 ['storage-write',/\b(?:localStorage|sessionStorage)\s*\.\s*(?:setItem|removeItem|clear)\s*\(|\b(?:store|storage)\s*\.\s*(?:setItem|removeItem|clear)\s*\(/g],
 ['visitor-transfer-control',/<(?:button|a|summary|label)\b[^>]*>(?:(?!<\/?(?:button|a|summary|label)\b)[\s\S]){0,450}?(?:download|upload|import|export|save|restore|resume|checkpoint|saved (?:journal|progress|layout|work|record))\b(?:(?!<\/?(?:button|a|summary|label)\b)[\s\S]){0,450}?<\/(?:button|a|summary|label)>/gi],
 ['transfer-or-persistence-copy',/\b(?:download|upload|export|import|restore|resume|save|saved)\s+(?:a |the |your |my |current |selected |fictional |existing |original |source |local |this |in-memory )?(?:file|journal|checkpoint|progress|layout|schema|data|evidence|record|session|scenario|workspace|report|draft|alternative|pdf|json|csv|xml|inbox|purchase|purchasing|work|catalog)\b/gi],
 ['transfer-resource-link',/<a\b[^>]*\bhref\s*=\s*["'][^"']+\.(?:pdf|json|csv|zip|xlsx|xml|txt)(?:[?#][^"']*)?["'][^>]*>/gi],
 ['search-study-control',/\b(?:data-discovery-open|portfolio-discovery|home-discovery\.js|find an experience)\b/gi]
];
const findings=[],excluded=[],resources=[],totals={};
for(const p of paths){
 const group=scope(p);totals[group]=(totals[group]||0)+1;
 if(group==='visitor'&&/\.(?:pdf|zip|json|csv|xlsx|xml|txt)$/i.test(p))resources.push(p);
 if(group==='dependency-or-bundle'){excluded.push(p);continue;}
 if(!/\.(?:html?|js|mjs|cjs)$/i.test(p))continue;
 const source=fs.readFileSync(path.join(root,p),'utf8');
 for(const [kind,re] of patterns){
  const matches=[...source.matchAll(re)];if(!matches.length)continue;
  const examples=matches.slice(0,8).map(m=>({line:source.slice(0,m.index).split('\n').length,excerpt:m[0].replace(/\s+/g,' ').slice(0,210)}));
  findings.push({path:p,scope:group,kind,count:matches.length,examples});
 }
}
const report={version:1,sha,tree:git('rev-parse','HEAD^{tree}').trim(),trackedFiles:paths.length,totals,findings,resources,excluded,limitations:['Static lexical indicators; imports in JS and operational save/commit language may be false positives; classify before changing.','Dependency and bundle paths enumerated but not scanned; identify owning source and runtime behavior.','Aliases, wrappers and indirect storage need semantic and browser-level tracing; absence of matches is not acceptance.','Maintainer source, tests and recovery are separately classified, not visitor retirement targets.','No runtime writes or visitor data accessed.']};
const summary={sha,trackedFiles:paths.length,totals,byKind:{},visitorFiles:[...new Set(findings.filter(f=>f.scope==='visitor').map(f=>f.path))].sort(),biCanonicalFiles:[...new Set(findings.filter(f=>f.scope==='bi-canonical').map(f=>f.path))].sort(),resources};
for(const f of findings){const k=f.scope+':'+f.kind;summary.byKind[k]=(summary.byKind[k]||0)+f.count;}
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary));console.log('PASS exact pinned inventory; review indicators, not release acceptance');
