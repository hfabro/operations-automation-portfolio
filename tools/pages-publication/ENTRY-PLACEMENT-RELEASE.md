# Entry-placement release profile proposal

[Director review and scope](https://github.com/hfabro/operations-automation-portfolio/commit/8f77d924457bc2661d10c4105b72c7af105fb845) · [Exact visitor candidate and tests](https://github.com/hfabro/operations-automation-portfolio/blob/d1b2458c6dd9a6995773b12cff180f2b7b864447/tools/pages-publication/entry-placement/README.md)

| | Review candidate | Immediate rollback (currently live) |
| --- | --- | --- |
| Profile | `portfolio-entry-placement-release` | `portfolio-bi-first-visit-release` |
| Source | `d1b2458c6dd9a6995773b12cff180f2b7b864447` | `6f316b65467f1854a03ff878e09ed6b6771e544a` |
| Tree | `3ebfe58a853961562e3d5fc5258a1db4b1aa9e56` | `cbae21ca8eab85083329633360f6d59708a5a5b6` |
| Payload SHA-256 | `bbf26cc36ef67530a36db855cbbcdcf6e145f62a31ff1e2dfca6a27ce4943350` | `b0c34c8fa7a01e29590bf17f8ed1af2eb03d41bae0253fbf8b7255b137a16523` |
| Manifest SHA-256 | `8d62a498662d5462d5c35ab464dc749dc17f3dca0dcf7b4fe1b5eb18e511ced2` | `17780242a6ad01bab66555e2f24257405899b31c28df16c4bc45529de798f5bc` |
| Home stylesheet key | `assets/bright-home.css?v=20261219.placement1` | `assets/bright-home.css?v=20261219.cta1` |

Both packages contain 381 files and 62 visitor pages. Exactly `index.html`, `approach/index.html` and `assets/bright-home.css` differ; 378 files are identical, with no path or exclusion changes. The proposal adds one dispatch choice to the existing production workflow; owner, main-only, first-attempt, protected environment, and same-run archive controls are unchanged. This branch does not authorize a PR, run, or deployment.

## Local evidence

- Rebuilt both pinned packages. GNU tar verification passed on both archives, including all 381 file bytes and modes, the two required hidden files, and all 20 author/test exclusions. Rollback manifest matched the live BI release receipt.
- All 11 profile regressions passed. Candidate and rollback reject exchanged source/digest pairs, manifests and archives in both directions. Exact bytes served with the wrong stylesheet MIME type are rejected. The 497 staged probes and 453 simulated live audit probes passed on each package, including 44 aliases, 20 exclusions, 15 JavaScript MIME checks (retaining the BI asset chain) and one versioned Home stylesheet check for exact bytes and `text/css`.
- On one warm Chromium session at 390 × 844, normal navigation reused warm HTML/CSS immediately after switching forward. After the simulated HTML cache expired, it fetched the new stylesheet once and moved the production link into view. Switching back also waited for HTML expiry; normal navigation then used the original HTML and its still-cached original CSS, restoring the old placement. No forced reload, request interception, or cache clear. [Cache receipt](entry-placement/cache-receipt.json). This is loopback evidence, not live CDN or uncoached visitor evidence.

## Reproduce without deploying

```sh
bash tools/pages-publication/rehearse-entry-placement-release.sh "$RUNNER_TEMP/entry-placement-proof"
node --test tools/pages-publication/manual-cutover.test.mjs
node tools/pages-publication/entry-placement/cache.cjs \
  "$RUNNER_TEMP/entry-placement-proof/release" "$RUNNER_TEMP/entry-placement-proof/rollback"
```

Use a fresh output path, GNU tar, Python 3, and Node 24.24.0. The browser check uses Playwright Chromium (or set `PLAYWRIGHT_MODULE` for the existing local browser wrapper). Evidence is written under the rehearsal output directory; the browser check returns a JSON receipt.

If separately released, rerun the exact live audit and verify ordinary warm navigation after the actual HTML cache window, including Home’s direct production action, Approach’s Selected Work destination, and the unchanged BI entry. If authorized recovery is needed, use the pinned BI rollback profile and confirm the prior HTML and stylesheet key return. Do not revert to unfiltered Pages publishing.

**Next step owner: Codex.** Independently review the exact release profile and local receipts before deciding whether to admit hosted validation.
