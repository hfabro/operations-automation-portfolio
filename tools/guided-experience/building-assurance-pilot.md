# Building operations service oversight pilot (#14)

Private design iteration on the accepted native application. This pilot prioritizes case oversight rather than another physical visualization. Existing two-case model, records, confirmation, cancel, filtering, recovery, and inspection tools remain the authoritative simulation. No new locations, physical-system descriptions, records, operating instructions, external services, or equipment controls have been added.

## Experience

- Select either existing training case. The oversight panel reflects the responsible team, case status, and checkpoint progression, derived only from the same model state/history as the native decision panel.
- Acknowledgment, follow-up request and verification are separate explicit confirmed transitions; cancel remains non-mutating. The completed state identifies a retained scenario verification record, not a real inspection.
- Existing optional inspection remains available via its disclosure and records. The new management board does not depend on the existing visualization.
- The existing model and data files are unchanged. The board introduces no additional write paths or persisted data.

## Local review

Run the existing local server (`node tools/serve.mjs`) from the repository root and navigate to `demos/building-operations/`. The only changed visitor paths are `demos/building-operations/index.html`, `demo.css`, and `demo.js`; no additional runtime resources are required. CSS and script URL versions are refreshed within the page. The model and fixture load before the native demo script as before.

Model: `node --test tools/test-building-operations.cjs`.

Browser: `node tools/guided-experience/building-assurance-pilot-browser.cjs`; set `PLAYWRIGHT_MODULE`, `PLAYWRIGHT_BROWSERS_PATH`, `BROWSER_ENGINE` (`chromium`, `firefox`, `webkit`), `BROWSER_CHANNEL` (Windows Chromium channel), `TEST_PORT`, optional `AXE_CORE_PATH`, and optional `BUILDING_PILOT_CAPTURE`. The scoped browser test exercises each case at 320/390/768/1440 px in light/dark themes, confirmation/cancel, decision status/evidence, focus, optional inspection disclosure, scoped restart, independent case preservation, no external requests, no script errors and targeted WCAG axe checks when configured. The original legacy browser harness assumes its inspection region is expanded on entry; this pilot harness explicitly opens it to reflect the intentional disclosure placement. Physical-device/native assistive technology qualification, hosted CI, publication and independent release review remain outside this private iteration.
