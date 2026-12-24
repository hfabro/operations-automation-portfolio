# Smart Factory Roadmap Studio — private native decision pilot (13/17)

Baseline: `7e0e8e34b979c797a7e14f1d17ffd29efd0cb974`. Scope is the existing synthetic strategy exercise, not an investment, deployment, external integration or new data source. The unchanged `demo-data.js` and original maturity/ranking/phase calculations remain authoritative.

## Visitor mechanic

1. Select one of three synthetic plants and one of four strategic priorities.
2. Review any ranked initiative, its actual alignment-derived score, numerical readiness and component readiness inputs.
3. Interpret the original phase gate: prerequisite/risk block, pilot candidate, develop next, or monitor/sequence later. The original roadmap's first-two-item validate list now states its actual gate instead of implying a pilot approval.
4. Preview a recommendation; explicitly record or cancel it. A session-only record captures plant, strategic priority, initiative, rank, score, readiness, phase and next step. A changed context visibly marks the previous record; clearing and full reload remove it. No external submissions/storage/financial commitments. Existing governance and assessment evidence remains accessible.

The executive decision desk uses purposeful graphical readiness meters and native accessible controls. It is styled in Alloy and Current, with graphite/cobalt hierarchy and brand tokens for both appearances; no decorative desk artwork or invented operating results. On narrow widths the evidence and gate stack; the action is below the evidence.

## Reproduction

Run `node tools/guided-experience/roadmap-studio-pilot-browser.cjs` with `PLAYWRIGHT_MODULE`, `PLAYWRIGHT_BROWSERS_PATH`, `BROWSER_CHANNEL`, `AXE_CORE_PATH` and a unique `ROADMAP_PILOT_OUTPUT`. The script starts the repository loopback server at a random port, checks four widths and two system themes across Chromium/Edge, Firefox and WebKit, compares all 96 plant × priority × initiative rows on desktop in each engine with an independently calculated oracle, checks session decision controls, reload, overflow, and scoped axe scans, and records screenshots and JSON receipts. It also checks no-JS explanation visibility.

Portable review configuration: `route:'demos/smart-factory-roadmap/'`, `entry:'demos/smart-factory-roadmap/demo.js'`, `pre:['demos/smart-factory-roadmap/demo-data.js','scripts/canvas-sim.js']`, `title:'Smart Factory Roadmap decision desk'`. No route-local image dependency. The native app's shared guide, series, and workspace scripts are additional original functionality outside that portable builder's typical scope.

## Observed results

24 browser/width/theme cases and three scripting-disabled checks passed. Desktop oracle runs verified 288 initiative contexts (96 in each engine). Twelve scoped axe runs found no violations or incomplete checks for the new desk. An initial WebKit navigation timed out waiting for the full load event; the resumed script waited for DOM readiness and the actual native initiative options, and all eight WebKit cases passed. `roadmap-studio-pilot-capture.cjs` captured eight real 390/1440 viewport evidence/record images in both themes and exercised four synthetic persisted-pageshow events in Chromium; these are not a claim of physical back/forward cache behavior. Files are in the private output folder with `receipt.json`. Full-element screenshots of narrow sections may show legacy sticky navigation at the scroll position; viewport evidence/record screenshots accurately show the visible interaction. The gate and record remain a short scroll below the evidence in portrait.

Physical devices, native assistive technology, human comprehension, full publication/rollback and hosted CI remain unverified. No public release or deployment is authorized or performed.
