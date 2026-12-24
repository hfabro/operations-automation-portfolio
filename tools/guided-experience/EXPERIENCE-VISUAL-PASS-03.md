# Experience visual pass 03 — maintenance planning and assurance

Private parent e9971328150fef20cba42a3762c53e386a5928e4. CMMS and Compliance had functional native records without contextual artwork. This pass adds role-specific original photography, preserves the decision controls and gives actionable content priority on small screens.

- CMMS: planning desk with blank work calendar, generic files and laptop. Illustration does not depict an actual equipment state, plan, schedule or technical operation. The selected plan remains model-backed; on a phone the action panel is visually placed before the reference-only worklist. All buttons and the source DOM remain intact.
- Compliance: representative evidence review bench and closed instrument case; no legible results, actual instrument setting, procedure or clearance. The first decision and progress precede the image; the requirement master retains its full-width heading and records. Neither image supplies evidence or changes the underlying data.
- Original built-in image generation using descriptions of generic fictional planning and quality offices; no reference images, logos or employer-specific data. Resized with Pillow from 1536 x 1024 to 1000 x 667, WebP quality 82. Alternative text is empty for decorative imagery; authoritative context and controls remain native semantic HTML.

| Image | Bytes | SHA256 |
|---|---:|---|
| demos/cmms-lifecycle/art/planning-desk.webp | 51436 | 400ea256c0dffd2a377ffb1677237070162fd1fe539c58a9dce8b9d5defb99d9 |
| demos/compliance-workflow/art/assurance-bench.webp | 40928 | fcb78c3c45ceed6432277235aa878c74308cf492e43e20afbd91999813a32f88 |

## Validation
21 unchanged native model tests passed. Added image-decoding checks to both native suites and portable full workflow tests, plus narrow CMMS selected-plan order assertion. Eight matched offline Chromium capture checks at 390 and 1440 passed; manually inspected initial and final candidate layouts. Early QA side-by-side image made the master title wrap unnecessarily; moved art after interactive decisions into the left panel and recaptured. Narrow CMMS layout now leads with the selected actionable plan rather than the reference-only schedule. No model/data/decision rule changes, no new dependencies. Images are independently cached in native routes and inlined only for offline review exports. Reproduction: build cmms/compliance with kanban-stockroom-review.cjs; run portfolio-visual-capture.cjs with baseline and candidate folders plus records argument. Physical-device, native AT and hosted qualification pending. No publication.
- Final candidate: 24 native CMMS browser cases and 24 native compliance browser cases passed across Chromium, Firefox and WebKit, four widths and two themes. CMMS and compliance portable full workflow checks passed offline; final QA opening choices at 390 px remained above 452 CSS px in all engines. The image decode assertions, existing cancellation, focus, record lock and outcome tests, missing-source (where applicable), no-script, and scoped accessibility gates passed.
