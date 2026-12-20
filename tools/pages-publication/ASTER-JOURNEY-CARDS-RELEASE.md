# Aster Works journey cards: release profile proposal

[Director scope](https://github.com/hfabro/operations-automation-portfolio/commit/fee387a24bc5a09fab1606b43eea645645d0946c) · [Exact two-file cards candidate](https://github.com/hfabro/operations-automation-portfolio/commit/12e2e237bbd0b1575f6f2715695a444b7044c15b)

| | Cards candidate | Immediate rollback (currently live) |
| --- | --- | --- |
| Profile | `aster-production-journey-cards-release` | `portfolio-entry-placement-release` |
| Source | `12e2e237bbd0b1575f6f2715695a444b7044c15b` | `d1b2458c6dd9a6995773b12cff180f2b7b864447` |
| Tree | `d8069ddbe65d7ad2e1ea4d9cfe771d6f41550dca` | `3ebfe58a853961562e3d5fc5258a1db4b1aa9e56` |
| Payload SHA-256 | `d6475e98c07628c26bbae61b82065b0204980e7f9c6a8385b0a06270a6cc72f0` | `bbf26cc36ef67530a36db855cbbcdcf6e145f62a31ff1e2dfca6a27ce4943350` |
| Manifest SHA-256 | `6cdb5ec6ad175d90682811631894bfb666076784911850afcd78f7d575b62fa4` | `8d62a498662d5462d5c35ab464dc749dc17f3dca0dcf7b4fe1b5eb18e511ced2` |
| Pilot stylesheet reference | `pilot.css?v=364fbf00c01a3b74` | `pilot.css` |

Both packages have 381 files, 62 visitor pages, the same paths and 20 author/test exclusions. Only `enterprise/production-pilot/index.html` and `enterprise/production-pilot/pilot.css` differ; 379 files are byte-identical. The CA-01 illustration and its prototype files are absent. No business rules, routes, session behavior, or visitor files beyond the reviewed two are changed.

The production workflow adds a choice but does not alter owner, main, first-attempt, protected environment or same-run artifact controls. For this candidate, the production audit checks both versioned stylesheets and invokes the same pilot receipt verifier used by the local command. That verifier checks the exact HTML and its pinned CSS reference, and requires matching stylesheet bytes and `text/css`. Prior Home and BI probes remain in place. No PR, GitHub Actions run, or deployment is initiated here.

## Local results

- Both manifests and GNU tar archives passed verification, including all 381 regular files, `.nojekyll`, `.well-known/security.txt`, and the exclusion inventory. All 12 pinned profiles passed regression checks; the cards and rollback source/digest pairs, manifests and archives reject swaps in both directions. A response with exact stylesheet bytes but the wrong MIME type fails.
- Each package passed all 497 staged probes. The loopback live-style audit passed 454 candidate and 453 rollback probes, including all 44 aliases, 20 exclusions, 15 JavaScript MIME checks apiece, and two/one CSS MIME checks respectively. The standalone stylesheet receipt also passed and rejected the crossed rollback manifest.
- The Chromium cache rehearsal uses one retained session at 390 × 844 on loopback. Before simulated HTML expiry, normal navigation retains the cached old list. After expiry, it fetches the new versioned pilot stylesheet and shows the four cards with “Start anywhere.” Switching back before expiry retains the warm candidate; after expiry the old list returns and the browser reuses its old stylesheet. Both versions retain the same four destinations. No cache clear or forced reload. [Local cache receipt](journey-cards/cache-receipt.json). This is not live Pages cache evidence.

## Reproduce without publishing

```sh
bash tools/pages-publication/rehearse-journey-cards-release.sh "$RUNNER_TEMP/journey-cards-proof"
node --test tools/pages-publication/manual-cutover.test.mjs
node tools/pages-publication/journey-cards/cache.cjs \
  "$RUNNER_TEMP/journey-cards-proof/release" "$RUNNER_TEMP/journey-cards-proof/rollback"
```

Use a fresh output path, Node.js 24.24.0, GNU tar, Python 3 and Playwright Chromium. The rehearsal saves both archive and HTTP receipts, exact path delta, and the standalone stylesheet receipt. Upon separately authorized production deployment, verify normal navigation after the actual HTML cache window, the four native links, and the versioned stylesheet receipt. For separately authorized recovery use the exact filtered entry-placement rollback, not an unfiltered Pages source.

**Next step owner: Codex.** Independently review the exact cards-only release profile before deciding on hosted validation. Keep the private CA-01 render separate.
