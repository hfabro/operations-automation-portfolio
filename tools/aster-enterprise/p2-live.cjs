'use strict';
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const repo='hfabro/operations-automation-portfolio',release='4ffeb2866daa676432a35e99a721d22d03432933',tree='9a99d4541c89eef1e6affd3ecca0dbdeb3e34ad7',rollback='699cb70198f010c169de961d12db543548269035',candidate='293258063c62429e0fd741925e55bca2ddd88a81',live='https://hfabro.github.io/operations-automation-portfolio/';
const api=p=>JSON.parse(execFileSync('gh',['api','repos/'+repo+'/'+p],{encoding:'utf8',timeout:30000}));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
(async()=>{
 assert.equal(git('rev-parse','HEAD'),process.env.GITHUB_SHA);
 const verify=()=>{const main=api('branches/main'),pages=api('pages/builds/latest');assert.equal(main.protected,true);assert.equal(main.commit.sha,release);assert.equal(pages.commit,release);assert.equal(pages.status,'built');};
 verify();assert.equal(git('rev-parse',release+'^{tree}'),tree);assert.equal(git('rev-parse',release+'^1'),rollback);assert.equal(git('rev-parse',release+'^2'),candidate);
 const files=['enterprise/index.html','enterprise/catalog-v1.json','enterprise/executive/index.html','enterprise/executive/executive.js','enterprise/executive/evidence.js','enterprise/executive/planning.js',...['index.html','study.css','studio.js','study.js','capacity.js','constraints.js','economics.js','fixture.js','plan-source.js','allocation.js'].map(x=>'work/industrial-planning/'+x),'work/industrial-facility/index.html','demos/cmms-lifecycle/index.html','demos/compliance-workflow/index.html','resume/david-h-fabro-resume.pdf'];
 const results=[];for(const file of files){const bytes=execFileSync('git',['show',release+':'+file],{maxBuffer:20*1024*1024});const res=await fetch(live+file+'?verify='+release,{redirect:'error',signal:AbortSignal.timeout(20000),headers:{'Cache-Control':'no-cache'}});assert.equal(res.status,200,file);assert.deepEqual(Buffer.from(await res.arrayBuffer()),bytes,file);results.push({file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}verify();console.log(JSON.stringify({release,tree,rollback,pages:'built',live:results}));console.log('PASS exact deployed revision and 20 live files.');
})().catch(error=>{console.error(error);process.exitCode=1});
