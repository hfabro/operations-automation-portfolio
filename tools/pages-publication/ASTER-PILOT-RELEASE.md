# Aster Works production pilot · isolated release proposal

[Director scope](https://github.com/hfabro/operations-automation-portfolio/commit/dfcc9f99ecbe45c70a2ab65d7e1fd547452e7569) · [reviewed cache correction](https://github.com/hfabro/operations-automation-portfolio/commit/6dbc1ca188ca6f7aeadf026631db7e330f7f496f) · [unchanged pilot evidence](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50445919147). This branch changes only release engineering. Its own commit is not the publication source, and it has no release authority.

| Profile | Exact content source | Git tree | Ordered payload SHA-256 | Inventory |
|---|---|---|---|---|
| aster-production-pilot-release | 6dbc1ca188ca6f7aeadf026631db7e330f7f496f | 8f96c6deb623297c296241588ee59284e3e57555 | 5efadb4ecf2c9b9d5b1c0c5d5d1c71e2ebe89311749a216ee8a280e753c13e1b | 371 files, 59 HTML pages, 20 tool HTML exclusions |
| strategy-clarity-release | 7056c01fb1036b9292b6124e77016e40ba4b3f17 | c2e633116d3756d9f579dc3e77964b5db56bd269 | e2890e7440fde6fec95460265fee40774be66050d8cfa21758852f44fab209d6 | 367 files, 58 HTML pages, 19 tool HTML exclusions and pilot URL 404 |

The historical allowlist remains byte-identical. The new profile pins the exact overlay digest (6ab243d6cffb6a1d9666eb29f2b897e0711d13b25e0256d3e6e63669ff389b88), the base inventory plus four exact visitor paths, and the base exclusions plus the exact pilot author index. An overlay build alone never qualifies. The release wrapper only selects it for the exact pilot tuple and rechecks the resulting manifest. All four prior profiles retain original tuples, inventories, hidden files and exclusions. The tar verifier checks each archived path against the gate-verified manifest and verifies limits, size, hash and mode. Unexpected, missing, duplicate, and nonregular members are rejected.

## Local receipts

[Limits, manifest identities, archive hashes, HTTP and cache receipts](evidence/aster-pilot-release-rehearsal.json). Both exact packages passed on Linux. The pilot had 450 artifact HTTP probes and the rollback 434, including the pilot 404. The archive proofs include both hidden files. Chromium reproduced the stale-link negative control and passed promotion, same-document entry, warm rollback and no-script entry. The gate rejected wrong source/tree/policy/payload, crossed manifests and archives, and missing or extra members.

## Proposed hosted check, not started

After independent review and approval, run one non-deploying Ubuntu job at the exact release engineering commit. Fetch full history of pinned sources, restrict repository permissions to contents read, disable checkout credential persistence, and use no Pages environment, deploy permission or Pages artifact. Run:

```sh
npm install --prefix "$RUNNER_TEMP/aster-qa" --no-save --package-lock=false --ignore-scripts playwright@1.62.1
"$RUNNER_TEMP/aster-qa/node_modules/.bin/playwright" install --with-deps --only-shell chromium
export NODE_PATH="$RUNNER_TEMP/aster-qa/node_modules"
bash tools/pages-publication/rehearse-aster-release.sh "$RUNNER_TEMP/aster-release-proof"
```

Retain runner identity, both exact manifests, archive and HTTP reports, rejection tests and the warm-cache result in an ordinary evidence artifact outside the site. Reuse the accepted pilot's browser matrix. The original stage is the failure control; the fixed successor and rollback use the same loopback origin without clearing caches. This is not a live Pages observation.

## Only after separate exact production approval

The proposed workflow retains the existing owner, main-only, first-attempt and protected Pages environment checks. Both packaging and the post-deploy rebuild use the same exact profile. Verify protections and the normal release checks at the reviewed integration tree before seeking approval; preserve the same-run verified artifact identity.

1. Verify the deployed bytes, aliases and all 20 exclusions. The automated live audit also requires JavaScript Content-Type and exact hashes for both pilot modules and the versioned bootstrap and overview URLs.
2. In Chromium, open Aster Works from a fresh browser and from one that had visited the prior release. Wait for the mounted overview, confirm one working pilot link, run a schedule and return. Do not clear the cache, force refresh or disable caching. Also check no-script entry and return and CA-01 entry. Record actual browser/CDN results separately from the loopback rehearsal.
3. If live checks fail, stop closure and preserve failures. Recover only with a separately approved strategy-clarity-release dispatch through the existing owner gate, never root publishing. Recheck 367 files, 58 pages, the original 19 exclusions, pilot 404, CA-01, and removal of the pilot link for returning visitors.

**Next step owner: Codex.** Independently review the exact candidate and local evidence, then decide whether to seek approval for the Linux validation-only job. No hosted run, PR, merge, workflow activation, deployment or rollback has been performed.
