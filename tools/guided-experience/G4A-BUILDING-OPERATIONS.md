# G4A — Guided Building Operations

Status: **bounded implementation authorized by the owner in conversation; draft candidate in progress.** See [G4A state](G4A-STATE.md) for implementation and exact validation evidence. This document does not authorize merge, deployment or G4B.

## Authority and scope

Base: released CA-01 pilot 4bde59351b944dbedfe0fd7571adc883ab560856, tree a025fdfe1954d7f0b0e762868b43f7035556bd63. Verify repository ID 1443678560, protected main and Pages before implementing. Current immediate rollback is M2 384cc71713bc9b66398632eca6bb937ccedd7a08; the prospective rollback of a standalone G4A release is the CA-01 base.

[Accepted reference pattern](https://github.com/hfabro/operations-automation-portfolio/pull/63#issuecomment-7463946165), [release receipt](https://github.com/hfabro/operations-automation-portfolio/pull/63#issuecomment-7464146811), [maintenance authority](https://github.com/hfabro/operations-automation-portfolio/blob/633aac82c9460a8927d9c0764e37e7d8c82bd80f/tools/redesign/STATE.md#current-state). Follow AGENTS.md, README.md, RELEASE.md, SECURITY.md, COPYRIGHT.md and tools/guided-experience/CONTRACT.md. This increment changes only Building Operations and narrowly necessary route-specific integration/test/documentation. No merge, publication, dependency addition, other demo migration, storage cleanup or M4 action without separate approval.

## Source-grounded problem

Native sources at base: demos/building-operations/index.html, demo.js, demo-data.js, demo.css. Seven fictional records: four building, three machine. The CAD-style schematics and spatial record linkage are meaningful evidence, not optional decoration. No real BMS/SCADA/PLC, employer information or equipment actuation. The native state is route-local/in-memory; no new persistence, journal upload, export, real sensor connection or cross-app transaction.

F-05 is confirmed live and in source. In demo.js, visible() constrains view, report type and active/all status. selected() first returns the selected ID from all records, then falls back outside visible(). renderDetail() and updateStatus() use that unsafe selector. Empty Building + Quality can display/action OPS-1042; resolution can leave a now-excluded record selected. Correct eligibility at the selection AND command boundaries; hiding buttons is not a fix.

## Intended visitor journey

Offer two bounded case starts: Building / AHU-02 OPS-1042 and Machine / PKG-04-SL MCH-221. Both are existing Open high-priority fictional observations. Do not invent telemetry. Present location, condition, severity, owner, current status and model boundaries in context. Use the existing schematic and accessible record queue as meaningful spatial inspection, not a duplicate administrative workspace.

1. Choose case and locate its matching marker/record. Show read-only context. Acknowledge the condition with explicit confirmation.
2. Review owner and request corrective work with explicit confirmation. This records the native Work requested state; it does not create a CMMS transaction or command equipment.
3. Review the supplied fictional verification evidence/note and confirm closure. Proposed fixed note: "Modeled follow-up reviewed; synthetic condition closure accepted." Explicitly label it scenario evidence, not a real inspection result. Preserve the native verification-note requirement (trimmed length >=8) in the command layer. No arbitrary personal text input needed.
4. Show actual derived lifecycle outcome, selected case identity and scoped queue metrics. Preserve resolved record history read-only and allow a confirmed scoped restart; provide relevant onward navigation (Facility Leak workflow and systems directory).

One coherent active decision area, contextual map and record evidence, concise progress with explicit text status, primary next action and compact completed-decision/technical disclosure. Do not duplicate the CA-01 screen mechanically. Keep map markers and queue synchronized, keyboard-operable, with noncolor severity labels. On small screens prioritize the next decision and useful schematic/record context; preserve meaningful map panning without document overflow. No real work authorization or physical-safety verification claim.

## State/command contract and F-05

- A guided case has a stable fixture ID. Before preview or confirmed mutation, target must exist, match the current case, view, eligible visible list and permitted transition. Use exact target ID/status (and revision/token or equivalent current-state guard). Never substitute another record if target disappears. Separate read-only inspection from mutation eligibility.
- Keep native transition semantics: Open -> Acknowledged or Work requested; Acknowledged -> Work requested; Work requested -> Resolved only with valid verification note; Resolved -> no mutation. Guided main path uses acknowledgment then work then verification; direct work rule remains testable at domain boundary, not an extra public path by default.
- If retaining optional read-only filters, keep them in evidence disclosure; a filter-excluded case cannot be actioned. Empty or excluded selection has an explicit state, cleared detail/action binding, no fallback mutation, understandable recovery. If filters are retired, still test model eligibility for original Building/Quality and resolved/active exclusion, and verify no alternative public handler bypass. Record history and guided terminal summary can show resolved record read-only without treating it as active selection.
- Preview is read-only; cancel/Escape/navigation does not mutate; stale preview, changed view/case, duplicate confirmation, invalid action/verification and nonvisible target fail visibly without changing any record. Restart clears only this demo after confirmation; cancel preserves state. Refresh behavior remains honestly disclosed as resetting in-memory scenario. No arbitrary report creation or secondary unrestricted mutation UI.
- Preserve original IDs, fixture facts, counts, location coordinates, source boundaries and semantic route/fragment compatibility (#command-center and existing section targets). Do not change other records during guided case. No shared storage writes. Confirm focus, progress, failure feedback, reduced motion and no-script readable evidence.

## Independent arithmetic oracle

Counts below are view-scoped (not filter-scoped); priority = active critical/high; work = Work requested. Actual UI values must be derived from native records, never hardcoded to this table.

| Case | Step | Active | Immediate/high | Work requested |
| --- | --- | ---: | ---: | ---: |
| Building OPS-1042 | Initial / acknowledge | 4 | 2 | 1 |
| Building OPS-1042 | Work requested | 4 | 2 | 2 |
| Building OPS-1042 | Resolved | 3 | 1 | 1 |
| Machine MCH-221 | Initial / acknowledge | 3 | 1 | 1 |
| Machine MCH-221 | Work requested | 3 | 1 | 2 |
| Machine MCH-221 | Resolved | 2 | 0 | 1 |

Other six records retain all original fields. Resolved case retains verification note in memory. No fabricated time savings or external action.

## Integration constraints

Existing optional legacy overlay in scripts/demo-guide.js targets machine view, MCH-221 and building-work-requested. Replace/retire the route-specific overlay rather than creating two guides. Existing canvas-sim.js mounts Home/Refresh, Map/Queue/Detail/Report and device controls using data-canvas-*; ensure no obsolete Report navigation, hidden mutation entry or unconfirmed reset remains. Keep shared scripts unchanged where possible via route-specific markup; if necessary, a bounded opt-out or route-specific config is acceptable, with unaffected demos protected. scripts/demo-workspace.js injects help/restart; preserve truthful route-specific help and confirmed scoped restart without duplicating controls. Preserve demo-series navigation, site shell, CSP, metadata, sitemap and crosslinks.

This is native concept demo source, not generated BI or shared operations-systems recreation. Modify its authoritative source and inspect generator/validator contracts before touching any generated or shared file. tools/validate-site.mjs currently checks legacy guide signals, allowedActions and data-resolution-note. Replace superseded Building Operations assertions with stronger, equivalent checks of the actual guided command/evidence contract; never weaken unrelated assertions merely to pass. tools/test-demo-support.mjs expects task help and cancel-preserving Restart demo across all 15 demos; preserve or narrowly migrate the Building assertion to equivalent actual behavior. Existing tools/test-guided-controls.mjs, tools/test-canvas-refresh.mjs and other regression families remain intact. Inspect actual consumers before changing selectors or event signals.

## Acceptance gate

- Reproduce prior F-05 cases on baseline using isolated contexts; reuse prior evidence where sufficient. Targeted test on candidate proves zero mutation for wrong view, type mismatch/empty list, filtered or resolved selection, stale preview and invalid action; no hidden action fallback. Verify both guided journeys against oracle and deep comparison of other records, invalid verification, cancel, duplicate, restart, read-only history and reload semantics. Ensure no old free-form mutation route/handler, file controls or competing guide.
- Responsive Chromium/Firefox/WebKit at 320,390,768,1440, light/dark as supported (preserve existing intentional canvas light boundary), keyboard/touch, visible focus, disclosure, reduced motion, no overflow; meaningful first decision visible in opening viewport. Measure actual exposed controls excluding collapsed descendants, not raw selector count alone. Compare real mobile and desktop renders with released CA-01 principles, not a cosmetic rewrite. Check map/queue accessible equivalent; no real external network action. Record source tests versus actual browser evidence. Test WCAG 2.2 AA relevant interactions; distinguish automated axe coverage and physical/native AT limits.
- Focused tests first, all six hosted jobs at final exact-revision candidate. Confirm native route catalog, sitemap/robots, other pages and CA-01 engine and guided experience preserved; no new deps. Record candidate, tested integration, tree, rollback, compact evidence, limitations and remaining defects. Owner acceptance and exact-revision release approval required. F-01 documentation discrepancy remains separate; F-06/F-07 belong to later Smart Factory increment.

## Handoff

Planning is complete at source-contract level. No runtime change/test claim. Start only after user authorizes G4A. Reuse existing tools and accepted CA-01 evidence. Stop at tested bounded draft candidate for independent review; no G4B or publication.
