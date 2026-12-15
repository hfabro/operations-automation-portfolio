const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto'),assert=require('node:assert/strict');
const root=process.argv[2],p='work/industrial-facility/scene.bundle.js',sha=s=>createHash('sha256').update(s,'utf8').digest('hex');
const old=execFileSync('git',['-C',root,'show','HEAD:'+p],{encoding:'utf8',maxBuffer:2000000}),next=fs.readFileSync(path.join(root,p),'utf8');
let a=0,b=0;while(a<Math.min(old.length,next.length)&&old[a]===next[a])a++;while(b<Math.min(old.length,next.length)-a&&old[old.length-b-1]===next[next.length-b-1])b++;
// Compact reproducible text delta; no credentials, private data or generated binary in Git.
const delta={prefix:a,suffix:b,oldLength:old.length,newLength:next.length,oldSHA256:sha(old),newSHA256:sha(next),middle:next.slice(a,next.length-b)};
assert.equal(old.slice(0,a)+delta.middle+old.slice(old.length-b),next);assert.equal(delta.newSHA256,'20a0ccf389744f50340cd2f0c611aa4101151e6545b2bd54a6612cf389343ed1');
const json=JSON.stringify(delta);assert.ok(json.length<90000,'Delta too large; use a file-based handoff instead');
console.log('ED01_DELTA='+json);
