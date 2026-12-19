#!/usr/bin/env bash
set -euo pipefail
umask 022

out=${1:?Provide a fresh output directory outside the checkout}
mkdir "$out"
readonly stage=e3c3feead90960846f91510f415391242d85e748
readonly rollback=7056c01fb1036b9292b6124e77016e40ba4b3f17
readonly stage_tree=799b209ef51f85f309f388324d6928e31c1c1aff
readonly rollback_tree=c2e633116d3756d9f579dc3e77964b5db56bd269
readonly stage_digest=6110660af02c9b65f9d1dcaf7da2f7a8217af74e95fb2ca7d5b6d9525caaed15
readonly rollback_digest=e2890e7440fde6fec95460265fee40774be66050d8cfa21758852f44fab209d6
readonly stage_policy=6ab243d6cffb6a1d9666eb29f2b897e0711d13b25e0256d3e6e63669ff389b88
readonly rollback_policy=fe7dbe6d0a39b9ec86ad8d47318ce0a5e5c2efb539f8a3efa6408ccb4ff821b5

test "$(git rev-parse "$stage^{tree}")" = "$stage_tree"
test "$(git rev-parse "$rollback^{tree}")" = "$rollback_tree"
git merge-base --is-ancestor "$stage" HEAD
git merge-base --is-ancestor "$rollback" HEAD
mkdir "$out/receipts"
node tools/pages-publication/build.mjs "$stage" "$out/staged" --pilot-staging
node tools/pages-publication/build.mjs "$rollback" "$out/rollback"

for kind in staged rollback; do
  if [[ "$kind" == staged ]]; then
    source_sha=$stage tree=$stage_tree policy=$stage_policy payload=$stage_digest files=371 pages=59 omitted=20
    flags=(--pilot-staging)
  else
    source_sha=$rollback tree=$rollback_tree policy=$rollback_policy payload=$rollback_digest files=367 pages=58 omitted=19
    flags=()
  fi
  manifest="$out/$kind/manifest.json"
  jq -e --arg s "$source_sha" --arg t "$tree" --arg a "$policy" --arg x "$payload" \
    --argjson f "$files" --argjson p "$pages" --argjson o "$omitted" \
    '.version == 1 and .revision == $s and .tree == $t and .payloadSha256 == $x and
     .allowlistSha256 == $a and .fileCount == $f and .htmlPages == $p and (.omittedToolHtml | length) == $o' \
    "$manifest" >/dev/null
  cp "$manifest" "$out/receipts/$kind-manifest.json"
  node tools/pages-publication/verify.mjs "$out/$kind" "${flags[@]}" > "$out/receipts/$kind-http.json"
  tar --dereference --hard-dereference --directory "$out/$kind/site" -cf "$out/receipts/$kind.tar" .
  python3 tools/pages-publication/hosted-pilot/verify-archive.py \
    "$manifest" "$out/receipts/$kind.tar" "$kind" | tee "$out/receipts/$kind-archive.json"
done

node tools/pages-publication/manual-gate.mjs strategy-clarity-release "$rollback" "$rollback_digest" "$out/rollback/manifest.json"
if node tools/pages-publication/build.mjs "$stage" "$out/unapproved-default" > "$out/receipts/default-rejection.log" 2>&1; then
  echo 'Default path unexpectedly accepted the stage-only source' >&2
  exit 1
fi
grep -F 'unreviewed file in publication scope: enterprise/production-pilot/index.html' "$out/receipts/default-rejection.log"
