# G4A Building Operations state

Status: bounded draft candidate for independent review; no merge, deployment, G4B or cleanup authorization.

## Authority and recovery

- Branch `prepare/g4a-building-operations`, planning commit `c93d65f9bea34d2ef9a9fac6114d3a51a5730033`.
- Verified protected main / Pages baseline and prospective standalone G4A rollback: released CA-01 `4bde59351b944dbedfe0fd7571adc883ab560856`, tree `a025fdfe1954d7f0b0e762868b43f7035556bd63`.
- M2 `384cc71713bc9b66398632eca6bb937ccedd7a08` remains the existing CA-01 rollback.
- [Implementation contract](G4A-BUILDING-OPERATIONS.md). Exact final candidate, integration/tree and six hosted results are recorded on the draft PR receipt.

## Implemented scope

Only the two predefined fictional cases OPS-1042 / AHU-02 and MCH-221 / PKG-04-SL can enter the guided mutation path. One action follows native Open → Acknowledged → Work requested → Resolved states, with confirmation, exact case/selection/view/status/revision guards and a trimmed verification-note minimum. Native Open → Work requested remains tested at the domain boundary, without a second unrestricted visitor path. The fixed supplied scenario verification note remains in the resolved record.

F-05 is corrected at both selection and command boundaries: exact visible selection or null, no fallback record; filters clear the action binding, and preview/commit recheck eligibility. Empty Building/Quality, wrong view, another selected record, missing/resolved/filtered target, changed status/case/revision, invalid action/note and duplicate commands fail without writes. Prior confirmed audit evidence is reused rather than repeating unrelated discovery.

The original seven-record fixture, CAD schematic geometry and marker coordinates are retained. Markers and queue provide equivalent read-only inspection; selection pans the map to the current marker and preserves keyboard focus. Metrics derive from all native records in the current view, independent of inspection filters. Unrestricted report creation and its handlers are removed. The obsolete route-specific legacy guide config is retired; this route no longer mounts the canvas Home/Refresh/Report shell or competing guide. Shared behaviors of other demos are unchanged.

Completed decisions, inspection filters, queue/detail and source boundaries sit in a compact disclosure. Restart requires confirmation and restores only the chosen case from the original fixture, preserving the other six records and any completed other case. Reload deliberately resets in-memory scenarios. No persistence or external transaction is added. Missing local scenario source gives visible blocked feedback.

## Focused evidence

Six deterministic model tests cover both independent arithmetic oracles, deep equality of unrelated record fields, direct-work and verification rules, invalid/empty/stale/duplicate paths and scoped recovery. Browser suites cover both cases at 320/390/768/1440 px, light/dark supported shell modes and reduced motion; normal/invalid/stale/cancel/Escape/duplicate/verification/resolved-history/restart/reload paths, exact unchanged queue entries, marker visibility, keyboard/touch, no document overflow, no external requests and unrelated storage preservation. Automated axe screening includes WCAG 2.2 AA tags at the exercised 390 px state; this is not exhaustive native AT acceptance.

Local initial 390×844 case-choice bottoms: Chromium 608/659 px; Firefox 608/659; WebKit 608/659 (rounded). The disclosure-aware exposed main-control count is 12 in each engine, including map inspection and onward navigation; this is not directly comparable to the narrower CA-01 case-only measurement. Compact renders of both active cases at 390 and 1440 and read-only outcomes are retained privately outside Git. Actual source/render comparison preserves the CA-01 principle of contextual decisions while retaining the native spatial evidence; no pixel-equivalence claim.

The shared help/cancel/restart regression passed across all 15 demos. Static validation passes 74 HTML pages and 15 demos. New model and browser checks are added to the existing six-job CI workflow, without new dependencies or weakening unrelated tests. No generated BI or systems pages were edited; their owning contracts and published outputs remain unchanged.

## Acceptance limits and stop

Synthetic fixtures and browser emulation do not establish physical-device, native assistive-technology, participant, specialist operational, safety or field-performance acceptance. No real BMS/SCADA/PLC, CMMS work order or equipment control is implied. Refresh behavior is in-memory reset by design. G4A independent review and exact-revision publication approval remain pending. F-01 and F-06/F-07 remain outside scope; prior audit evidence, M4 recovery, unrelated worktrees/branches and accepted releases remain preserved.

## Returning-cache release preflight

Publication of accepted candidate `9fd2fedd2f9cbba3009b81e6264cf91e3ddc8aac` was held before merge. A real HTTP-cache transition rehearsal warmed the released CA-01-era Building Operations page/assets, then served candidate HTML in the same isolated browser context. The unchanged legacy script URL reused old code against the new markup, causing a null-element initialization error and zero case choices; a fresh context showed both choices. The successor changes only the modified demo.js/demo.css query versions to `20261206.g4a1`, plus this record. Application logic and styles are identical to the accepted candidate. The same transition rehearsal passed for the successor: returning and fresh contexts both initialized two case choices, with no page errors in the returning context. No production change is made under the original authorization; independent acceptance and publication authorization for the successor remain required.
