# M1 — Sitemap integrity

Status: maintenance candidate preparation; not accepted, not authorized for production. The portfolio remains in CONTROLLED MAINTENANCE. Baseline and immediate rollback: `f61ba17908bf02dd6551aead322cbf9254f66fbc`. Repository ID: 1443678560. Production tree: `5f0dfb1c21dc6d1fa871ad3c4e16a7aea0df27ee`.

Authority: [release procedure](../../RELEASE.md), [operating standards](../../AGENTS.md), [source map](../../README.md#source-and-maintenance-map), [catalog](../aster-enterprise/catalog.mjs), [deferred audit](https://github.com/hfabro/operations-automation-portfolio/pull/60#issuecomment-7448683896), [production receipt](https://github.com/hfabro/operations-automation-portfolio/pull/60#issuecomment-7451366404). Current lifecycle record: `records/portfolio-controlled-maintenance`, commit `22a23022a6d6d1cafd4237946043a814ca52f85c`.

## Scope

Add the five missing indexable canonical routes to sitemap.xml:
- `business-intelligence/aster-hall-service.html`
- `enterprise/ladder/`
- `enterprise/replenishment/`
- `enterprise/executive/`
- `work/industrial-planning/`

Retain all 50 existing URLs, with 55 unique URLs expected at this baseline. Remove unverified lastmod assertions (34 existing elements); omit lastmod until significant modification dates have reliable evidence. Preserve existing priority elements and other URLs. No HTML, application logic, generated projections, privacy exclusions, dependencies, or host-root robots policy changes.

Extend the existing dependency-free site validator to reconcile sitemap membership against the canonical enterprise catalog rather than a duplicate list or fixed count. Resolve each catalog URL to its public HTML file (empty route or trailing slash maps to index.html). Require exact project-path canonical URLs for indexable catalog pages. Require noindex and exclusion for the intentionally excluded resume/ and 404.html routes. Treat preview sources as outside the public catalog and reject any sitemap membership outside the admitted canonical set. Report missing, duplicate, noncanonical and unexpected URLs; enforce no query, fragment or off-origin locations. A changed catalog should drive validation, not require another manually maintained route list. Handle only the existing supported static sitemap structure; reject malformed or unrecognized entries rather than silently ignoring them. Reuse existing test helpers and catalog test coverage where appropriate; do not add packages.

## Acceptance and handoff

- Confirm protected origin/main and Pages baseline; inspect local worktree and branch state. Do not use the stale local main checkout.
- Reconcile the full canonical catalog with rendered source metadata; preserve resume and 404 noindex, preview boundaries and all public route contracts.
- Run the extended site validator, catalog tests and relevant generator check modes. Exercise negative cases for a removed URL, duplicate, prohibited URL, wrong canonical, foreign origin and malformed entry; avoid altering accepted source files outside isolated test fixtures.
- Review exact diff, license and public confidentiality scope. No runtime or dependency changes expected; confirm unchanged application blobs. Preserve existing six-job hosted validation per RELEASE.md, including tested integration tree and exact revision. Keep the PR draft pending independent review and explicit publication approval.
- Read-only HTTP checks of project sitemap, project robots and host-root robots where available; record actual status, content and scope. Do not change host-root policy, account settings, submit sitemap, modify analytics, or claim indexing. Search Console and social preview verification remain separately authorized.
- Preserve production and rollback. Do not merge, deploy, delete branches/worktrees or initiate other maintenance.

Preparation evidence: GitHub source inspection at the production baseline verified the five missing pages explicitly declare index/follow and matching canonical URLs; resume and 404 declare noindex. Sitemap text reconciliation confirms 50 original unique URLs plus five new unique URLs and no original URL removed. Full validator, negative tests, hosted CI and live checks remain pending Codex. Detailed branch-protection settings were not accessible to the ChatGPT connection; branch metadata reported protected=true. Pages run 47606243875 reported success at the baseline.

Codex: finish the validator and focused negative tests, run the documented checks, update the draft PR with exact evidence, and stop before publication. Retain the current model, Low reasoning initially; escalate only if needed.
