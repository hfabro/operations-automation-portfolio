'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{once}=require('node:events'),{createHash,randomInt}=require('node:crypto'),fs=require('node:fs/promises'),path=require('node:path');
const [candidate,baseline,receipt]=process.argv.slice(2);if(!candidate||!baseline||!receipt)throw Error('Candidate, rollback and receipt required');
const sha=b=>createHash('sha256').update(b).digest('hex');
const port=randomInt(24000,26000),script=path.join(__dirname,'../pages-publication/serve.mjs');
async function serve(dir,check){
 const proc=spawn(process.execPath,[script,dir,String(port)],{stdio:['ignore','pipe','inherit']});
 try{const [line]=await Promise.race([once(proc.stdout,'data'),once(proc,'exit').then(([code])=>{throw Error('Server exit '+code)})]);return await check(line.toString().trim());}
 finally{const done=once(proc,'exit');proc.kill();await done;}
}
(async()=>{
 const now=JSON.parse(await fs.readFile(path.join(candidate,'manifest.json'),'utf8')),old=JSON.parse(await fs.readFile(path.join(baseline,'manifest.json'),'utf8'));
 const prior=new Map(old.files.map(x=>[x.path,x])),next=new Map(now.files.map(x=>[x.path,x]));
 const additions=now.files.filter(x=>!prior.has(x.path));
 assert.equal(additions.length,37);assert.ok(old.files.every(x=>next.has(x.path)));
 const shared=['index.html','work/index.html','demos/index.html','scripts/demo-series.js'];
 const records=[];
 let origin;
 const check=async(base,manifest,expected)=>{
  for(const {path:p,sha256} of additions){const r=await fetch(base+p);assert.equal(r.status,expected);if(expected===200)assert.equal(sha(Buffer.from(await r.arrayBuffer())),sha256);records.push({path:p,status:r.status,phase:expected===200?'candidate':'rollback'});}
  for(const p of shared){const r=await fetch(base+p);assert.equal(r.status,200);assert.equal(sha(Buffer.from(await r.arrayBuffer())),manifest.find(x=>x.path===p).sha256);records.push({path:p,status:r.status,phase:expected===200?'candidate':'rollback'});}
 };
 await serve(candidate,async base=>{origin=base;await check(base,now.files,200);});
 await serve(baseline,async base=>{assert.equal(base,origin);await check(base,old.files,404);});
 await fs.writeFile(receipt,JSON.stringify({candidate:now.revision,rollback:old.revision,scope:'same-origin no-store local switch',records},null,2));
 console.log(JSON.stringify({checks:records.length,additions:additions.length,restored:shared.length}));
})().catch(e=>{console.error(e);process.exitCode=1});
