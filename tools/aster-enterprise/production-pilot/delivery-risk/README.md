# Increment 5 · Delivery-risk recovery prototype

Authoring only, based on main `4b92550d945e88654cef3e39872173f8eb5ce38c`. [Approved work package](https://github.com/hfabro/operations-automation-portfolio/commit/c1836c0ef0ad96a69c1cff6ac41ec52c84a8eaa6). Run `node tools/aster-enterprise/production-pilot/delivery-risk/serve.mjs` from the repository root and open the printed loopback URL. No public route, production asset, persistence, external service, role authentication or machine control is added. No overtime or shipments are authorized in this exercise.

The four six-unit batches reuse the original release, material issue and interruption history. The operator reports the interruption at 150; Batch 1's inspection at 135 and Batch 2's at 195 are preserved. At minute 210 the planner learns that the primary center will remain unavailable until minute 360. Batch 3 keeps its original fixture and 30 completed fabrication minutes. Batch 4 is still eligible for the separately staffed, qualified alternate. Each work center has one slot; both paths share Assembly and Final inspection. Both paths use the same initial 24 housings and 48 elements, issued once at release.

| Path | Batch | Remaining Fabrication | Assembly | Final inspection |
|---|---|---|---|---|
| Wait | 3 | Primary 360–390 | 390–435 | 435–465 |
| Wait | 4 | Primary 390–450 | 450–495, conditional after 480 | 495–525, conditional |
| Alternate | 4 | Setup 210–240; alternate 240–300 | 300–345 | 345–375 |
| Alternate | 3 | Primary 360–390 | 390–435 | 435–465 |

The interactive records stop at minute 480. Waiting yields 18 accepted units available to ship; Batch 4 has six open units, 30 minutes of Assembly completed, and no inspection. Its minute-525 finish assumes staffing continues. Moving Batch 4 incurs the 30-minute setup and yields all 24 accepted by minute 465, with inspections recorded in batch order 1, 2, 4, 3. Neither path records a shipment, hold, scrap or repeat material issue. Approval, alternate readiness/setup, primary restoration, and resumption are separate recorded events. The fixture does not predict staffing availability or qualification.

## Codex verification

- Run `node --test tools/aster-enterprise/production-pilot/{model.test.mjs,disruption/model.test.mjs,delivery-risk/model.test.mjs}`. This covers the exact two schedules, center capacity and precedence, prerequisites, chronological history, cutoff, inspection identity, single issue, and accepted/open balance.
- Run `node tools/aster-enterprise/build.mjs --check` for catalog/projection parity.
- With Playwright 1.62.1, Chromium, and axe-core 4.14.0 installed outside the checkout, set `NODE_PATH` to the test dependencies and optionally `CHROMIUM_PATH` to the binary. Run `node --test tools/aster-enterprise/production-pilot/{disruption,delivery-risk}/browser.test.mjs`. Increment 5 covers keyboard/axe on the wait path; touch on the alternate path at 320 and 390 CSS px; no overflow, reset/reload, and no-script fallback. This is not physical-device, native assistive-technology, or first-time visitor acceptance.
- Run `node tools/pages-publication/build.mjs REV NEW_DIR --pilot-disruption-staging` for both parent and candidate exact revisions; compare manifests excluding revision and tree. Expect the same 375 public files, 60 visitor pages, 20 omitted author/test HTML pages, and payload `d76f86af918adf4bddb12260d5fc00d4295b115f752fcc55d1d74f28f163d01e`. The authoring template is not an HTML publication candidate; this command does not grant release authority.

Next owner: Codex, for independent prototype review. Do not stage or publish without a separate work package.
