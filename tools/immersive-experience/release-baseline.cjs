// Current protected baseline verification only; no publication.
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=process.argv[2],base='69b8a3d91b2cbf42d1f8aaeaa98f5aa7811bcef5',origin='https://hfabro.github.io/operations-automation-portfolio/';
const out=process.env.PREFLIGHT_OUTPUT;
const api=async suffix=>{
 const response=await fetch('https://api.github.com/repos/hfabro/operations-automation-portfolio/'+suffix,{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(30000)});
 assert.equal(response.status,200,suffix);return response.json();
};
async function deployment(){
 const [main,pages]=await Promise.all([api('branches/main'),api('pages/builds/latest')]);
 assert.equal(main.protected,true);assert.equal(main.commit.sha,base);assert.equal(pages.commit,base);assert.equal(pages.status,'built');
 return {main:main.commit.sha,protected:main.protected,pagesCommit:pages.commit,pagesStatus:pages.status};
}
(async()=>{
 const report={scope:'representative existing deployed file byte comparisons, exact Pages/main before and after; no deployment',baseline:base,files:[],before:await deployment()};
 for(const file of ['index.html','styles.css','assets/demo-workspace.css','work/repair-or-replace/index.html','work/repair-or-replace/capital.js','work/facility-utility-tracing/index.html','demos/cmms-lifecycle/index.html','business-intelligence/management-overview.html','resume/index.html','assets/showcase/aster-hall-r2.jpg']){
  const expected=execFileSync('git',['-C',root,'show',base+':'+file],{maxBuffer:20*1024*1024});
  const response=await fetch(origin+file,{cache:'no-store',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(30000)});
  assert.equal(response.status,200,file);const actual=Buffer.from(await response.arrayBuffer());
  assert.ok(actual.equals(expected),file+' deployed bytes');
  report.files.push({path:file,bytes:actual.length,sha256:crypto.createHash('sha256').update(actual).digest('hex')});
 }
 report.after=await deployment();report.passed=true;
 fs.writeFileSync(path.join(out,'live-baseline.json'),JSON.stringify(report,null,2)+'\n');
 console.log('PASS exact protected main and Pages before and after;',report.files.length,'live files equal baseline');
})().catch(e=>{console.error(e);process.exitCode=1});
