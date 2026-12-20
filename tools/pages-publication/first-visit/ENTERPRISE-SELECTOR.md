# First-visit enterprise selector correction

[Admitted correction](https://github.com/hfabro/operations-automation-portfolio/commit/0191c67caa70f5538c5f78c8353460ac91c08439). This is a test-only child of the exact PR #142 head `b314f3494f92a7f518613557d4612d7c17395396` (tree `84b4fbf80e497923a67a0c1f8b4a1d92e3ddf2af`). The PR and production remain untouched.

- `tools/aster-enterprise/browser.mjs` uses the exact accessible name **Read the Aster Works overview** on Home, Work and Demos. Touch activation, exact enterprise destination, journal boundary, no-script and axe assertions remain unchanged.
- The two CF03 current-checkout capture scripts use the same exact label and verify the enterprise URL before checking the mounted route. Archived captures, runtime copy, history and deliberate historical fixtures are unchanged. A case-insensitive sweep of current JS/MJS/CJS/workflow sources for the old text found no remaining locator.
- [Integration run 50556352723](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50556352723) on the prior tree: responsive/accessibility hit the same stale selector as the Firefox and WebKit enterprise shards. No rerun of the old exact tree was started.

Both 381-file profile manifests rebuilt with the identical approved document hashes: release `fcc186db02a9e30699a6327113643adcf023bb379fa1a4b301f303805b7ccbf3` and immediate live Increment 6 rollback `ce6dbd3a15cf73d2ee2d31e393ecc95b3e784ab63aa9791f3dbce06b0f989fd1`. Building the filtered successor shows identical public paths, bytes, hashes, policy and exclusions to the release (the build receipt's source commit and tree identify the successor). Release pins are unchanged.

## Local test result

Node syntax passed for all three test files; full site validation passed (82 source HTML pages and 15 demos).

Chromium 158.0.8127.0 passed the complete enterprise browser suite: native touch entry from all three pages, both themes at four viewport widths, strict automated accessibility, read-only entry, no-script, and Lakeside replay. Both locally run current-checkout CF03 suites passed: journey capture 8 cases and 80 captures; width checker 12 cases and 120 captures, with no sampled or settled horizontal overflow. Captures are not committed and are not visitor acceptance. This is local Chromium evidence; required Firefox/WebKit evidence must come from CI on the reviewed successor, not an unchanged rerun.

Reproduce from the checkout with Playwright and axe-core available, running `node tools/aster-enterprise/browser.mjs`, `node tools/guided-experience/cf03-journey-capture.cjs` and `node tools/guided-experience/cf03-width-browser.cjs`. For captures, use separate disposable `VISUAL_OUTPUT` locations. Rebuild the two pinned packages using the [existing release plan](../FIRST-VISIT-RELEASE.md).

**Next step owner: Codex.** Independently review this exact successor before any PR #142 update. No hosted check, PR update, merge or deployment was started.
