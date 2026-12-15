const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto'),assert=require('node:assert/strict');
const [root,out]=process.argv.slice(2),p='work/industrial-facility/scene.bundle.js',sha=s=>createHash('sha256').update(s,'utf8').digest('hex');
const old=execFileSync('git',['-C',root,'show','HEAD:'+p],{encoding:'utf8',maxBuffer:2000000}),next=fs.readFileSync(path.join(root,p),'utf8');
assert.equal(sha(next),'20a0ccf389744f50340cd2f0c611aa4101151e6545b2bd54a6612cf389343ed1');
// Match multiple unchanged runs, not only a contiguous prefix/suffix. Offsets are UTF-16 code units.
const min=32,index=new Map();
for(let i=0;i<=old.length-min;i++){const key=old.slice(i,i+min);let a=index.get(key);if(!a)index.set(key,a=[]);if(a.length<8)a.push(i)}
const segments=[];let i=0,literal=0;
while(i<=next.length-min){
 const candidates=index.get(next.slice(i,i+min));let best=0,offset=0;
 if(candidates)for(const pos of candidates){let len=min;while(pos+len<old.length&&i+len<next.length&&old[pos+len]===next[i+len])len++;if(len>best){best=len;offset=pos}}
 if(best>=min){if(literal<i)segments.push(next.slice(literal,i));segments.push([offset,best]);i+=best;literal=i}else i++;
}
if(literal<next.length)segments.push(next.slice(literal));
assert.equal(segments.map(s=>Array.isArray(s)?old.slice(s[0],s[0]+s[1]):s).join(''),next);
const delta={oldLength:old.length,newLength:next.length,oldSHA256:sha(old),newSHA256:sha(next),segments};
const json=JSON.stringify(delta);
fs.writeFileSync(path.join(out,'delta.json'),json);
console.log('DELTA_SIZE',json.length,'segments',segments.length);
if(json.length<=90000){
 for(let n=0;n<json.length;n+=3000)console.log('ED01_DELTA_PART '+(n/3000)+' '+JSON.stringify(json.slice(n,n+3000)));
 console.log('ED01_DELTA_COMPLETE '+Math.ceil(json.length/3000)+' '+sha(json));
}else console.log('DELTA_FILE_ONLY: use retained artifact rather than oversized logs');
