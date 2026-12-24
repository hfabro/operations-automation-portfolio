# Seventeen project experiences: exact release and recovery

The owner authorized preparation, validation, merge and deployment on 2026-12-24, subject to successful release checks. This profile pins the completed 17-project visitor payload, not a new design.

| Profile | Source | Visitor files / HTML | Payload SHA-256 |
| --- | --- | --- | --- |
| portfolio-experience-release | a1c961352e8265e1d618b0507faa209c9dccf260 | 453 / 67 | 6ac375f1f31b3f92da9841847dc409e9f526480776b35e2e5690916ff41dfd7f |
| portfolio-experience-recovery | c9ec35bef810c5fa1b7fd0a335cc274dc0b94a8a | 416 / 64 | ba1b5ed10417160d21f98f923fb68afd7ce72c1adecf46ae3da0dd9261174a0c |

All 12 jobs in [hosted validation 51485333490](https://github.com/hfabro/operations-automation-portfolio/actions/runs/51485333490) passed on the pinned candidate. The profile commit changes no visitor files. The exact source from the accepted live Pages deployment 8786035981 is retained; the pre-cutover live probe verified all 416 files, 46 directory aliases, 20 author/test exclusions, inherited Living Plant/preview/overview checks and 39 candidate-only URLs returning 404. Recovery is pinned independently, not a substitute revision with matching contents.

Both profiles rebuilt their exact manifest and passed GNU tar verification including both hidden files and all 20 exclusions. Local HTTP inventory 581 candidate and 541 recovery checks passed. Archive receipts (local archive bytes): candidate b68b9ff943800af0b329f09cf7e1ba2f7784ee5cd1c6a8017447b14dbda734e4; recovery 72278d1599163895a09f19204b065d771c13a65e20645859dac179c551f169fc. Existing 34 visitor route cases and 82 same-origin rollback checks apply without change. Source manifests and path sets are pinned by the evidence files in this directory. The new live probe retains cinematic checks and adds exact MIME and byte checks for new/revised experience assets; recovery tests every candidate-only path and directory alias.

## Cutover controls

Use the existing main-only manual cutover workflow, exact profile, source and payload. Preserve all approval, ancestry, artifact identity, archive and live gates. Do not publish until the release-profile PR exact-head validation passes and its merge ancestry and unchanged visitor bytes are confirmed. Record the deployment and live verification results. If live verification fails, do not declare successful cutover; investigate cache propagation and use only the pinned recovery under the established owner approval process. No production settings changes.

All demonstrations remain independent fictional management exercises; no real systems or data are connected. This release does not replace the native Living Plant simulator or the approved homepage videos.

The complete local manual-cutover regression suite passed all three top-level tests, covering all 24 pinned profiles, rejected invalid tuples, corrupt archives and cross-profile substitution, existing media and MIME checks, new experience resource checks, and candidate-only retirement on recovery. Browser evidence remains on the pinned visitor commit.

## Portable policy seal correction

The first hosted cutover (51494872397) rejected the package before publishing: Windows had checked out experience-staging.json with CRLF while Linux uses LF. The literal policy hash therefore differed. Pin LF with .gitattributes and replace only the release-policy digest with 044e2a2b45528ece3137c35b0f6bcf9d8c07558c799b4c32e942e8952ecac2f7. Rebuilt manifest matches every field of the original sealed manifest except allowlistSha256, including all 453 file rows and the original approved source, tree and payload. Recovery is unchanged. No gate removed.

## Approved Roadmap contrast correction (supersedes release tuple above)

The owner approved correction, validation and deployment on 2026-12-24 at 03:38 UTC. Main check 51497310231 attempts 1 and 2 reported the same WebKit dark-entry contrast issue at 1440 px. Local WebKit/axe 4.14 measured the intended dark surface and zero violations in fresh and reused contexts. The correction explicitly paints the evidence and record using the existing brand raised surface; the stylesheet URL is versioned to avoid stale cache. No logic or layout changes.

Corrected source: 2f68a00ef1b0c084d34239d250b68660858aecf2. Tree: afc3e18253ad49a979bdc23219433b679388d437. Payload: a9487697b8df96ca8846d91edfaa9e4748a99d5a0338f2e144412acb320c9d39. Manifest SHA-256: 113809f537c9963ee48a3a0da4b2968bde0d8d0e8f41445a43786b85d5c5314b. All 453 paths, 67 pages and publication exclusions remain unchanged; precisely two file rows changed (Roadmap CSS and HTML cache version); the other 451 are identical. The canonical policy seal and exact 416-file recovery are unchanged. The original tuple and manifests remain recoverable in Git. Corrected exact-head and merged-main validation must pass before dispatch. No gate skipped or relaxed.
