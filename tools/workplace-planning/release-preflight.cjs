// Read-only exact revision release preflight; no publication.
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=process.argv[2],out=process.env.PREFLIGHT_OUTPUT,base='8830a4b9f4046ce3e92265eb94289c60b7abf012',candidate='69d8b0218482ca226f26728287b47e7ae12ad1db',merge='95584bc79c987d80b1144849be9204a24fcaa61c',tree='d1f96caecbd8ab7a9ec3529737aa26e2c4b90382',baseTree='7cc8f760af92bca736dc6bb53ec5f965124a089d';
const git=(...args)=>execFileSync('git',['-C',root,...args],{maxBuffer:20*1024*1024});
const str=(...args)=>git(...args).toString().trim();
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const expected=[".github/workflows/validate.yml","tools/workplace-planning/FRAME-RECOVERY-STUDY.md","tools/workplace-planning/browser.cjs","tools/workplace-planning/editor-browser.cjs","tools/workplace-planning/frame-recovery-browser.cjs","tools/workplace-planning/renovation-browser.cjs","tools/workplace-planning/scene.js","tools/workplace-planning/walkthrough-browser.cjs","work/workplace-planning/editor.js","work/workplace-planning/scene.bundle.js","work/workplace-planning/studio.html","work/workplace-planning/studio.js"];
const origin='https://hfabro.github.io/operations-automation-portfolio/';
const api=async suffix=>{
 const response=await fetch('https://api.github.com/repos/hfabro/operations-automation-portfolio'+(suffix?'/'+suffix:''),{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(30000)});
 assert.equal(response.status,200,suffix||'repository metadata');return response.json();
};
async function deployment(){
 const [repo,main,pages]=await Promise.all([api(''),api('branches/main'),api('pages/builds/latest')]);
 assert.equal(repo.id,1443678560);assert.equal(main.protected,true);assert.equal(main.commit.sha,base);assert.equal(pages.commit,base);assert.equal(pages.status,'built');
 return {repository:repo.id,main:main.commit.sha,protected:main.protected,pages:pages.commit,status:pages.status};
}
(async()=>{
 assert.equal(str('rev-parse','HEAD'),merge);assert.equal(str('rev-parse','HEAD^1'),base);assert.equal(str('rev-parse','HEAD^2'),candidate);
 assert.equal(str('rev-parse','HEAD^{tree}'),tree);assert.equal(str('rev-parse','HEAD^2^{tree}'),tree);assert.equal(str('rev-parse','HEAD^1^{tree}'),baseTree);
 const diff=str('diff','--name-status','--no-renames',base,merge).split('\n').map(line=>line.split('\t'));
 assert.deepEqual(diff.map(x=>x[1]).sort(),expected);assert.ok(diff.every(x=>['M','A'].includes(x[0])));
 const prefix='work/workplace-planning/';
 const bundle=git('show',merge+':'+prefix+'scene.bundle.js');
 assert.equal(bundle.length,584483);assert.equal(hash(bundle),'c0cff38abc64c689c385b64b8490a033037a187cfb8987766a2c1443752e390d');
 assert.equal(str('rev-parse',merge+':'+prefix+'scene.bundle.js'),'d3c36543299232f51a020f73eb5803f0f7c48503');
 assert.equal(str('rev-parse',merge+':tools/workplace-planning/scene.js'),'8d34df6ddb8e65e14d028a3c9be6c8831c6233be');
 const unchanged=[prefix+'THREE-LICENSE.txt',prefix+'model.js',prefix+'spatial.js','tools/immersive/build-scene.mjs','index.html','business-intelligence/management-overview.html'];
 for(const p of unchanged)assert.equal(str('rev-parse',merge+':'+p),str('rev-parse',base+':'+p),p);
 const chain=[['studio.html','studio.js?v=20261214.frame1'],['studio.js','./editor.js?v=20261214.frame1'],['editor.js','./scene.bundle.js?v=20261214.frame1']];
 for(const [p,needle] of chain)assert.ok(git('show',merge+':'+prefix+p).toString().includes(needle),p);
 const report={candidate,merge,tree,base,baseTree,diff,unchanged,version:'20261214.frame1',bundle:{bytes:bundle.length,sha256:hash(bundle)},before:await deployment(),files:[]};
 for(const p of [prefix+'studio.html',prefix+'studio.js',prefix+'editor.js',prefix+'scene.bundle.js',prefix+'THREE-LICENSE.txt','index.html','business-intelligence/management-overview.html','tools/immersive-experience/STATE.md','tools/redesign/STATE.md']){
  const expectedBytes=git('show',base+':'+p);
  const response=await fetch(origin+p+'?preflight=69d8b02',{cache:'no-store',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(30000)});
  assert.equal(response.status,200,p);const actual=Buffer.from(await response.arrayBuffer());assert.ok(actual.equals(expectedBytes),p+' live bytes');
  report.files.push({path:p,bytes:actual.length,sha256:hash(actual)});
 }
 report.after=await deployment();report.passed=true;fs.writeFileSync(path.join(out,'baseline.json'),JSON.stringify(report,null,2)+'\n');
 console.log('PASS exact parents, twelve paths, bundle, version, unchanged boundaries and protected main/Pages twice; nine live byte matches');
})().catch(e=>{console.error(e);process.exitCode=1});
