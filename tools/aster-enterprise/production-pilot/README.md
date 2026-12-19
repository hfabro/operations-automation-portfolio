# Aster Works production pilot · Increments 1–3

**Increment 1 receipt:** [admitted scope](https://github.com/hfabro/operations-automation-portfolio/commit/7aa50db1542db407ae3e4a6ae3941dfb5e325fcb) · [ownership](https://github.com/hfabro/operations-automation-portfolio/commit/db6d5f3f1d97dc98637daa41be0dd7447a4580ff) · base `9b8e7b1e3abef21b532a4dcfdb2e9b3ff5ab2d04`. This directory is the entire scope of all three candidates. It is reviewable in Git, not a hosted preview or a Pages route.

From this directory run `node serve.cjs` and open http://127.0.0.1:4175/. The loopback preview serves only the four runtime files. Choose a preset, build the schedule, explicitly release the scheduled batches, and advance to inspections. Changing the preset does not alter the active session until you select **Start over with selected scenario**. Reload begins a fresh baseline.

## Oracle

One fictional 24-unit order, four indivisible batches of six, a 480-minute staffed shift, and one work center per sequential operation. Baseline durations are 60/45/30 min per batch (fabrication/assembly/final inspection). Independently, a batch's fabrication can start every 60 minutes; downstream times are shorter, so the first inspection finishes at 60 + 45 + 30 = 135 minutes, then every 60 minutes to 315. Here the capacity fixture substitutes 150 min for fabrication: inspection would finish at 225, 375, 525 and 675 minutes under continuous staffing. Only the first two batches actually fit the staffed shift. The later numbers are explanatory extrapolations, not overtime or a release.

| Preset | Planned units | Scheduled inspection minutes | Accepted / held / scrap / open units at end | Available to ship | Unissued housings / elements |
|---|---:|---|---|---:|---|
| Baseline | 24 | 135, 195, 255, 315 | 24 / 0 / 0 / 0 | 24 | 0 / 0 |
| Quality hold and scrap | 24 | 135, 195, 255, 315 | 21 / 2 / 1 / 0 | 21 | 0 / 0 |
| Short on filter elements | 18 | 135, 195, 255 | 18 / 0 / 0 / 6 | 18 | 6 / 0 |
| Slower fabrication | 12 | 225, 375 | 12 / 0 / 0 / 12 | 12 | 12 / 24 |

Each unit needs one housing and two elements. The normal seed is 24 housings and 48 elements; 36 elements cover three batches. No material is issued until release. Planned units are not results. Accepted + held + scrap + open always equals ordered units. Open includes released units awaiting inspection and unreleased demand. Only accepted units are available to ship; there is no simulated shipment or hold disposition. Inspecting a batch does not issue materials a second time.

## Reproduce and review

- `node --test model.test.mjs`: independent expected values and intervals, work-center non-overlap and operation precedence, release/advance guards, repeated actions, stock and output balances at each step.
- `node --test browser.test.cjs` with Playwright 1.62.1 and axe-core 4.14.0 available through Node module resolution (or `PLAYWRIGHT_MODULE` and `AXE_CORE_PATH`). Run with `BROWSER_ENGINE=chromium`, `firefox` and `webkit` in turn, using matching installed browsers, or `BROWSER_BINARY` for an explicit executable. Checks include skip link, keyboard plan/release/advance, 320/390/1440 px, light/dark, reduced-motion preference, all four presets, shift/stock shortfalls, reset, no-script, asset/network allowlist and zero visitor storage access across the scripted flow. Automated checks are not a physical-device, assistive-technology or first-time visitor study.
- The model is the sole rule source; the DOM renders its results. Data is independently fictional from the admitted package and generated arithmetic. No real plant or personnel data, imported assets, dependencies in the runtime, remote endpoints, transfers, or shared CA-01 session. No changes to the published routes, allowlist, workflow, or release.
- This is a single-order scheduling and output demonstration, not MRP, a full MES, timekeeping, or equipment control. The Increment 1 fixtures assume fixed operation times, full batches, known materials and uninterrupted staffing. There are no setup/changeovers, competing orders or labour pooling.

## Increment 1 worker results

- Five model tests passed on Node 24.24.0. Site validation passed for 78 source HTML pages and 15 demo pages. An initial static run caught missing description metadata and skip navigation on the pilot; both were added and rechecked.
- Browser suite passed in headless Chromium 158.0.8127.0, Firefox 153.0 and WebKit 26.5. Chromium renders at 390 and 1440 px were inspected during development. The final keyboard test verified skip-to-main, then the scenario controls, plan, release and advance in order.
- Local filtered build produced the same 367-file/58-page payload as live PR #137: `e2890e7440fde6fec95460265fee40774be66050d8cfa21758852f44fab209d6`. No pilot file appears in the output. This is local candidate evidence, not a hosted workflow or deployment.

## Increment 2 · Planned maintenance and kit delay

**Worker receipt:** [admitted scope](https://github.com/hfabro/operations-automation-portfolio/commit/717727dcc96747b7e69eaaea9cd5fc98ccc93cb6), based on [accepted Increment 1](https://github.com/hfabro/operations-automation-portfolio/commit/efd0fa679b6795b7769191318b4a8fc4a092d6c9). One internally owned Fabrication work order, one technician and one service kit. The technician can cover either 60–120 or 90–150, not both; the service kit is a readiness constraint, not part of the production BOM. The kit is ready at minute 0 in the first fixture and minute 90 in the delay fixture. No purchasing or parts receipt transaction is simulated.

| Case | Fabrication minutes by batch | Inspection endpoints (min) | Last inspection / slack to minute 480 | Release |
|---|---|---|---|---|
| Baseline without maintenance | 0–60, 60–120, 120–180, 180–240 | 135, 195, 255, 315 | 315 / 165 min | Normal explicit release |
| Kit on time, original slot 60–120 | 0–60, 120–180, 180–240, 240–300 | 135, 255, 315, 375 | 375 / 105 min | Explicit schedule approval and release |
| Kit late, original slot 60–120 | Same tentative forecast as kit on time | 135, 255, 315, 375 (invalid) | 375 is not a feasible forecast | Blocked; no units or parts released |
| Kit late, revised slot 90–150 | 0–60, 150–210, 210–270, 270–330 | 135, 285, 345, 405 | 405 / 75 min | Explicit revision, then approval and release |

The first fabrication batch ends before either outage starts. It can continue downstream because only Fabrication is blocked. No subsequent Fabrication operation may overlap the outage. The next fabrication starts at the end of the blocked window and finishes 60 minutes later; adding assembly and inspection adds 75 minutes. The last three batches complete at 60-minute intervals. Both feasible maintenance plans finish all 24 by minute 480; the original material and capacity presets still show their 6- and 12-unit shortfalls.

The revised plan keeps the original table and states why it changed. It neither approves the outage nor issues material; the visitor must perform those actions separately. Approval is tied to the selected revision. Scenario changes do not alter released work; only explicit restart starts another fictional session. After release, the event order distinguishes the scheduled outage, work completion and separate verification. With the kit on time, the next event is completion at minute 120 before inspection at 135. With the late kit, the first inspection at 135 precedes completion at 150. Verification is an explicit simulated event at the same minute as work completion; no verification duration or real identity is modeled. Kit arrival never marks work completed or verified.

This increment supports pre-release replanning only. Batch execution still records results at inspection, not individual operations in flight. It does not implement tech assignment across jobs, service-kit inventory consumption, external purchasing, rescheduling released work, maintenance record sign-in, or later energy/scrap and operator debrief.

**Observed:** All 7 model tests passed on Node 24.24.0, including all 5 original tests. Site validation passed for 78 source HTML pages and 15 demo pages. The six scenarios passed in headless Chromium 158.0.8127.0, Firefox 153.0 and WebKit 26.5 at 320, 390 and 1440 px. Test coverage included keyboard approval and release, a blocked forced release event, immutable original table, revision/approval/completion/verification guards, reload, no-script, network and storage isolation, and selected axe screens. The revised and original tables were visually checked in Chromium at 390 and 1440 px. No physical device or native assistive technology was tested.

The local filtered build remains identical to live PR #137: 367 files, 58 visitor pages, payload `e2890e7440fde6fec95460265fee40774be66050d8cfa21758852f44fab209d6`. No pilot files entered the build. No new PR, hosted run, workflow change or deployment.

## Increment 3 · Operator concern and recovery debrief

**Worker receipt:** [admitted scope](https://github.com/hfabro/operations-automation-portfolio/commit/b6766fa0bcf6c113d0bfe382970d314e03df9e9a), based on [accepted Increment 2](https://github.com/hfabro/operations-automation-portfolio/commit/e71cbb4329941ef43f081b3a56e57e15950d0503). Select **Operator concern · fixture alignment**, build the original schedule, and record the predefined operator concern. Compare and choose a recovery, explicitly approve that choice as planner, then release. The operator entry is not approval, and approval does not issue materials. The selected plan cannot change after approval or release. The original schedule stays inspectable. Complete the inspections for the debrief, or explicitly restart to compare the other option.

| Forecast under stated assumptions | Setup | Final inspection minutes | Accepted / held / scrap | Accepted units short of 24 | Total estimated kWh | Estimated kWh per accepted unit |
|---|---|---|---|---:|---:|---:|
| Original, reference only | None assumed | 135, 195, 255, 315 | 24 / 0 / 0 | 0 | 80 | 3.33 |
| Realign and check primary fixture | 60 min at 6 kW | 195, 255, 315, 375 | 24 / 0 / 0 | 0 | 86 | 3.58 |
| Fit qualified spare fixture | 15 min at 2 kW | 150, 210, 270, 330 | 22 / 1 / 1 | 2 | 80.5 | 3.66 |

Independent calculation: per batch active energy = 12 kW × 1 h Fabrication + 8 kW × 0.75 h Assembly + 4 kW × 0.5 h Inspection = 20 kWh. Four batches = 80 kWh; realignment adds 6 kWh and the spare adds 0.5 kWh. These are fictional engineering estimates, not measurements. Count active equipment and fixture setup only, not idle, building loads or embodied energy. Energy intensity uses accepted units, with no value presented at zero. The primary fixture is not assumed ready after the concern. For the fictional spare, fixture qualification permits its use but the final batch's preset inspection classifies 4 accepted, 1 held and 1 scrap. This is a declared deterministic case, not measured reliability or a probability estimate.

Both recoveries finish inspections before the 480-minute due time (105 minutes or 150 minutes remaining). Finishing inspection is not the same as filling the order. The spare is 45 minutes faster and uses 5.5 fewer estimated kWh in total, but its energy per forecast accepted unit is higher and only 22 units are available to ship. Held, scrap and accepted units remain distinct. The screen labels forecasts before release and presents recorded inspection outcomes separately in the final debrief; energy remains forecast even there. No actual shipment, authentication, free-form input, physical intervention or mid-run replanning is modeled.

**Observed:** All 10 model tests passed on Node 24.24.0, including all seven original tests. Focused browser coverage passed in headless Chromium 158.0.8127.0, Firefox 153.0 and WebKit 26.5 at 320, 390 and 1440 px, including keyboard operator-to-planner handoff, explicit release, both decisions, original plan preservation, debrief, reload, no-script, no new storage or network requests outside the pilot assets, and automated axe screens. Chromium layouts were checked visually in mobile and desktop widths during development. No physical device, assistive technology or external tester was used. Site validation passed for 78 source HTML pages and 15 demo pages. The local filtered build remained identical to live PR #137, with 58 public pages, 367 files, and payload `e2890e7440fde6fec95460265fee40774be66050d8cfa21758852f44fab209d6`. No PR, publication, workflow or allowlist change.

**Next step owner: Codex.** Independently review the exact isolated candidate and decide whether to admit a separate publication package.
