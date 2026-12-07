/* Read-only preflight. No waiting for release, no production writes. */
'use strict';
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const repo='hfabro/operations-automation-portfolio',BASE='985652de60675c04316d10f8dfb79d6140d38e94',HEAD='a5f7cebd477d77fe23fe0fb27bb5c890bfbe1a68',TREE='f20b636a0ebdcd18770de146445f8fcc4359caaa',OLDTREE='70b36abf660a1d09d5d2c57a846e11e1bdf57989',INTEGRATION='0ba863c3d514e79eb193273af5e18b23932aa513',LIVE='https://hfabro.github.io/operations-automation-portfolio/';
const api=p=>JSON.parse(execFileSync('gh',['api','repos/'+repo+'/'+p],{encoding:'utf8',timeout:30000}));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const hash=b=>createHash('sha256').update(b).digest('hex');
(async()=>{
 assert.equal(git('rev-parse','HEAD'),process.env.GITHUB_SHA);
 const main=api('branches/main'),pr=api('pulls/65'),pages=api('pages/builds/latest'),integration=api('git/commits/'+INTEGRATION),head=api('git/commits/'+HEAD),base=api('git/commits/'+BASE);
 assert.equal(main.commit.sha,BASE);assert.equal(main.protected,true);assert.equal(base.tree.sha,OLDTREE);
 assert.equal(pr.head.sha,HEAD);assert.equal(pr.base.sha,BASE);assert.equal(pr.draft,true);assert.equal(pr.merged,false);
 assert.equal(pr.merge_commit_sha,INTEGRATION);assert.equal(head.tree.sha,TREE);assert.equal(integration.tree.sha,TREE);assert.deepEqual(integration.parents.map(x=>x.sha),[BASE,HEAD]);
 assert.equal(pages.commit,BASE);assert.equal(pages.status,'built');
 const run=api('actions/runs/47877963712');assert.equal(run.status,'completed');assert.equal(run.conclusion,'success');assert.equal(run.head_sha,HEAD);
 const jobs=api('actions/runs/47877963712/jobs?per_page=100').jobs;assert.equal(jobs.length,6);assert.ok(jobs.every(j=>j.conclusion==='success'));
 const files=['demos/cmms-lifecycle/index.html','demos/cmms-lifecycle/demo.js','demos/cmms-lifecycle/demo.css','demos/cmms-lifecycle/demo-data.js','demos/building-operations/index.html','demos/building-operations/demo.js','demos/compliance-workflow/index.html','resume/david-h-fabro-resume.pdf'];
 const results=[];
 for(const file of files){
  const expected=execFileSync('git',['show',BASE+':'+file],{maxBuffer:20*1024*1024});
  const r=await fetch(LIVE+file+'?verify='+BASE,{redirect:'error',signal:AbortSignal.timeout(20000),headers:{'Cache-Control':'no-cache'}});
  assert.equal(r.status,200,file);const bytes=Buffer.from(await r.arrayBuffer());assert.deepEqual(bytes,expected,file);
  results.push({file,sha256:hash(bytes),bytes:bytes.length});
 }
 assert.equal(api('branches/main').commit.sha,BASE);assert.equal(api('pages/builds/latest').commit,BASE);
 console.log(JSON.stringify({ok:true,baseline:BASE,baselineTree:OLDTREE,pages:pages.status,candidate:HEAD,integration:INTEGRATION,tree:TREE,jobs:jobs.length,live:results}));
 console.log('PASS: fresh exact Pages baseline and release preflight; no publication performed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
