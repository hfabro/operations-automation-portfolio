const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=process.argv[2],out=process.env.PREFLIGHT_OUTPUT,base='1c24e47c5abb48557788ea6451f467790439300e',candidate='020a0359e4aec364b5c5553b3913864e4b311fa6',merge='03c96465a164ec1e22bc2b13083813cdcbddba53',tree='82815626f5cc93bf5a4e2ec5858de544b4a4e8bc',baseTree='52e592a1a8bf550227b490637582bc06b41e2cbb';
const git=(...a)=>execFileSync('git',['-C',root,...a],{maxBuffer:20*1024*1024}),str=(...a)=>git(...a).toString().trim(),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const api=async suffix=>{const res=await fetch('https://api.github.com/repos/hfabro/operations-automation-portfolio'+(suffix?'/'+suffix:''),{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(30000)});assert.equal(res.status,200,suffix||'repository');return res.json()};
async function deployment(){const [repo,main,pages]=await Promise.all([api(''),api('branches/main'),api('pages/builds/latest')]);assert.equal(repo.id,1443678560);assert.equal(main.protected,true);assert.equal(main.commit.sha,base);assert.equal(pages.commit,base);assert.equal(pages.status,'built');return {repo:repo.id,main:main.commit.sha,protected:main.protected,pages:pages.commit,status:pages.status}}
(async()=>{
 assert.equal(str('rev-parse','HEAD'),merge);assert.equal(str('rev-parse','HEAD^1'),base);assert.equal(str('rev-parse','HEAD^2'),candidate);assert.equal(str('rev-parse','HEAD^{tree}'),tree);assert.equal(str('rev-parse','HEAD^2^{tree}'),tree);assert.equal(str('rev-parse','HEAD^1^{tree}'),baseTree);
 const diff=str('diff','--name-status','--no-renames',base,merge).split('\n').sort();assert.deepEqual(diff,["M\tAGENTS.md","M\tCOPYRIGHT.md","M\tREADME.md","M\tSECURITY.md","M\ttools/immersive-experience/CONTRACT.md","A\ttools/immersive-experience/ENGINEERING-DIRECTION.md","M\ttools/immersive-experience/SPATIAL-DEFAULT.md","M\ttools/immersive-experience/STATE.md","M\ttools/redesign/STATE.md"].sort());
 const treeMap=ref=>new Map(str('ls-tree','-r',ref).split('\n').map(l=>{const i=l.indexOf('\t');return [l.slice(i+1),l.slice(0,i)]}));
 const before=treeMap(base),after=treeMap(merge);
 const changed=[...new Set([...before.keys(),...after.keys()])].filter(k=>before.get(k)!==after.get(k)).sort();
 assert.deepEqual(changed,diff.map(x=>x.split('\t')[1]).sort());assert.ok(changed.every(p=>p.endsWith('.md')&&after.has(p)));
 const report={base,baseTree,candidate,merge,tree,diff,counts:[before.size,after.size],unchangedBlobs:before.size-8,before:await deployment(),files:[]};
 const baselineDocs=changed.filter(p=>before.has(p));
 const publicFiles=['index.html','leadership/index.html','work/industrial-facility/index.html','work/industrial-facility/scene.bundle.js','work/workplace-planning/studio.html','work/workplace-planning/scene.bundle.js','scripts/spatial-default.js','enterprise/catalog-v1.json','sitemap.xml'];
 for(const p of [...baselineDocs,...publicFiles]){
 const expected=git('show',base+':'+p),res=await fetch('https://hfabro.github.io/operations-automation-portfolio/'+p+'?preflight=020a035',{cache:'no-store',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(30000)});assert.equal(res.status,200,p);const actual=Buffer.from(await res.arrayBuffer());assert.ok(actual.equals(expected),p+' baseline live bytes');report.files.push({path:p,bytes:actual.length,sha256:hash(actual)});
 }
 const newDoc=await fetch('https://hfabro.github.io/operations-automation-portfolio/tools/immersive-experience/ENGINEERING-DIRECTION.md?preflight=020a035',{cache:'no-store',signal:AbortSignal.timeout(30000)});assert.equal(newDoc.status,404,'unpublished new contract');report.newDocBefore=newDoc.status;
 report.after=await deployment();report.passed=true;fs.writeFileSync(path.join(out,'baseline.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS exact nine-document scope, unchanged application blobs, '+report.files.length+' live baseline bytes and protected main/Pages twice');
})().catch(e=>{console.error(e);process.exitCode=1});
