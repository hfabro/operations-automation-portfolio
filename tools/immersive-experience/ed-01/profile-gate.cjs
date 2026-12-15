const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{gzipSync}=require('node:zlib');
const [out,base,variant]=process.argv.slice(2);
const read=name=>JSON.parse(fs.readFileSync(path.join(out,name+'-profile.json'),'utf8'));
const median=a=>{a=[...a].sort((x,y)=>x-y);return a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2};
const summarize=(r,root)=>{assert.equal(r.results.length,3);return {browser:r.browser,presentation:r.presentation,activationMs:median(r.results.map(x=>x.activation)),orbitMs:median(r.results.flatMap(x=>x.frame.samples)),lcp:r.results.map(x=>x.initial.lcp??null),cls:r.results.map(x=>x.after.cls),initialScene:r.results.map(x=>x.initial.sceneRequests),scene:r.results.map(x=>x.frame.requests),encoded:r.results.map(x=>x.frame.encoded),gzip:gzipSync(fs.readFileSync(path.join(root,'work/industrial-facility/scene.bundle.js'))).length}};
const a=summarize(read('baseline'),base),b=summarize(read('variant'),variant),gates={
 sameBrowser:a.browser===b.browser,
 activation:b.activationMs<=2500&&b.activationMs<=a.activationMs+Math.max(250,a.activationMs*.20),
 orbit:b.orbitMs<=a.orbitMs+Math.max(16.7,a.orbitMs*.25),
 payload:b.gzip<=180000&&b.gzip<=a.gzip+5000,
 deferred:[a,b].every(x=>x.initialScene.every(n=>n===0)&&x.scene.every(n=>n===1)),
 lcp:[a,b].every(x=>x.lcp.every(n=>typeof n==='number'&&n>0&&n<=2500)),
 cls:[a,b].every(x=>x.cls.every(n=>typeof n==='number'&&n<=.1))
};
const report={baseline:a,variant:b,gates,passed:Object.values(gates).every(Boolean)};fs.writeFileSync(path.join(out,'profile-gate.json'),JSON.stringify(report,null,2));console.log(report);assert.ok(report.passed,'One or more predeclared gates failed; evaluate before admission');
