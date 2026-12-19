# First-visit browser-selector correction

[Control decision](https://github.com/hfabro/operations-automation-portfolio/commit/c750c205ea2194a8c6f92ab1d90d171f4f493145) holds integration for stale exact-text checks. This successor is based directly on the independently reviewed `21aaf14e65be90bb7143258bffe75dafdfa408bc`.

- The current Home positioning, bright-home and CA-01 entry checkers use **Explore the 3D facility**. Existing exact matching, placement, ordinary/no-script navigation and destination assertions remain in force.
- The artifact browser checker has an explicit `--first-visit-staging` mode for 62 pages and **Try the production demo**. The historical `--pilot-staging` mode still expects its original 59 pages and original exact name. The older cache rehearsal and rollback fixtures intentionally retain their old text.
- The rebuilt filtered package still contains exactly 381 files and 62 pages. Compared with the reviewed package, every path, byte count, SHA-256, policy field and exclusion matches; only the build receipt’s source revision and tree identify the successor. Payload SHA-256 remains `7c66fbd79ab5932482ff8d337e7f2938b8724b59170bf3271a29103c7a8354aa`. The live Increment 6 release was not changed.

## Reproduction (no hosted work)

Run from the source root with Playwright Chromium and axe-core available. Substitute the paths of locally installed modules. Use the historic commit only for the older smoke mode.

```sh
node tools/validate-site.mjs
node tools/positioning/verify.cjs
node tools/immersive-experience/home-browser.cjs
node tools/guided-experience/cf03-entry-browser.cjs
node tools/pages-publication/build.mjs "$(git rev-parse HEAD)" /tmp/first-visit-selector --pilot-customer-delivery-staging
node tools/pages-publication/browser.cjs /tmp/first-visit-selector --first-visit-staging
node tools/pages-publication/build.mjs e3c3feead90960846f91510f415391242d85e748 /tmp/first-visit-historical --pilot-staging
node tools/pages-publication/browser.cjs /tmp/first-visit-historical --pilot-staging
```

## Local results and integration hold

The full site validator passed (82 HTML pages, 15 demos). The first selector replay exposed two more stale expectations: the Home shortcut count grew from three to four, and the enterprise-overview shortcut was renamed. The current checks now assert the four exact names and destinations, rather than accepting either old or new text.

Chromium 158.0.8127.0 CA-01 keyboard entry passed at 320, 390, 720, 768 and 1440 CSS px, with the existing no-script path verified. The filtered browser smoke passed on all 62 candidate pages and all 59 historical pilot pages in their respective modes, including mounted and no-script production entry and the unchanged CA-01 checks.

The Chromium positioning checks completed the five widths and both fresh-context repeats. The first corrected run did not clear the unchanged no-script BI shortcut case: Playwright timed out waiting for the link to stay stable after Back. The separate CA-01 and packaged no-script checks passed; they do not clear the positioning case. Firefox did not complete browser startup in the focused replay (headless graphics timeout); WebKit could not start because this host lacks GTK 4/Graphene. No cross-engine pass is claimed.

The bright-home suite's accessibility assertions remain strict. It reached the intended links and reported one `color-contrast` violation on the Home **Try the production demo** shortcut in the **Workflows** perspective at every tested width (320, 390, 720, 768, 1440) in light and dark. Axe measured 1.09:1 (`#00684F` on `#2256D8`) in light and 1.08:1 (`#8FEBD2` on `#B4D4FF`) in dark, below 4.5:1. The anchor rule gives the filled button the active canvas's link-foreground color. A document-only diagnostic using the existing button foreground (white in light, Alloy graphite in dark) removed that specific finding at sampled narrow and desktop widths. It was not committed: addressing the contrast would change the reviewed public bytes and needs a separate disposition.

Private observer script stays in the owner chat and is not automated or first-time visitor acceptance. No outside testing, PR, hosted run or deployment was launched.

**Next step owner: Codex.** Review the test-only correction and keep integration on hold pending the Home contrast disposition and full positioning evidence. Do not suppress the existing accessibility assertion.
