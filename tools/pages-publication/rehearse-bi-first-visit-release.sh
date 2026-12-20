#!/usr/bin/env bash
# Validation only. Builds and probes local artifacts; no GitHub or Pages operations.
set -euo pipefail
umask 022
out=$(realpath -m -- "$1")
mkdir "$out"
mkdir "$out/evidence"
p=tools/pages-publication
readonly release=6f316b65467f1854a03ff878e09ed6b6771e544a
readonly release_payload=b0c34c8fa7a01e29590bf17f8ed1af2eb03d41bae0253fbf8b7255b137a16523
readonly rollback=e18040b0e13cd9b3f5963d5a05b53e1f501bebf1
readonly rollback_payload=40750e62ba314311675a7099131c08fef5e180518bb303f49bf5305985cc1d96
for source in "$release" "$rollback"; do git merge-base --is-ancestor "$source" HEAD; done
printf 'runner revision: %s\nrunner tree: %s\n' "$(git rev-parse HEAD)" "$(git rev-parse HEAD^{tree})" > "$out/evidence/runner.txt"
node "$p/release-package.mjs" portfolio-bi-first-visit-release "$release" "$release_payload" "$out/release" "$out/evidence/release-http.json"
node "$p/release-package.mjs" portfolio-first-visit-release "$rollback" "$rollback_payload" "$out/rollback" "$out/evidence/rollback-http.json"
for kind in release rollback; do
  cp "$out/$kind/manifest.json" "$out/evidence/$kind-manifest.json"
  mkdir "$out/$kind/download"
  tar --dereference --hard-dereference --directory "$out/$kind/site" -cf "$out/$kind/download/artifact.tar" .
  if [[ "$kind" == release ]]; then profile=portfolio-bi-first-visit-release source=$release payload=$release_payload
  else profile=portfolio-first-visit-release source=$rollback payload=$rollback_payload; fi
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
assert.equal(sha(readFileSync(join(root,'rollback','manifest.json'))),'fcc186db02a9e30699a6327113643adcf023bb379fa1a4b301f303805b7ccbf3');
assert.deepEqual(release.files.map(x=>x.path),rollback.files.map(x=>x.path));
assert.deepEqual(release.omittedToolHtml,rollback.omittedToolHtml);
const delta=release.files.flatMap((after,i)=>{
  const before=rollback.files[i];
  return before.sha256===after.sha256?[]:[{path:after.path,before:before.sha256,after:after.sha256,bytesDelta:after.bytes-before.bytes}];
});
const previous=JSON.parse(readFileSync('tools/pages-publication/bi-first-visit/public-delta.json','utf8'));
assert.deepEqual(delta.map(x=>x.path),previous.changed.map(x=>x.path));
assert.equal(delta.length,33);
assert.equal(delta.reduce((n,x)=>n+x.bytesDelta,0),1351);
exportEvidence('delta',{release:release.revision,rollback:rollback.revision,changed:delta,unchanged:348,added:0,removed:0,netBytes:1351});
for(const kind of ['release','rollback']){
  const m=manifest(kind);
  const server=spawn(process.execPath,['tools/pages-publication/serve.mjs',join(root,kind)],{stdio:['ignore','pipe','inherit']});
  try{
    const [line]=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('staging server exited');})]);
    const base=line.toString().trim(), result=await probe(base,m), isRelease=kind==='release';
    assert.deepEqual([result.files,result.aliases,result.exclusions,result.javascriptMimeChecks,result.retiredRoutes,result.failures],
      [381,44,20,isRelease?15:12,0,0]);
    assert.equal(result.results.length,isRelease?453:450);
    assert.equal(result.cssMimeChecks,1);
    for(const path of ['enterprise/production-pilot/customer-delivery/','enterprise/production-pilot/customer-delivery/index.html'])
      assert.equal(result.results.find(x=>x.path===path).status,200);
    // Both BI release and exact first-visit rollback retain the reviewed Home stylesheet.
    const css=firstVisitHomeCss;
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
