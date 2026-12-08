// Transport-only adaptation of exact maintained immersive test for public Pages.
'use strict';
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{writeFileSync,unlinkSync,existsSync}=require('node:fs'),{resolve}=require('node:path'),{createHash}=require('node:crypto');
const release='02af2aa3b50505b76ce886b47b02df152419c0bb',tree='82634f14d5e5fb552fb25a03fb6a2e578095e69f';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),release);assert.equal(git('rev-parse','HEAD^{tree}'),tree);
const source=execFileSync('git',['show',release+':tools/immersive/verify.cjs'],{encoding:'utf8'});
const replaceOnce=(s,a,b)=>{assert.equal(s.split(a).length,2,'transport anchor '+a);return s.replace(a,b)};
let adapted=replaceOnce(source,"const base = 'http://127.0.0.1:' + port + mount;","const base = 'https://hfabro.github.io/operations-automation-portfolio';");
const start=adapted.indexOf("  const server=spawn(process.execPath"),end=adapted.indexOf("    for (const name of process.env.BROWSER_ENGINE",start);
assert.ok(start>0&&end>start&&adapted.slice(start,end).includes("server.stdout.once('data',resolve)"));
adapted=adapted.slice(0,start)+"  try {\n"+adapted.slice(end);
adapted=replaceOnce(adapted,'} finally { server.kill(); }','} finally { /* no local preview server */ }');
assert.ok(!adapted.includes('server.stdout')&&!adapted.includes('server.kill()'));
const file=resolve('tools/immersive/.live-verify.cjs');assert.equal(existsSync(file),false);
try{writeFileSync(file,adapted);console.log(JSON.stringify({release,sourceSha256:createHash('sha256').update(source).digest('hex'),adaptedSha256:createHash('sha256').update(adapted).digest('hex'),changes:'public root and local preview lifecycle only; all assertions retained'}));execFileSync(process.execPath,[file],{stdio:'inherit',env:{...process.env,BROWSER_ENGINE:'chromium',REQUIRE_IMMERSIVE_GPU:'1'}});}finally{if(existsSync(file))unlinkSync(file);}
