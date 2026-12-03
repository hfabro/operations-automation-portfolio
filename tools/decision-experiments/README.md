# Phase 2 decision experiments

These two independent fictional cases have no operational-journal connection. To run the lab, start `node tools/decision-experiments/preview.cjs` and open `http://127.0.0.1:4181/capital.html` or `http://127.0.0.1:4181/facility.html`. For the optional WebGL scene on Windows, run `pwsh -NoProfile -File tools/decision-experiments/prepare-three.ps1` first. It fetches pinned Three.js 0.187.0 from the npm registry, verifies SHA-512, and extracts only the two ES modules and the MIT license into ignored `tmp/`. The HTML/SVG routes still work without this dependency. The browser receives these modules from the loopback preview only after selecting the 3D scene.

## Capital decision

Compare upfront, upkeep and lost contribution on a common five-year, undiscounted basis. The stacked comparison and dollar table reconcile to both headlines. The sensitivity plot identifies all three rates using labeled line patterns. At 42 annual downtime hours and USD 250/hour, both options cost USD 97,500. At 42 hours and USD 500/hour, replacement costs USD 45,000 less. The break-even points are 96, 42 and 24 hours/year for USD 100, 250 and 500/hour respectively. Actual decisions would need lifecycle, financing, feasibility, safety and uncertainty inputs beyond the fictional model. The controls, table and no-script summary offer numeric equivalents.

## Facility experiment

Two tasks share the same fictional graph and coordinates. First, isolate machining while leaving packaging supplied. This scenario interrupts 50 kWth across Cell A and the wash skid and leaves Line B's 24 kWth supplied. Central isolation affects all 74 kWth. The unit is connected thermal load. Second, establish whether the tray identified at Crossing A is part of the Cell A cooling dependency. In plan the geometries cross. Their synthetic routes are at 4.0 m and 2.64 m respectively, and the overhead tray is a separate service. The selector, explanatory text and table identify the answer in every view. The model covers reachability and exposure; it supplies no physical isolation procedure or hydraulic simulation.

| Approach | Observed value and cost |
|---|---|
| **2D plan** | Fastest to read for branch and outage comparisons. A labeled crossing, equipment selector and dependency table answer both tasks. About 22 kB initial loopback transfer with the angled view included. Keep this as the default. |
| **Angled SVG** | Shares the route geometry and exposes vertical drops with three camera angles. Minimal payload above the plan and works without a GPU. Small-view labels may crowd and there is no continuous orbit or equipment picking. |
| **Three.js / WebGL 2** | Original scene uses equipment volumes, an elevated tray, pipe runs, supports and a floor grid. Orbit, zoom and raycast selection clarify which utility is above the other and where the pipe drops. Labeled controls, the selector and native table duplicate the essential actions. The experiment is more visually expressive and introduces camera, occlusion, geometry, module and context-loss maintenance. Narrow layouts retain usable controls but make direct picking less precise. |

Three.js executed in local Edge, Firefox and WebKit. Edge used Intel graphics via ANGLE Direct3D11. The scene used 77 draw calls and 3,448 triangles with on-demand rendering. Raw additional loopback transfer was about 2.14 MB; gzipping only the two Three.js modules locally yielded 422 kB. The 355 ms mobile-width and 348 ms desktop-width activation samples are unthrottled loopback results and exclude real network and device variation. At 4× Chromium CPU throttling, upper-median mobile-width plan and angled SVG responses reached two animation frames in 35.6 and 35.2 ms; WebGL orbit took 36.0 ms to two frames after activation. Workloads differ. These are sampled lab costs and do not measure INP, battery life, frame completion or human task duration.

## Validation and reproduction

In the existing Playwright environment run `node tools/decision-experiments/verify.cjs`. Set `LAB_WEBGL=1` after preparing Three.js to run the Edge scene checks. `BROWSER_ENGINE` selects one browser, `AXE_CORE_PATH` enables an automated accessibility screen, and `CAPTURE_LAB=1` writes JPEGs into the ignored `tmp/` directory. Set `LAB_PROFILE=1` to repeat the throttled schematic timings.

The checks cover independent cost fixtures, component and rate labels, break-even and monotonicity, each outage scenario, both SVG modes, Edge keyboard camera and desktop pointer or emulated touch equipment selection, no-script summaries, module-load fallback and a dispatched WebGL context-loss event. All three engines passed at 390 px light and 1440 px dark. The tested views reported zero violations for the selected automated WCAG rules. Physical mobile devices, real GPU context loss, native AT and human task comprehension remain unverified.

Reference: [Three.js renderer documentation](https://threejs.org/docs/pages/WebGLRenderer.html) and [pinned package metadata](https://registry.npmjs.org/three/0.187.0). See [the integration proposal](INTEGRATION.md) before transferring any files to a candidate.
