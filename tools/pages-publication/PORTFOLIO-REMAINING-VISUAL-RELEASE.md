# Remaining portfolio visual release — private preparation

The owner asked to upgrade the overlooked experiences following the 67-page portfolio audit. This release profile selects the exact locally validated visitor payload, including the Connected Business Intelligence family, the enterprise and pilot views, and the native Living Plant presentation. Model rules and both homepage videos are unchanged. This is not release authorization.

| Profile | Source | Files/pages | Payload SHA-256 |
|---|---|---|---|
| portfolio-remaining-visual-release | d4a8623b2b18697d3d8e4a26bca4f5591382ade9 | 453 / 67 | 8f0bffbc3c6b2f6ef12a872b79b1a84ecd2d9731522c2752d9e1d11ec4a0ec5e |
| portfolio-remaining-visual-recovery | 64b96ef12299b76e982b25abb2b0fffe2f49c179 | 453 / 67 | a9487697b8df96ca8846d91edfaa9e4748a99d5a0338f2e144412acb320c9d39 |

The exact live baseline was checked against remote main before preparation. Recovery has the same payload as the accepted Pages deployment 8811569561. The native assets replace four content-hashed paths with four new ones. Both profiles retain all 20 author/test HTML exclusions. The candidate and recovery use distinct, immutable packaging policies. The candidate has 582 staged HTTP checks; recovery has 581. Candidate and recovery manifests, source and tree pins, replaced asset inventory and cache references are sealed in the evidence JSON files. Existing profiles remain supported.

Run from a full Git checkout using Node 24, GNU tar and Python 3:
```sh
node tools/pages-publication/release-package.mjs portfolio-remaining-visual-release d4a8623b2b18697d3d8e4a26bca4f5591382ade9 8f0bffbc3c6b2f6ef12a872b79b1a84ecd2d9731522c2752d9e1d11ec4a0ec5e ./fresh-visual ./visual-http.json
node tools/pages-publication/release-package.mjs portfolio-remaining-visual-recovery 64b96ef12299b76e982b25abb2b0fffe2f49c179 a9487697b8df96ca8846d91edfaa9e4748a99d5a0338f2e144412acb320c9d39 ./fresh-recovery ./recovery-http.json
node --test tools/pages-publication/manual-cutover.test.mjs
```

The new live verification checks the selected exact manifest, unchanged film references, guided/full Living Plant entries and all native asset MIME and byte identities, versioned bootstrap, overview and styles, changed CSS/JS resources and retirement of the four opposing native assets. Historical profile gates are retained. No public push, merge, workflow dispatch or deployment is authorized by this document.

Next: after local archive regression, obtain explicit approval for hosted integration and release, run required PR and post-merge checks, verify exact approved content and same-run archive, then use the existing owner environment review gate. Verify the deployed visitor bytes and workflow in a fresh browser. Do not change Pages settings or deploy a substituted revision. If production is advanced, stop and reconcile. Physical-device acceptance remains separate.

Local validation: site validator passed all 87 source HTML files and 17 demo pages; 83 sitemap/compatibility/checkpoint tests passed. Both exact filtered packages passed the local live-style probes (zero failures), each including 7 native assets, 4 preview resources, overview and 51 visual-specific checks. The candidate also retained 69 earlier experience MIME checks. A 390px headless Edge warm-cache rehearsal used ordinary navigations on one local origin with HTML revalidation and 600-second caching for versioned assets: recovery -> candidate -> recovery. All three mounted BI bootstrap and CSS versions, guided simulator entry bundles and visible headings matched; no page errors. Reproduce using CAND and REC pointing to the exact package manifests and PLAYWRIGHT_MODULE/BROWSER_CHANNEL (msedge locally); run node tools/pages-publication/remaining-visual-warm-cache.cjs. This is not live Pages CDN or physical Safari qualification.

Final release regression: 3/3 top-level tests passed (169.7 seconds). All 26 exact historical/current profiles rebuilt, staged and archived successfully. Cross-profile manifests and archive contents were rejected, including the new four-path native substitutions. An initial run rejected the mismatched path set correctly; its new test had expected the wrong rejection reason and was corrected without relaxing the gate. Final run verified the original guard behavior as well as the new profiles. No hosted tests were started.
