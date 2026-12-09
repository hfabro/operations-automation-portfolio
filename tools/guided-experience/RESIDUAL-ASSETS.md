# Residual asset disposition — accepted in PR #81

Accepted baseline `ec7aedb7186d31593a9966971379e43dc9cae51b` / `f5b65916f88068a62565015347ed93cd294b783f`. [PR #80 receipt](https://github.com/hfabro/operations-automation-portfolio/pull/80#issuecomment-7534171486). The eight obsolete executable paths now serve accepted recovery responses; current native applications are unaffected.

Retain demos/ladder-inspection/demo.css and demos/digital-kanban/demo.css byte-identical. Source inspection identified generic presentation and no external asset references; retaining layout supports old no-script pages, and removing it yields negligible benefit. These are historical compatibility files, not current native style authority.

Replace five superseded WebP previews with a neutral, explicitly labeled archive notice, preserving all URLs, original raster dimensions and format. No current discovery or native application image is modified. The historical alt text belongs to old cached HTML and cannot be remotely changed; the visual notice makes retirement explicit, while the historical link still opens its intended current destination. No guarantee about old cache bytes, offline copies or all historical pages. Historical versions remain in Git.

Canonical generator: tools/guided-experience/build-retired-previews.cjs, pinned Playwright 1.62.1 Chromium container digest dcc5531e97840b9b5e794f2814476b21571c5124a3fca2267d73041f56e7580e. [Generation run 48183783886](https://github.com/hfabro/operations-automation-portfolio/actions/runs/48183783886), job 147893360036. Three distinct raster sizes, all visually inspected. Reuse identical blobs for equal dimensions; no extra image files. Reproduce --check in the pinned environment; static test verifies accepted exact bytes on all standard jobs. Browser decode must establish native dimensions.

| Path | Dimensions | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| assets/showcase/aster-works.webp | 880 × 503 | 17816 | `8addcf09d1de0a486ee2f6a3fe68eae986931a9d08ae263f09797641ac7c6cd8` |
| assets/showcase/facilities.webp | 888 × 444 | 16972 | `b74490f7e9bfb311ea6478a59a5b0aee594dc66bef187caea82fc0d2e598c517` |
| assets/showcase/energy.webp | 888 × 444 | 16972 | `b74490f7e9bfb311ea6478a59a5b0aee594dc66bef187caea82fc0d2e598c517` |
| assets/showcase/ladder.webp | 880 × 440 | 16984 | `6f3b826f691108a103dfd6cb9c2733f3a0c44acbe5db361bcb3c091da1b46357` |
| assets/showcase/kanban.webp | 880 × 440 | 16984 | `6f3b826f691108a103dfd6cb9c2733f3a0c44acbe5db361bcb3c091da1b46357` |

Acceptance: exact canonical regeneration, current discovery exclusion, old cached Home/Work/Demos/Enterprise HTML from known historical checkpoints with candidate asset responses and native decoding across Chromium/Firefox/WebKit at mobile and desktop widths; historical links resolve to current route; no-script and native recovery preserved, no unexpected overflow/page errors. Standard six jobs, scoped diff, exact integration and rollback; separate release approval; then Pages, postmerge CI and live byte/representative browser verification. No deletion, history rewrite or off-device recovery clearance.

## Acceptance receipt

[PR #81 closeout](https://github.com/hfabro/operations-automation-portfolio/pull/81#issuecomment-7535606063) establishes accepted same-path markers, retained stylesheets, 160 focused checks, six postmerge CI jobs, exact deployed bytes and representative live historical page checks. The preparation baseline above is historical. The owner accepted residual compatibility limitations, including stale alt text and unavailable remote invalidation of old copies. See [controlled maintenance](../redesign/CONTROLLED-MAINTENANCE.md) for the current authority.
