const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=process.argv[2],out=process.env.PREFLIGHT_OUTPUT,base='091f88a94b12cc3e88344c84dc727f84c546dfce',candidate='927b9a3bb57284c2486d7093b6764dc7009b00bd',merge='233caea994ef9d66a23a6c79aae231efe34409d3',tree='f15e4ea9ed2bbaa0ce2b83668671d78b7a391e0e',baseTree='82815626f5cc93bf5a4e2ec5858de544b4a4e8bc';
const git=(...a)=>execFileSync('git',['-C',root,...a],{maxBuffer:20*1024*1024}),str=(...a)=>git(...a).toString().trim(),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const api=async suffix=>{const res=await fetch('https://api.github.com/repos/hfabro/operations-automation-portfolio'+(suffix?'/'+suffix:''),{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(30000)});assert.equal(res.status,200,suffix||'repository');return res.json()};
async function deployment(){const [repo,main,pages]=await Promise.all([api(''),api('branches/main'),api('pages/builds/latest')]);assert.equal(repo.id,1443678560);assert.equal(main.protected,true);assert.equal(main.commit.sha,base);assert.equal(pages.commit,base);assert.equal(pages.status,'built');return {repo:repo.id,main:main.commit.sha,protected:main.protected,pages:pages.commit,status:pages.status}}
(async()=>{
 assert.equal(str('rev-parse','HEAD'),merge);assert.equal(str('rev-parse','HEAD^1'),base);assert.equal(str('rev-parse','HEAD^2'),candidate);assert.equal(str('rev-parse','HEAD^{tree}'),tree);assert.equal(str('rev-parse','HEAD^2^{tree}'),tree);assert.equal(str('rev-parse','HEAD^1^{tree}'),baseTree);
 const diff=str('diff','--name-status','--no-renames',base,merge).split('\n').sort();assert.deepEqual(diff,["A\ttools/immersive-experience/ed-01/ED-01A-RESULT.md","A\ttools/immersive-experience/ed-01/ED-01B-CONTRACT.md","A\ttools/immersive-experience/ed-01/ED-01B-RESULT.md","M\ttools/immersive/VALIDATION.md","M\ttools/immersive/scene.js","M\twork/industrial-facility/index.html","M\twork/industrial-facility/plant.js","M\twork/industrial-facility/scene.bundle.js"].sort());
 const treeMap=ref=>new Map(str('ls-tree','-r',ref).split('\n').map(l=>{const i=l.indexOf('\t');return [l.slice(i+1),l.slice(0,i)]}));
 const before=treeMap(base),after=treeMap(merge);
 const changed=[...new Set([...before.keys(),...after.keys()])].filter(k=>before.get(k)!==after.get(k)).sort();
 assert.deepEqual(changed,diff.map(x=>x.split('\t')[1]).sort());assert.ok(changed.every(p=>after.has(p)));
 const report={base,baseTree,candidate,merge,tree,diff,counts:[before.size,after.size],unchangedBlobs:before.size-5,before:await deployment(),files:[]};
 assert.equal(before.size,781);assert.equal(after.size,784);
 assert.equal(hash(git('show',merge+':work/industrial-facility/scene.bundle.js')),'20a0ccf389744f50340cd2f0c611aa4101151e6545b2bd54a6612cf389343ed1');
 const html=str('show',merge+':work/industrial-facility/index.html'),entry=str('show',merge+':work/industrial-facility/plant.js');
 assert.ok(html.includes('plant.js?v=20261215.ed01b'));assert.ok(entry.includes('scene.bundle.js?v=20261215.ed01b'));
 const baselineDocs=changed.filter(p=>before.has(p));
 const publicFiles=['index.html','leadership/index.html','work/industrial-facility/index.html','work/industrial-facility/scene.bundle.js','work/workplace-planning/studio.html','work/workplace-planning/scene.bundle.js','scripts/spatial-default.js','enterprise/catalog-v1.json','sitemap.xml'];
 for(const p of new Set([...baselineDocs,...publicFiles,'work/industrial-facility/model.js','work/industrial-facility/services.js','work/industrial-facility/evidence.js'])){
 const expected=git('show',base+':'+p),res=await fetch('https://hfabro.github.io/operations-automation-portfolio/'+p+'?preflight=927b9a3',{cache:'no-store',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(30000)});assert.equal(res.status,200,p);const actual=Buffer.from(await res.arrayBuffer());assert.ok(actual.equals(expected),p+' baseline live bytes');report.files.push({path:p,bytes:actual.length,sha256:hash(actual)});
 }
 for(const p of changed.filter(p=>!before.has(p))){
 const res=await fetch('https://hfabro.github.io/operations-automation-portfolio/'+p+'?preflight=927b9a3',{cache:'no-store',signal:AbortSignal.timeout(30000)});assert.equal(res.status,404,p+' not published yet');
 }
 report.after=await deployment();report.passed=true;fs.writeFileSync(path.join(out,'baseline.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS exact ED-01B eight-path scope, bundle/cache identity, '+report.files.length+' live baseline bytes and protected main/Pages twice');
})().catch(e=>{console.error(e);process.exitCode=1});
