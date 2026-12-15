'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const sha=/^[0-9a-f]{40}$/;
function safePath(p){return typeof p==='string'&&/^[A-Za-z0-9._/-]+$/.test(p)&&!p.startsWith('/')&&p.split('/').every(x=>x&&x!=='.'&&x!=='..');}
function validate(m){
 assert.equal(m.version,1);assert.equal(m.repository,'hfabro/operations-automation-portfolio');assert.equal(m.repositoryId,1443678560);
 for(const k of ['base','baseTree','candidate','integration','release','tree'])assert.match(m[k],sha,k);
 assert.ok(Number.isSafeInteger(m.pr)&&m.pr>0);assert.ok(Number.isSafeInteger(m.postmergeRun)&&m.postmergeRun>0);
 assert.equal(m.classification,'documentation-only');assert.ok(Array.isArray(m.scope)&&m.scope.length>0);
 const paths=m.scope.map(x=>{assert.ok(safePath(x.path)&&x.path.endsWith('.md'));assert.ok(['A','M'].includes(x.status));return x.path;});
 assert.equal(new Set(paths).size,paths.length);
 assert.ok(Number.isSafeInteger(m.baselineEntries)&&m.baselineEntries>0);assert.equal(m.releaseEntries,m.baselineEntries+m.scope.filter(x=>x.status==='A').length);
 assert.ok(Array.isArray(m.liveUnchanged)&&m.liveUnchanged.length>0&&new Set(m.liveUnchanged).size===m.liveUnchanged.length);
 assert.ok(m.liveUnchanged.every(p=>safePath(p)&&!paths.includes(p)));
 const required=['Links, policies, metadata, and scripts','Responsive behavior and accessibility','Compatibility (firefox)','Compatibility (webkit)','Connected BI contracts and purchasing journey','Workflow state, identity, and record integrity'];
 assert.deepEqual([...m.standardJobs].sort(),required.sort());return m;
}
function compareTrees(before,after,m){
 assert.equal(before.size,m.baselineEntries);assert.equal(after.size,m.releaseEntries);
 const changed=[...new Set([...before.keys(),...after.keys()])].filter(p=>before.get(p)!==after.get(p)).sort();
 assert.deepEqual(changed,m.scope.map(x=>x.path).sort());
 for(const x of m.scope){assert.equal(before.has(x.path),x.status==='M');assert.ok(after.has(x.path));const a=after.get(x.path);assert.match(a,/^100644 blob [0-9a-f]{40}$/);if(x.status==='M')assert.match(before.get(x.path),/^100644 blob [0-9a-f]{40}$/);}
 return {changed,unchanged:before.size-m.scope.filter(x=>x.status==='M').length};
}
function checkJobs(jobs,m){assert.equal(jobs.length,m.standardJobs.length);assert.deepEqual(jobs.map(j=>j.name).sort(),[...m.standardJobs].sort());for(const j of jobs){assert.equal(j.status,'completed',j.name);assert.equal(j.conclusion,'success',j.name);}return jobs.map(j=>({id:j.id,name:j.name,conclusion:j.conclusion}));}
function verifyRefs(m,repo,main,pages,pr){assert.equal(repo.id,m.repositoryId);assert.equal(repo.full_name,m.repository);assert.equal(main.protected,true);assert.equal(main.commit.sha,m.release);assert.equal(pages.commit,m.release);assert.equal(pages.status,'built');assert.equal(pr.number,m.pr);assert.equal(pr.merged,true);assert.equal(pr.merge_commit_sha,m.release);assert.equal(pr.head.sha,m.candidate);assert.equal(pr.base.ref,'main');return {repo:repo.id,main:main.commit.sha,protected:main.protected,pages:pages.commit,status:pages.status,pr:pr.number};}
async function run(root,m,out){
 validate(m);const git=(...a)=>execFileSync('git',['-C',root,...a],{maxBuffer:32*1024*1024}),str=(...a)=>git(...a).toString().trim(),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
 assert.equal(str('rev-parse','HEAD'),m.release);assert.equal(str('rev-parse','HEAD^1'),m.base);assert.equal(str('rev-parse','HEAD^2'),m.candidate);assert.equal(str('rev-parse','HEAD^{tree}'),m.tree);assert.equal(str('rev-parse','HEAD^1^{tree}'),m.baseTree);assert.equal(str('rev-parse','HEAD^2^{tree}'),m.tree);
 // Integration commit is fetched by its immutable SHA in the audit workflow, not executed.
 assert.equal(str('rev-parse',m.integration+'^{tree}'),m.tree);assert.equal(str('rev-parse',m.integration+'^1'),m.base);assert.equal(str('rev-parse',m.integration+'^2'),m.candidate);
 const treeMap=ref=>new Map(git('ls-tree','-r','-z',ref).toString('utf8').split('\0').filter(Boolean).map(l=>{const i=l.indexOf('\t');return [l.slice(i+1),l.slice(0,i)];}));
 const a=treeMap(m.base),b=treeMap(m.release),scope=compareTrees(a,b,m);
 const token=process.env.GH_TOKEN;assert.ok(token,'read-only GitHub token required');
 const api=async suffix=>{const res=await fetch('https://api.github.com/repos/'+m.repository+(suffix?'/'+suffix:''),{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(30000)});assert.equal(res.status,200,suffix);return res.json();};
 const state=async()=>verifyRefs(m,...await Promise.all([api(''),api('branches/main'),api('pages/builds/latest'),api('pulls/'+m.pr)]));
 const before=await state();const runInfo=await api('actions/runs/'+m.postmergeRun);assert.equal(runInfo.head_sha,m.release);assert.equal(runInfo.event,'push');assert.equal(runInfo.status,'completed');assert.equal(runInfo.conclusion,'success');assert.equal(runInfo.repository.id,m.repositoryId);
 const j=await api('actions/runs/'+m.postmergeRun+'/jobs?filter=latest&per_page=100');assert.equal(j.total_count,m.standardJobs.length);const jobs=checkJobs(j.jobs,m);
 const files=[];for(const p of [...m.scope.map(x=>x.path),...m.liveUnchanged]){const expected=git('show',m.release+':'+p);if(m.liveUnchanged.includes(p))assert.ok(expected.equals(git('show',m.base+':'+p)),p);const url='https://hfabro.github.io/operations-automation-portfolio/'+p+'?de02='+m.release.slice(0,12);const res=await fetch(url,{cache:'no-store',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(30000)});assert.equal(res.status,200,p);const actual=Buffer.from(await res.arrayBuffer());assert.ok(actual.equals(expected),p+' live bytes');files.push({path:p,bytes:actual.length,sha256:hash(actual)});}
 const after=await state();assert.deepEqual(after,before);
 const report={version:1,kind:'read-only-documentation-release-replay',manifest:m,scope,before,after,jobs,files,limitations:['Not owner authorization','Not independent acceptance','No browser smoke or fresh rollback in this report; separate audit step and existing receipt required'],passed:true};
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS '+scope.changed.length+' exact Markdown paths, '+scope.unchanged+' unchanged mode/blob entries, '+jobs.length+' exact postmerge jobs, '+files.length+' live byte comparisons');
}
module.exports={validate,safePath,compareTrees,checkJobs,verifyRefs};
if(require.main===module){const [root,manifest,out]=process.argv.slice(2);if(!root||!manifest||!out)throw Error('usage: node verifier.cjs checkout manifest.json output');run(root,JSON.parse(fs.readFileSync(manifest,'utf8')),out).catch(e=>{console.error(e);process.exitCode=1;});}
