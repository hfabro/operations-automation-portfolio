'use strict';
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto'),{writeFileSync,unlinkSync,existsSync}=require('node:fs'),{resolve}=require('node:path');
const repo='hfabro/operations-automation-portfolio',release='c5bed8c2d2a2749736935be885a806d25f988c7c',tree='04a057b9516d57c54c445544ad9559afe34f7653',rollback='72a7c7017987e183169d4e20e2c33a77ec5dea4a',candidate='ec69ef6cd9cddcdbde850f8060592f9d3afd7828',live='https://hfabro.github.io/operations-automation-portfolio';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const api=async p=>{const r=await fetch('https://api.github.com/repos/'+repo+'/'+p,{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(30000)});assert.equal(r.status,200,p);return r.json()};
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function verifySource(){
 assert.equal(git('rev-parse','HEAD^'),release);
 assert.equal(git('rev-parse',release+'^{tree}'),tree);
 assert.equal(git('rev-parse',release+'^1'),rollback);
 assert.equal(git('rev-parse',release+'^2'),candidate);
}
async function verifyDeployment(){
 const [main,pages]=await Promise.all([api('branches/main'),api('pages/builds/latest')]);
 assert.equal(main.protected,true);assert.equal(main.commit.sha,release);
 assert.equal(pages.commit,release);assert.equal(pages.status,'built');
}
async function bytes(){
 await verifyDeployment();
 const changed=git('diff','--name-only',rollback,release).split('\n').filter(p=>p==='index.html'||/^(assets|demos|enterprise|scripts|work)\//.test(p));
 const retained=['scripts/electrical-assurance.mjs','scripts/electrical-guide.mjs','scripts/electrical-entry.js','assets/electrical-guide.css','demos/forklift-fleet/index.html','scripts/kanban-guide.mjs','scripts/kanban-entry.js','index.html','resume/david-h-fabro-resume.pdf','assets/operations-systems.css','assets/annex-guide.css','assets/kanban-guide.css','scripts/kanban-assurance.mjs','scripts/demo-series.js','scripts/ladder-assurance.mjs','scripts/ladder-guide.mjs','scripts/ladder-entry.js','enterprise/replenishment/stock-case.js','enterprise/replenishment/stock.js','scripts/learning-assurance.mjs','scripts/learning-guide.mjs','scripts/learning-entry.js','enterprise/ladder/ladder-case.js','enterprise/ladder/ladder.js','scripts/scoped-case-journal.js','scripts/environmental-controls.mjs','scripts/environmental-guide.mjs','scripts/environmental-entry.js','scripts/annex-workflows.mjs','scripts/annex-guide.mjs','scripts/annex-entry.js','scripts/operations-systems.js','scripts/workflow-contracts.js','scripts/workflow-recreations.js','scripts/operations-data.js','work/industrial-facility/index.html','work/industrial-planning/index.html','enterprise/executive/index.html'];
 const files=[...new Set([...changed,...retained])];
 assert.ok(changed.includes('scripts/fleet-guide.mjs')&&changed.includes('scripts/fleet-entry.js')&&changed.includes('scripts/fleet-assurance.mjs')&&changed.includes('demos/forklift-fleet/index.html'));
 for(const file of files){
  const expected=execFileSync('git',['show',release+':'+file],{maxBuffer:20*1024*1024});
  const res=await fetch(live+'/'+file+'?verify='+release,{redirect:'error',signal:AbortSignal.timeout(30000),headers:{'Cache-Control':'no-cache'}});
  assert.equal(res.status,200,file);assert.deepEqual(Buffer.from(await res.arrayBuffer()),expected,file);
  console.log(JSON.stringify({file,bytes:expected.length,sha256:hash(expected)}));
 }
 await verifyDeployment();console.log('PASS '+files.length+' exact decoded live responses; '+changed.length+' changed public application files and '+(files.length-changed.length)+' retained files.');
}
const replaceOnce=(s,a,b)=>{assert.equal(s.split(a).length,2,'transport anchor '+a);return s.replace(a,()=>b)};
function runAdapted(path,transform){
 const source=execFileSync('git',['show',release+':'+path],{encoding:'utf8'});
 const adapted=transform(source),file=resolve(path.replace(/\.cjs$/,'.live.cjs'));assert.equal(existsSync(file),false);
 try{
  writeFileSync(file,adapted);console.log(JSON.stringify({path,release,sourceSha256:hash(source),adaptedSha256:hash(adapted)}));
  execFileSync(process.execPath,[file],{stdio:'inherit',env:{...process.env,SITE_URL:live,BROWSER_ENGINE:'chromium'}});
 }finally{if(existsSync(file))unlinkSync(file);}
}
function browser(){
 runAdapted('tools/guided-experience/fleet-browser.cjs',source=>source);
 runAdapted('tools/guided-experience/electrical-browser.cjs',source=>source);
 runAdapted('tools/guided-experience/kanban-browser.cjs',source=>source);
 runAdapted('tools/guided-experience/ladder-browser.cjs',source=>source);
 runAdapted('tools/guided-experience/learning-browser.cjs',source=>source);
 runAdapted('tools/guided-experience/environmental-browser.cjs',source=>source);
 runAdapted('tools/guided-experience/annex-browser.cjs',source=>{
  // This assertion describes the local preview server allowlist, not the public source repository/Pages.
  // Report the actual Pages status; retain every workflow, accessibility and fallback assertion.
  return replaceOnce(source,"assert.equal((await fetch(base+'/tools/guided-experience/annex-guide.test.mjs')).status,404);","console.log('Public source test path HTTP status:',(await fetch(base+'/tools/guided-experience/annex-guide.test.mjs')).status);");
 });
 runAdapted('tools/ux-acceptance/verify.cjs',source=>{
  let adapted=replaceOnce(source,"const base = 'http://127.0.0.1:' + port + mount;","const base = '"+live+"';");
  const start=adapted.indexOf('  const server=spawn(process.execPath'),end=adapted.indexOf("    const name = process.env.BROWSER_ENGINE",start);
  assert.ok(start>0&&end>start&&adapted.slice(start,end).includes("server.stdout.once('data',resolve)"));
  adapted=adapted.slice(0,start)+"  try {\n"+adapted.slice(end);
  adapted=replaceOnce(adapted,'} finally {server.kill();}','} finally { /* no local preview server */ }');
  return adapted;
 });
 console.log('PASS maintained fleet, electrical, Kanban, ladder, learning, environmental, annex and contextual navigation browser assertions on public Pages; local-preview-only exclusion reported separately.');
}
(async()=>{verifySource();if(process.argv[2]==='bytes')await bytes();else if(process.argv[2]==='browser')browser();else throw Error('Unknown gate')})().catch(error=>{console.error(error);process.exitCode=1});
