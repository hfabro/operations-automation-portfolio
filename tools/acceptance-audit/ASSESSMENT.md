# Production experience acceptance audit

## A. Executive decision

**Targeted remediation required. Keep the current production release.** The portfolio communicates plant operations and maintenance leadership supported by data and automation. It gives a recruiter a short path and a technical reviewer substantial evidence. Two observed defects warrant independent review before changes: three dashboard cards miss their advertised workflow destinations, and direct entry to the flagship facility can shift the document considerably during startup. Neither finding prevented completion of the sampled primary workflows. Retain the positioning and established visual system.

Audit subject [production](https://hfabro.github.io/operations-automation-portfolio/), exact merge `9ca46583ea7214940615b15d9b2a9bbe44bd5b56`. Repository ID `1443678560`; `main` and the latest successful root-of-main HTTPS Pages build both matched. [Post-merge CI](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47119748121) passed all six jobs. Audit branch `audit/production-experience-9ca4658` starts from that merge. AGENTS.md and RELEASE.md govern the work. Production was untouched.

## B. Scorecard

Editorial judgment from one reviewer. Scale 5 = very effective in this sample, 4 = effective with friction, 3 = material improvement area. Accessibility ratings describe observed behavior, not conformance certification.

| Area | /5 | Evidence and consequence |
| --- | --- | --- |
| Navigation | 4 | All header destinations and demo catalog entries reached. Three advertised in-demo shortcuts miss their destinations. |
| Usability | 4 | Task-led starts and working Back/Forward. Ecosystem breadth and repeated entry labels ask some visitors to infer depth. |
| Mobile | 4 | First actions visible at 390 px. No document overflow in 120 representative layouts. Dense charts and spatial text benefit from their available tables/controls. |
| Accessibility | 4 | Keyboard and selected axe checks pass. Missing anchor targets remove the expected starting point. Physical devices and native AT remain open. |
| Visual design | 4 | Strong editorial opening and consistent light/dark hierarchy. BI and demo interiors become denser than the review paths. |
| Technical credibility | 5 | Opt-in 3D, repeatable scenario outcomes, reset and exception handling, linked financial and work evidence. |
| Professional positioning | 4 | Operations scope appears before artifacts. Team leadership and career progression carry more context on About and in the résumé. |
| Business-value communication | 3 | Uptime, risk, control and cost are concrete in examples. Demonstrated judgment is stronger than evidence of achieved business impact. |
| Evidence traceability | 5 | Paid measure reaches source allocation and originating request. Fictional, recreated and attributed evidence boundaries are visible. |
| Performance | 3 | Light default entry and fast local samples. Flagship startup movement is a measurable usability concern. |
| Audience effectiveness | 4 | Direct executive, recruiter and facilities paths. Prospective clients reach contact quickly with little guidance on discussion fit. |

## C. Audience journeys

Actual Edge 390 × 844 walkthroughs. Count is from the home top to the stated destination, including clicks/taps only. Positive Y is the unscrolled link/card top. Each path returned Home with Back and reopened its destination with Forward. Estimates below are structured **10/30/60-second heuristics**, not timed participants, comprehension results or conversion rates.

| Audience | Measured destination, actions, Y | 10 → 30 → 60 seconds, likely interpretation and friction |
| --- | --- | --- |
| Executive hiring operations leadership | Guided management review, 1, 462 px | Sees plant-risk proposition → notes facilities leadership and experience → inspects paid evidence. Executive can see decision discipline; actual operating scope requires background. |
| Facilities, maintenance and reliability | Aster Works workbench, 1, 571 px | Recognizes asset and facilities emphasis → finds the fictional facility → can test cooling loss. Diagram is a demonstration of judgment, with existing experience separately available. |
| Manufacturing operations | Ladder exception, 1, 1,788 px | Sees production background → finds decision index after scrolling → can test removal from service. The first prominent interactive image represents facilities more than production execution. |
| Digital transformation or enterprise technology | Smart Factory, 1, 1,438 px | Sees technology supporting plant work → finds pilot by decision → can inspect staged evidence. Integration and adoption still require deeper case reading. |
| BI and automation | Maintenance and spend, 1, 1,253 px | Notices management CTA earlier → finds alternate entry at review index → can trace financial source or continue into BI. Two labels open the same guided view; technical entry lives separately. |
| Recruiter | Résumé page, 1, 464 px; PDF is one further activation | Sees senior-domain fit → reaches résumé or credential link → reviews role progression. Contact channel is clear; profile requires signed-in confirmation. |
| Prospective client | Contact section, 1, 510 px; outbound LinkedIn is one further activation | Sees relevant operational problems → locates contact → can begin on LinkedIn. The page offers contact without a clear small-scope engagement cue. |

Additional native destinations sampled: capital workbench (1, 1,604 px) and credentials (1, 510 px). A scroll is distinct from activation. At 390 px, header routes use menu plus link (2 actions); at 1440 px the same seven destinations used one action each.

## D. Navigation and functional acceptance

| Surface | Production evidence | Outcome |
| --- | --- | --- |
| Routes and fragments | 49 public HTML routes from tracked catalog, 1,136 anchor occurrences inventoried; attribution TXT HTTP 200. The other 16 tracked HTML files are tooling. | Pages reachable in scan; see NAV-01 for incorrect fragment handoffs. This is an inventory plus targeted clicks, with external links sampled separately. |
| Catalog and secondary navigation | From Demos, opened disclosures where needed, clicked every one of the 15 canonical demo links, opened help and returned by Back. Three featured paths required 2 actions through help; the other 12 required 3. | 15/15 reach and return. Primary header paths passed at phone and desktop widths. |
| Work and gallery | Existing filter/disclosure and keyboard End/native handoff tests, positioning Back/Forward, Work/Demos catalog visits; exact-release CI supplies Work reset and state coverage. | Working distinction between case evidence and direct demo entry. |
| Facility and capital | Live Aster smoke exercised all utility scenarios in their original units, 2D, angled, selection, cameras and Crossing A (4.00 / 2.64 m). Live blocked-module retry, simulated loss/focus and cycles. Original cooling and capital interactions carried forward from exact-production smoke and hosted checks. | Scoped graphs and outputs preserved; PERF-01 on direct startup. |
| Smart Factory and BI | Live Smart Factory replay, keyboard evidence map, three widths and no-script; 69 integrated BI journey checks exercised review, hands-on journal flows, work verification, settlement, exports and independent evidence. Guided Paid reached a source allocation. | Passed sampled workflows using isolated contexts; read-only views preserve saved journal contents in their covered checks. |
| All demo workflows | 17/17 maintained regression suites on production, including all 15 help/cancel entry points. Representative Ladder/CMMS/Kanban/EHS/leak/fleet/electrical/Toolbox and other flows exercised. Extra routed checks switched building view and telemetry measure, and activated a compliance control. | Catalog and representative exception/cancel/reset coverage. Full life cycle and every state of every demo have separate limits. |
| Resume and contact | PDF access and exact approved SHA-256 checked by live positioning suite; credential/direct contact and profile URL checked. LinkedIn anonymous probe HTTP 999. | Signed-in profile owner check remains open. |
| Responsive and accessible controls | Edge all 10 key routes; Firefox/WebKit five each at 320/390/768/1024/1440/1920 across portrait and landscape, light/dark and reduced motion. 120 observations; zero document overflow. Five 390 px axe WCAG-tagged screens had zero reported violations. Keyboard and live status behavior sampled via workflow suites. | 720×450 CSS at DPR 2 checked reflow and skip focus as a 200% layout proxy. Native browser zoom and screen-reader speech remain open. |

## E. Findings register

| ID / severity | Route and reproduction | Expected → actual / evidence | Business impact and proposed correction |
| --- | --- | --- | --- |
| NAV-01 / medium | Plant Operations Hub → click **Open leak reports**, **Toolbox talks admin**, and **Compliance management**. | Open the requested operating view → navigated to `facility-leaks/#admin`, `toolbox-talks/#admin`, and `ehs-control/#report`; each had no `:target` and stayed at scroll y=0. Verified through real clicks and target lookup. | Fractures a flagship cross-system handoff. Link to documented canonical entry state or supply a supported focus target; align each label with the result and test by click/keyboard. |
| PERF-01 / medium | Open Aster Works directly without a fragment in a new Edge context at 390 and 1440 px. | Stable opening content → `plant-next` visibly moved during startup. Diagnostic CLS .310 and .236; attribution reproduced both. Homepage and BI initial samples produced 0. | Reduces early control/reading confidence when the flagship is shared directly. Reserve an appropriate explorer region or keep below content out of the initial layout until ready, with script-free content preserved; remeasure cold entry. |
| UX-01 / low | Home → review paths, then compare BI labels with the first CTA. | Distinct purpose for each prominent route → “Start management review” and “Review maintenance and spend” go to the same guided example; the immediate choice gives limited indication of executive versus technical depth. | Minor discoverability friction for technical reviewers. Clarify audience or depth near the decision links using current labels and routes. |
| PRO-01 / low | Review Home, About, résumé and simulated examples as a director-level hiring manager. | Immediate visible leadership scope/evidence → years and domain communicate role fit quickly; planning, team leadership and delivery scope emerge later, while modeled figures are more prominent in cases. | Strong senior-manager evidence, partial director-scale evidence. Surface only already approved scope where it aids screening; obtain separate clearance for any additional achievement statement. |
| ACC-01 / open owner check | Follow approved LinkedIn URL from contact in a signed-in browser; test narrow physical touch and screen-reader navigation. | Reach the approved profile and usable controls → exact URL matched. Anonymous probe denied access; device and spoken output unsampled. | Owner can verify contact and native acceptance without changing routes or increasing disclosure. |

## F. Matched Amazon Ergo comparison

Matched Edge viewports at 390×844 and 1440×900. Local pairs under ignored `tmp/acceptance/`: `home-{390,1440}.jpg` with `ergo-opening-{390,1440}.jpg`; `review-paths-{390,1440}.jpg` with `ergo-{390,1440}.jpg` for the proof/discovery sample. The Professional work filter selected at both widths. [Amazon Ergo](https://www.aboutamazon.com/amazon-ergo)

- **Exceeds for the portfolio purpose.** Direct résumé, contact, and working facility entry adjacent to professional scope, including on mobile. Aster Works and the BI evidence chain offer more domain-specific interaction for operations reviewers.
- **Matches.** Strong heading contrast, readable body copy, deliberate whitespace, bounded examples and visible disclosure. Existing tab state, filter feedback and reduced-motion handling serve meaningful tasks.
- **Falls below on evidence density and continuity.** Ergo's mobile benchmark compresses metrics, units and comparison near the section index. The portfolio opens clearly but distributes the facility, executive proof, and detailed evidence across routes. The additional controls in deep demos compete for attention sooner. Improve specific handoffs and hierarchy before considering visual changes.

## G. Preserve

Preserve leadership-first Direction A, direct résumé and credentials, the single Aster Works workbench, 2D-first progressive enhancement, scoped and inspectable fictional evidence, separate journal ownership, native URLs, browser history, and the existing gallery. No application behavior, public production settings or recovery sources were changed.

## H. Technical evidence and remaining gates

Edge 158.0.4370.45, Playwright 1.62.1, Firefox 153 and WebKit 26.5 on Windows. Laptop reported Intel graphics and an NVIDIA MX570 A; previous accepted Edge evidence identified Intel ANGLE, and this run verified actual WebGL canvas rendering. Single unthrottled live samples at each width: Home LCP 1,084/352 ms and 90,463 encoded body bytes; BI 396/504 ms and 78,048 bytes; Aster 276/312 ms and 45,000 bytes on 390/1440 respectively. Snapshot after load and observed LCP; caching, device and network affect the results. Aster default made zero scene requests. Activation was one gzip payload of 152,911 bytes and reached a rendered frame in the sampled 371/182 ms. Twenty-four camera actions took a median 16 ms from programmatic action to observed render update. Four simulated context-loss/reactivation cycles returned to one active canvas. Used JS heap moved from 10.75 to 7.02 MB across the orbit sample; GC timing and GPU allocations are outside that measure. These are short lab samples, neither field CWV/INP nor a long-running memory guarantee.

Remaining: native iOS and Android touch/orientation, native zoom and assistive technology, real-device context recovery, signed-in LinkedIn, independent audience participants, field performance, longer GPU soak and exhaustive state coverage. The audit supports professional credibility and task reachability. It does not establish achieved employer metrics, employment verification, conversion, comprehension or certification.

## I. Handoff and reproduction

**Targeted remediation required.** Independently review NAV-01 and PERF-01 against the captured revision before authorizing any correction. Review the lower-priority professional findings alongside audience evidence. Preserve production until separately authorized work has its own validated candidate.

[Compact measurements](evidence.json), [route and comparison driver](observe.cjs), [diagnostics](diagnostics.cjs), [finding repro](verify-findings.cjs), [header traversal](header.cjs). Run from the repo root after creating ignored `tmp/acceptance/`; use the existing Playwright, browser paths and optional axe-core environment. Reused production positioning and Aster smoke, `SITE_URL` with `tools/run-regressions.mjs`, and narrowly adapted Smart Factory and Connected BI journeys to the live project path. Logs and screenshots remain in ignored `tmp/acceptance/` beside the matched comparison evidence. Starting availability was 18% five-hour and 87% weekly. No reset credits.
