# Portfolio Home Focus release profile

This proposal packages the exact merged PR #149 source with no visitor-byte changes. It does not authorize merging this profile or dispatching the production workflow.

| | Release | Immediate rollback |
| --- | --- | --- |
| Profile | portfolio-home-focus-release | aster-living-plant-preview-release |
| Source | 049b2333324a6f9681326aa2d7aae73738d3607e | 72a8d0be553a4c2e5cd7637335452f83d2d2a62e |
| Payload SHA-256 | e5904040f6b09b8f96a6a6277a2453f883157b7eecd2cf26d92163935e1851ef | 96ff732e6a900303c25f72dc66feb7c2ebb384e15217dc6d6db46dcaa5a29a16 |
| Visitor inventory | 397 files / 63 HTML pages | 397 files / 63 HTML pages |

Rollback matches Pages deployment 8710831740. PR #148 was merged but not deployed and is not the immediate rollback. Reverify the deployment, reviewed workflow revision, required checks, and GitHub Pages approval gate before any release disposition.

- Both manifests rebuilt with their pinned digests, both GNU tar archives passed, and both packages passed the 518-probe staged HTTP audit (20 excluded authoring and test URLs). All 37 checked live responses matched the rollback bytes, including all 35 paths changed in the candidate.
- A local 390 px Chromium rehearsal alternated between these two exact packages on one origin without clearing the cache. Current HTML was fetched on each visit; the older stylesheet and modules remained cached. The release used the new versioned asset URLs and placed Play beside the preview, and rollback restored the previous layout. The actual preview and both simulator starts worked in both directions.
- The proposed live auditor retains existing checks and verifies the preview stylesheet, factory bootstrap and mounted overview at their exact new URLs, including MIME and bytes. The production workflow only adds a profile option; owner, main, first-attempt, same-run artifact, and environment protections are unchanged.

Next: independent review and any requested non-deploying hosted validation. Integration and production dispatch need separate dispositions. After an authorized deployment, verify the live audit and smoke-test the homepage and both simulator entry paths. If recovery is authorized, reselect the exact rollback tuple and verify the prior homepage and entry paths. Real Pages cache behavior is not established by the local rehearsal.
