// Read-only live deployment receipt; no writes to production or journals.
'use strict';
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const repo='hfabro/operations-automation-portfolio',release='00498c5bf6350cd516f851b7009ea5e3ae27e4e4',tree='f20b636a0ebdcd18770de146445f8fcc4359caaa',rollback='985652de60675c04316d10f8dfb79d6140d38e94',candidate='a5f7cebd477d77fe23fe0fb27bb5c890bfbe1a68',live='https://hfabro.github.io/operations-automation-portfolio/';
const api=p=>JSON.parse(execFileSync('gh',['api','repos/'+repo+'/'+p],{encoding:'utf8',timeout:30000}));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
(async()=>{
 assert.equal(git('rev-parse','HEAD'),process.env.GITHUB_SHA);
 const verify=()=>{const main=api('branches/main'),pages=api('pages/builds/latest');assert.equal(main.protected,true);assert.equal(main.commit.sha,release);assert.equal(pages.commit,release);assert.equal(pages.status,'built');};
 verify();
 assert.equal(git('rev-parse',release+'^{tree}'),tree);assert.equal(git('rev-parse',release+'^1'),rollback);assert.equal(git('rev-parse',release+'^2'),candidate);
 const files=['demos/cmms-lifecycle/index.html','demos/cmms-lifecycle/demo.js','demos/cmms-lifecycle/demo.css','demos/cmms-lifecycle/model.js','demos/cmms-lifecycle/demo-data.js','scripts/demo-guide.js','scripts/demo-workspace.js','demos/building-operations/index.html','demos/compliance-workflow/index.html','resume/david-h-fabro-resume.pdf'];
 const results=[];
 for(const file of files){const bytes=execFileSync('git',['show',release+':'+file],{maxBuffer:20*1024*1024});const response=await fetch(live+file+'?verify='+release,{redirect:'error',signal:AbortSignal.timeout(20000),headers:{'Cache-Control':'no-cache'}});assert.equal(response.status,200,file);assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes,file);results.push({file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}
 verify();console.log(JSON.stringify({release,tree,rollback,pages:'built',live:results}));console.log('PASS exact deployed revision and 10 live files.');
})().catch(error=>{console.error(error);process.exitCode=1});
