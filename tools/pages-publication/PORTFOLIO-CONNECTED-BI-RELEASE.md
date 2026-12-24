# Connected BI operations-center release — private preparation

The approved production baseline is merge 0cfb1b24fcb196e35a85aeefbacc85d43c59b5bc (tree ae9e931d3c1f6289c938784da4747e6c7caf792a; Pages deployment 8813876512 successful; current remote main verified). The new candidate integrates the operating center, model-backed responsibility desks, source-linked management priorities, AP intake, aging matrix and eight contextual visuals. One optimized original pump image is newly admitted; 62 existing visitor paths change, no visitor paths are removed. Existing model rules, scenarios, seeds, Living Plant native bundles, and both homepage videos remain byte-identical. Native screenshots were delivered to the user for review. Hosted validation and explicit owner release approval are still required.

| Profile | Exact source | Files/pages | Payload SHA-256 |
|---|---|---|---|
| portfolio-connected-bi-release | 2b66842d5233c9e7cebba21fba5f4410397d1e6d | 454 / 67 | 697361626ec07b3d25e132f639e34d23efcaf401f476de8e6cc968d03098822c |
| portfolio-connected-bi-recovery | 0cfb1b24fcb196e35a85aeefbacc85d43c59b5bc | 453 / 67 | 8f0bffbc3c6b2f6ef12a872b79b1a84ecd2d9731522c2752d9e1d11ec4a0ec5e |

Candidate and recovery manifests, tree and asset pins are recorded in their exact evidence JSON files. Recovery reconstructs the current live visitor bytes (not an earlier visual candidate). The new profile uses the explicit one-file BI artwork overlay; old packaging modes and all previous profiles remain supported. The workflow change adds only the two reviewed profile names to the choice list. It does not change the owner or environment gates, permissions, required CI or deployment behavior.

Local receipt: 583 candidate and 582 recovery HTTP checks; both profiles passed the full live-style probes for their exact staged bytes, including 57 candidate and 50 recovery BI-specific checks. Recovery has no pump resource or contextual artwork markup. Current public deployment bytes independently matched all 453 files, 48 aliases, 20 exclusions and BI recovery checks, zero failures. Node on this computer required the trusted system CA; TLS verification remains enabled. The legacy Pages-build endpoint is not authoritative for workflow deployments; the latest github-pages deployment record is 8813876512 with successful status on 0cfb1b2. A 390px local warm-cache ordinary-navigation rehearsal verified recovery -> candidate -> recovery on a single origin: pinned bootstrap/workspace versions, correct operating-center heading and current/example records, loaded actual pump visual on candidate, absent on recovery, zero page errors.

Reproduce from full Git checkout, Node 24, GNU tar and Python 3:
```sh
node tools/pages-publication/release-package.mjs portfolio-connected-bi-release 2b66842d5233c9e7cebba21fba5f4410397d1e6d 697361626ec07b3d25e132f639e34d23efcaf401f476de8e6cc968d03098822c ./fresh-bi ./bi-http.json
node tools/pages-publication/release-package.mjs portfolio-connected-bi-recovery 0cfb1b24fcb196e35a85aeefbacc85d43c59b5bc 8f0bffbc3c6b2f6ef12a872b79b1a84ecd2d9731522c2752d9e1d11ec4a0ec5e ./fresh-recovery ./recovery-http.json
node --test tools/pages-publication/manual-cutover.test.mjs
# CAND and REC are the resulting exact manifest paths; set PLAYWRIGHT_MODULE and BROWSER_CHANNEL for local browser.
node tools/pages-publication/connected-bi-warm-cache.cjs
```

Final full historical/current archive regression: 3/3 top-level tests passed in 177.4 seconds. All 28 exact profiles rebuilt and archived, both new tuples and manifest inventories verified, archive cross-substitution rejected. Exact current candidate and recovery passed live-style checks; existing historical validation remains intact. No public push, PR, workflow dispatch, merge or deployment has been started. Next: verify remote main and exact head, obtain explicit owner authorization, push and validate exact PR, merge normally only after all 12 premerge gates pass, confirm postmerge results and use existing gated workflow with the exact release tuple. Retain the exact recovery profile and verify live bytes, native BI workflow and artwork after publication. Do not deploy substituted revisions. Physical-device and independent human acceptance remain separate.

