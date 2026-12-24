# Private experience pilots 12–17

The 17-project review is a concept/interaction qualification, not a publication or new production acceptance. The existing project models, public release and recovery remain unchanged. The private review exports are separate from visitor publication.

| # | Pilot | Decision experience |
|---|---|---|
| 1 | Kanban Stockroom | Stockroom workflow and recorded replenishment decision (b3b288f) |
| 2 | Ladder Safety Walk | Inspection, exception and disposition (08b69be) |
| 3 | Repair or Replace | Capital comparison, decision and review (7c06aa9; art refinement e9ff4cd) |
| 4 | Contractor Dispatch | Intake, duplicate/hold and dispatch decisions (3445f59) |
| 5 | Condition-to-Action | Ownership, response and independent verification (c8ff5f0) |
| 6 | CMMS Planner | Maintenance planning and record consequence (dfcb717) |
| 7 | Compliance Assurance | Review and assurance record (dc74446) |
| 8 | Bilingual Crew Briefing | Crew communication and understanding (22258f0) |
| 9 | Fleet Readiness | Readiness and dispatch review (59f588c) |
| 10 | Connected Operations | Shift decision and reconciliation (85fe96f) |
| 11 | Facilities Digital Operations | Manager's decision workbench (7e0e8e3) |
| 12 | Financial, Energy & Capital Decisions | Classify evidence, prevent overlap, preview and record a temporary note; no approval or realized-value claim |
| 13 | Smart Factory Roadmap | Compare actual readiness gates and dependencies, record a recommendation, reset stale context |
| 14 | Building Service Oversight | Accountable service status, evidence and confirmed resolution record; no new facility technical information |
| 15 | Service Continuity Review | Separate synthetic evidence-status exercise; incomplete records block reviewed status; no facility topology or technical procedure |
| 16 | Workplace Planning | Compare existing model-backed space, demand, gate and cost outcomes with native 3D/Plan |
| 17 | Industrial Capacity & Investment | Compare options, scenario demand, costs and review gates, then inspect a decision brief without approval |

## Validation for the final six
- Financial: 16 selection combinations, overlap/tamper/empty cases, 24 Chromium/Firefox/WebKit width/theme cases, 3 no-JS cases and offline Edge exercise. Test: financial-review-pilot-browser.cjs.
- Roadmap: 24 browser width/theme cases, 288 evaluated model combinations (96 per browser), 12 scoped axe cases, 3 no-JS cases and persisted-navigation reset. Test: roadmap-studio-pilot-browser.cjs.
- Building: six existing model cases; final sequential 24 browser width/theme cases, both synthetic cases, confirmation/cancel, reset, focus and scoped axe. Existing optional legacy illustration remains available. Test: building-assurance-pilot-browser.cjs.
- Continuity: six browser/viewport cases, both themes, guard, axe, reset and record. Test: utility-continuity-pilot-validation.cjs.
- Workplace: 45 model/source tests, six browser/viewport cases (including final Firefox re-run), native 3D, Plan, no-WebGL and scoped accessibility; the extracted route-only archive matched all 36 manifested runtime files and launched locally. Tests: workplace-decision-pilot.cjs and workplace-portable-pilot.cjs.
- Industrial: 14 native P2 model tests and six browser/viewport cases, no-JS and scoped axe. The automated contrast/ARIA incomplete findings remain for manual qualification. Test: industrial-capacity-pilot-browser.cjs.

## Review package
Individual private HTML exports use the actual bundled experience, not screenshots or a substitute simulation. Workplace uses an independently extracted native local HTTP route package to preserve its 3D runtime. The offline package smoke test covers the 16 HTML mounts and additional decision paths on four new experiences. The archive manifest identifies the exact private commit.

## Remaining qualification
This is not a claim of production readiness or 10/10 visual finish. Early placeholder artwork and native 3D fidelity still deserve a separate art pass. Hosted checks, release/security/publishing and rollback qualification, physical devices, assistive technology and uncoached visitor acceptance are pending. The existing mission/device WebKit gate for the facilities route reports an undefined overscrollBehaviorY rather than contain, reproduced on the unchanged parent; the gate was not weakened. Automated accessibility scopes do not certify the complete portfolio. No publication, deployment or public branch changes have been made.
