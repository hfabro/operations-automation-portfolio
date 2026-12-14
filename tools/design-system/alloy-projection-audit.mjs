// Compare disposable generator outputs to a complete pre-generation filesystem inventory.
// Avoid Git CLI/config dependence inside the hosted browser container.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {brand,themeMeta} from './brand.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const read=p=>readFileSync(resolve(root,p));
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const out=process.env.BRAND_AUDIT_OUTPUT;
assert.ok(out);
assert.ok(!resolve(out).startsWith(resolve(root)+'/'),'evidence must be outside checkout');
const revision=read('.git/HEAD').toString().trim();
assert.match(revision,/^[0-9a-f]{40}$/);
assert.equal(revision,process.env.GITHUB_SHA);
const manifest='tools/bi-public-manifest.json',workspace='assets/demo-workspace.css';
const oldMeta='<meta name="theme-color" content="#ffffff" data-dark="#0d1422">';
const newMeta=themeMeta(root);
assert.equal(newMeta,'<meta name="theme-color" content="#f7fafc" data-dark="#101e2c">');
const isPublicPage=p=>p.endsWith('.html')&&!p.startsWith('tools/')&&!p.startsWith('.github/');
const expectedStyles=s=>s.replace(/(href="(?:\.\.\/)*(?:assets\/)?(?:styles|demo-workspace|bright-home)\.css)(?:\?v=[^"]+)?"/g,'$1?v=20261213.ac1"');
const marker=/\/\* BEGIN portfolio brand \*\/[\s\S]*?\/\* END portfolio brand \*\//;
function inventory(){
 const entries={};
 function walk(dir=''){
  for(const ent of readdirSync(resolve(root,dir),{withFileTypes:true})){
   const p=dir?dir+'/'+ent.name:ent.name;
   if(p==='.git')continue;
   if(ent.isDirectory())walk(p);
   else{
    assert.ok(ent.isFile(),'unexpected nonregular entry '+p);
    const b=read(p);
    entries[p]={sha256:sha(b),blob:blob(b),bytes:b.length,mode:lstatSync(resolve(root,p)).mode&0o777};
   }
  }
 }
 walk();return entries;
}
const snapshot=resolve(out,'before.json');
mkdirSync(out,{recursive:true});
if(process.argv[2]==='--before'){
 const files=inventory(),expected={};
 for(const p of Object.keys(files)){
  if(p===workspace){
   const s=read(p).toString('utf8');assert.ok(marker.test(s));
   expected[p]=sha(Buffer.from(s.replace(marker,brand(root))));
  }else if(isPublicPage(p)){
   const s=read(p).toString('utf8');
   if(s.includes(oldMeta))assert.equal(s.split(oldMeta).length,2,p+' duplicate baseline meta');
   const next=expectedStyles(s.replace(oldMeta,newMeta));
   if(next!==s)expected[p]=sha(Buffer.from(next));
  }
 }
 writeFileSync(snapshot,JSON.stringify({revision,files,expected,manifest:JSON.parse(read(manifest))}));
 console.log('Pre-generation inventory: '+Object.keys(files).length+' files');
}else{
 assert.equal(process.argv.length,2);
 const pre=JSON.parse(readFileSync(snapshot)),post=inventory();
 assert.equal(pre.revision,revision);
 assert.deepEqual(Object.keys(post).sort(),Object.keys(pre.files).sort(),'added or removed files');
 const names=Object.keys(post).filter(p=>post[p].sha256!==pre.files[p].sha256).sort();
 const changedHtml=new Set(names.filter(isPublicPage));
 assert.deepEqual(names.filter(p=>p!==manifest).sort(),Object.keys(pre.expected).sort(),'projection missing an expected public page or introduced an unexpected change');
 assert.ok(names.includes(workspace)&&names.includes(manifest)&&changedHtml.size>=8);
 for(const p of Object.keys(post))assert.equal(post[p].mode,pre.files[p].mode,p+' mode change');
 for(const p of names){
  if(p===manifest){
   const m=pre.manifest,n=JSON.parse(read(p));
   for(const f of m.files)if(changedHtml.has(f.output))f.sha256=post[f.output].sha256;
   assert.deepEqual(n,m,'BI manifest changes beyond regenerated output hashes');
  }else{
   assert.ok(pre.expected[p],'Unapproved projected path '+p);
   assert.equal(post[p].sha256,pre.expected[p],p+' unexpected nonbrand change');
  }
 }
 const cacheRefs={};
 for(const p of Object.keys(post).filter(isPublicPage)){
  const markup=read(p).toString('utf8');
  assert.ok(!markup.includes(oldMeta),p+' stale browser chrome');
  assert.equal(markup,expectedStyles(markup),p+' stale stylesheet version');
  for(const match of read(p).toString('utf8').matchAll(/href="([^"]+)"/g)){
   if(!/(?:^|\/)(?:styles|demo-workspace|bright-home)\.css(?:\?|$)/.test(match[1]))continue;
   const k=match[1].split('/').pop();(cacheRefs[k]??=[]).push(p);
  }
 }
 const report={revision,scope:'disposable canonical projection; not committed generated output or release acceptance',themeMeta:newMeta,files:names.map(p=>({path:p,previousBlob:pre.files[p].blob,...post[p]})),cacheRefs,inventoryCount:Object.keys(post).length};
 writeFileSync(resolve(out,'projection.json'),JSON.stringify(report,null,2)+'\n');
 // Retain exact regenerated text outputs for later governed admission, without another regeneration.
 for(const p of names){
  const target=resolve(out,'projected',p);
  mkdirSync(resolve(target,'..'),{recursive:true});writeFileSync(target,read(p));
 }
 console.log(JSON.stringify({projectedFiles:names.length,html:changedHtml.size,cacheReferences:Object.fromEntries(Object.entries(cacheRefs).map(([k,v])=>[k,v.length]))}));
}
