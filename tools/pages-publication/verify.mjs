// Reproducible HTTP inventory; tests the emitted site, not the source checkout.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readFile, readdir, lstat } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const [out]=process.argv.slice(2);
assert.ok(out,'usage: node tools/pages-publication/verify.mjs OUTPUT_DIR');
const manifest=JSON.parse(await readFile(resolve(out,'manifest.json'),'utf8'));
const root=resolve(out,'site');
const sha=data=>createHash('sha256').update(data).digest('hex');
async function walk(dir) {
 const rows=await Promise.all((await readdir(dir)).map(async n=>{
   const p=resolve(dir,n), s=await lstat(p);
   assert.ok(s.isFile()||s.isDirectory(),'unexpected nonregular output: '+p);
   return s.isDirectory()?walk(p):[relative(root,p).split(sep).join('/')];
 }));
 return rows.flat();
}
assert.deepEqual((await walk(root)).sort(),manifest.files.map(f=>f.path));
assert.equal(sha(JSON.stringify(manifest.files)),manifest.payloadSha256);
const html=manifest.files.filter(f=>f.path.endsWith('.html'));
assert.equal(html.length,58);
assert.equal(manifest.omittedToolHtml.length,19);
const server=spawn(process.execPath,[fileURLToPath(new URL('serve.mjs',import.meta.url)),out],{stdio:['ignore','pipe','inherit']});
try {
 const [line]=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(([code])=>{throw Error('preview failed: '+code);})]);
 const base=line.toString().trim();
 const planned=[
  ...manifest.files.map(e=>({path:e.path,status:200,sha256:e.sha256})),
  ...html.filter(f=>f.path==='index.html'||f.path.endsWith('/index.html')).map(e=>({path:e.path.replace(/index\.html$/,''),status:200,sha256:e.sha256})),
  ...manifest.omittedToolHtml.map(path=>({path,status:404})),
  ...['tools/pages-publication/build.mjs','tools/bi-prototype/preview/aster-hall-workspace.js','.github/workflows/validate.yml','README.md','resume/david-h-fabro-resume.pdf','manifest.json','a-missing-page'].map(path=>({path,status:404})),
 ];
 let index=0;
 const results=new Array(planned.length);
 await Promise.all(Array.from({length:8},async()=>{
  while(index<planned.length) {
   const i=index++, test=planned[i], r=await fetch(base+test.path);
   assert.equal(r.status,test.status,test.path);
   const data=Buffer.from(await r.arrayBuffer());
   if(test.sha256)assert.equal(sha(data),test.sha256,test.path);
   results[i]={path:'/'+test.path,status:r.status};
  }
 }));
 console.log(JSON.stringify({revision:manifest.revision,payloadSha256:manifest.payloadSha256,files:manifest.fileCount,
  visitorHtml:html.length,toolPages404:manifest.omittedToolHtml.length,results},null,2));
} finally {server.kill();}
