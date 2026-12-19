# Increment 4: Fabrication interruption after release

[Approved prototype scope](https://github.com/hfabro/operations-automation-portfolio/commit/69ea4720b4730ec91f7291f8c1490eaf2659abe7). Authoring only. This preview has no route or entry in the public portfolio. The preview markup is an authoring template, served only by its dedicated loopback host; it is not an additional Pages HTML file. The existing authoring pilot, publication generator, and public runtime are unchanged.

From repository root, run:

    node tools/aster-enterprise/production-pilot/disruption/serve.mjs

Open the loopback address printed by the command. It serves only the exercise and its declared resources. No persistence, network connector, actual equipment control, role authentication, maintenance record or production deployment is involved.

## Fixture, expected records and boundaries

The original schedule is derived from the existing baseline for four six-unit batches, one slot per work center, and a 480-minute shift. Material issue at release is one explicit record: 24 housings and 48 elements, enough for 24 units. At minute 150, Batch 1 has been inspected at 135, Batch 2 is in Assembly, Batch 3 pauses after 30 of 60 Fabrication minutes, and Batch 4 still waits. Advancing unaffected work records Batch 2's inspection at 195 even if the operator report has not been entered.

The exercise stops the clock at minute 210. Report, center restoration, planner approval and resume are separate events. Restoring or approving does not restart anything. The timing assumes the interrupted operation can resume its remaining 30 minutes at the simulated minute 210, after all gates. The fixture does not model a late restoration beyond 210, scrap during the interruption, requalification, additional shifts or alternative dispatch policies. The revised schedule is clearly conditional until resumption; only operations that actually occur in the exercise contribute progress or inspection records.

| Batch | Original inspection | Revised inspection | Recorded Fabrication |
|---|---:|---:|---|
| 1 | 135 | 135 | 0–60 |
| 2 | 195 | 195 | 60–120 |
| 3 | 255 | 315 | 120–150 and 210–240 |
| 4 | 315 | 375 | 240–300 |

The original 315-minute finish remains visible beside the revised 375-minute forecast. After the last recorded inspection all 24 issued units are accepted; zero remain awaiting inspection, held, or scrap. Existing records and the material issue are not replayed.

## Reproduce focused checks

    node --test tools/aster-enterprise/production-pilot/model.test.mjs tools/aster-enterprise/production-pilot/disruption/model.test.mjs
    node tools/aster-enterprise/build.mjs --check

For browser checks, use Playwright 1.62.1 with Chromium and axe-core 4.14.0 from a development-only directory outside the checkout. Set NODE_PATH to that directory's node_modules; CHROMIUM_PATH may point to an installed Chromium binary.

    node --test tools/aster-enterprise/production-pilot/disruption/browser.test.mjs

The browser test uses real keyboard navigation from the skip link and an alternate path that advances unaffected work without a report. It also exercises touch at 390 and 320 CSS px, state reconciliation, reload/reset, horizontal overflow, no-script, and automated axe checks. Local automated evidence is not physical Safari, native assistive-technology, or first-time visitor acceptance.

For the Pages boundary, build a staged copy of the exact prototype revision with tools/pages-publication/build.mjs and its existing --pilot-staging flag. Compare its ordered public file rows, policy and exclusions with the production-profile package. Only the test manifest's source revision and tree should differ. The prototype revision is not a release tuple.
