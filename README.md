# David H. Fabro — Operations Automation Portfolio

## Start here

For release status, evidence, recovery references and maintenance scope, see the [current state](tools/redesign/STATE.md). For the accepted creative direction and its historical modernization, read the [creative scope and acceptance contract](tools/immersive-experience/CONTRACT.md), [authoritative Alloy & Current palette](tools/immersive-experience/ALLOY-CURRENT.md) and [creative initiative state](tools/immersive-experience/STATE.md). These distinguish approved direction and draft work from deployed behavior.

The portfolio is a working, browser-only presentation. Company scenarios use fictional records; historical public-data research has its own attribution and measurement boundaries. The connected workflows, financial rules and evidence checks execute in HTML, CSS and JavaScript.

| Review goal | Public entry point |
| --- | --- |
| Trace executive decisions across admitted Aster Works sources | [Executive evidence review](https://hfabro.github.io/operations-automation-portfolio/enterprise/executive/) |
| Inspect a business position and its decision owners | [Four-stop management review](https://hfabro.github.io/operations-automation-portfolio/business-intelligence/management-overview.html?review=1#management-review-guide) |
| Follow a machine condition through the connected workflow | [Machine intelligence](https://hfabro.github.io/operations-automation-portfolio/business-intelligence/machine-intelligence.html) |
| Inspect invoice extraction, matching and source evidence | [Source-document inbox](https://hfabro.github.io/operations-automation-portfolio/business-intelligence/document-inbox.html) |
| Understand the tables, relationships and measures | [Data model and methods](https://hfabro.github.io/operations-automation-portfolio/business-intelligence/data-and-methods.html) |
| Explore the original systems and case studies | [Work library](https://hfabro.github.io/operations-automation-portfolio/work/) |

Future engineering evaluations follow the [engineering direction and admission gates](tools/immersive-experience/ENGINEERING-DIRECTION.md) and [3D-first presentation contract](tools/immersive-experience/SPATIAL-DEFAULT.md). These describe standards and proposed evaluation priorities, not additional deployed features. Existing canonical JavaScript models, native Three.js scenes and offline C++/Python asset recipes remain authoritative within their respective boundaries.

Future usability, navigation and professional gamification studies follow the [visitor experience engineering direction](tools/guided-experience/UX-DIRECTION.md). Reuse the [guided experience contract](tools/guided-experience/CONTRACT.md) and [visitor-first missions](tools/guided-experience/VISITOR-FIRST-MISSIONS.md); planned modes, search and challenge improvements are evaluation scope, not deployed capability.

### Source and maintenance map

| Responsibility | Authoritative source or procedure |
| --- | --- |
| Shared portfolio navigation, theme and interactions | [scripts/app.js](scripts/app.js), [styles.css](styles.css) and the page-specific assets described below |
| Portfolio visual design | Approved identity: [Alloy & Current](tools/immersive-experience/ALLOY-CURRENT.md); active [creative contract](tools/immersive-experience/CONTRACT.md). Runtime shared tokens remain in [styles.css](styles.css), projected by [brand.mjs](tools/design-system/brand.mjs); homepage candidate overrides are transitional in [bright-home.css](assets/bright-home.css). See [design-system contract](tools/design-system/CONTRACT.md) and [validation history](tools/design-system/VALIDATION.md). |
| Seven generated system pages | [tools/build-system-pages.mjs](tools/build-system-pages.mjs); preserve each system's application logic when regenerating its framing |
| BI interfaces, rules and scenario fixtures | [tools/bi-prototype/preview/](tools/bi-prototype/preview/); [tools/build-bi-pages.mjs](tools/build-bi-pages.mjs) generates the public BI pages |
| BI source/output boundaries and route catalog | [Projection contract](tools/bi-prototype/PUBLIC-PROJECTION-2026-11-15.md), the generator's `BI_PAGES`, and generated [manifest](tools/bi-public-manifest.json) |
| Aster Works reference, executive reporting and site launch | [E4 state](tools/aster-enterprise/E4-STATE.md), [canonical catalog](tools/aster-enterprise/catalog.mjs) and `node tools/aster-enterprise/build.mjs` |
| Validation and workflow coverage | [Browser quality checks](#browser-quality-checks), [workflow regression runner](tools/run-regressions.mjs) and [CI definition](.github/workflows/validate.yml) |
| Publication, deployed acceptance and recovery | [Release and recovery](RELEASE.md) and [portfolio acceptance](tools/redesign/PORTFOLIO-ACCEPTANCE.md) |

Edit canonical sources before regenerating public output. Keep independent guided examples, temporary journals, dated cohorts and historical research explicitly identified; sharing a page or an identifier does not join their records. The [connected BI](#connected-business-intelligence) and [temporary journal ownership](#saved-journal-ownership-and-recovery) sections describe the implemented controls. Automated results and manual assistive-technology or physical-device acceptance are distinct evidence; see the validation limits below.

## Project purpose

This is the public-facing proof-of-work portfolio for David H. Fabro. Its primary function is to showcase operational systems, case-study thinking, Smart Factory strategy, architecture, controls, maturity, and outcomes—not to reproduce an online résumé. Experience and credentials remain secondary evidence behind the work.

The portfolio also connects demonstrated work to repeatable operational problem patterns. That structure is intended to validate whether the same capabilities could support future independent operational-systems services without presenting an established consulting company or hard sales funnel.

The repository is published for professional evaluation. Copyright and reuse boundaries are documented in `COPYRIGHT.md`; publication does not grant a production-deployment or redistribution license.

The primary brand is intentionally personal. `Fabro Operational Systems` is stored only as an exploratory future-business value in `scripts/site-config.js`; it is not presented as an established firm.

## Public evidence and fictional data

Numerical scenario inputs and demonstration workload sizes are independently invented; they are not transformed versions of confidential employer figures. Public case studies emphasize transferable problem-solving, control ownership, architecture, risk and verification. They do not present fictional examples as employer achievements. Private exports and numerical audit ledgers are never published to the repository.

## Technology stack

- Semantic HTML5
- Modern CSS with responsive, dark/light, reduced-motion, and print styles
- Vanilla JavaScript for the default site, including the Aster Works 2D plan and angled view
- Synthetic HTML/CSS product visuals and architecture diagrams
- Restrictive browser content policy and no-referrer policy on every page
- Static hosting with no backend, tracking, analytics, or runtime requests to a package registry
- Aster Works and Workplace Planning Studio load their own self-hosted Three.js 0.187.0 (MIT) bundles when their spatial workspace becomes visible in the default 3D presentation, or when a visitor explicitly activates 3D. Plan remains a usable fallback and can be requested directly with `?view=plan`. esbuild 0.28.2 reproduces the checked-in bundles. [Aster Works dependency record](tools/immersive/VALIDATION.md) · [Workplace Planning Studio validation](tools/workplace-planning/VALIDATION.md)

The checked-in site runs on a static host without installing packages or running a build.

## Fresh-machine prerequisites

- The checked-in public runtime serves directly from a static host. Use Git with a fresh clone or verified remote refs. Node.js 24.22.1 on Windows x64 is the verified fresh-clone baseline for preview, static checks, generators and renderer reproduction. The CI Node environment is defined by its runners and container.
- Optional renderer reproduction uses Three.js 0.187.0 and build-only esbuild 0.28.2. Use Windows or Linux x64, `tar`, and access to the npm registry or an integrity-checked local tarball cache. The builder pins SHA-512 values and compares the bundle and MIT notice byte for byte. [Build and dependency record](tools/immersive/VALIDATION.md)
- Browser checks use the development-only Playwright 1.62.1 and axe-core 4.14.0 package pins. Install them in a temporary or ignored tools directory and install the matching browser executables, or use the exact CI environment. The Firefox/WebKit jobs use the Playwright noble image pinned by digest in the [validation workflow](.github/workflows/validate.yml). Use GitHub CLI or the equivalent GitHub UI for authorized release operations.

## Run locally

Because the site uses clean directory routes, run it through the included local static server from this project folder:

```powershell
node .\tools\serve.mjs
```

Then open:

```text
http://127.0.0.1:4173/
```

Stop the server with `Ctrl+C`.

The included preview binds to loopback and blocks private inputs, Git metadata, temporary files and tooling. It requires Node.js and runs without package installation. The preview restrictions apply locally. GitHub Pages publishes the root of protected main and can serve tracked developer files including README.md and tools/validate-site.mjs. Keep private inputs and recovery materials outside public Git.

## Build instructions

The production runtime is static HTML, CSS and JavaScript, with no bundler or runtime package installation. Some public pages are generated from canonical sources; use the maintenance map above instead of editing those outputs directly. Release validation includes source/output consistency, links, rule and workflow checks, and appropriate rendered acceptance.

When Node.js is available, run the included no-dependency validation command before publishing:

```powershell
node .\tools\validate-site.mjs
node .\tools\test-system-data.mjs
node .\tools\test-system-page-build.mjs
node .\tools\test-bi-page-build.mjs
```

It checks local links and fragments, duplicate IDs, required launch artifacts, demo security and sharing metadata, shared demo navigation, common leakage indicators, and JavaScript syntax. The same validator runs automatically on pushes and pull requests through a least-privilege GitHub Actions workflow whose checkout dependency is pinned to an immutable commit.

Seven system pages are assembled from `tools/build-system-pages.mjs`. Edit that source when changing their metadata or static framing, then run `node tools/build-system-pages.mjs` to regenerate them. `node tools/build-system-pages.mjs --check` detects drift without writing files. The rebuild-safety test also verifies that regeneration preserves the shared workspace/help hooks and that check mode rejects an edited output without overwriting it; CI runs this test before release.

## Browser quality checks

The pull-request workflow also runs Playwright 1.62.1 and axe-core 4.14.0 in a temporary CI tools directory. These are development-only auditors; nothing is added to the published site's runtime. The workflow checks discovered public routes at desktop/mobile sizes in both themes, exercises discovery and keyboard navigation, protects Ladder identity and responsive native progression, and screens portfolio-shell, demo and BI states for WCAG 2.2 AA rule violations. The scripts and CI definition identify each check's actual scope; passing a check does not establish coverage of every possible interaction.

To reuse an existing local installation, set `PLAYWRIGHT_MODULE` to its module directory and `AXE_CORE_PATH` to its `axe.min.js` file. Set `BROWSER_CHANNEL=msedge` to use installed Edge, or leave it unset for Playwright Chromium. Then run:

```text
node tools/test-browser.mjs
node tools/test-gallery.mjs
node tools/run-regressions.mjs
node tools/audit-accessibility.mjs
node tools/audit-demo-accessibility.mjs
```

Every demo shares a task-specific help disclosure and a confirmed full-session restart. Its existing application controls remain specific to the workflow.

`tools/test-engine-compatibility.mjs` discovers the public HTML routes and checks them at four widths in both theme preferences, then exercises representative navigation and workflow paths. `tools/audit-demo-accessibility.mjs` screens all 15 demo entries and their expanded help disclosures. Both default to Chromium; set `BROWSER_ENGINE=firefox` or `BROWSER_ENGINE=webkit` to use a matching installed Playwright test browser. `BROWSER_CHANNEL` applies only to Chromium. CI runs the Firefox and WebKit checks as separate jobs using the same pinned development tools. Use `--workflows-only` with the compatibility runner for focused workflow diagnostics. The WebKit test build does not replace physical Safari/iOS acceptance. Follow the [Playwright browser installation instructions](https://playwright.dev/docs/browsers) when setting up these optional development browsers.

The maintained workflow runner lists the focused tests in `tools/run-regressions.mjs`; individual scripts can be run separately to investigate a failure. CI uses the same runner, including notification draft/cancel/submit/reset behavior, identity, record locking, guided controls, report filters, and evidence handling.

Each browser check starts and stops its own loopback preview (ports 4174, 4175, 4184, 4186, 4188–4193, 4195–4198, 4201, 4204, 4207, 4209, 4218, and 4220; override with `TEST_PORT`). The connected-rules check is a dependency-free unit test and does not start a server. The ordinary preview accepts `PORT` and otherwise uses 4173. Reports and screenshots go to ignored `tmp/` directories; never commit these directories. Automated accessibility results supplement keyboard and visual inspection and do not certify conformance. Physical touch devices, assistive technology, and other browser engines need separate validation.

The Work library uses `data-work-kind` (`implemented`, `analytics`, or `architecture`) on each project card. Its optional search and maturity filters use native controls, announce result counts, preserve shareable `q`/`maturity` query parameters, and show all projects when JavaScript is unavailable. Add new cards to the evidence table as well as the library, and update the library summary count.

For release and recovery steps, see [Release and recovery](RELEASE.md).

## Deployment options

The folder can be deployed unchanged to any static host, including:

- GitHub Pages
- Cloudflare Pages
- Netlify
- Vercel
- Azure Static Web Apps
- Any conventional static web server

The prepared GitHub Pages production URL is:

```text
https://hfabro.github.io/operations-automation-portfolio/
```

Canonical, Open Graph, Twitter image, and structured-data URLs are configured for that address. Update those values if the site later moves to a custom domain.

## Edit brand and contact content

Update `scripts/site-config.js` for:

- primary name and descriptor
- exploratory future-business name
- email (optional; intentionally blank in the public build)
- LinkedIn URL
- location
- resume URL

The confirmed LinkedIn value has been populated from supplied information. The email value is intentionally blank so the public page directs contact through LinkedIn without exposing an email address. The public location is intentionally generalized to the Chicago Metropolitan Area. A GitHub account exists, but its public link is intentionally omitted until the profile is professionally aligned with the portfolio.

The concise homepage lives in `index.html`. Major content is organized into task-focused hubs:

- `work/` — selected systems, maturity labels, evidence map, and detailed case studies
- `demos/` — the complete interactive proof lab
- `approach/` — delivery method, independent-build model, AI controls, and security
- `smart-factory/` — maturity, roadmap, IT/OT, governance, and value-realization approach
- `about/` — results, experience progression, capabilities, credentials, and contact

Shared presentation lives in `styles.css`, hub and case-study layouts live in `assets/hubs.css`, and the homepage, Work gallery, and Systems index have page-specific styles in `assets/home.css`, `assets/gallery.css`, and `assets/systems.css`. `assets/polish.css` provides the shared rounded treatment on portfolio pages. Shared interaction behavior lives in `scripts/app.js`.

## Interactive demonstrations

Public workflow examples (individual provenance is stated on each route) are available at:

- `/demos/plant-operations-hub/`
- `/demos/facility-leaks/`
- `/demos/ladder-inspection/`
- `/demos/digital-kanban/`
- `/demos/toolbox-talks/`
- `/demos/ehs-control/`
- `/demos/electrical-analytics/`
- `/demos/forklift-fleet/`

The independently authored hub links to `/demos/service-intake/` and `/demos/facility-leaks/`: guided, route-local fictional annex cases, separate from the historical career case study and all enterprise journals. Their source of truth is `scripts/annex-workflows.mjs`; `scripts/annex-guide.mjs` and `scripts/annex-entry.js` implement the guided interface. The independent environmental-control guide at `/demos/ehs-control/` uses `scripts/environmental-controls.mjs` as native evidence authority, `scripts/environmental-guide.mjs` for its interface, and an explicitly refreshed snapshot; it is separate from QA and annex records. Other workflow recreations retain their own stated scope. Supporting architecture and concept demonstrations remain available at:

- `/demos/compliance-workflow/`
- `/demos/cmms-lifecycle/`
- `/demos/telemetry-explorer/`
- `/demos/connected-operations/`
- `/demos/building-operations/`
- `/work/industrial-facility/` — Aster Works, a fictional manufacturing facility with a semantic dependency table, plan, angled map and default 3D when the spatial workspace is visible. See the [3D-first presentation contract](tools/immersive-experience/SPATIAL-DEFAULT.md) and [scene build and model verification](tools/immersive/VALIDATION.md).
- `/demos/smart-factory-roadmap/`

The original eight demos retain optional guided runs. The shared `scripts/demo-guide.js` configuration points to real interactive controls and advances on confirmed state signals where required. The new platform recreations use direct, labeled task steps instead of an additional guide overlay.

The systems library uses `scripts/demo-series.js` and `assets/demo-series.css` for previous/next navigation. The simple service form returns directly to the hub. Canvas-style workflows retain `scripts/canvas-sim.js` and `assets/canvas-sim.css`; new SharePoint, Forms, and Power BI recreations intentionally use different platform-appropriate interfaces.

### Maintaining the recreated systems

- Native scenario models and guide entry modules in `scripts/` are the current authority. The legacy operations and workflow engine files are retained for the bounded retirement/cache review, not for active generation or validation.
- `assets/operations-systems.css`: source-platform-inspired presentation.
- `assets/demo-polish.css`: shared demo framing and product-interface styling for Canvas and operational system recreations.
- `assets/platform-fidelity.css`: targeted ladder and physical Kanban refinements.
- `tools/build-system-pages.mjs`: assembles the seven new static HTML wrappers. Run only when changing wrapper metadata or structure; edit the generator rather than generated wrapper files.
- `tools/test-system-data.mjs`: compatibility command that runs the current annex, learning, electrical and fleet native model suites.
- `tools/guided-experience/fleet-assurance.test.mjs` and `fleet-guide.test.mjs`: independent fleet observations, bounded equal-request plans, charger occupancy, deadlines, reconciliation, guardrail and guide state.
- `tools/guided-experience/electrical-assurance.test.mjs` and `electrical-guide.test.mjs`: independent electrical interval identity, coincident aggregation, missing/zero, matched evidence, modeled opportunities and guide controls.

Private visual inputs are ignored and never part of the release. Do not deploy this entire working directory indiscriminately: publish the reviewed Git tree. Temporary implementation helpers are not supported build tools and must not be committed. No Microsoft authentication, live list, upload, equipment control, or report service is connected.

The ladder inspection demo demonstrates:

- QR-style asset identification without requesting camera access
- a structured six-point inspection
- required-response validation
- deterministic exception and corrective-action rules
- simulated evidence attachment
- separate asset and inspection-occurrence records
- synthetic workflow events, inspection history, and reporting readiness
- clean-pass and safety-exception scenarios

Demo content is separated into:

- `demos/ladder-inspection/index.html` — semantic interface structure
- `scripts/ladder-assurance.mjs` — independent asset, occurrence, history, disposition and evidence projection
- `scripts/ladder-guide.mjs` — guided execution, register and committed-only JSON export
- `scripts/ladder-entry.js` — progressive enhancement entry

The demonstration has no backend and does not submit, transmit, or retain visitor inputs. Refreshing or resetting the page clears the scenario.

The independent compliance workflow demonstrates a fictional reference-instrument quality-assurance requirement, distinct from the historical facilities/EHS case study. A stable master generates a unique occurrence. Native comparison, owner, evidence and tolerance controls determine completion or an unresolved exception; submitted outcomes are locked and reminders are simulated. No accredited calibration, regulatory finding or equipment release is represented. Sources: independent-fixture.js and model.js in demos/compliance-workflow/. The historical demo-data.js is not loaded by the new route.

The independent digital Kanban guide uses `scripts/kanban-assurance.mjs` as the native request and inventory authority, `scripts/kanban-guide.mjs` for requester, restocker and inventory evidence, and `scripts/kanban-entry.js` for progressive enhancement. Exact fictional QR route, atomic batch, composite open-request control, threshold, bounded partial or full transfer, consumption and conserved SKU balances are separate from enterprise stock and purchasing. No production connections.

The telemetry explorer adds an analytical pattern. It provides five synthetic equipment profiles, 30-minute state modeling, accessible interval data, metric switching, a modeled peak-demand overlay, fleet comparison, and explicitly bounded decision-support interpretations. It does not connect to a live API or attribute production savings.

The connected-operations console adds a Manufacturing 4.0 pattern. It provides two synthetic assets and four operating scenarios: stable operation, repeated microstops, quality drift, and material starvation. The interface decomposes OEE, visualizes machine states and modeled rate, shows illustrative loss categories and a contextualized event stream, evaluates illustrative escalation rules against fictional samples, event times, or loss minutes, and keeps the final decision with accountable people. OEE components are scenario assumptions shared by both assets; the interval and loss examples are separate and do not calculate those components. It does not connect to PLC, SCADA, MES, historian, edge, CMMS, or production-control systems and does not claim deployed predictive maintenance.

The CMMS lifecycle demo is an independent fictional maintenance reference system. It demonstrates guided routine and exception cases, versioned template snapshots, unique occurrences, technician evidence and sign-off, threshold validation, locked submission, supervisor disposition, capacity context, and transparent reliability prioritization. It has no live CMMS or ERP connection, does not persist records, and does not claim an enterprise deployment or predictive-maintenance capability.

The Building Operations Command Center generalizes a map-based reporting pattern into building-wide and machine-level visualization. Its code-native, CAD-style synthetic schematics use recognizable drafting conventions, equipment footprints, spatial markers, and a revision block without reproducing a real facility layout. Visitors can filter synthetic report types, select spatial markers, move reports through acknowledgement, work-request, and verified-resolution states, and create a browser-only observation. It is explicitly SCADA-inspired visualization—not a BMS, SCADA, PLC, alarm-management, or equipment-control implementation.

The Smart Factory Roadmap Studio adds the transformation-management layer. Visitors can compare three synthetic plant profiles, select a strategic priority, review an eight-domain maturity assessment, see a synthetic use-case backlog reorder using an inspectable scoring model, and examine a gated foundation-to-sustainment roadmap. It also includes a platform-neutral IT/OT reference architecture and cross-functional governance model. It is an architecture and prioritization prototype—not a claim of enterprise MES, SCADA, PLC, digital-twin, OT-cybersecurity, or multi-site deployment experience.

The eight independent guided routes retain their own validated workflows; active applications share presentation-only finishing where appropriate. The historical Ladder and Kanban case studies describe implemented patterns; their independent public guides are separately authored fictional teaching examples. New implemented-system recreations use platform-specific layouts rather than extending the Canvas shell to every report and portal. Transactional workflows use phone-oriented navigation, while analytics, maintenance, connected-operations, spatial-response, and roadmap experiences use tablet or workspace-oriented screens. Role-appropriate phone, tablet, and full-system experience modes preserve the working controls and controlled state changes while showing how a frontline user, planner, supervisor, analyst, facilities leader, or transformation manager would encounter the operating model. The telemetry chart also supports pointer/touch inspection and keyboard interval navigation; the independent Kanban guide provides an explicit requester/restocker handoff with open shortages retained.

## Navigation model

The site uses a hub-and-spoke information architecture:

- the homepage provides a concise orientation, three selected cases, and paths to the complete work and systems libraries
- global navigation stays consistent across all portfolio hubs and case studies
- Work, Demos, Approach, Smart Factory, Business Intelligence, and About each have a dedicated URL
- long hub and case-study pages include a contextual “On this page” navigation
- individual case studies use breadcrumbs and previous/next paths
- every demo includes a return path to its case, work context, or operating hub; the main series also provides previous/next navigation

On desktop, the contextual navigation remains sticky beside the content. On smaller screens it becomes a native expandable disclosure instead of a persistent bottom bar, leaving more viewport space for the work itself. A keyboard-accessible back-to-top control appears after the visitor moves beyond the opening content.

## Add another case study

1. Copy an existing folder under `work/` and give the new case a short, descriptive URL slug.
2. Update the canonical and Open Graph URLs, title, description, breadcrumbs, case navigation, and maturity label.
3. Preserve the evidence pattern: operational problem, constraints, approach, architecture, controls/failure modes, outcome, and lessons.
4. Add the summary card to `work/index.html`; add it to the homepage only if it is one of the few strongest proofs.
5. Link a synthetic demo only when there is a meaningful workflow or decision to operate.
6. Add the new route to `sitemap.xml` and the required-artifact list in `tools/validate-site.mjs` if it is launch-critical.
7. Use only sanitized descriptions and synthetic data; verify every maturity and measurable claim before publishing.
8. Test the page with keyboard and pointer input at 375px, 768px, and 1440px widths.

## Resume

The `/resume/` route links to `resume/david-h-fabro-resume.pdf`, a public-safe derivative of the supplied résumé. The public copy removes the phone number and generalizes the location; the original Word document remains outside the site checkout.

`tools/export-resume-pdf.ps1` requires the explicit `-ConfirmPublicSafeSource` switch. Before using it, create a source copy with private contact details removed. The switch is a deliberate safety gate, not an automated privacy guarantee; always extract and review the finished PDF text before publishing it.

## Privacy and confidentiality

All project descriptions are sanitized. Company interface previews, records, asset identifiers, dates and outcomes are independently fictional. The separately labeled historical BPI Challenge 2019 analysis uses attributed, anonymized public research data under CC BY 4.0; it is not employer data. The site must never include employer credentials, internal URLs, proprietary documents, employee information, private asset identifiers, confidential data, or screenshots from real company systems.

Interactive demonstrations must follow the same rule. Demo data should remain visibly synthetic, require no production credentials, and avoid camera, upload, or external-system permissions unless a future version has a documented and privacy-reviewed reason for them.

The HTML applies route-specific Content Security Policy and a referrer policy. Application scripts and assets are generally same-origin, network connections and form submission are disabled, and the pages restrict frames and objects. Routes such as Aster Works block workers. Business Trends explicitly permits a same-origin worker for its fictional cohort. Review the applicable page policy when maintaining a route. [Security boundaries](SECURITY.md)

`SECURITY.md` defines a bounded vulnerability-reporting policy, and `/.well-known/security.txt` publishes the canonical reporting route. Neither document represents a bug-bounty program, security-service offering, or authorization to test third-party systems.

The current GitHub Pages response provides HTTPS and HSTS, while the project-controlled CSP and referrer policy are delivered in the HTML. A CSP delivered through a `<meta>` element cannot enforce `frame-ancestors` or report-only collection. If stronger response-header controls such as `frame-ancestors`, `Permissions-Policy`, and `X-Content-Type-Options` become a priority, move the static files behind a host or edge layer that supports repository-defined response headers rather than implying those controls are active here.

## Pre-publication checklist

- If an email address is added later, confirm that it is intended for internet-wide distribution and monitor it for spam or phishing.
- Re-scan the résumé PDF after every replacement to confirm that no phone number or precise home location has returned.
- Verify the scope, timeframe, and attribution of every result metric.
- Confirm project maturity labels.
- Confirm all public workload sizes, fleet examples and energy figures are independently fictional, explicitly labeled, and cannot be reverse-mapped to employer information.
- Confirm the GitHub Pages URL or replace it with the selected custom domain.
- Re-run responsive, accessibility, console, and broken-link checks on the selected host.

## Microsoft ecosystem presentation

`scripts/learning-assurance.mjs` is the native authority for independent bilingual lessons, confirmed learning evidence and report projections; `scripts/learning-guide.mjs` implements the guided interface. The independent learning, environmental and annex routes no longer load the legacy `scripts/workflow-contracts.js` or `scripts/workflow-recreations.js` runtime. Retained legacy sources are not current application or validation authorities. Independent ladder authority is `scripts/ladder-assurance.mjs`; the guided interface is `scripts/ladder-guide.mjs` and `scripts/ladder-entry.js`. The standalone route no longer loads its legacy canvas recreation. Run the current native model suites after fixture changes.

`assets/microsoft-surfaces.css` is the shared presentation-only layer, loaded after route CSS. It separates Canvas workflows, SharePoint pages, Forms questionnaires, and Power BI-style reports from portfolio branding. Preserve the active view and platform markers where their native applications use them. Public navigation says Systems; `/demos/` URLs stay stable. No Microsoft tenant shell, trademark logo, account profile, or live integration is simulated.

Phone/tablet modes use a bounded, keyboard-focusable main scrollport in `assets/device-preview.css`, with internal vertical scrolling and local horizontal table scrolling. System mode remains a normal page. Facility Leak uses its own bounded Canvas surface in `microsoft-surfaces.css`. Connected Operations and Smart Factory are full workspaces, not simulated devices. Do not introduce large minimum heights or nested vertical form/gallery scrollers that expand the outer device. Test bottom actions and confirmations after changing content density.


## Connected Business Intelligence

The published Business Intelligence collection has seventeen generated routes, including the separate Aster Works CA-01 service case. `BI_PAGES` in `tools/build-bi-pages.mjs` is the authoritative route catalog. The generated `tools/bi-public-manifest.json` records its projection. `node tools/test-bi-page-build.mjs` verifies output/source consistency and safe rebuild behavior.

Home, Demos, Work and Smart Factory provide native discovery cards, and shared navigation includes Business Intelligence. The existing Work library and demo URLs remain intact. System appearance, temporary document overrides and project-relative routes are verified by `node tools/test-bi-public.mjs` through the restricted loopback server, using an existing Playwright/axe installation configured through the documented environment variables.

See [the projection contract](tools/bi-prototype/PUBLIC-PROJECTION-2026-11-15.md) for canonical files, project-path preview, metadata/license handling and test coverage. The canonical preview remains available for development; visitors use the published generated pages. Future changes follow [Release and recovery](RELEASE.md), including exact-revision checks and deployed acceptance.


## Business-time model foundation

The independent fictional 90-day event cohort is documented in [the business-time contract](tools/bi-prototype/BUSINESS-TIME-CONTRACT-2026-11-16.md). Its authored builder, generated JSON/browser projections and pure model define period flows, cutoff balances, date availability, owned aging and source dependencies for the trend route. Existing generated audit timestamps are not business history. Native journal formats remain unchanged; public connected records are temporary.

```powershell
node tools/bi-prototype/tools/build_business_time_fixture.cjs --check
node tools/test-bi-business-time.cjs
```

With the existing Playwright environment, `node tools/test-bi-business-time-browser.mjs` compares complete browser/Node model results. These model checks supplement the established UI and workflow suites. The deployed trends view uses the independent fictional cohort with the dates, grains and interpretation limits declared in its contract.

The generated BI route `business-intelligence/business-trends.html` queries this separate fictional cohort through a local worker. It exposes selected-period posted/paid flows, cutoff balances, unknown due dates, owned held-document receipt ages and source-record evidence. `node tools/test-bi-trends.mjs` verifies the rendered project-path route using the same browser/auditor environment as `test-bi-public.mjs`.

## Source-document invoice inbox

Management overview now exposes a separate **current source-invoice index** across financial states, including invoices that have left the hold queue. It validates the displayed purchasing snapshot and retained fingerprints before providing exact-document purchasing/BI links. Guided management examples remain separate; index status filtering preserves existing financial/owner/evidence selections. See [the management discovery contract](tools/bi-prototype/MANAGEMENT-SOURCE-INVOICES-CONTRACT-2026-11-19.md); verify with `node tools/test-bi-management-source-invoices.cjs` and `node tools/test-bi-management-source-invoices-browser.mjs`.

The source-invoice walkthrough connects each staged invoice to its selected purchasing document and BI detail. Purchasing shows the retained original fingerprint, current approved coding, review owner and invoice-specific financial progress. Report KPI totals retain their wider journal/filter scope, with an explicit entry notice. Same-document navigation and read-only evidence inspection preserve the current journal. See [the walkthrough contract](tools/bi-prototype/SOURCE-INVOICE-WALKTHROUGH-CONTRACT-2026-11-19.md); verify with `node tools/test-bi-invoice-trail.cjs` and `node tools/test-bi-invoice-trail-browser.mjs`.

The inbox also offers an explicit **read-only captured purchasing preview**. It snapshots the current temporary purchasing journal, retains existing invoices in duplicate/quantity matching, and separates new hypothetical documents from effects on existing holds. Built-in fictional text/XML sources and a sample for a selected approved PO use the native adapters. Captured source freshness is rechecked after asynchronous work and before confirmed staging. An explicit AP action stages reviewed originals into the same still-current journal; duplicate fingerprints and normalized receipts remain available in this session only. Original-source evidence is inspectable on screen. Posting and payment remain separate. Supplier revisions remain in the guided review mode. The historical model contracts and focused checks are retained for maintainers: See [the staging and retention contract](tools/bi-prototype/SOURCE-INBOX-STAGING-CONTRACT-2026-11-19.md); verify with `node tools/test-bi-inbox-staging.cjs` and `node tools/test-bi-inbox-staging-browser.mjs`. See [the captured preview contract](tools/bi-prototype/CAPTURED-INBOX-CONTRACT-2026-11-19.md); run `node tools/test-bi-inbox-context.cjs` and `node tools/test-bi-inbox-context-browser.mjs` for its focused checks.

`business-intelligence/document-inbox.html` executes bounded plain-text and net-only UBL 2.1 XML invoice extraction with SHA-256 fingerprints in the browser, preserving original bytes, text-line/XML-path evidence and the text-format supplier-revision workflow. Existing invoice rules supply matching, duplicate, receipt, total and coding holds. Independent price-revision decisions affect only this temporary fictional inbox; connected journals and finances are unchanged. This is not PDF/image/email OCR. See [the inbox contract](tools/bi-prototype/DOCUMENT-INBOX-CONTRACT-2026-11-16.md) and [the explicit UBL subset](tools/bi-prototype/UBL-INVOICE-PROFILE-2026-11-16.md). Full XSD/Peppol validation is not claimed. Run `node tools/test-bi-inbox.cjs` for source/model checks and `node tools/test-bi-inbox-browser.mjs` and `node tools/test-bi-ubl-inbox.mjs` with the established Playwright/axe environment for rendered acceptance.

Finance policy review (`business-intelligence/policy-review.html`) is an independent additive mapping workbench. It uses the unchanged coding resolver and pinned baseline; separate proposer/reviewer identities, prospective effective dates, exact allocation shares, conflict checks and replayable decisions preserve original held requests. It does not edit connected ERP-style journals or release production master data. Run `node tools/test-bi-policy-review.cjs` and the established browser environment with `node tools/test-bi-policy-review.mjs`.

## Reusable BI table handoff

The Data and methods view exposes read-only tables, typed schema/source metadata and source fingerprints for inspection. Row grain, currency, nulls and quality checks remain explicit. Native table construction and hash contracts remain available to maintainers; visitors do not export or import files. See [the table-handoff contract](tools/bi-prototype/BI-TABLE-HANDOFF-2026-11-16.md). Run `node tools/test-bi-table-export.cjs` and the established browser environment with `node tools/test-bi-table-export-browser.mjs`.


## Connected Finance resolution

The browser-only [Finance resolution](business-intelligence/finance-resolution.html) workbench connects a specific captured coding hold to independent proposal/review, a dated recheck and a new purchasing draft. Source fingerprints and replay bind the original request; existing holds and PO coding remain inspectable. Guarded handoff preserves changed/damaged current sources and requires explicit confirmation before replacing a different guided context. Replacement is refused when it would orphan linked maintenance or work evidence. The normal PO, receipt, invoice and payment controls continue separately. This is targeted application of an approved simulated rule, not global master-data release or recoding of existing purchases.

Run `node tools/test-bi-finance-resolution.cjs` for legacy parity and source/approval/financial invariants. With the established Playwright/axe environment, `node tools/test-bi-finance-resolution-browser.mjs` verifies the actual management-to-Finance-to-purchasing-to-BI path, responsive accessibility, evidence inspection and replacement guards in the selected browser engine. See [the resolution contract](tools/bi-prototype/FINANCE-RESOLUTION-CONTRACT-2026-11-16.md).


The hub also offers a **read-only evidence consistency review** of current temporary source records and native model projections. The existing replay, fingerprint and source metadata rules remain authoritative; source drift or stale asynchronous results cannot publish evidence. This checks consistency within the supported simulation profile, not authorship. The original bundle format and validation remain available for maintainer fixtures. Run `node tools/test-bi-evidence-review.cjs` for the model contract; integrated browser tests cover the current evidence review and journal isolation.

The hub figures distinguish current validated journal revisions, empty defaults and unavailable sources. A committed empty journal remains distinct from a missing source.

The maintainer evidence model retains format `SIMULATED-CONNECTED-BUSINESS-EVIDENCE`, version 1, and existing checkpoint/model blocks. Its `journalSources` compatibility fields (`availability`, `savedRevision`, `snapshotOrigin`) describe validated source availability and revision, not durable browser storage. Visitors inspect evidence on screen; no file transfer or cross-document recovery is offered.

The BI hub also offers a short four-stop business review of the existing management context. It leads visitors through financial position, invoice ownership, coding governance and maintenance evidence before they try the full working journeys. Admitted same-document navigation retains current operational records; the independent dated cohort, document inbox and historical research remain explicitly separate evidence modes.

<a id="saved-journal-ownership-and-recovery"></a>

## Temporary journal ownership and session boundaries

Fifteen admitted factory views share six separately scoped, validated in-memory journals within one document. Native actions retain role, freshness, confirmation, atomic handoff and scoped reset safeguards. Current evidence inspection and navigation do not create or replace records. A stale or invalid command cannot overwrite newer source state. Reload, true exit, new tab and restored document entry start clean; there is no visitor save/restore, file import/export or browser preference persistence. Appearance starts with the system color scheme and explicit overrides last only within the document. Legacy visitor storage is not read, cleared or migrated. Historical contracts below document model and maintainer test provenance, not the public storage transport. The current direction is [connected factory demo-only](tools/guided-experience/CONNECTED-FACTORY-DEMO-ONLY.md).

| Area | Contract | Focused browser check |
| --- | --- | --- |
| Purchasing editor | [Checkpoint ownership and recovery](tools/bi-prototype/PURCHASING-RECOVERY-CONTRACT-2026-11-16.md) | `node tools/test-bi-purchasing-recovery.mjs` |
| Invoice batches | [Saved-source staging](tools/bi-prototype/BATCH-SOURCE-CONTRACT-2026-11-16.md) | `node tools/test-bi-batch-source.mjs` |
| Maintenance and work | [Decisions, imports and grouped replacement](tools/bi-prototype/MAINTENANCE-WORK-SOURCE-CONTRACT-2026-11-17.md) | `node tools/test-bi-maintenance-work-source.mjs` |
| Aster Works ladder corrective action | [Scoped case journal and recovery](tools/aster-enterprise/E3-OPERATIONAL-INTEGRATION.md) | `node tools/aster-enterprise/e3a-browser.cjs` |
| Aster Works stock replenishment | [Native purchasing and scoped inventory recovery](tools/aster-enterprise/E3-OPERATIONAL-INTEGRATION.md) | `node tools/aster-enterprise/e3b-browser.cjs` |
| Business report | [Read-only resume and explicit replacement](tools/bi-prototype/REPORT-HANDOFF-CONTRACT-2026-11-17.md) | `node tools/test-bi-report-handoff.mjs` |

These checks use the existing Playwright/axe environment and browser-engine selector. Journal formats, financial calculations and the separate posting/payment controls remain authoritative. The current public transport is verified separately by `node tools/guided-experience/cf02-zero-public.cjs` and the CF02 canonical runtime suites; authenticated production storage and multi-user authorization require a separately designed implementation.

The Firefox/WebKit compatibility matrix uses the official Playwright `v1.62.1-noble` image pinned by digest, paired with `playwright@1.62.1`. Browsers and system dependencies come from the image; all existing suites and timeouts remain. Update the package and image together, and retain the executable/version admission check. See [the compatibility environment notes](tools/bi-prototype/MANAGEMENT-SOURCE-INVOICES-CONTRACT-2026-11-19.md#reproducible-compatibility-environment).

The independent Electrical Analytics guide uses `scripts/electrical-assurance.mjs` for fixed UTC meter evidence, `scripts/electrical-guide.mjs` for read-only analytical views and `scripts/electrical-entry.js` for progressive enhancement. Combined intervals require both fictional meters; absent observations are not zero. Matched comparisons and delivery-only opportunities are not verified savings or a utility bill. The independent fleet guide has its own separate native authority. No production connections.

The independent Forklift Fleet guide uses `scripts/fleet-assurance.mjs`, `scripts/fleet-guide.mjs` and `scripts/fleet-entry.js` for fictional snapshot readiness and bounded charging comparison. Both plans use the same eligible energy request; withheld assets and unmet energy are explicit. No operational approval, achieved savings, actual tariff, enterprise join or production connection. Legacy assets remain until the separate reference and retirement audit.
