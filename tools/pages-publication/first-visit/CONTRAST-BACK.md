# Home production shortcut and Back verification

[Admitted scope](https://github.com/hfabro/operations-automation-portfolio/commit/3ebf577e98e1aaf58324e7ae3325e0945135244b). Direct parent: selector correction `5820a4cc55a52e3453947136bc727d3c9842d3bb`. No PR, hosted run or deployment.

## Exact publication delta

The filled Home shortcut takes its foreground, background, and border from the existing canvas button pair. The specific hover rule retains the filled button's ink/background inversion. Ordinary links, the shared keyboard focus outline, markup structure and destinations are unchanged. Home requests `bright-home.css?v=20261219.cta1`; the canonical cache-key owner and independent version oracle agree and reject the old key.

| Public file | Before bytes | After bytes | After SHA-256 |
|---|---:|---:|---|
| `assets/bright-home.css` | 34611 | 34899 | `af40510f0cfcdaf2bf0957f99b61cfab897621647a4779ee5dc007f3e2766a10` |
| `index.html` | 40785 | 40786 | `60a2e6c0bf393fcfa59e5a92eb83d1fb728b731926a4b936ddc511677346e09a` |

Exactly two public files changed (+289 bytes) against the selector successor; 379 are identical. The 381-file, 62-page candidate has unchanged paths, publication policy and exclusions. New payload SHA-256: `40750e62ba314311675a7099131c08fef5e180518bb303f49bf5305985cc1d96`. The live Increment 6 rollback is unchanged at payload `1750513297d214808b2705e238e47cc7de6df449275148a02e3755c1c974d339`.

## Observed contrast

Chromium 158.0.8127.0 with axe-core 4.14.0. The Home checker passed 12/12 cases including strict axe in each of the three perspectives at five widths (320, 390, 720, 768, 1440 CSS px) in two themes, plus two no-script cases. It explicitly calculated 30 button text/background ratios from rendered sRGB colors. Minimum 6.19:1; Workflows reached 6.79:1 light and 10.29:1 dark (required 4.5:1). A separate loopback browser kept the old CSS cached, made one network request for the new CSS key on ordinary navigation, and used the prior cached key after switching back. Hover inversion and keyboard focus outline were observed. This is local evidence, not live-host cache verification.

## What the Back test was measuring

Diagnostic at 390 × 844, JavaScript disabled, with the exact current live package, the selector successor and this fix served locally. For each, navigate from Home to the challenge library and Back, then exercise the original BI href `business-intelligence/management-overview.html?review=1#management-review-guide`. Normal wheel + pointer click on the hit-tested link and natural Tab + Enter both reached that exact destination on all three packages. At y=302 scroll, the link's bounds were approximately x=18, y=692, width=222, height=45 and the center hit the link on all three. Tab focused that same link without substituting a direct navigation.

In the reproduced auto-click timeout on live bytes, Back initially returned to scroll y=0 with the link at y=994, below the viewport. Playwright's action auto-scroll moved the link (scroll y=149, then 463, then a steady 494). At steady y=494 the link was visible at y=500 and its center hit-tested correctly, but Playwright's animation-frame stability wait never completed; the diagnostic page-frame counter remained at zero under no script. Post-Back scroll varies with restoration timing: when the locator auto-click started after the page had already restored y=494, it also succeeded on tested candidate repeats. This isolates the failure to the automation's no-script auto-scroll/stability path interacting with smooth/late-restored scrolling in this environment, not a broken href or pointer obstruction. It is not a claim about every browser or an upstream Chromium root cause.

The positioning test retains both real Back navigations and exact destinations. It uses ordinary wheel input only when needed, verifies visibility, hit-tests stable bounds, and dispatches a real pointer click for the restored BI and résumé links. No forced click, fixed pre-click sleep, direct URL substitution, or skipped case. Explicit polling permits asynchronous history scroll restoration, observed also after returning from BI. Full Chromium positioning passed all five widths, the two fresh-context repeats and the no-script sequence.

## Reproduce

Run from the source root with the pinned Playwright and axe modules, setting `PLAYWRIGHT_MODULE` and `AXE_CORE_PATH` as in CI. Run `node tools/immersive-experience/home-browser.cjs`, `node tools/positioning/verify.cjs`, `node tools/design-system/verify.cjs`, and `node tools/validate-site.mjs`. The Chromium cache-key oracle, brand layout/theme checks, full site validator, Aster/BI/system projections and the staged HTTP audit (497 probes) passed. No Firefox/WebKit, physical device or outside visitor acceptance is claimed.

**Next step owner: Codex.** Independently review this exact successor and the unchanged rollback before considering integration.
