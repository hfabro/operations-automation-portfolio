# Strategic Facilities & Workplace Intelligence — implementation contract

Status: proposed initiative; architecture and scope only. No application implementation, engineering approval, employer deployment or production release is represented by this document.

## Authority and release boundaries

Repository ID 1443678560. Starting protected-main revision: 9bdf6ee1df103ec964a27723e73ee3bba606dd18 (PR #49 merged; push validation run 47257536318, all six jobs successful at contract preparation). Recheck refs, open PRs, Pages publication and CI before implementation or release. Follow AGENTS.md, README.md, RELEASE.md, SECURITY.md, COPYRIGHT.md and canonical projection contracts. Preserve all existing routes, navigation, IDs, application logic, data and journal ownership. This initiative is additive, not a redesign.

Every tracked file, branch, commit and artifact is public. Use independently invented examples and original implementation; no employer information, private research, source locators, corporate documents, recruitment details, personal records, proprietary interface copying or live integrations. Do not upload private source specifications. Label all modeled outputs and conditions accurately; never claim commercial CAFM integration, engineering certification, verified real-world savings or deployment. A draft PR is allowed; merge and Pages deployment require separate exact-revision approval.

## Product objective

Demonstrate an end-to-end strategic facilities planning decision: translate department growth and service requests into space demand, compare current and future layouts, evaluate mandatory feasibility and lifecycle cost, communicate a defensible recommendation and plan the move/handoff with evidence. Workplace planning is the primary mode. Industrial capacity and WIP planning is a later specialized extension. Reuse existing portfolio design and interaction patterns; do not duplicate existing applications or join unrelated synthetic datasets.

## First vertical slice (priority P0)

A visitor can (1) understand a fictional workplace growth request, (2) inspect a reconciled current space inventory and data quality, (3) adjust demand/attendance or planning reserve, (4) compare existing and three planning alternatives, (5) inspect dimensioned 2D layouts and decision constraints, (6) inspect cost assumptions and a concise recommendation, (7) export a readable decision brief with source/version and outstanding conditions. All outputs must derive from one canonical synthetic fixture and pure calculation functions, not hardcoded duplicate summary numbers. Native controls, tabular equivalents and accessible text must support every essential decision; no 3D dependency.

### Synthetic starting arithmetic (planning test fixture, not an as-built layout)

Three departments, illustrative forecast headcounts and simultaneous peak requirements:
- Administration: headcount 42, dedicated demand 20, shared-eligible headcount 22, shared peak 18.
- Engineering: headcount 70, dedicated demand 30, shared-eligible headcount 40, shared peak 32.
- Business Services: headcount 50, dedicated demand 0, shared-eligible headcount 50, shared peak 30.
- Totals: headcount 162, dedicated demand 50, shared concurrent peak 80, peak total seat demand 130. All three department peaks are explicitly simultaneous in this fixture. No average attendance inference. Dedicated demand represents reserved seats, not automatically measured occupancy.
- Shared planning loading target 90%; required shared seats ceil(80/0.90)=89. Dedicated requirement 50. Total planning requirement 139.
- Existing configuration: 48 dedicated + 72 shared = 120; dedicated deficit 2, shared peak deficit 8, shared planning deficit 17.
- Reconfigure: 52 dedicated + 84 shared = 136; illustrative capital $85,000; meets actual shared peak but fails shared planning target by 5.
- Consolidate/relocate: 52 dedicated + 92 shared = 144; illustrative capital $180,000; planning headroom +2 dedicated, +3 shared.
- Expand: 56 dedicated + 104 shared = 160; illustrative capital $620,000; planning headroom +6 dedicated, +15 shared.

The above is an arithmetic starting point only. Define original dimensioned geometry, department access, meeting/support requirements, actual time-slot observations, operating cost and phasing assumptions before claiming modeled layout feasibility. Never treat total seat count as proof of fit. If a mandatory gate is unknown, recommendation is limited to advancing investigation, not approving a project. A planning reserve is a scenario preference or business requirement, not a legal code.

## Model and acceptance rules

Use stable scoped IDs and explicit units. Define campus/building/floor/space/seat, department, allocation, time-slot observation, forecast, scenario/layout revision, source snapshot, design criterion, constraint, cost/cash flow, service request, relocation milestone and decision evidence. Record effective dates, observation grain, revision and validation status. Separate baseline, scenario overlays, approved fictional decisions and observation history. No mutation of baseline. Missing/invalid/duplicate records generate explicit exceptions, not zero. Space polygons/areas reconcile gross to mutually exclusive allocations; subareas are not double-counted. Validate rectangle/polygon intersection, containment, orientation, circulation and access where supported; separate conceptual fit from professional approval. Calculate dedicated and shared pools with department permissions and simultaneous observations; distinguish allocation, observed occupancy, seat-hour utilization, peak, vacancy and forecast. Reconcile displayed values to source records with clear denominator and timestamp. Required-gate registry checks completeness and applicability. FAIL dominates; missing or unresolved mandatory evidence blocks eligibility; NOT APPLICABLE requires reason. Specialist checks for structure, electrical, HVAC, accessibility, egress and fire protection are not certified by arithmetic. Financial comparison uses common baseline, horizon, timing and cost boundaries; avoid speculative recovered-space value and double-counted benefits. Cost-only comparisons must not imply incremental return where none is established. Show assumptions and sensitivity; do not rank an infeasible option above a feasible one on price alone.

## Implementation sequence

1. Verify baseline and inspect existing Work/Demos library, Aster Works spatial controls, shared theme, accessible navigation, generator ownership and regressions. Document reuse boundaries and canonical source paths. Add independent synthetic fixture, schema, pure calculation functions and deterministic test oracle; reconcile the starting arithmetic and add negative cases.
2. Build the smallest coherent workplace decision slice with responsive SVG or equivalent accessible 2D geometry, scenario controls, inspectable data and feasibility/financial comparison. Include one renovation/move request and its scope/owner/milestone/handoff path. Reuse design components without changing accepted systems. No external runtime services or registry requests; prefer existing static HTML/CSS/ES modules. Additional dependency only after justified benefit, licensing, reproducibility and compatibility review.
3. Prepare case study and Work/Demos discovery integration through canonical sources and generators as applicable. Use original editorial storytelling: problem, task, action, outcome, evidence, limitations. Desktop/mobile visual quality must be consistent with accepted portfolio; preserve existing design and navigation.
4. Validate and prepare a draft PR for independent assurance. Stop at candidate acceptance boundary; no merge or production change.

P1 after acceptance: time-series occupancy, multiple buildings, adjacency/flow, move phasing and service-request tracking depth; downloadable native Excel evidence model only after actual workbook calculation validation (not a browser prerequisite). P2: industrial demand/routing, equipment, WIP, utility and space economics. Preserve independently developed private synthetic research outside public Git until separately sanitized and reconciled. For industrial extension, recompute all resource constraints under each demand/rate change (bottleneck migration); qualification-specific allocation and same-demand no-intervention financial baseline are mandatory. Do not claim finite scheduling or globally optimal allocation without evidence. Optional 3D only when useful and independently justified. Defer these extensions until P0 acceptance.

## Regression and release gates

- Test starting counts and each scenario, shared/dedicated mismatch despite aggregate sufficiency, peak versus average, zero/blank/invalid data, duplicate IDs, broken references, stale snapshots, nonoverlapping areas, fragmented space, missing mandatory gate, failed local infrastructure, cost double count, scenario immutability and export reconciliation. Include tests for change of demand/attendance/target and invalid ranges. Independent expected values must not be derived from the function under test.
- Run applicable existing static, generation, model, workflow, browser and accessibility tests. Extend route/fragment and discovery coverage; ensure unchanged applications retain functionality and journal isolation.
- Render Chromium, Firefox and WebKit at 320/390/768/1440 px, light/dark and reduced motion; check keyboard, focus, screen-reader semantics, accessible table alternative, responsive geometry, no unintended horizontal overflow, restart and export behavior. Distinguish automated screening, physical-device/assistive technology acceptance, lab and field performance. Target LCP <=2.5 s, INP <=200 ms, CLS <=0.1 where measurable; document actual scope.
- Record baseline/candidate SHA, exact changed files, canonical build/check, independent calculations, test commands/results, dependency/asset changes, confidentiality review, gaps, recovery reference and next action. All six hosted CI jobs must pass on the tested integration tree before release review. Preserve known-good application and follow RELEASE.md. Keep large diagnostics and private inputs outside public Git.

## State and next action

Contract-only branch. No runtime changes. Next: Codex verifies repo identity and exact branch head, inspects targeted canonical sources, then implements P0 in incremental commits. Update a compact state record with actual paths, evidence and remaining blockers. Prepare a draft PR; no production merge or deployment. Do not redesign unrelated portfolio areas or require completion of P1/P2 to accept P0.
