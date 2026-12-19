#!/usr/bin/env bash
# Validation only. Builds and probes local artifacts; no GitHub or Pages operations.
set -euo pipefail
umask 022
out=$(realpath -m -- "$1")
mkdir "$out"
mkdir "$out/evidence"
p=tools/pages-publication
readonly release=161e46a7c2e691ffc1db6d555b0dbce649345424
readonly release_payload=1750513297d214808b2705e238e47cc7de6df449275148a02e3755c1c974d339
readonly rollback=5df0027f4c9fc3e797f916a15e85ef9b25677d0c
readonly rollback_payload=fa06d018071a8cda2fe039f8ef50a8891f4475e2a1cc9aca8fb08767b80af6db
for source in "$release" "$rollback"; do git merge-base --is-ancestor "$source" HEAD; done
printf 'runner revision: %s\nrunner tree: %s\n' "$(git rev-parse HEAD)" "$(git rev-parse HEAD^{tree})" > "$out/evidence/runner.txt"
node "$p/release-package.mjs" aster-production-customer-delivery-release "$release" "$release_payload" "$out/release" "$out/evidence/release-http.json"
node "$p/release-package.mjs" aster-production-delivery-risk-release "$rollback" "$rollback_payload" "$out/rollback" "$out/evidence/rollback-http.json"
node "$p/customer-delivery-staging/verify-delta.mjs" "$out/release" "$out/rollback" > "$out/evidence/delta.json"
for kind in release rollback; do
  cp "$out/$kind/manifest.json" "$out/evidence/$kind-manifest.json"
  mkdir "$out/$kind/download"
  tar --dereference --hard-dereference --directory "$out/$kind/site" -cf "$out/$kind/download/artifact.tar" .
  if [[ "$kind" == release ]]; then profile=aster-production-customer-delivery-release source=$release payload=$release_payload
  else profile=aster-production-delivery-risk-release source=$rollback payload=$rollback_payload; fi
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
const root=process.argv[2], route='enterprise/production-pilot/customer-delivery/';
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
      release?[381,44,20,10,0]:[378,43,20,8,2]);
    for (const path of [route,route+'index.html']) assert.equal(result.results.find(x=>x.path===path).status,release?200:404);
  } finally { server.kill(); }
}
JS
