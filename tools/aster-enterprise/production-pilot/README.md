# Aster Works production pilot · Increment 1

**Worker receipt:** [admitted scope](https://github.com/hfabro/operations-automation-portfolio/commit/7aa50db1542db407ae3e4a6ae3941dfb5e325fcb) · [ownership](https://github.com/hfabro/operations-automation-portfolio/commit/db6d5f3f1d97dc98637daa41be0dd7447a4580ff) · base `9b8e7b1e3abef21b532a4dcfdb2e9b3ff5ab2d04`. This directory is the entire candidate scope. It is reviewable in Git, not a hosted preview or a Pages route.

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
- This is a single-order scheduling and output demonstration, not MRP, a full MES, timekeeping, or equipment control. It assumes fixed operation times, full batches, known materials and uninterrupted staffing for the stated shift. No setup/changeovers, competing orders, labour pooling, maintenance scheduling, disruption recovery, energy comparison or Industry 5.0 debrief.

## Observed worker results

- Five model tests passed on Node 24.24.0. Site validation passed for 78 source HTML pages and 15 demo pages. An initial static run caught missing description metadata and skip navigation on the pilot; both were added and rechecked.
- Browser suite passed in headless Chromium 158.0.8127.0, Firefox 153.0 and WebKit 26.5. Chromium renders at 390 and 1440 px were inspected during development. The final keyboard test verified skip-to-main, then the scenario controls, plan, release and advance in order.
- Local filtered build produced the same 367-file/58-page payload as live PR #137: `e2890e7440fde6fec95460265fee40774be66050d8cfa21758852f44fab209d6`. No pilot file appears in the output. This is local candidate evidence, not a hosted workflow or deployment.

**Next step owner: Codex.** Independently review the exact candidate's source, evidence and boundaries. Do not infer publication or Increment 2 approval from this receipt.
