#!/usr/bin/env bash
# Validation only. Builds and probes local artifacts; no GitHub or Pages operations.
set -euo pipefail
umask 022
out=$(realpath -m -- "$1")
mkdir "$out"
mkdir "$out/evidence"
p=tools/pages-publication
readonly release=12e2e237bbd0b1575f6f2715695a444b7044c15b
readonly release_payload=d6475e98c07628c26bbae61b82065b0204980e7f9c6a8385b0a06270a6cc72f0
readonly rollback=d1b2458c6dd9a6995773b12cff180f2b7b864447
readonly rollback_payload=bbf26cc36ef67530a36db855cbbcdcf6e145f62a31ff1e2dfca6a27ce4943350
for source in "$release" "$rollback"; do git merge-base --is-ancestor "$source" HEAD; done
printf 'runner revision: %s\nrunner tree: %s\n' "$(git rev-parse HEAD)" "$(git rev-parse HEAD^{tree})" > "$out/evidence/runner.txt"
node "$p/release-package.mjs" aster-production-journey-cards-release "$release" "$release_payload" "$out/release" "$out/evidence/release-http.json"
node "$p/release-package.mjs" portfolio-entry-placement-release "$rollback" "$rollback_payload" "$out/rollback" "$out/evidence/rollback-http.json"
for kind in release rollback; do
  cp "$out/$kind/manifest.json" "$out/evidence/$kind-manifest.json"
  mkdir "$out/$kind/download"
  tar --dereference --hard-dereference --directory "$out/$kind/site" -cf "$out/$kind/download/artifact.tar" .
  if [[ "$kind" == release ]]; then profile=aster-production-journey-cards-release source=$release payload=$release_payload
  else profile=portfolio-entry-placement-release source=$rollback payload=$rollback_payload; fi
  node "$p/manual-gate.mjs" "$profile" "$source" "$payload" "$out/$kind/manifest.json"
  python3 "$p/manual-verify-tar.py" "$out/$kind/manifest.json" "$out/$kind/download" > "$out/evidence/$kind-archive.json"
done
node --input-type=module - "$out" <<'JS'
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {entryPlacementHomeCss} from './tools/pages-publication/manual-gate.mjs';
import {probe} from './tools/pages-publication/manual-live.mjs';
import {verifyPilotStylesheet} from './tools/pages-publication/verify-pilot-stylesheet.mjs';
const root=process.argv[2], sha=b=>createHash('sha256').update(b).digest('hex');
const manifest=(name)=>JSON.parse(readFileSync(join(root,name,'manifest.json')));
const release=manifest('release'), rollback=manifest('rollback');
const exportEvidence=(name,value)=>writeFileSync(join(root,'evidence',name+'.json'),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
assert.equal(sha(readFileSync(join(root,'rollback','manifest.json'))),'8d62a498662d5462d5c35ab464dc749dc17f3dca0dcf7b4fe1b5eb18e511ced2');
assert.deepEqual(release.files.map(x=>x.path),rollback.files.map(x=>x.path));
assert.deepEqual(release.omittedToolHtml,rollback.omittedToolHtml);
const delta=release.files.flatMap((after,i)=>{
  const before=rollback.files[i];
  return before.sha256===after.sha256?[]:[{path:after.path,before:before.sha256,after:after.sha256,bytesDelta:after.bytes-before.bytes}];
});
assert.deepEqual(delta.map(x=>x.path),['enterprise/production-pilot/index.html','enterprise/production-pilot/pilot.css']);
assert.equal(delta.reduce((n,x)=>n+x.bytesDelta,0),3415);
exportEvidence('delta',{release:release.revision,rollback:rollback.revision,changed:delta,unchanged:379,added:0,removed:0,netBytes:306});
for(const kind of ['release','rollback']){
  const m=manifest(kind);
  const server=spawn(process.execPath,['tools/pages-publication/serve.mjs',join(root,kind)],{stdio:['ignore','pipe','inherit']});
  try{
    const [line]=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('staging server exited');})]);
    const base=line.toString().trim(), result=await probe(base,m), isRelease=kind==='release';
    assert.deepEqual([result.files,result.aliases,result.exclusions,result.javascriptMimeChecks,result.retiredRoutes,result.failures],
      [381,44,20,15,0,0]);
    assert.equal(result.results.length,isRelease?454:453);
    assert.equal(result.cssMimeChecks,isRelease?2:1);
    for(const path of ['enterprise/production-pilot/customer-delivery/','enterprise/production-pilot/customer-delivery/index.html'])
      assert.equal(result.results.find(x=>x.path===path).status,200);
    // Both packages must retain the unchanged entry-placement Home stylesheet.
    const css=entryPlacementHomeCss;
    const html=readFileSync(join(root,kind,'site/index.html'),'utf8');
    assert.ok(html.includes('href="'+css+'"'), 'Exact package must request its pinned stylesheet');
    const r=await fetch(new URL(css,base),{signal:AbortSignal.timeout(8000),redirect:'manual'});
    const contentType=r.headers.get('content-type');
    assert.equal(r.status,200);
    assert.match(contentType??'',/^text\/css(?:\s*;|$)/i);
    const digest=sha(Buffer.from(await r.arrayBuffer()));
    assert.equal(digest,m.files.find(x=>x.path==='assets/bright-home.css').sha256);
    if(isRelease){
      const receipt=await verifyPilotStylesheet(m,base);
      assert.equal(receipt.path,'enterprise/production-pilot/pilot.css?v=364fbf00c01a3b74');
      exportEvidence('release-pilot-stylesheet',receipt);
      await assert.rejects(verifyPilotStylesheet(rollback,base),{code:'ERR_ASSERTION'});
    }
    exportEvidence(kind+'-live-audit-loopback',{...result,explicitVersionedHomeCss:{path:css,status:r.status,contentType,sha256:digest}});
  }finally{server.kill();}
}
JS
