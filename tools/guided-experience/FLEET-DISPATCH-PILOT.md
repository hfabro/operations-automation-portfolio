# Fleet readiness and charging workbench / private experience pilot 9

Parent 22258f0. Reuse the canonical standalone fictional fleet assurance model and view routes. Opening experience combines an original realistic parked fleet setting with a native selection board; it does not imply an exact mapped fleet, employer, or actual operating condition. Select a vehicle directly from the board to apply the existing selector. Return to all vehicles, inspect battery evidence, compare equal energy requests, and explicitly evaluate the existing human-review guardrails. Working, known-zero, stale, fault and unknown evidence remain distinct. The comparison projects both actual modeled allocated and unmet energy values from the established plan model, not a new calculation of charging schedules. No actual operating authorization, live control, or change to fixture, feeder, business rules or model.

## Visual asset and reproducibility

Original generated photo, 2026-12-23. Generic fictional full-size parked electric forklifts in a clean segregated fleet staging area, lowered forks, yellow bay markings, cobalt structural steel and natural daylight. No logos, real identifiers, people, charging procedures, actual locations or asserted equipment model. No image is used as battery evidence. Source PNG 1536 x 1024, 2368848 bytes, SHA-256 d3100b3256db1ce4c40363e99119874379570ca696ca28983b0fb5f3bcc7acf9. Original master preserved privately outside Git under private-art-masters/fleet-staging. Optimized crops use Pillow 13.0.0, quality 87, method 6; reproducing script fleet-dispatch-art.py. Native picture template requests artwork only when fleet overview renders; portable reviewer embeds the two exact admitted WebPs, independent of any external service.

| File | Dimensions | Bytes | SHA-256 |
|---|---:|---:|---|
| fleet-staging-desktop.webp | 1200 x 690 | 142630 | 262b8c0991b60cb0fe9d99c2a2b314fb7add48c4276d07690d3c4f74d0d49055 |
| fleet-staging-phone.webp | 720 x 432 | 69778 | b3c58ebd71fcdaf5425e48ea3dc29adf252b597cd38095524f84e1fdbf3546b1 |

## Reproduce

node tools/build-system-pages.mjs --check; node tools/test-system-page-build.mjs; node --test tools/guided-experience/fleet-assurance.test.mjs tools/guided-experience/fleet-guide.test.mjs. Set PLAYWRIGHT_MODULE, AXE_CORE_PATH, BROWSER_CHANNEL, PLAYWRIGHT_BROWSERS_PATH and optional FLEET_CAPTURE/FLEET_PORTABLE, run node tools/guided-experience/fleet-dispatch-browser.cjs. For original regression set BROWSER_ENGINE to chromium/firefox/webkit and run node tools/guided-experience/fleet-browser.cjs. Portable HTML build: node tools/guided-experience/kanban-stockroom-review.cjs ABSOLUTE_ESBUILD_MODULE ABSOLUTE_OUTPUT_HTML fleet. User visual review pending. Private native candidate only; no public push, PR, merge or deployment.


Final local result: 11 original model/guide tests, canonical generator test, 24 focused browser width/theme combinations and offline Edge, plus all 12 original comprehensive engine/width cases passed. Confirmed eight selectable records, exact model statuses, distinct known zero versus missing, working exclusion, modeled allocation vs unmet, evidence hold blocking, model-qualified single selection for controlled human review only, evaluation reset when assumptions change, no real operating approval, no transfers, focus and responsive/axe behavior. Explicit warning treatment for unmet energy and missing SOC inspected in actual desktop/phone captures. Portable artifact 434387 bytes. Model source byte-identical to parent; no physical-device, field performance, hosted or independent acceptance.
