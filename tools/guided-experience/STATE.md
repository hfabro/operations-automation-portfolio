# Guided experience G2 state

Status: implementation candidate under independent G3 review. PR #63 remains draft and unmerged. No production change is authorized.

## Baseline and scope

- Accepted production baseline: `384cc71713bc9b66398632eca6bb937ccedd7a08`, tree `b6d254a6e58d6d211cca2b5a661b9e0ff23b4fbf`.
- Branch: `prepare/guided-experience`; planning parent: `09de9704a73cc6efdf5611fc84acbc79fbb9ba91`.
- Pilot: existing CA-01 route only, `business-intelligence/aster-hall-service.html`.
- Native engine, service journal key, v1 envelope, fixtures, IDs, financial calculation, role mapping, recovery/replay API and Aster route/catalog are preserved.
- Canonical BI HTML, CSS and workspace source remain under `tools/bi-prototype/preview/`; public output is generated with `node tools/build-bi-pages.mjs`.

## Implemented visitor contract

The first page offers monitor/release as the two actual condition choices. Later it exposes only the next state-eligible command, except verify/return where the visitor has a real choice. Simulated roles are selected from native action mappings and shown in each confirmation. Progress, completed decisions, journal revision, hold reason, source lineage and engine-derived outcome are visible. Previous decisions are read-only. Restart compares and changes only the CA-01 storage key. Existing route, query and fragment targets remain.

The visitor workspace contains no role radio group, public checkpoint/report download, file input, file handler, alternate advanced mode or duplicate application. Engine serialization, restoration, replay and recovery remain available to existing deterministic tests and historical recovery. Storage failure and corrupt journal states are held without false success or broad storage clearing.

## Validation evidence

Native `tools/aster-enterprise/e2.test.cjs` retains all seven engine and journal tests, including exact Lakeside checkpoint/report hashes, profile guards, transaction idempotency, stale/failing writes, held/ready invoice, $480 posting and settlement, qualified work verification and rework. The visitor browser harness was migrated transparently in `tools/aster-enterprise/e2-browser.cjs`.

Browser coverage runs the local Pages-style project path in Chromium, Firefox and WebKit. At 320, 390, 768 and 1440 CSS px, both themes and reduced motion, it checks no horizontal overflow, first-step controls within the 320×844 and 390×844 opening viewports, read-only fragment history, keyboard and touch interaction, dynamic action selection and axe-core WCAG 2.1 A/AA screening with no violations. The normal case, monitor, hold/ready, cancellation, duplicate confirm, stale storage, unavailable write, inaccessible storage, malformed journal reset, restart cancel/retry, reload, valid native-state resume, work-before-payment ordering, return/rework, unresolved second return, exact scoped financial totals and unrelated-journal isolation are exercised.

At 390 px the deployed M2 page rendered 27 visible interactive controls. The candidate renders 12, a reduction of 15 (55.6%). Two initial decision controls remain because monitor/release is the consequential choice. Following the hosted Chromium 320 px failure, the opening content was tightened: the first decision ends at 663 px in the 320×844 render and 644 px in the 390×844 render. The full page was recaptured at 390 px and 1440 px after that correction. Final local synthetic navigation-to-control observations were 113 ms (Chromium), 136 ms (Firefox), and 77 ms (WebKit). A scripted 13-command path took 17.601 s, 1.772 s, and 10.816 s respectively under local runner load; these are test automation timings, not visitor task-time or field-performance claims.

The actual mobile and desktop candidate and M2 baseline renders are retained outside Git in the private local audit evidence directory `audit-evidence/guided-experience-g2/`. Review covers the existing editorial hierarchy, cobalt/slate system, top-level proposition, progressive evidence, and live reference notes in `tools/positioning/ASSESSMENT.md`. As of 2026-12-06, the linked [Amazon Ergo page](https://www.aboutamazon.com/amazon-ergo) presents a recently announced AI model rather than the older product-discovery experience described in the portfolio assessment. The candidate follows the recorded short-proposition/direct-launch principle; it does not claim a current pixel-matched comparison with the changed external page.

Static and integration checks pass on the final local source: `node tools/build-bi-pages.mjs --check`, `node tools/test-bi-page-build.mjs`, `node tools/validate-site.mjs`, and `node --test tools/aster-enterprise/e2.test.cjs tools/aster-enterprise/catalog.test.mjs` (10 tests). The generated projection reports 17 BI pages and 79 admitted assets/notices. The complete site validator reports 74 HTML pages and 15 demo pages. The CA-01 engine JavaScript, `robots.txt`, and `sitemap.xml` are byte-identical to M2 baseline. Chromium, Firefox and WebKit each passed the complete visitor harness on the final local source, including the 320/390 opening-viewport checks; the three final runs report no axe-core WCAG 2.1 A/AA violations. The final candidate's six hosted jobs passed: [run attempt 2](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47673270224/attempts/2), [WebKit job](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47673270224/job/146161588073). The first run attempt flagged an existing Telemetry Explorer dark-theme contrast issue during its all-demo scan; a targeted WebKit rerun passed on the same candidate and integration tree without product changes.

## Pending before G3

- The exact candidate commit, tree, test-merge commit, and integration tree are recorded in PR #63 (the state record is kept non-self-referential).
- Independent review and owner acceptance remain open. No pattern rollout, merge or deployment is authorized.

Physical-device testing, native assistive-technology testing, participant comprehension, cross-tab write arbitration, field performance and specialist operational acceptance are not established by this browser-emulation and synthetic-data validation.

## Preserved boundaries

Confirmed F-05 and F-01 audit findings and all existing audit evidence are unchanged. M4 recovery materials and historical backups are untouched. Sitemap membership/exclusions, `robots.txt`, production, rollback, release gates and all non-pilot application routes remain outside this change.
