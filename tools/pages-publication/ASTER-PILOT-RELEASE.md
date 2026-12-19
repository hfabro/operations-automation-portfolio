# Aster Works production pilot · isolated release proposal

[Replacement scope](https://github.com/hfabro/operations-automation-portfolio/commit/a53aa1c340cf5cc968bfef408d688d371296acf0) · [corrected public-route audit](https://github.com/hfabro/operations-automation-portfolio/commit/e0b24eb5ea7538263a11a30d35787b94c0b8d46c) · [prior hosted proof](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50496079981). This packaging-only successor does not change the pilot source or grant release authority. Its own commit is not the publication source.

| Profile | Exact content source | Git tree | Ordered payload SHA-256 | Inventory |
|---|---|---|---|---|
| aster-production-pilot-release | e0b24eb5ea7538263a11a30d35787b94c0b8d46c | 2a3324607c9598bc78ff1d3e8b7994a3e194afd5 | 94d939346e97a1148779b5b794b3ff6f2dec167f2e0139b5adc175e5839f5e43 | 371 files, 59 HTML pages, 20 tool HTML exclusions |
| strategy-clarity-release | 7056c01fb1036b9292b6124e77016e40ba4b3f17 | c2e633116d3756d9f579dc3e77964b5db56bd269 | e2890e7440fde6fec95460265fee40774be66050d8cfa21758852f44fab209d6 | 367 files, 58 HTML pages, 19 tool HTML exclusions and pilot URL 404 |

The historical allowlist remains byte-identical. The new profile pins the exact overlay digest (6ab243d6cffb6a1d9666eb29f2b897e0711d13b25e0256d3e6e63669ff389b88), the base inventory plus four exact visitor paths, and the base exclusions plus the exact pilot author index. An overlay build alone never qualifies. The release wrapper only selects it for the exact pilot tuple and rechecks the resulting manifest. All four prior profiles retain original tuples, inventories, hidden files and exclusions. The tar verifier checks each archived path against the gate-verified manifest and verifies limits, size, hash and mode. Unexpected, missing, duplicate, and nonregular members are rejected.

## Replacement scope and evidence

Only the published enterprise/catalog-v1.json changes from the previous
371-file pilot; the pilot route is audited but stays noindex and out of the
sitemap. The other 370 public files, both policies, and the entire 367-file
rollback are unchanged. The new catalog SHA-256 is
c3f0a1c06dd0629c795ff1b63153fd1e500c46bc2564febea8a059014bba99ed.
The original pilot tuple is now ineligible under the active profile. Keep
the [prior local receipt](evidence/aster-pilot-release-rehearsal.json) and
[hosted artifact 17313415315](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50496079981/artifacts/17313415315)
as historical evidence for the prior payload and unchanged browser behavior.
Neither proves hosted validation of the replacement bytes.

## Focused validation for the exact integration tree

1. Verify the successor's sole parent and packaging-only diff. Check the
   release gate pins the corrected source, tree and payload, the old tuple
   is rejected, and the rollback tuple is unchanged. Rebuild the pilot and
   rollback with the release wrapper and run the GNU tar archive verifier.
   Compare the manifests with the original hosted receipts: same inventory,
   one changed catalog row and an identical rollback manifest. Probe the
   catalog response and exact bytes, noindex/sitemap policy, and rollback
   pilot 404. The local full rehearsal also rechecks the original stale
   cache control, promotion and rollback.
2. After Codex review and authorization of the exact PR head, verify the
   PR preview tree matches the reviewed integration tree and compile all
   required checks for that revision. Prior browser results support the
   unchanged visitor code but do not replace exact-tree required checks.
3. If separately authorized for a hosted packaging check, verify both
   pinned packages in one read-only Ubuntu job using the exact reviewed
   runner revision, full source history, GNU tar and no persisted checkout
   credentials. Retain the compared exact manifests, catalog hash/route
   assertion, archive and HTTP receipts, and run identity as ordinary
   evidence only. Do not reuse the completed one-shot tag. No Pages
   environment, Pages artifact, deployment permission or live assertion.

## Only after separate exact production approval

The proposed workflow retains the existing owner, main-only, first-attempt and protected Pages environment checks. Both packaging and the post-deploy rebuild use the same exact profile. Verify protections and the normal release checks at the reviewed integration tree before seeking approval; preserve the same-run verified artifact identity.

1. Verify the deployed bytes, aliases and all 20 exclusions. The automated live audit also requires JavaScript Content-Type and exact hashes for both pilot modules and the versioned bootstrap and overview URLs.
2. In Chromium, open Aster Works from a fresh browser and from one that had visited the prior release. Wait for the mounted overview, confirm one working pilot link, run a schedule and return. Do not clear the cache, force refresh or disable caching. Also check no-script entry and return and CA-01 entry. Record actual browser/CDN results separately from the loopback rehearsal.
3. If live checks fail, stop closure and preserve failures. Recover only with a separately approved strategy-clarity-release dispatch through the existing owner gate, never root publishing. Recheck 367 files, 58 pages, the original 19 exclusions, pilot 404, CA-01, and removal of the pilot link for returning visitors.

**Next step owner: Codex.** Independently review the exact candidate and local evidence, before updating PR #138 or seeking separate hosted authorization. No new hosted run, PR update, merge, workflow activation, deployment or rollback has been performed.
