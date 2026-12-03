# Enterprise showcase checkpoint

## Baseline and candidate

- Public baseline and rollback source is main at ee79214386ed042667f684f9283684fd1c30b648. Handoff 264c50ffa898032083e92b8fd7c6f17ebd91339e is its descendant. Homepage and governance checkpoint is 25d5aaf51c0e5c7ca6a67717e9fb2cd8a2ec5591. Discovery checkpoint is c2daee736bedfc7b6ba46966949adb0d04510cdf. Independent review used 76db6ea9de3d01c5b35b9dddf47c48fe849b7cd2. This follow-up checkpoint accompanies [draft PR #41](https://github.com/hfabro/operations-automation-portfolio/pull/41) on improve/enterprise-showcase-20261201.
- The homepage has real demo previews, a reconciled management-fixture chart and table, six filterable native demos, inspectable evidence, and session-safe BI entry points. Work and Demos lead with their own libraries. Smart Factory, Approach, About and seven case studies share the editorial shell. The canonical BI showcase separates the guided review, saved journals and machine workflow. Generated changes are limited to the BI landing page, its stylesheet and manifest.
- Accepted route, query, fragment, filter, simulation and journal contracts remain in their existing sources. No new runtime dependencies, models, releases or external requests. Seven WebP previews now total 169,306 bytes. Source views are Machine Intelligence analysis grid, Plant Operations employee tools, Ladder and Kanban system modes, Electrical Usage daily electricity, Telemetry system chart and CMMS system workspace, all rendered from fresh fictional demo contexts.

## Render comparison

Viewed Amazon Ergo and the prior portfolio at identical 1440 and 390 px viewports, then candidate desktop and mobile layouts in both themes. The reference supplied a focused reading hierarchy, explicit quantitative evidence and category-based discovery. The portfolio baseline deferred evidence behind the front-page framing and the full discovery libraries behind a large BI promotion.

| Dimension | Candidate and evidence |
| --- | --- |
| Hierarchy, type and spacing | Short editorial lead, an immediate genuine workflow preview, local section links and consistent reading widths. Work and Demos put the relevant browse actions first. |
| Evidence and traceability | The chart's $1,300 posted invoice total partitions into $1,250 paid and $50 unpaid. A native table gives the same values. The canonical fictional snapshot compiles to the displayed amounts. Held documents stay in a separate queue. |
| Discovery and functional depth | Six home demos are visible without JS. Filters announce result counts and restore browser-history state. Native launches and evidence controls are independent. BI links lead to distinct current-journal and read-only review paths. |
| Mobile, accessibility and motion | Reflow, keyboard, contrast screening, reduced-motion behavior and light/dark were exercised. Previews have intrinsic sizes and below-fold images are deferred. Native disclosure avoids a carousel and its focus/overflow concerns. |
| Remaining review | Keep the reference's richer comparative data presentation as a future benchmark when comparable data exists. The operating and evidence scopes here justify a simpler chart. Human visual acceptance, assistive technology, physical devices and field performance remain unverified. |

Pinned browser tools are development-only. Buildless HTML/CSS and a small filter script retain project-path hosting and offline independence. The measured payload cost is local workflow imagery. Screenshots and timing logs remain in ignored local QA output. Use the draft PR for exact-revision test and performance evidence.

## Validation and next action

- Source gates run with `node tools/validate-site.mjs`, `node tools/test-system-data.mjs`, `node tools/test-system-page-build.mjs` and `node tools/test-bi-page-build.mjs`.
- Browser coverage includes the existing gallery, navigation, accessibility, compatibility and BI contracts. New checks cover management-fixture reconciliation, gallery history, keyboard filter and disclosure, native no-script launch, WebP decoding and reduced-motion. Work reserves the contents and filter geometry before deferred initialization. Six narrow cold loads after the filter fix showed zero layout shift. With scripting disabled, all case and demo links remain available. A prior hosted BI check showed fragment focus taking precedence over the test keyboard action. The test now waits for the loaded fragment and exercises the same native summary and four destinations.
- Candidate review uses the draft PR's exact-head evidence. Complete independent confidentiality and visual acceptance before any separately authorized production action. Restore via a reviewed normal revert to the verified baseline as documented in RELEASE.md.

## Independent review follow-up

- Restored homepage `#perspective-title` and `#contact-title` at the current headings and retained `#method-title`. The browser suite asserts that each direct URL reaches a visible heading below the sticky header.
- Refreshed three previews from asserted outcomes in fresh native demo sessions. Ladder shows removal, corrective action and a synthetic notice. Kanban shows submitted and refilled events in the browser audit trail. CMMS shows the locked disposition after corrective work was requested. Copy conveys each outcome at narrow widths. Workflows, canonical sources and generated outputs retain their established contracts.
- Evaluated an embedded machine replay and a new evidence disclosure against the current first viewport. The launch and existing evidence panel already expose the relevant next actions. A reduced replay would add a second interpretation of interval quality and separate evidence from the owning journals. Keep machine interaction at its native route.
- The local comparison sheet `tmp/redesign/pr41-comparison.jpg` pairs desktop and mobile opening, quantitative evidence and discovery views. At 1440 and 390 px, the reference uses an article column and benchmark groups. The candidate puts workflow entry first, pairs the paid amount with its denominator, and exposes demo outcomes directly in discovery. Compact previews on mobile rely on their adjacent text for readable outcome summaries.
- Throttled mobile lab sample on Edge 158.0.4370.45 at 390 × 844 CSS px, DPR 2. Five cold contexts per route on the project path, 4× CPU slowdown, 150 ms configured latency, 1.6 Mbps down and 750 kbps up. Median LCP was 1.99 s Home, 1.77 s Work and 2.08 s Demos. Max CLS was 0 on all three. The median browser event duration was 64 ms for the sampled filter or disclosure on each route. Field INP and field percentiles remain unmeasured. Raw samples are local in `tmp/redesign/pr41-mobile-throttle.json`.
- Reviewed the changed public text, preview pixels and identifier provenance against the fictional demo sources. All seven WebPs contain only image data and the same generic sRGB profile. The standard leakage scan passed. A private identifier denylist was unavailable locally, so organization-specific denylist matching could not be run; the prior scoped independent confidentiality review applies to its reviewed revision.
- Before production approval, review the sheet and verify touch, orientation and zoom on physical iOS Safari and Android Chrome. Exercise native fragments, filters, demo links and disclosure with VoiceOver or TalkBack and a desktop screen reader. Check focus order, result announcements, zoom/reflow and high contrast. See draft PR #41 for exact-head CI.

## Reopened Direction A implementation

- Contract head `d2d9e8d74b2f2e59fd5f845f42c5664a79f7c08c`. Retain `d653f47d2dc9d12445ea9157550deab80b1c3f69` as the pre-revision recovery point. Prior release and lab evidence above describe earlier commits.
- Homepage milestone replaces the grid with a native scroll-snap gallery, controls and position reporting, adds a responsive section index, and introduces a read-only machine replay. It calls the projected machine fixture and analyzer directly. It neither reads nor writes journals. Discovery and case surfaces share the white/cobalt and navy/slate palette.
- Local project-path desktop and mobile renders were compared against the recovery and reference. Reference demo arrows advanced 840 px at 1440 and 321 px at 390; the benchmark-table arrow advanced 458 and 228 px respectively. Filter and example dialog were exercised in both layouts. Local working sheet: `tmp/redesign/direction-a-comparison.jpg`.
- Homepage implementation checkpoint is `cba1f778f0df830b51b311494a17f3dd5b79a9a8`. Corrected the 3 px scroll-snap origin mismatch exposed by the Previous-button assertion. The Chromium browser suite passed at that milestone.
- Candidate adds a read-only vibration plot, operating-state ribbon, first-detection jump and native workflow launch. Bars derive from curated observations, exclude rejected records and outline bad-quality observations. At minute 9 there is no condition episode; at 10 there is one. The full interval has 22 running, five stopped and three unknown minutes. The invoice disclosure identifies the two posted fictional source documents. The generated BI hub shares the discovery tokens; the simulation engines and fixtures are unchanged.
- Compared opening, evidence and discovery at 1440 × 900 and 390 × 900. The reference offers an in-place example dialog and independently scrollable benchmark tables. The candidate exposes its first machine decision inline and preserves native routes for full workflows. Desktop shows adjacent cards; at 390 px the next card peeks into view. Sticky section links become a jump disclosure on mobile. The reference's mobile example controls fit above the fold when viewing discovery; the candidate's longer opening chart puts its replay slider and full-demo launch below the first mobile viewport. The hero's primary discovery link is visible. Human comparative acceptance remains open.
- Local browser input: a synthesized touch swipe advanced 309 px to system 2 of 6. Tap Reliability, Next, launch Telemetry and Back restored 2 of 3. Desktop horizontal wheel and mobile jump passed, with no document overflow at 320, 390, 768, 1024, 1440 or 1920 px. Chromium, Firefox and WebKit each passed 19 focused journey checks, including end boundaries and saved position. Static site, synthetic data and both generator contracts passed. Exact-revision CI and acceptance status are recorded on draft PR #41.
- Final mobile lab on the same profile as the earlier recovery measurement: five fresh contexts per route, Edge 158.0.4370.45, 390 × 844 DPR 2, CPU 4× slowdown, latency 150 ms, 1.6 Mbps down and 750 kbps up. Home, Work and Demos median LCP: 2.148, 1.772 and 2.084 s; max CLS 0 for each; sampled event medians 80, 64 and 64 ms. Home previously measured 1.992 s. The new read-only preview uses two existing local model scripts and no new package. These are lab samples. Raw results: `tmp/redesign/direction-a-mobile.json`.
- Remaining: independent comparative design and confidentiality review; physical device, assistive technology and field checks described above. The standard public leakage check passed. New content uses the existing fictional machine and management fixtures. The scoped private identifier list remains unavailable. Local comparison and diagnostics stay outside Git. Next environment: ChatGPT for independent visual and release-readiness review; keep this PR in draft pending owner acceptance.
- CI on `1d83a2614096fb3183bec6d833d46269ca513178` exposed the old BI hub canvas color beneath the new body color. The shared stylesheet now applies the hub tokens to its document root. The BI layout test requires the exact root, body and text colors for both themes on the hub and on the fifteen native routes. Focused browser measurements verified both the hub and machine workspace. At 390 and 1440 px every gallery item became fully visible with the navigation arrows, and axe reported zero violations with the filtered gallery and invoice disclosure expanded.

## Accepted direction and mobile replay refinement

- ChatGPT independent review accepts Direction A, gallery architecture, canonical replay, scoped confidentiality and comparative visual direction at 411fa7a580649e2cc8160ac300a9b2c0022d0237. Owner acceptance remains pending.
- Moved the existing first-detection button to the beginning of the replay component, before the readout and chart. DOM and keyboard order match. The slider and canonical analyzer retain their behavior.
- Focused Chromium checks passed at 320, 390, 768 and 1440 px in both themes. The 44 px control ends at y=657 on the 390 px opening viewport and y=744 at 320 px. Activating it selects minute 10 and reveals one episode. No page overflow or scoped axe WCAG violations. Local captures: tmp/redesign/mobile-replay-light.jpg and mobile-replay-dark.jpg. Static validation passed.
- Physical iOS/Android touch and orientation, screen readers, private identifier matching and field performance remain manual acceptance gates. Exact-candidate CI evidence is on draft PR #41.
- Usage at initialization: 14% five-hour, 87% weekly; resets December 2 10:47:06 CST and December 8 22:47:08 CST. Next environment ChatGPT, GPT-6.1 Sol low, for final bounded mobile acceptance.

## Owner acceptance boundary

Design development is closed at b7da578cdccc786e2539411eca54a64ac50d3104. ChatGPT independently verified all six exact-head CI jobs, reviewed the final diff and accepted the mobile refinement. This is independent AI acceptance; owner acceptance is pending. Reuse existing evidence without repeating successful tests.

Minimum owner procedure, recording device/browser, assistive technology, result and any blocker against b7da578:
- Touch on physical iOS Safari and Android Chrome: first detection selects minute 10 and one episode; drag the slider; swipe/filter the gallery; launch a demo and return.
- Rotate portrait/landscape and zoom to 200%; verify reading, controls and focus remain usable.
- VoiceOver/TalkBack: navigate headings, replay and filters; check names, range values, reading order and result announcements. Include desktop keyboard/screen-reader focus.
- Confidentiality: review the public diff and visible fictional examples for unauthorized employer material or identifiers. Organization-specific private denylist matching remains unavailable.
- Record owner acceptance or concrete findings with explicit limitations. Field performance and separate release approval remain open.

A temporary private-LAN preview command was rejected by automatic approval review without a specific reason. Physical-device access is blocked pending an approved serving method. The existing loopback preview remains the supported local method. No firewall or public hosting changes were applied.

Usage at initialization: five-hour 10%, weekly 86%; resets December 2 10:47:06 CST and December 8 22:47:08 CST. Next environment owner acceptance, then Codex GPT-6.1 Sol low for concrete findings or acceptance recording.

## Phase 2 isolated capital and facility review

Owner-approved research follows `8f2159b1cc0fbf51a40f83d5b1717ff34b8f50f2`. Retain experiment baseline `376c59d461aa8f209e1f14175267155e1b967e41` and production recovery `302101d7ccd35b6fbea1f8995ae713a5f7918f8e`. This worktree tracks `research/phase2-decision-experiments`. The Smart Factory candidate remains on its own branch and draft PR.

Capital now exposes cost components, all three sensitivity rates and full model boundaries. Facility now labels kWth and supplies a shared 2D, angled SVG and opt-in Three.js/WebGL comparison built on the same fictional graph. The [experiment record](../decision-experiments/README.md) contains the working preview, browser evidence and measured tradeoffs. The [integration proposal](../decision-experiments/INTEGRATION.md) identifies discovery routes, ownership and candidate gates.

Next: independent comparative review and owner decision about a future case integration. Physical device and native AT checks, participant testing and release remain open. No prototype files are part of the Smart Factory candidate or deployed tree.
