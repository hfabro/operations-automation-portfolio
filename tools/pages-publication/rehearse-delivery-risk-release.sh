#!/usr/bin/env bash
# Validation only. Builds and probes local artifacts; no GitHub or Pages operations.
set -euo pipefail
umask 022
out=$(realpath -m -- "$1")
mkdir "$out"
mkdir "$out/evidence"
p=tools/pages-publication
readonly release=06e8e69a98027682144c246f5db05d54464fcd6c
readonly release_payload=1c59419fa3a3300a4b5a927ab06fb810301c6f2efffd955bda85ac7ae5e04d07
readonly rollback=ed74b4beaf72b98aaa88894f3804b5e0839d6e26
readonly rollback_payload=d76f86af918adf4bddb12260d5fc00d4295b115f752fcc55d1d74f28f163d01e
for source in "$release" "$rollback"; do git merge-base --is-ancestor "$source" HEAD; done
printf 'runner revision: %s\nrunner tree: %s\n' "$(git rev-parse HEAD)" "$(git rev-parse HEAD^{tree})" > "$out/evidence/runner.txt"
node "$p/release-package.mjs" aster-production-delivery-risk-release "$release" "$release_payload" "$out/release" "$out/evidence/release-http.json"
node "$p/release-package.mjs" aster-production-disruption-release "$rollback" "$rollback_payload" "$out/rollback" "$out/evidence/rollback-http.json"
node "$p/delivery-risk-staging/verify-delta.mjs" "$out/release" "$out/rollback" > "$out/evidence/delta.json"
for kind in release rollback; do
  cp "$out/$kind/manifest.json" "$out/evidence/$kind-manifest.json"
  mkdir "$out/$kind/download"
  tar --dereference --hard-dereference --directory "$out/$kind/site" -cf "$out/$kind/download/artifact.tar" .
  if [[ "$kind" == release ]]; then profile=aster-production-delivery-risk-release source=$release payload=$release_payload
  else profile=aster-production-disruption-release source=$rollback payload=$rollback_payload; fi
  node "$p/manual-gate.mjs" "$profile" "$source" "$payload" "$out/$kind/manifest.json"
  python3 "$p/manual-verify-tar.py" "$out/$kind/manifest.json" "$out/$kind/download" > "$out/evidence/$kind-archive.json"
done
node --input-type=module - "$out" <<'JS'
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {probe} from './tools/pages-publication/manual-live.mjs';
const root=process.argv[2], route='enterprise/production-pilot/delivery-risk/';
for (const kind of ['release','rollback']) {
  const folder=join(root,kind);
  const server=spawn(process.execPath,['tools/pages-publication/serve.mjs',folder],{stdio:['ignore','pipe','inherit']});
  try {
    const [line]=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('staging server exited');})]);
    const result=await probe(line.toString().trim(),JSON.parse(readFileSync(join(folder,'manifest.json'),'utf8')));
    writeFileSync(join(root,'evidence',kind+'-live-audit-loopback.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
    assert.equal(result.failures,0);
    const release=kind==='release';
    assert.deepEqual([result.files,result.aliases,result.exclusions,result.javascriptMimeChecks,result.retiredRoutes],
      release?[378,43,20,8,0]:[375,42,20,6,2]);
    for (const path of [route,route+'index.html']) assert.equal(result.results.find(x=>x.path===path).status,release?200:404);
  } finally { server.kill(); }
}
JS
