#!/usr/bin/env bash
# Validation-only rehearsal. No GitHub or live Pages operations.
set -euo pipefail
umask 022
out=${1:?Provide a fresh absolute output directory outside the checkout}
mkdir "$out"
mkdir "$out/evidence"
p=tools/pages-publication
readonly review=6dbc1ca188ca6f7aeadf026631db7e330f7f496f
readonly original=e3c3feead90960846f91510f415391242d85e748
readonly rollback=7056c01fb1036b9292b6124e77016e40ba4b3f17
readonly reviewed_sha256=5efadb4ecf2c9b9d5b1c0c5d5d1c71e2ebe89311749a216ee8a280e753c13e1b
readonly rollback_sha256=e2890e7440fde6fec95460265fee40774be66050d8cfa21758852f44fab209d6
for source in "$review" "$original" "$rollback"; do git merge-base --is-ancestor "$source" HEAD; done
printf 'runner revision: %s\nrunner tree: %s\n' "$(git rev-parse HEAD)" "$(git rev-parse HEAD^{tree})" > "$out/evidence/runner.txt"
node "$p/release-package.mjs" aster-production-pilot-release "$review" "$reviewed_sha256" "$out/pilot" "$out/evidence/pilot-http.json"
node "$p/release-package.mjs" strategy-clarity-release "$rollback" "$rollback_sha256" "$out/rollback" "$out/evidence/rollback-http.json"
node "$p/build.mjs" "$original" "$out/control" --pilot-staging
for kind in pilot rollback; do
  cp "$out/$kind/manifest.json" "$out/evidence/$kind-manifest.json"
  mkdir "$out/$kind/download"
  tar --dereference --hard-dereference --directory "$out/$kind/site" -cf "$out/$kind/download/artifact.tar" .
  if [[ "$kind" == pilot ]]; then profile=aster-production-pilot-release source=$review payload=$reviewed_sha256
  else profile=strategy-clarity-release source=$rollback payload=$rollback_sha256; fi
  node "$p/manual-gate.mjs" "$profile" "$source" "$payload" "$out/$kind/manifest.json"
  python3 "$p/manual-verify-tar.py" "$out/$kind/manifest.json" "$out/$kind/download" > "$out/evidence/$kind-archive.json"
done
node "$p/cache-transition/browser.cjs" "$out/pilot" "$out/control" "$out/rollback" > "$out/evidence/cache-transition.json"
node --test "$p/manual-cutover.test.mjs" | tee "$out/evidence/release-gates.txt"
