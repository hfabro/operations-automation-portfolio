'use strict';
// D18 generation relay: transfer only generator-proved output deltas and exact blob IDs.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(process.argv[2]),git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024});
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const hash=b=>createHash('sha256').update(b).digest('hex');
const version=require(path.join(root,'tools/factory-bootstrap-path.cjs')),old='scripts/factory-bootstrap.js';
assert.equal(version,old+'?v=2b9a4ad591d723b0');
assert.equal(hash(fs.readFileSync(path.join(root,old))),'2b9a4ad591d723b0014a039f65be1e83009955ea3f1b079d3458ac0b874cb313');
assert.equal(git('status','--porcelain'),'');
for(const generator of ['tools/build-bi-pages.mjs','tools/aster-enterprise/build.mjs'])execFileSync(process.execPath,[generator],{cwd:root,stdio:'inherit'});
const changed=git('diff','--name-only').trim().split('\n').sort();
const html=changed.filter(p=>p.startsWith('business-intelligence/')&&p.endsWith('.html'));
const js=changed.filter(p=>p.startsWith('business-intelligence/')&&p.endsWith('.js'));
assert.equal(html.length,11);assert.equal(js.length,11);
assert.deepEqual(changed,[...html,...js,'enterprise/index.html','tools/bi-public-manifest.json'].sort());
for(const p of changed){
 const before=git('show','HEAD:'+p),after=read(p),blob=git('hash-object',p).trim();
 if(p==='tools/bi-public-manifest.json'){
  const a=JSON.parse(before),b=JSON.parse(after);
  const differences=[];
  assert.equal(a.files.length,b.files.length);
  for(let i=0;i<a.files.length;i++){
    if(JSON.stringify(a.files[i])!==JSON.stringify(b.files[i])){
     assert.ok([...html,...js].includes(b.files[i].output));
     assert.deepEqual({...b.files[i],sha256:a.files[i].sha256},a.files[i]);
     differences.push({output:b.files[i].output,sha256:b.files[i].sha256});
    }
  }
  assert.equal(differences.length,22);
  const rebuilt={...a,files:a.files.map(f=>({...f,sha256:differences.find(d=>d.output===f.output)?.sha256??f.sha256}))};
  assert.equal(JSON.stringify(rebuilt,null,2)+'\n',after);
  console.log('D18_GENERATED '+JSON.stringify({path:p,blob,changes:differences,sha256:hash(after)}));
 } else {
  assert.equal(before.split(old).length,2,p);assert.equal(before.replace(old,version),after,p);
  console.log('D18_GENERATED '+JSON.stringify({path:p,blob,from:old,to:version,sha256:hash(after)}));
 }
}
for(const generator of ['tools/build-bi-pages.mjs','tools/aster-enterprise/build.mjs'])execFileSync(process.execPath,[generator,'--check'],{cwd:root,stdio:'inherit'});
git('diff','--check');
console.log('D18_GENERATION_PASS '+JSON.stringify({count:changed.length,source:git('rev-parse','HEAD').trim(),tree:git('rev-parse','HEAD^{tree}').trim()}));
