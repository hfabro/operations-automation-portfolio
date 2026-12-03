# Post-release UX corrective assessment

Production and recovery baseline `9ca46583ea7214940615b15d9b2a9bbe44bd5b56`. The independent [production audit](https://github.com/hfabro/operations-automation-portfolio/blob/51a1ae7c3f0f524ad7a06eee8e675911381aa840/tools/acceptance-audit/ASSESSMENT.md) remains on its audit branch. This assessment covers NAV-01 and PERF-01. The draft PR identifies the exact candidate tree and hosted validation run.

## NAV-01 · Contextual workflow landing

From Plant Operations Hub, activate each listed card. On production the hash selects the intended view internally, but lacks a rendered target and leaves the visitor at scroll position zero. The canonical view control is now the fragment destination. The landing runs on the next rendering frame, after native fragment processing, and focuses and scrolls the advertised selection together. Hosted WebKit exposed a timing gap in the earlier candidate when the test observed focus before scrolling. Same-document changes select the view again and preserve in-memory form drafts where applicable. The original links and default views keep their existing URLs.

| Hub card | Destination | Before | Candidate |
| --- | --- | --- | --- |
| Open leak reports | `demos/facility-leaks/#admin` | Scroll y=0, no target | Facilities queue selected, visible and focused |
| Toolbox talks admin | `demos/toolbox-talks/#admin` | Scroll y=0, no target | Completion administration selected, visible and focused |
| Compliance management | `demos/ehs-control/#report` | Scroll y=0, no target | Management snapshot selected, visible and focused |

The existing controls give keyboard and assistive-technology users the view name and pressed state. Adding empty anchors would have left that state disconnected from the landing. Script-free entry lands on the existing substantive explanation for each simulation. When a same-document fragment change rebuilds a view, Chromium can drop its CSS `:target` reference to the replaced node. The location, active control, selection and scroll still agree. Initial entry and reload resolve native `:target`.

Sources are `tools/build-system-pages.mjs`, `scripts/operations-systems.js`, and `scripts/workflow-recreations.js`. The generator owns the three emitted route pages. No journal writes or snapshot refreshes occur on entry. `verify.cjs` checks pointer, keyboard activation, touch emulation, hard reload, Back/Forward, route defaults, same-document hash changes, visible focused controls, script-free anchors, and unchanged local/session storage across the handoffs.

## PERF-01 · Aster Works initial layout

The published audit observed CLS 0.310 at 390 px and 0.236 at 1440 px on direct cold entry. A second diagnostic held the startup module until the initial paint. With fonts loaded, the baseline inserted a 1,732 px or 1,282 px workbench into normal flow, moving the visible next section. The map had stable intrinsic sizing. Its 57 initial SVG elements populated the viewport after startup and did not account for the full section displacement.

The authored `work/industrial-facility/index.html`, `plant.css`, and `plant.js` keep the workbench shell in flow from first paint. Native `inert` defers interaction and accessibility exposure until the controls are ready. The affected-load result reserves a line and can wrap. The map retains its existing sizing and the static fallback retains its semantic content. A fixed placeholder height would have been brittle across breakpoints. A loading overlay would have left the geometry problem. In the held-module candidate at 390 px, the map started at y=825 and moved by 0.02 px. At 1440 px it stayed at y=757. Below-viewport details still expand when populated.

### Paired cold local measurements

Playwright Edge on Windows, exact baseline application files and candidate served at the GitHub project path with fresh browser contexts, viewport height 900 CSS px. Constrained condition used 4× CPU slowdown, 150 ms latency, 200,000 B/s down and 93,750 B/s up. Samples alternated baseline and candidate. See [individual samples](performance.json) and [driver](measure.cjs).

| Width and profile | Baseline CLS, individual | Baseline median / worst | Candidate CLS, individual | Candidate median / worst |
| --- | --- | --- | --- | --- |
| 390 constrained | .349, .349, .349 | .349 / .349 | .000, .000, .000 | .000 / .000 |
| 1440 constrained | .267, .267, .267 | .267 / .267 | .000, .000, .000 | .000 / .000 |
| 390 unthrottled | .349 | .349 / .349 | .000 | .000 / .000 |
| 1440 unthrottled | .267 | .267 / .267 | .000 | .000 / .000 |
| 320 constrained | .299 | .299 / .299 | .000 | .000 / .000 |
| 768 constrained | .454 | .454 / .454 | .000 | .000 / .000 |
| 1024 constrained | .378 | .378 / .378 | .000 | .000 / .000 |
| 1920 constrained | .141 | .141 / .141 | .000 | .000 / .000 |

At 390 px constrained, LCP median/worst was 1,712/1,776 ms before and 1,780/1,780 ms after. At 1440 px it was 1,716/1,720 ms before and 1,804/1,812 ms after. These small lab samples show an increase of 68–88 ms in constrained median LCP. The click-to-two-animation-frames probe for angled view was 39–43 ms before and 37–45 ms after in those samples. It includes frame scheduling and serves as a local responsiveness proxy. Each direct sample made 14 resource requests and zero optional scene-bundle requests. Same-profile payload increased by 120 raw bytes on the uncompressed local server. No horizontal document overflow registered at the six widths. Local timings and byte counts should be interpreted in the stated test environment. Field LCP, CLS and INP are unmeasured.

The settled baseline and candidate viewport captures were byte-identical at each of 390 and 1440 px. Recreate with `PORT=4273` and `PORT=4274` previews using `tools/serve.mjs` with `BASE_PATH=/operations-automation-portfolio`, then run `node tools/ux-acceptance/measure.cjs` with Playwright available. The driver puts the matched renders and laboratory data under ignored `tmp/ux-acceptance/`.

## Release preparation

- Local targeted landing and explorer-entry checks passed in Edge, Firefox and WebKit. They cover homepage discovery, direct entry, reload, an angled air fragment, reduced motion, script-free content, and zero optional 3D requests.
- The existing immersive browser driver passed in Edge, Firefox and WebKit. It covers the project-path 2D plan, angled projection, asset selection, utility reconciliation, Crossing A, both themes, accessibility screening, explicit 3D rendering and simulated failure/context loss with focus recovery. Static site and deterministic generated-page checks passed. Hosted CI runs the new regression driver in all three engines.
- The scoped diff review covers the changed canonical sources, generated wrappers, CI, documentation, and the numeric browser evidence. It introduces no employer data, professional claims, dependencies or new use of persistence. The scene bundle and model files retain their baseline bytes. The private organization-specific denylist and an exhaustive secret audit remain outside this review.
- Physical-device usability, native assistive technology, participant comprehension and field performance remain unverified. Separate owner authorization is required before merge and deployment.
- Keep the audit checkpoint and production baseline. If a future authorized deployment regresses, use a normal revert of the release merge under [RELEASE.md](../../RELEASE.md), re-run required checks, use the authorized Pages process, and verify the resulting revision and smoke paths.


## Final preflight · Primary module failure

With JavaScript enabled and the primary `plant.js` request blocked, candidate `dd467f5ca8d09a10c0f7b8e91cbca341a94c3325` left a visible, inert shell and no startup recovery guidance. Disabling JavaScript entirely showed the separate static summary as designed. Failure of the optional renderer occurs after the primary module starts and continues to use its existing 2D recovery path.

The successor keeps the shell's reserved dimensions while showing a static recovery message and a link to the original cooling case. It requires only the page and its existing stylesheet. On successful startup the message disappears and the interactive shell becomes visible. A focused recovery link hands focus to the 2D control if startup completes while the link is focused. No-script behavior continues to use the existing static facilities summary.

The targeted browser regression aborts the primary request, verifies the recovery link and unavailable controls, follows the link via keyboard, reloads with the module restored, verifies the rendered plan, and observes zero optional renderer requests. It passed in Edge, Firefox and WebKit. Three fresh constrained Edge entries per width confirmed zero observed startup CLS and zero optional bundle requests at 390 and 1440 CSS px. LCP observations in ms were 1848, 1800, 1784 at 390 px and 1820, 1816, 1816 at 1440 px. These are local samples under the same viewport height and CPU/network profile as above. Independent review and explicit authorization apply to the successor reported in PR #47.
