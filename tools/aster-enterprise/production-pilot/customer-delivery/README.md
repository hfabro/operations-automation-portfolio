# Increment 6 · Customer delivery decision

[Authorized prototype scope](https://github.com/hfabro/operations-automation-portfolio/commit/7b7a20090d67bcdf983555ce4fbacdc1fe89f272). Authoring only; no public route or deployment. Run `node tools/aster-enterprise/production-pilot/customer-delivery/serve.mjs` from the repository root and open the printed loopback address.

The production handoff replays the accepted Increment 5 wait path to minute 480 for fictional order AW-PILOT-001. It preserves the one material issue (24 housings and 48 elements), the three inspection records (135, 195, 465), and the six units still in Assembly. No new production, inventory issue, or inspection is recorded.

| Decision state | Shipped | Open to fulfill | Available to ship | Reserved for order |
|---|---:|---:|---:|---:|
| Either option proposed, not confirmed | 0 | 24 | 18 | 0 |
| Partial confirmed, before dispatch | 0 | 24 | 18 | 0 |
| Partial dispatched once | 18 | 6 | 0 | 0 |
| Complete shipment confirmed, held for balance | 0 | 24 | 0 | 18 |

The partial plan sets 18 units pending dispatch and six backordered. The dispatch action is separate and cannot repeat. Order reservation differs from quality hold. The customer preview is only shown on confirmation and distinguishes confirmed plans from shipments; no message is sent. Minute 525 is a conditional production forecast, not a promised delivery date. No invoicing, tracking, new shifts, or ERP connection.

From repo root, verify with:

    node --test tools/aster-enterprise/production-pilot/{model.test.mjs,disruption/model.test.mjs,delivery-risk/model.test.mjs,customer-delivery/model.test.mjs}
    node tools/aster-enterprise/build.mjs --check

For the keyboard and touch checks, use Playwright 1.62.1, Chromium and axe-core 4.14.0 installed outside the checkout. Set NODE_PATH and optionally CHROMIUM_PATH, then run:

    node --test tools/aster-enterprise/production-pilot/customer-delivery/browser.test.mjs

Browser checks cover both decisions, keyboard at 1440 px, touch at 320 and 390 CSS px, reset, reload, no-script fallback, and desktop automated accessibility. This is not physical-device or native assistive-technology acceptance.

For publication parity, run `node tools/pages-publication/build.mjs REV NEW_DIR --pilot-delivery-risk-staging` against the exact parent and prototype commits. Compare the manifests ignoring revision and tree. Expect identical 378-file / 61-page payload `fa06d018071a8cda2fe039f8ef50a8891f4475e2a1cc9aca8fb08767b80af6db` and 20 author/test HTML exclusions. The staging command does not grant release eligibility. Codex owns independent review.
