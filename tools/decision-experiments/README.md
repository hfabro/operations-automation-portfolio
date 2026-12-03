# Phase 2 decision experiments

The capital case and utility visualization are independent fictional research artifacts. Start a loopback static server from this checkout, for example `python -m http.server 8000 --bind 127.0.0.1`, then open `/tools/decision-experiments/capital.html` or `/tools/decision-experiments/facility.html` at that address. The module-based pages use HTTP. Both have a useful script-free summary. No portfolio engines or saved data are used.

## Capital decision

Change repair downtime and lost contribution per hour. The five-year estimates reconcile to USD 97,500 each at 42 hours and USD 250/hour. At that same downtime and USD 500/hour, replacement costs USD 45,000 less. The crossover is 96, 42 or 24 hours/year at USD 100, 250 or 500 per hour. Only the selected rate is emphasized in the chart. The numeric table exposes all scenarios and the assumptions explain undiscounted scope and material omissions. Automated checks cover each whole-hour interval, all rates, endpoint direction, ties, monotonicity, invalid values and an independently specified cost fixture.

## Utility tracing

Task: isolate the fictional machining branch and keep packaging supplied. The model maps a single source, a central station and two branches to three process loads. The machining branch removes 50 kW of connected demand from supply (Cell A and wash skid), packaging removes 24 kW (Line B), and the central station removes all 74 kW. This graph models reachability rather than hydraulic behavior or actual isolation procedures. The 2D and rotatable orthographic 3D views share equipment, edges, model and native controls. A labeled table presents every path and outcome independently of either drawing.

| Comparison | Observation |
|---|---|
| Task usefulness | On the matched renders, 2D exposes the complete branch relationship at a glance. Rotating 3D makes vertical header-to-equipment drops visible, but requires an additional action and some angles crowd the labels on mobile. Keep 2D as the task default. Consider optional 3D only for a task where elevation changes the answer. |
| Runtime cost | Chromium, 4× CPU throttling, 10 samples per mode after three warmups, alternating machining and central outages and forcing SVG geometry. Upper-median handler plus geometry: mobile 4.8 ms 2D / 4.7 ms 3D; desktop 5.2 / 5.1 ms. Two-frame elapsed times 35.7–35.9 ms. The 28-node 3D drawing and 20-node 2D drawing both stayed within the sampled budget. This small synthetic measurement is neither INP nor a comparison with a full facility renderer. |
| Accessibility | 2D and 3D use the same native selector, pressable view controls and textual outcomes. No drag, GPU or motion prerequisite. The shared table is the equivalent for screen readers and for small or crowded graphics. Native AT and participant testing remain open. |
| Maintenance | One graph drives both. 3D adds projection, camera choices and extra label and occlusion checks. No WebGL dependencies or 3D assets. Reevaluate labels and measured costs on a larger facility before adopting a camera or graphics engine. |

## Evidence and decision boundary

Run `node tools/decision-experiments/verify.cjs` in the repository Playwright environment. Optional `BROWSER_ENGINE` selects one browser. `AXE_CORE_PATH` enables automated accessibility screening. Chromium capture and profiling use `CAPTURE_LAB=1` and `LAB_PROFILE=1`, with a local ignored `tmp/` directory. Tested Edge, Firefox and WebKit at 390 px light and 1440 px dark, keyboard controls, view rotation, consistent outage state, numeric reconciliation and no-script summaries. The selected automated WCAG A/AA rules reported zero violations on both case pages in the tested initial outcome views. The static validator also passed.

A lightweight quantitative readout and an optional spatial explanation are the strongest reusable patterns. The original screenshots live in local ignored `tmp/lab-*` files. This development branch is for comparison and independent review. The accepted production baseline remains `302101d7ccd35b6fbea1f8995ae713a5f7918f8e`. Future integration and release decisions are separate.
