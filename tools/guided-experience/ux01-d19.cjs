'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(process.argv[2]),out=process.env.UX_OUTPUT,sha=b=>createHash('sha256').update(b).digest('hex'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),write=(p,s)=>fs.writeFileSync(path.join(root,p),s),git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8'}).trim(),run=(...a)=>console.log(execFileSync(process.execPath,a,{cwd:root,encoding:'utf8'}));
const one=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b);};
const old='2b9a4ad591d723b0',oldHash='2b9a4ad591d723b0014a039f65be1e83009955ea3f1b079d3458ac0b874cb313',view='scripts/factory-views/management.js',boot='scripts/factory-bootstrap.js',helper='tools/factory-bootstrap-path.cjs';
run('tools/build-bi-pages.mjs');run('tools/guided-experience/cf02-generate-views.mjs');
assert.deepEqual(git('diff','--name-only').split('\n').sort(),['business-intelligence/management-overview.html',view,'tools/bi-public-manifest.json'].sort());
const digest=sha(fs.readFileSync(path.join(root,view))),version=digest.slice(0,16);
write(boot,one(read(boot),"import('./factory-views/management.js')","import('./factory-views/management.js?v="+version+"')"));
const bootHash=sha(fs.readFileSync(path.join(root,boot))),bootVersion=bootHash.slice(0,16);
write(helper,one(read(helper),old,bootVersion));
const refs=git('grep','-l',old,'--','enterprise','tools').split('\n').filter(p=>!p.endsWith('WORK-RECEIPTS.md')&&p!==helper&&p!=='tools/bi-public-manifest.json');
for(const p of refs){let s=read(p);s=s.replaceAll(oldHash,bootHash).replaceAll(old,bootVersion);write(p,s);}
const directView=git('grep','-l','factory-views/management.js','--','tools').split('\n').filter(p=>p&&!p.endsWith('WORK-RECEIPTS.md'));
console.log('D19_VIEW_FIXTURE_INVENTORY '+JSON.stringify(directView));
for(const p of directView){let s=read(p);console.log('D19_VIEW_REFS '+JSON.stringify({path:p,lines:s.split('\n').filter(x=>x.includes('factory-views/management.js'))}));}
run('tools/build-bi-pages.mjs');run('tools/aster-enterprise/build.mjs');run('tools/guided-experience/cf02-generate-views.mjs');
run('tools/build-bi-pages.mjs','--check');run('tools/aster-enterprise/build.mjs','--check');run('tools/guided-experience/cf02-generate-views.mjs','--check');
assert.equal(sha(fs.readFileSync(path.join(root,view))),digest);
console.log('D19_VERSIONS '+JSON.stringify({view:digest,bootstrap:bootHash,viewVersion:version,bootVersion,refs}));
git('diff','--check');
for(const p of git('diff','--name-only').split('\n')){const b=fs.readFileSync(path.join(root,p));const rec={path:p,sha:sha(b),blob:git('hash-object',p),size:b.length};console.log('D19_GENERATED '+JSON.stringify(rec));const dest=path.join(out,'generated',p);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,b);}
