# Home and Approach entry placement

[Director scope and live walkthrough](https://github.com/hfabro/operations-automation-portfolio/commit/a74ff090c6ee98fea28aee1a58c18b62d984521b). Exact parent: live BI-first-visit main `4e741e701cf3d9a3904af0d883f973a30b66951e`. This is an isolated proposal, not release authorization.

- Home moves the single **Try the production demo** link to the hero, immediately after **Try the service decision** in keyboard order. Below 601 CSS px both demo links share the first row; the 3D facility and résumé share the second. The Aster Works overview remains in the existing portfolio nav. An initial markup-only attempt added a third mobile row and displaced the artwork and Assets action at 390 px; the final two-row layout passes the unchanged placement checks.
- Approach adds **See the method in Selected Work** immediately after the method introduction. It opens the existing `../work/` destination; the closing Work and Smart Factory links remain intact.
- Native anchors retain their existing destinations. No route, business logic, BI, session state, publication inventory, or release profile changes.

## Filtered package vs. the live BI package

381 files, 62 visitor pages, same paths and 20 author/test exclusions. Three changed, 378 byte-identical, no additions or removals. All 497 staged HTTP probes passed on both candidate and rollback packages. The updated Home stylesheet is requested as `assets/bright-home.css?v=20261219.placement1`; the canonical generator and version oracle agree and reject the old key. No other versioned asset changed.

| Public file | Before bytes | After bytes | After SHA-256 |
| --- | ---: | ---: | --- |
| `approach/index.html` | 11215 | 11336 | `6cefbb258dbe5890b3946d04ccd4d0ae7270f56912af3db473d7bac42201c80e` |
| `assets/bright-home.css` | 34899 | 35056 | `3a3d3fc927b889b2dbf2aaafea3c84bb8aafb7e94a4edead52301b7eb6e86895` |
| `index.html` | 40786 | 40814 | `7165d63cd888f16b805cda317a61181458d14e0c98b6f097506b5a8eadccc1da` |

Candidate payload SHA-256: `bbf26cc36ef67530a36db855cbbcdcf6e145f62a31ff1e2dfca6a27ce4943350`. The unchanged live BI rollback is profile `portfolio-bi-first-visit-release`, source `6f316b65467f1854a03ff878e09ed6b6771e544a`, payload `b0c34c8fa7a01e29590bf17f8ed1af2eb03d41bae0253fbf8b7255b137a16523`.

## Verification

Chromium 158.0.8127.0 and axe-core 4.14.0. At 390 × 844, both links are entirely above the fold: Home starts around y=276 (was y=1047 live), Approach y=433 (first in-content Work CTA was y=5868 live). At 1440 × 844 they start at y=558 and y=480. At 320 × 844 both are fully visible without scrolling. The focused browser script hit-tests both links, follows native Tab/Shift+Tab and Enter, and uses touch at 320/390. These checks passed both with and without JavaScript. Approach’s new link passed targeted axe contrast in light and dark at all five widths.

The strict Home suite passed all 12 cases. Thirty color measurements across Assets, Workflows and Evidence, light/dark, and widths 320/390/720/768/1440 gave minimum text contrast **6.19:1** (required 4.5:1). The full positioning suite passed at those five widths, including exact no-script destinations after Back. Card links, the brand and version oracle, and the full site validator passed. These are local browser checks, not physical-device, cross-engine CI, live cache, or uncoached visitor evidence.

Reproduce from repository root with the project’s Playwright and axe setup (`PLAYWRIGHT_MODULE`, `AXE_CORE_PATH`):

```sh
node tools/pages-publication/entry-placement/verify.cjs
node tools/immersive-experience/home-browser.cjs
node tools/positioning/verify.cjs
node tools/test-card-links.mjs
node tools/design-system/verify.cjs
node tools/validate-site.mjs
```

**Next step owner: Codex.** Independently review this exact isolated candidate. No PR, hosted run, or deployment was started.
