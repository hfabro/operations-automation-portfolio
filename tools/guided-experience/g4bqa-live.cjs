'use strict';
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const repo='hfabro/operations-automation-portfolio',release='699cb70198f010c169de961d12db543548269035',tree='c48975ab754da9f2002f4d07ee7fd680eb852ce9',rollback='00498c5bf6350cd516f851b7009ea5e3ae27e4e4',candidate='29b37c11e86555bd35fa117a7108efe52f9d73d2',live='https://hfabro.github.io/operations-automation-portfolio/';
const api=p=>JSON.parse(execFileSync('gh',['api','repos/'+repo+'/'+p],{encoding:'utf8',timeout:30000}));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
(async()=>{
 assert.equal(git('rev-parse','HEAD'),process.env.GITHUB_SHA);
 const verify=()=>{const main=api('branches/main'),pages=api('pages/builds/latest');assert.equal(main.protected,true);assert.equal(main.commit.sha,release);assert.equal(pages.commit,release);assert.equal(pages.status,'built');};
 verify();assert.equal(git('rev-parse',release+'^{tree}'),tree);assert.equal(git('rev-parse',release+'^1'),rollback);assert.equal(git('rev-parse',release+'^2'),candidate);
 const files=['demos/compliance-workflow/index.html','demos/compliance-workflow/demo.js','demos/compliance-workflow/demo.css','demos/compliance-workflow/independent-fixture.js','demos/compliance-workflow/model.js','demos/compliance-workflow/demo-data.js','demos/index.html','enterprise/catalog-v1.json','work/compliance-automation/index.html','demos/cmms-lifecycle/index.html','demos/ehs-control/index.html','resume/david-h-fabro-resume.pdf'];
 const results=[];for(const file of files){const bytes=execFileSync('git',['show',release+':'+file],{maxBuffer:20*1024*1024});const res=await fetch(live+file+'?verify='+release,{redirect:'error',signal:AbortSignal.timeout(20000),headers:{'Cache-Control':'no-cache'}});assert.equal(res.status,200,file);assert.deepEqual(Buffer.from(await res.arrayBuffer()),bytes,file);results.push({file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}
 verify();console.log(JSON.stringify({release,tree,rollback,pages:'built',live:results}));console.log('PASS exact deployed revision and 12 live files.');
})().catch(error=>{console.error(error);process.exitCode=1});
