# P0 validation and review

## Authority and scope

Repository 1443678560. Production, protected main and rollback were `9bdf6ee1df103ec964a27723e73ee3bba606dd18` at implementation start. [Baseline Pages run](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47257538677) and [all six baseline CI jobs](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47257536318) passed.

The authored P0 scope is confined to [the studio, case, fixture, model and presentation](../../work/workplace-planning/), Work/Demos discovery, sitemap, tests and initiative records. [Aster Works](../../work/industrial-facility/) supplied the interaction pattern of a plan with a textual inspector and an equivalent native selector. The site header, brand tokens, footer, project path and theme preference follow existing code. Neither Aster Works nor any native application, generator, dependency or saved journal was changed. The new pages use the portfolio shell and therefore sit under Work, with a direct launch from Demos. No runtime dependencies, new images, external service requests or storage keys. All source data and geometric arrangements are independently authored and fictional. No private sources entered development or validation.

## Independent reconciliation

`node --test tools/workplace-planning/model.test.mjs` runs literal hand-calculated controls independent of the projected outputs.

- The default forecast is 162 staff. Dedicated demand 50 plus concurrent shared demand 80 gives 130 peak seats. Applying 90% loading to shared demand gives 89 shared seats, or 139 total.
- Existing has dedicated deficit 2, shared peak deficit 8 and shared planning deficit 17. Reconfigure clears peak but is 5 shared seats short at the target. Relocate has headroom of 2 dedicated and 3 shared. Expand has headroom of 6 dedicated and 15 shared, with a modeled 7 kW electrical shortfall.
- Rectangles exhaust the 1,200 / 1,200 / 1,320 / 1,536 m² modeled gross envelopes. Workstation points follow the local seating grid. Doors touch the correct side of the continuous circulation spine. This geometry supports a conceptual fit check only.
- Three one-hour occupancy slots yield 90, 106 and 79 occupied desks. That is 275 occupied desk-hours of 360 available, 76.4%, with 14 empty seats at the observed peak. The shared sample peaks at 70. No extrapolation to a full day or demand forecast.
- At five years and 6% the independent end-of-year annuity factor is 4.2123637856. Cost PV is approximately $505,484 existing, $573,634 reconfigure, $622,298 relocate and $1,272,916 expand. The model also compares 3% and 9%; costs and deltas do not imply benefits or ROI. Year-zero categories are distinct from annual running costs.
- The recommendation defaults to investigating relocation. At 100% shared loading it changes to investigating reconfiguration. Missing mandatory specialist evidence blocks approval. When added demand makes every option fail, the handoff returns to the sponsor to revisit scope rather than promoting a low-cost failure.

The oracle exercises policy and range errors, dedicated and shared permissions despite aggregate sufficiency, stale/broken/duplicate and overfull records, incorrect zone boundaries, orientation and circulation, missing/failed gates, the cost boundary, overlay immutability and export reconciliation. The fixture intentionally uses three simultaneous department peaks and a separate three-slot occupancy sample. There is no structural, electrical, ventilation, accessible route, egress or fire certification.

## Browser evidence and reproduction

Use the pinned Playwright and axe setup in the [repository README](../../README.md). `node tools/workplace-planning/browser.cjs` uses the restricted loopback preview at the real project path. Set `BROWSER_ENGINE` to `chromium`, `firefox` or `webkit` and optionally `WORKPLACE_CAPTURE_DIR` to an ignored local directory. The script uses Edge for Chromium on Windows.

The browser matrix verifies 320/390/768/1440 CSS px in light/dark and reduced motion. It checks title and evidence presentation, zero document overflow, automated WCAG 2.2 AA screening, Work and Demos links, keyboard layout navigation and focus, pointer and equivalent named zone selection, invalid and reset paths, the no-script case link, theme persistence, journal isolation and an exact downloaded brief/preview match. Desktop light and mobile dark renders were visually inspected, including dimension labels and the paired map/inspector. The app uses a local asynchronous module, with a readable case study if initialization is unavailable.

Isolated local Edge loopback cold entries at those widths showed 120–268 ms LCP and CLS 0 through 768 px, 0.044 at 1440 px, in a single sample for each width/theme. Parallel development runs introduced machine contention and are excluded from that isolated range. Measurements are lab checks on one machine. Field LCP/INP, physical devices, native assistive technology and professional facilities review remain unverified.

Regression checks include `node tools/validate-site.mjs`, `node tools/design-system/brand.mjs --check`, the existing card, gallery, decision-case, system/BI build and browser workflows, and the full six-job hosted run. The [release procedure](../../RELEASE.md) requires exact integration-tree verification, independent review and separate owner authorization. See the draft PR for exact candidate SHA, changed-file list, integration tree and hosted CI. Recovery remains the verified production baseline above.
