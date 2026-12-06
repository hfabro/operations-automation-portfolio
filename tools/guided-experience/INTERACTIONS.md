# G0 — Visitor interaction inventory and disposition

Status: proposed design inventory, not implementation or exhaustive browser acceptance. Exact baseline: M2 384cc71713bc9b66398632eca6bb937ccedd7a08, tree b6d254a6e58d6d211cca2b5a661b9e0ff23b4fbf. See [G1 contract](CONTRACT.md). Inspected the untruncated tree, canonical Aster route catalog, all 17 published BI HTML pages, all 15 native demo HTML pages and nine enterprise/planning/capital HTML pages (41 distinct routes). The remaining 16 are editorial/navigation/case/entry routes; preserve and update discovery incrementally. This is source-markup inventory plus targeted engine inspection, not a count of dynamically revealed controls. Six shared-system demos generate their interfaces at runtime from operations-systems/workflow-recreations; existing CI and A1 evidence remain authoritative for what was executed. Before each migration inspect relevant runtime control generators, native rules, tests, links and fragment/query contracts. Do not infer absent controls from empty static markup.

14 inspected pages contain file inputs: 11 BI, two enterprise cases, Workplace Studio. They include JSON recovery, arbitrary invoice/source/batch upload, and layout import. This count is markup-based, not every runtime file picker. Retire public file ingestion across the initiative; do not remove canonical replay/validation logic necessary for tests or previously accepted source history. No new hidden advanced workbench route or URL parameter.

## Experience families — native operational demos (15)

| Route under demos/ | Source-observed interaction / existing evidence | Proposed visitor contract |
| --- | --- | --- |
| building-operations/ | Building/machine views, type/status filter, report creation, acknowledgement, request, verification note, reset | One existing facility or machine condition; select a visible record, review, request, verify. Use supplied fictional note; optionally bounded choices. No arbitrary record creation; preserve F-05 fix even if filters are constrained. |
| cmms-lifecycle/ | Generate occurrence, planning/execution/review/reliability, exception, sign-off and closeout note | Choose normal or exception PM, walk through work and evidence, review corrective action. |
| compliance-workflow/ | Generate occurrence, completion/exception, owner/date/status, attach/remove demo evidence, validate | Two bounded cases; role and date supplied; evidence gate and exception explanation retained. |
| connected-operations/ | Asset selector and generated scenario controls | Keep meaningful asset/scenario choices, timeline and OEE inspection; explain rule result; no arbitrary data configuration. |
| digital-kanban/ | QR simulation, request, requester/restocker roles, route, reset | Scan known supply, confirm request, restock, verify queue; show role transition rather than require role/device selection. |
| ehs-control/ | Shared generated workflow; existing evidence gates and draft tests | One compliance task and an exception alternative; show required evidence and correction. |
| electrical-analytics/ | Shared generated analytical interface; heatmap/weather/interval controls | Keep bounded period/load/measure exploration, peak identification and decision narrative; no invented savings. |
| facility-leaks/ | Shared generated workflow; full leak lifecycle regression | Report predefined leak, triage, assign, repair and verify; keep scope and evidence. |
| forklift-fleet/ | Shared generated interface; fleet and period KPIs, input bounds | Guided charging/availability comparison; preserve meaningful fleet/period selections; bound assumptions to named alternatives. |
| ladder-inspection/ | Month/department, scan, pass/exception, demo evidence, certification | Select normal/exception inspection of a fixture, scan, certify and show notification/corrective disposition. |
| plant-operations-hub/ | Native application directory, contextual links, restart | Guided launch paths by problem, not a second administrative dashboard; no journal writes on navigation. |
| service-intake/ | Shared generated intake, draft, confirm, reset | Pre-filled fictional report and bounded category/urgency alternatives; review before submitting simulated request. |
| smart-factory-roadmap/ | Three plants × four strategic priorities, assessment/backlog/roadmap | Preserve 12 meaningful decision combinations, rankings and readiness; explicit blocked/conditional phase semantics (F-07), numerical policy (F-06). |
| telemetry-explorer/ | Five profiles, three metrics, peak toggle, pointer/keyboard chart inspector | Curated comparison and peak question; retain equipment, metric, peak and accessible evidence table. |
| toolbox-talks/ | Shared generated controls and focus | Review fictional training topic, acknowledge and inspect coverage/exception. No personal information. |

Device mockup controls (phone/tablet/system) on native demos: preserve recognizable application presentation; replace mandatory device switching with responsive default. Optional device demonstration only if it communicates a real operational difference, not redundant configuration.

## BI (17 exact published HTML routes)

All paths relative to business-intelligence/. Canonical sources under tools/bi-prototype/preview/; regenerate through tools/build-bi-pages.mjs, never independently edit public rules.

| Route | Observed controls / file surface | Proposed contract |
| --- | --- | --- |
| index.html | Refresh saved progress, simulation bundle JSON, evidence file review | Guided story selection and summary, auto read-only status; remove file review/export from visitor UI. |
| machine-intelligence.html | Condition replay, release/monitor, coded request, machine/model and checkpoint JSON, restore input | Detect → review → monitor/release; show source observations and bounded context. |
| connected-journey.html | Request/approval/receipt/invoice/settlement, correction/review, saved recovery/restart | Controlled purchase story with fixture invoice, held and ready stages; separate confirmations, no checkpoint transfer. |
| business-report.html | Guided/current filters, report checkpoint input, JSON and filtered CSV | Read-only report from admitted scenario, explicit source scope; bounded analytical filters; evidence inline. |
| work-execution.html | Work, verify/return, material-ready example, work JSON/checkpoint input | Perform → separate review → optional bounded rework; no manual restoration. |
| management-overview.html | Guided/current source, refresh, management evidence download | Guided executive decision and qualified source coverage, optional read-only current scenario; no raw export default. |
| document-inbox.html | TXT/XML input, guided UBL, capture purchasing, extraction/staging, receipts/source/evidence downloads | Select fixed source documents; inspect parsed fields and matching; review before staging; keep source text inspectable. |
| invoice-batch.html | CSV input, template/preview export, guided/current journal, staging | Predefined batch; preview accepted/held and confirm staging. |
| finance-resolution.html | Role mapping approval/rejection, dates, JSON restore, replace saved journal and checkpoint exports | Curated mapping dispute with separate proposal/reviewer decisions, read-only impact and confirmed native handoff. |
| policy-review.html | Temporary workbench, mapping test/proposal/review, JSON restore/download | One bounded policy scenario with effective date evidence; no arbitrary file ingestion. |
| business-trends.html | Date controls, selected evidence download | Retain bounded meaningful periods and measures; source/coverage disclosure. |
| erp-controls.html | PO acceptance, three-way match, post, restart | Predefined receipt-hold and correction case; retain separate gates. |
| guided-entry.html | Request fields, stage, clear session | Guided coding choice with supplied fictional values. |
| invoice-intake.html | CSV input/sample CSV link, sort fictional batch | Built-in fictional sample; inspect sorted classifications, no manual upload. |
| data-and-methods.html | Source selector, table/dictionary/model/schema/CSV/JSON exports | Read-only technical inspection, lineage/definitions/reconciliation; no visitor file administration. |
| historical-analysis.html | Analytical selection, separately attributed research | Retain bounded exploration and attribution; preserve original third-party license/notice access. |
| aster-hall-service.html | Nine simulated roles, 13 actions, previews, JSON report/checkpoint, restore and reset | First pilot: one guided case with automatic role context, explicit business decisions and read-only outcome. |

## Enterprise, engineering and planning (9 inspected routes)

| Route | Observed interaction | Proposed contract |
| --- | --- | --- |
| enterprise/executive/ | Guided/current capture, role/planning selections, evidence JSON | Curated executive review by decision; optional scoped current scenario evidence, no broad capture surprise or raw download. |
| enterprise/ladder/ | Native case commands, confirm/cancel, report/checkpoint and restore | Guided corrective action, independent review, explicit return/rework; no arbitrary imports. |
| enterprise/replenishment/ | Native stock commands, confirm/cancel, report/checkpoint and restore | Guided replenishment with invoice/receipt/transfer gates, preserved stock identity. |
| work/industrial-facility/ | 2D/angled/3D, utility layers, asset and camera navigation, reset | Preserve exploration as an inspectable physical system; guided asset tour and utility traces with optional orbit/pan/zoom. Lazy 3D and Plan fallback remain. |
| work/facility-utility-tracing/ | 2D/angled/rotation and scope controls | Guided utility comparison, retained visualization and source boundaries. |
| work/facilities-decision-support/ | Bounded decision inputs | Named decision alternatives, explicit assumptions and comparison; no invented benefits. |
| work/repair-or-replace/ | Decision inputs | Two or three named capital alternatives, compare TCO/risk/outage assumptions. |
| work/industrial-planning/ | Ten input elements, decision brief download | Curated capacity/constraint/capital alternatives, inspect sensitivity with bounded values. Readable decision brief in-page; print only if useful and validated. |
| work/workplace-planning/studio.html | 59 static buttons, 34 input/select/textarea elements, free editing, 3D/walkthrough, layout JSON import/export, renovation and decision downloads | Existing layout vs curated alternatives, meaningful capacity/renovation decision, optional walkthrough and controlled spatial inspection. Retain editor/model/import/geometry code and existing baseline in history; replace public arbitrary layout/file workflow only after equivalent bounded experience accepted. |

## Remaining 16 editorial/navigation routes

Home, About, Approach, Work library, Demos library, résumé, 404, Enterprise hub, Smart Factory editorial page, seven supporting case/entry pages (facilities digital operations, compliance automation, digital Kanban, ladder inspection, telemetry energy, toolbox talks, workplace planning). Keep all stable routes, canonical metadata and evidence links. No route deletion or SEO rewrite in pilot. Promote guided launches, not a second incompatible navigation hierarchy. Existing 55 eligible sitemap URLs and intentional exclusions are invariant for pilot.

## Cross-family disposition

Retain business decisions, evidence tables, chart inspection, filters with material analytical purpose, accessibility, meaningful 3D motion, role separation, native calculation engines and explicitly simulated state. Constrain arbitrary text/numeric inputs and remove public checkpoint import/export, journal replacement and raw model exports. No arbitrary user/employee data, external submissions, new authentication, or private/admin security claims. Readable in-page outcomes first; selectively retain résumé PDF, licensing/attribution downloads and useful business-facing print/brief only by explicit route contract. No new report-generation dependency. Avoid hidden-but-focusable controls, decorative next buttons or auto-advancing consent. Preserve prior test evidence; migrate superseded visitor-UI assertions deliberately and retain engine/replay regression coverage. Never represent remaining canonical public Git files as confidential.

Audit status: F-05 high (live filtered mutation), F-01 medium (stale documentation) remain confirmed. F-06/F-07 source-level numerical/sequence findings need reviewed behavior and browser disposition. Do not close them by removing a UI path without proving equivalent governed behavior. Suspend exhaustive legacy UI traversal for superseded controls; retain A1 evidence and A2–A7 coverage gaps; audit new active surface and unchanged routes by risk.
