// Validation only. Runs against two local loopback packages, never against Pages.
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {cpSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {editorialRelease,editorialProfile,asterOverviewRelease,asterOverviewProfile,verifyManifest} from './manual-gate.mjs';
import {probe,probeAsterOverview,probeLivingPlant,probeLivingPreview} from './manual-live.mjs';

const [arg,mode,...extra]=process.argv.slice(2);
assert.ok(arg && !extra.length && (mode===undefined||mode==='--recheck'));
const root=resolve(arg), evidence=mode?root:join(root,'evidence');
const here=fileURLToPath(new URL('.',import.meta.url));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const script=(f,...args)=>execFileSync(process.execPath,[join(here,f),...args],{encoding:'utf8',maxBuffer:8*1024*1024});
const json=(f,x)=>writeFileSync(f,JSON.stringify(x,null,2)+'\n',{flag:'wx'});
const pairs=[['release',editorialProfile,editorialRelease],['rollback',asterOverviewProfile,asterOverviewRelease]];
assert.equal(editorialRelease.rollbackManifestSha256,asterOverviewRelease.manifestSha256);
if(!mode) mkdirSync(evidence,{recursive:true});
const manifests=[];
for(const [kind,profile,pin] of pairs){
  const out=join(root,kind), archiveDir=join(evidence,kind);
  const manifestPath=join(evidence,kind+'-manifest.json');
  if(!mode){
    script('release-package.mjs',profile,pin.revision,pin.payloadSha256,out,join(evidence,kind+'-http.json'));
    mkdirSync(archiveDir);
    cpSync(join(out,'manifest.json'),manifestPath,{force:false,errorOnExist:true});
    execFileSync('tar',[...(process.platform==='win32'?['--force-local']:[]),
      '--dereference','--hard-dereference','--mode=u=rwX,go=rX','-cf',join(archiveDir,'artifact.tar'),'-C',join(out,'site'),'.']);
  }
  const raw=readFileSync(manifestPath);
  assert.equal(sha(raw),pin.manifestSha256,kind+' manifest bytes');
  const manifest=verifyManifest(profile,pin.revision,pin.payloadSha256,JSON.parse(raw));
  const archive=JSON.parse(execFileSync(process.env.PYTHON3||'python3',[join(here,'manual-verify-tar.py'),manifestPath,archiveDir],{encoding:'utf8'}));
  assert.equal(archive.result,'pass');assert.equal(archive.regularFiles,pin.fileCount);
  assert.equal(archive.authorTestPagesExcluded,20);
  assert.deepEqual(archive.hiddenFilesVerified,['.nojekyll','.well-known/security.txt']);
  const h=JSON.parse(readFileSync(join(evidence,kind+'-http.json')));
  assert.deepEqual([h.revision,h.payloadSha256,h.files,h.visitorHtml,h.toolPages404,h.results.length],
    [pin.revision,pin.payloadSha256,pin.fileCount,63,20,kind==='release'?521:519]);
  if(mode){
    assert.deepEqual(archive,JSON.parse(readFileSync(join(evidence,kind+'-archive.json'))));
  }else{
    json(join(evidence,kind+'-archive.json'),archive);
    const server=spawn(process.execPath,[join(here,'serve.mjs'),out],{stdio:['ignore','pipe','inherit']});
    try{
      const [line]=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Preview server exited')})]);
      const base=line.toString().trim(),audit=await probe(base,manifest);
      assert.deepEqual([audit.files,audit.aliases,audit.exclusions,audit.failures,audit.javascriptMimeChecks,audit.cssMimeChecks],[pin.fileCount,45,20,0,kind==='release'?23:22,kind==='release'?7:6]);
      const simulator=await probeLivingPlant(base,manifest), preview=await probeLivingPreview(base,manifest);
      assert.equal(simulator.routesVerified.length,4);assert.equal(preview.proof.length,4);
      assert.deepEqual(preview.factoryModules.map(x=>x.url),[pin.factoryBootstrap,pin.factoryOverview]);
      assert.ok(preview.proof.some(x=>x.path===pin.previewStylesheet));
      const aster=await probeAsterOverview(base,manifest);
      assert.equal(aster.active,true);
      assert.equal(aster.player,pin.player);
      if(kind==='rollback'){
        for(const ref of [editorialRelease.editorialCss,editorialRelease.editorialScript]){
          for(const url of [ref,ref.split('?')[0]]){
            const response=await fetch(new URL(url,base),{redirect:'manual'});
            assert.equal(response.status,404,url);
            await response.arrayBuffer();
          }
        }
      }
      json(join(evidence,kind+'-loopback.json'),{audit,simulator,preview,aster});
    }finally{server.kill();}
  }
  manifests.push(manifest);
  console.log(kind+': verified '+manifest.revision+' ('+manifest.fileCount+' files), archive '+archive.archiveTarSha256);
}
const [release,rollback]=manifests;
const additions=[editorialRelease.editorialCss,editorialRelease.editorialScript].map(ref=>ref.split('?')[0]);
assert.deepEqual(release.files.map(f=>f.path),[...rollback.files.map(f=>f.path),...additions].sort());
assert.deepEqual(release.omittedToolHtml,rollback.omittedToolHtml);
const original=new Map(rollback.files.map(f=>[f.path,f.sha256]));
const changed=release.files.filter(f=>original.has(f.path)&&original.get(f.path)!==f.sha256).map(f=>f.path);
assert.deepEqual(changed,['index.html','work/index.html']);
