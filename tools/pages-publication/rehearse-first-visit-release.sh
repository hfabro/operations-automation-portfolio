#!/usr/bin/env bash
# Validation only. Builds and probes local artifacts; no GitHub or Pages operations.
set -euo pipefail
umask 022
out=$(realpath -m -- "$1")
mkdir "$out"
mkdir "$out/evidence"
p=tools/pages-publication
readonly release=e18040b0e13cd9b3f5963d5a05b53e1f501bebf1
readonly release_payload=40750e62ba314311675a7099131c08fef5e180518bb303f49bf5305985cc1d96
readonly rollback=161e46a7c2e691ffc1db6d555b0dbce649345424
readonly rollback_payload=1750513297d214808b2705e238e47cc7de6df449275148a02e3755c1c974d339
for source in "$release" "$rollback"; do git merge-base --is-ancestor "$source" HEAD; done
printf 'runner revision: %s\nrunner tree: %s\n' "$(git rev-parse HEAD)" "$(git rev-parse HEAD^{tree})" > "$out/evidence/runner.txt"
node "$p/release-package.mjs" portfolio-first-visit-release "$release" "$release_payload" "$out/release" "$out/evidence/release-http.json"
node "$p/release-package.mjs" aster-production-customer-delivery-release "$rollback" "$rollback_payload" "$out/rollback" "$out/evidence/rollback-http.json"
for kind in release rollback; do
  cp "$out/$kind/manifest.json" "$out/evidence/$kind-manifest.json"
  mkdir "$out/$kind/download"
  tar --dereference --hard-dereference --directory "$out/$kind/site" -cf "$out/$kind/download/artifact.tar" .
  if [[ "$kind" == release ]]; then profile=portfolio-first-visit-release source=$release payload=$release_payload
  else profile=aster-production-customer-delivery-release source=$rollback payload=$rollback_payload; fi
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
import {firstVisitHomeCss} from './tools/pages-publication/manual-gate.mjs';
import {probe} from './tools/pages-publication/manual-live.mjs';
const root=process.argv[2], sha=b=>createHash('sha256').update(b).digest('hex');
const manifest=(name)=>JSON.parse(readFileSync(join(root,name,'manifest.json')));
const release=manifest('release'), rollback=manifest('rollback');
const exportEvidence=(name,value)=>writeFileSync(join(root,'evidence',name+'.json'),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
assert.equal(sha(readFileSync(join(root,'rollback','manifest.json'))),'ce6dbd3a15cf73d2ee2d31e393ecc95b3e784ab63aa9791f3dbce06b0f989fd1');
assert.deepEqual(release.files.map(x=>x.path),rollback.files.map(x=>x.path));
assert.deepEqual(release.omittedToolHtml,rollback.omittedToolHtml);
const delta=release.files.flatMap((after,i)=>{
  const before=rollback.files[i];
  return before.sha256===after.sha256?[]:[{path:after.path,before:before.sha256,after:after.sha256,bytesDelta:after.bytes-before.bytes}];
});
const previous=JSON.parse(readFileSync('tools/pages-publication/first-visit/public-delta.json','utf8'));
assert.deepEqual(delta.map(x=>x.path),[...previous.changed.map(x=>x.path),'assets/bright-home.css'].sort());
assert.equal(delta.length,40);
assert.equal(delta.reduce((n,x)=>n+x.bytesDelta,0),2000);
exportEvidence('delta',{release:release.revision,rollback:rollback.revision,changed:delta,unchanged:341,added:0,removed:0,netBytes:2000});
for(const kind of ['release','rollback']){
  const m=manifest(kind);
  const server=spawn(process.execPath,['tools/pages-publication/serve.mjs',join(root,kind)],{stdio:['ignore','pipe','inherit']});
  try{
    const [line]=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('staging server exited');})]);
    const base=line.toString().trim(), result=await probe(base,m), isRelease=kind==='release';
    assert.deepEqual([result.files,result.aliases,result.exclusions,result.javascriptMimeChecks,result.retiredRoutes,result.failures],
      [381,44,20,isRelease?12:10,0,0]);
    assert.equal(result.results.length,isRelease?450:447);
    if(isRelease)assert.equal(result.cssMimeChecks,1);
    for(const path of ['enterprise/production-pilot/customer-delivery/','enterprise/production-pilot/customer-delivery/index.html'])
      assert.equal(result.results.find(x=>x.path===path).status,200);
    // Rollback retains the old HTML's version query. Do not change the
    // historical production probe's behavior for the current live profile.
    const css=isRelease?firstVisitHomeCss:'assets/bright-home.css?v=20261217.d31';
    const html=readFileSync(join(root,kind,'site/index.html'),'utf8');
    assert.ok(html.includes('href="'+css+'"'), 'Exact package must request its pinned stylesheet');
    const r=await fetch(new URL(css,base),{signal:AbortSignal.timeout(8000),redirect:'manual'});
    const contentType=r.headers.get('content-type');
    assert.equal(r.status,200);
    assert.match(contentType??'',/^text\/css(?:\s*;|$)/i);
    const digest=sha(Buffer.from(await r.arrayBuffer()));
    assert.equal(digest,m.files.find(x=>x.path==='assets/bright-home.css').sha256);
    exportEvidence(kind+'-live-audit-loopback',{...result,explicitVersionedHomeCss:{path:css,status:r.status,contentType,sha256:digest}});
  }finally{server.kill();}
}
JS
