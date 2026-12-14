const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=process.argv[2],out=process.env.PREFLIGHT_OUTPUT,base='520be6867f9bc710eec65711e056391130198a30',candidate='17486ef016330676e41241ef7bd7ff1cef1c9ae4',merge='0d55864dd134caca5c89059a9e01f73aeb848fa0',tree='094c1a1ca939c8a82260707a1a8c92762b21910f',baseTree='d1f96caecbd8ab7a9ec3529737aa26e2c4b90382';
const git=(...args)=>execFileSync('git',['-C',root,...args],{maxBuffer:20*1024*1024}),str=(...args)=>git(...args).toString().trim(),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const origin='https://hfabro.github.io/operations-automation-portfolio/';
const api=async suffix=>{const res=await fetch('https://api.github.com/repos/hfabro/operations-automation-portfolio'+(suffix?'/'+suffix:''),{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(30000)});assert.equal(res.status,200,suffix||'repository');return res.json()};
async function deployment(){const [repo,main,pages]=await Promise.all([api(''),api('branches/main'),api('pages/builds/latest')]);assert.equal(repo.id,1443678560);assert.equal(main.protected,true);assert.equal(main.commit.sha,base);assert.equal(pages.commit,base);assert.equal(pages.status,'built');return {repo:repo.id,main:main.commit.sha,protected:main.protected,pages:pages.commit,status:pages.status}}
(async()=>{
 assert.equal(str('rev-parse','HEAD'),merge);assert.equal(str('rev-parse','HEAD^1'),base);assert.equal(str('rev-parse','HEAD^2'),candidate);
 assert.equal(str('rev-parse','HEAD^{tree}'),tree);assert.equal(str('rev-parse','HEAD^2^{tree}'),tree);assert.equal(str('rev-parse','HEAD^1^{tree}'),baseTree);
 const diff=str('diff','--name-status','--no-renames',base,merge).split('\n');
 assert.deepEqual(diff.sort(),['M\tenterprise/catalog-v1.json','A\tleadership/index.html','A\tleadership/leadership.css','M\ttools/aster-enterprise/catalog.mjs','A\ttools/redesign/MANUFACTURING-LEADERSHIP-REVIEW.md','M\ttools/validate-sitemap.mjs'].sort());
 const p='leadership/index.html',html=git('show',merge+':'+p).toString();
 assert.match(html,/<meta name="robots" content="noindex, follow">/);assert.equal(str('rev-parse',merge+':'+p),'646e77472949e35b8e795312e184b6ad5c465501');assert.equal(str('rev-parse',merge+':leadership/leadership.css'),'5be14b130f3e1f6255ff5f5dd0f62c36de4b1fdd');
 const catalog=JSON.parse(git('show',base+':enterprise/catalog-v1.json')),next=JSON.parse(git('show',merge+':enterprise/catalog-v1.json'));const i=catalog.routes.findIndex(x=>x.family==='portfolio'&&x.url==='resume/');assert.ok(i>=0);catalog.routes.splice(i,0,{family:'portfolio',url:'leadership/'});assert.deepEqual(next,catalog);
 assert.equal(str('rev-parse',merge+':sitemap.xml'),str('rev-parse',base+':sitemap.xml'));assert.ok(!git('show',merge+':sitemap.xml').toString().includes('/leadership/'));
 const report={base,baseTree,candidate,merge,tree,diff,projection:'one portfolio route only',noindex:true,before:await deployment(),files:[]};
 for(const file of ['index.html','about/index.html','resume/index.html','enterprise/catalog-v1.json','enterprise/executive/index.html','business-intelligence/management-overview.html','work/workplace-planning/studio.html','work/workplace-planning/scene.bundle.js','sitemap.xml']){
  const expected=git('show',base+':'+file),res=await fetch(origin+file+'?preflight=17486ef',{cache:'no-store',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(30000)});
  assert.equal(res.status,200,file);const actual=Buffer.from(await res.arrayBuffer());assert.ok(actual.equals(expected),file+' live bytes');report.files.push({path:file,bytes:actual.length,sha256:hash(actual)});
 }
 report.after=await deployment();report.passed=true;fs.writeFileSync(path.join(out,'baseline.json'),JSON.stringify(report,null,2)+'\n');console.log('PASS exact scope, noindex, route-only catalog change, nine live baseline files and exact protected main/Pages twice');
})().catch(e=>{console.error(e);process.exitCode=1});
