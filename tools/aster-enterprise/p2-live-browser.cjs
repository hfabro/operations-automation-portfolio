// Execute exact maintained browser assertions, adapting only transport and local preview lifecycle.
'use strict';
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{mkdtempSync,writeFileSync,rmSync}=require('node:fs'),{join}=require('node:path'),{tmpdir}=require('node:os'),{createHash}=require('node:crypto');
const release='4ffeb2866daa676432a35e99a721d22d03432933',tree='9a99d4541c89eef1e6affd3ecca0dbdeb3e34ad7',root='https://hfabro.github.io/operations-automation-portfolio/';
assert.equal(execFileSync('git',['rev-parse',release+'^{tree}'],{encoding:'utf8'}).trim(),tree);
const temp=mkdtempSync(join(tmpdir(),'p2-live-'));
function replaceOnce(s,old,next){assert.equal(s.split(old).length,2,'transport anchor '+old);return s.replace(old,next);}
try{
 for(const name of ['p2-browser.cjs','e4-browser.cjs']){
  const source=execFileSync('git',['show',release+':tools/aster-enterprise/'+name],{encoding:'utf8'});
  let adapted=replaceOnce(source,"const root = 'http://127.0.0.1:' + port + mount + '/';","const root = '"+root+"';");
  const match=adapted.match(/  const server\s*=\s*spawn\(process\.execPath,\[join\(__dirname,'\.\.\/serve\.mjs'\)\],\{\n[\s\S]*?\n  \}\);/);
  assert.ok(match,'exact preview lifecycle');adapted=replaceOnce(adapted,match[0],'');
  adapted=replaceOnce(adapted,"    await once(server.stdout,'data');",'');
  adapted=replaceOnce(adapted,' server.kill();','');
  assert.ok(!adapted.includes('server.stdout')&&!adapted.includes('server.kill()'));
  const file=join(temp,name);writeFileSync(file,adapted);
  console.log(JSON.stringify({name,release,sourceSha256:createHash('sha256').update(source).digest('hex'),adaptedSha256:createHash('sha256').update(adapted).digest('hex'),changes:'live root; remove local server start/wait/stop; all maintained assertions retained'}));
  execFileSync(process.execPath,[file],{stdio:'inherit',env:{...process.env,BROWSER_ENGINE:'chromium'}});
 }
}finally{rmSync(temp,{recursive:true,force:true})}
