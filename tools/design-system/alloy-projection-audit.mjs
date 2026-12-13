// C3 isolated projection audit. Inspect only actual generator outputs relative to committed pilot sources.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {brand,themeMeta} from './brand.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const git=(args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
const read=p=>readFileSync(resolve(root,p),'utf8');
const before=p=>git(['show','HEAD:'+p]);
const sha=s=>createHash('sha256').update(s).digest('hex');
const blob=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
const names=git(['diff','--name-only','-z']).split('\0').filter(Boolean).sort();
assert.deepEqual(git(['ls-files','--others','--exclude-standard','-z']).split('\0').filter(Boolean),[]);
const oldMeta='<meta name="theme-color" content="#ffffff" data-dark="#0d1422">';
const newMeta=themeMeta(root);
assert.equal(newMeta,'<meta name="theme-color" content="#f7fafc" data-dark="#101e2c">');
const changedHtml=new Set(names.filter(p=>p.endsWith('.html')));
const manifest='tools/bi-public-manifest.json';
const workspace='assets/demo-workspace.css';
assert.ok(names.includes(workspace)&&names.includes(manifest)&&changedHtml.size>=8);
for(const p of names){
 const a=before(p),b=read(p);
 if(p===workspace){
  const marker=/\/\* BEGIN portfolio brand \*\/[\s\S]*?\/\* END portfolio brand \*\//;
  assert.ok(marker.test(a));
  assert.equal(b,a.replace(marker,brand(root)),p+' nonbrand workspace change');
 }else if(p===manifest){
  const m=JSON.parse(a),n=JSON.parse(b);
  for(const f of m.files){
   if(changedHtml.has(f.output))f.sha256=sha(read(f.output));
  }
  assert.deepEqual(n,m,'BI manifest changes beyond regenerated output hashes');
 }else if(changedHtml.has(p)){
  assert.equal(a.split(oldMeta).length,2,p+' missing unique baseline theme meta');
  assert.equal(b,a.replace(oldMeta,newMeta),p+' nonmetadata generated change');
 }else throw Error('Unapproved projected path '+p);
}
const cacheRefs={};
for(const p of git(['ls-files','-z','*.html']).split('\0').filter(Boolean)){
 for(const match of read(p).matchAll(/href="([^"]+)"/g)){
  if(!/(?:^|\/)(?:styles|demo-workspace)\.css(?:\?|$)/.test(match[1]))continue;
  const k=match[1].split('/').pop();
  (cacheRefs[k]??=[]).push(p);
 }
}
const report={revision:git(['rev-parse','HEAD']).trim(),scope:'disposable canonical projection; not committed generated output or release acceptance',themeMeta:newMeta,files:names.map(p=>({path:p,previousBlob:blob(before(p)),blob:blob(read(p)),sha256:sha(read(p)),bytes:Buffer.byteLength(read(p))})),cacheRefs};
const out=process.env.BRAND_AUDIT_OUTPUT;
assert.ok(out);
mkdirSync(out,{recursive:true});
writeFileSync(resolve(out,'projection.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({projectedFiles:names.length,html:changedHtml.size,cacheReferences:Object.fromEntries(Object.entries(cacheRefs).map(([k,v])=>[k,v.length]))}));
