import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const [rollback, candidate, proof] = process.argv.slice(2);
const hash = data => createHash('sha256').update(data).digest('hex');
const policy = JSON.parse(await readFile(new URL('./evidence/living-plant-visitor-validation.json', import.meta.url)));
const old = JSON.parse(await readFile(join(rollback, 'manifest.json')));
assert.equal(old.payloadSha256, policy.rollbackPayload);
assert.equal(policy.files.length, 14);
const files = new Map(old.files.map(({path,bytes,sha256}) => [path,{path,bytes,sha256}]));
await mkdir(candidate);
await cp(join(rollback, 'site'),join(candidate,'site'),{recursive:true});
for(const row of policy.files){
 const {path,bytes,sha256} = row;
 assert.match(path,/^enterprise\/(?:living-plant\/[\w./-]+|catalog-v1\.json|production-pilot\/index\.html)$/);
 assert.ok(!path.includes('..'));
 const data=await readFile(path);
 assert.equal(data.length,bytes,path);
 assert.equal(hash(data),sha256,path);
 const dest=join(candidate,'site',path);
 await mkdir(dirname(dest),{recursive:true});
 await writeFile(dest,data,{mode:0o644});
 files.set(path,{path,bytes,sha256});
}
const rows=[...files.values()].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
assert.equal(rows.length,393);
assert.equal(hash(JSON.stringify(rows)),policy.candidatePayload);
const manifest={...old,revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),tree:execFileSync('git',['rev-parse','HEAD^{tree}'],{encoding:'utf8'}).trim(),payloadSha256:policy.candidatePayload,fileCount:rows.length,htmlPages:63,totalBytes:rows.reduce((n,r)=>n+r.bytes,0),files:rows};
await writeFile(join(candidate,'manifest.json'),JSON.stringify(manifest)+'\n');

async function audit(dir,m,release){
 const server=spawn(process.execPath,['tools/pages-publication/serve.mjs',dir],{stdio:['ignore','pipe','inherit']});
 try{
  const [line]=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Server exited');})]);
  const base=line.toString().trim();
  const results=[];
  for(const row of m.files){
   const r=await fetch(base+row.path);
   assert.equal(r.status,200,row.path);
   assert.equal(hash(Buffer.from(await r.arrayBuffer())),row.sha256,row.path);
   if(row.path.startsWith('enterprise/living-plant/')){
    const type=r.headers.get('content-type');
    if(row.path.endsWith('.js'))assert.match(type,/javascript/);
    if(row.path.endsWith('.css'))assert.match(type,/^text\/css/);
    results.push({path:row.path,type});
   }
  }
  for(const path of m.omittedToolHtml)assert.equal((await fetch(base+path)).status,404,path);
  const pilot=await (await fetch(base+'enterprise/production-pilot/')).text();
  assert.equal(pilot.includes('href="../living-plant/"'),release);
  for(const path of ['enterprise/living-plant/',...policy.files.map(x=>x.path).filter(p=>p.startsWith('enterprise/living-plant/'))]){
   assert.equal((await fetch(base+path)).status,release?200:404,path);
  }
  return {files:m.fileCount,exclusions:m.omittedToolHtml.length,payload:m.payloadSha256,simulatorAssets:results};
 }finally{server.kill();}
}
const result={candidate:await audit(candidate,manifest,true),rollback:await audit(rollback,old,false)};
await writeFile(join(proof,'visitor-http.json'),JSON.stringify(result,null,2)+'\n');
