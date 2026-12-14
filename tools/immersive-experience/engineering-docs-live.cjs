const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=process.argv[2],out=process.env.REVIEW_OUTPUT,base='1c24e47c5abb48557788ea6451f467790439300e',candidate='020a0359e4aec364b5c5553b3913864e4b311fa6',release='091f88a94b12cc3e88344c84dc727f84c546dfce',tree='82815626f5cc93bf5a4e2ec5858de544b4a4e8bc',baseTree='52e592a1a8bf550227b490637582bc06b41e2cbb';
const git=(...a)=>execFileSync('git',['-C',root,...a],{maxBuffer:20*1024*1024}),str=(...a)=>git(...a).toString().trim(),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const api=async suffix=>{const res=await fetch('https://api.github.com/repos/hfabro/operations-automation-portfolio'+(suffix?'/'+suffix:''),{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(30000)});assert.equal(res.status,200,suffix||'repository');return res.json()};
async function deployment(wait=false){for(let i=0;i<(wait?24:1);i++){const [repo,main,pages]=await Promise.all([api(''),api('branches/main'),api('pages/builds/latest')]);assert.equal(repo.id,1443678560);assert.equal(main.protected,true);assert.equal(main.commit.sha,release);if(pages.commit===release&&pages.status==='built')return {repo:repo.id,main:main.commit.sha,protected:main.protected,pages:pages.commit,status:pages.status};if(wait)await new Promise(r=>setTimeout(r,5000))}throw Error('Exact Pages deployment not ready')}
(async()=>{
 assert.equal(str('rev-parse','HEAD'),release);assert.equal(str('rev-parse','HEAD^1'),base);assert.equal(str('rev-parse','HEAD^2'),candidate);assert.equal(str('rev-parse','HEAD^{tree}'),tree);assert.equal(str('rev-parse','HEAD^2^{tree}'),tree);assert.equal(str('rev-parse','HEAD^1^{tree}'),baseTree);
 const docs=["AGENTS.md","COPYRIGHT.md","README.md","SECURITY.md","tools/immersive-experience/CONTRACT.md","tools/immersive-experience/ENGINEERING-DIRECTION.md","tools/immersive-experience/SPATIAL-DEFAULT.md","tools/immersive-experience/STATE.md","tools/redesign/STATE.md"];
 const names=str('diff','--name-only',base,release).split('\n').sort();assert.deepEqual(names,[...docs].sort());
 const treeMap=ref=>new Map(str('ls-tree','-r',ref).split('\n').map(l=>{const i=l.indexOf('\t');return [l.slice(i+1),l.slice(0,i)]}));
 const old=treeMap(base),now=treeMap(release);
 const changed=[...new Set([...old.keys(),...now.keys()])].filter(k=>old.get(k)!==now.get(k)).sort();assert.deepEqual(changed,[...docs].sort());assert.equal(old.size,780);assert.equal(now.size,781);
 const report={release,tree,base,baseTree,candidate,before:await deployment(true),changed,unchangedBlobs:772,files:[]};
 const runtime=['index.html','leadership/index.html','work/industrial-facility/index.html','work/industrial-facility/plant.js','work/industrial-facility/scene.bundle.js','work/workplace-planning/studio.html','work/workplace-planning/studio.js','work/workplace-planning/editor.js','work/workplace-planning/scene.bundle.js','scripts/spatial-default.js','enterprise/catalog-v1.json','sitemap.xml'];
 for(const p of [...docs,...runtime]){
 const expected=git('show',release+':'+p);
 if(runtime.includes(p))assert.ok(expected.equals(git('show',base+':'+p)),p+' changed');
 const res=await fetch('https://hfabro.github.io/operations-automation-portfolio/'+p+'?release=091f88a',{cache:'no-store',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(30000)});assert.equal(res.status,200,p);const actual=Buffer.from(await res.arrayBuffer());assert.ok(actual.equals(expected),p+' published bytes');report.files.push({path:p,bytes:actual.length,sha256:hash(actual),scope:docs.includes(p)?'documentation':'unchanged runtime'});
 }
 report.after=await deployment();report.passed=true;fs.writeFileSync(path.join(out,'release.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS '+docs.length+' exact published documents, '+runtime.length+' unchanged runtime files, 772 unchanged Git blobs, protected main and exact Pages before/after');
})().catch(e=>{console.error(e);process.exitCode=1});
