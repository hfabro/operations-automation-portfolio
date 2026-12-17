# D30 UX-03A — CA-01 challenge and evidence debrief (design only)

Baseline PR126 67bc2f42b4b6b3fd165ea08433821b821a89142e, tree fc188cf6f0a0ff978ec068134b93f543e44bb362. Director 9e6139369523c37b5b60f29a55ebd502187d72a2. No runtime challenge engine, new state, scoring or release authority. Native controls and confirmed journals remain authoritative.

## Responsibility and goal

As the fictional maintenance reviewer, assess the two CA-01 observations, choose a proportionate response, and explain what the resulting evidence establishes and leaves open. The original 94 °C watch record lacks declared duty; the later 93 °C good-quality sample is at reference duty. Both exceed the 90 °C watch cue, which is neither a diagnostic threshold for cause nor a service prescription. The visitor may monitor or release the bounded reviewed scope; neither is graded as inherently correct. Other simulated roles own purchasing, receipt, AP, payment approval, treasury, service and verification. No real authorization or operational control.

## Outcome and replay map

| Native path / decision | Evidence to inspect | Actual expected native result | Residual risk / capability |
| --- | --- | --- | --- |
| Confirm monitor | condition and outcome | review.decision=monitor, no request/PO/receipt/invoice/work, paid $0.00, latestVerified=0 | Condition remains open; evidence-led disposition without spending |
| Release and stage | condition, request | review.decision=release; two $240 kits; request only | No commitment before separate approval; scope and segregation |
| Approve; receive first; capture invoice | request, invoice, native hold reason | $480 open commitment; one unit accepted, $240 received not invoiced; two-unit invoice Held | No posting or payment while held; purchasing and receiving controls |
| Receive second; post | invoice and reconciliation | two accepted; Ready then Posted, $480 invoiced/unpaid; open $0 | Posting is not settlement or service completion; reconciliation |
| Authorize and pay | posting/payment evidence | Paid, $480 paid, $0 unpaid | Payment does not demonstrate performed or verified work |
| Record performed work; independently accept | work version and two qualified observations | recorded then verified, 85/86 °C later at reference duty, latestVerified=1 | Bounded verification only; not root cause, compliance or permanent reliability |
| Independently return first version; perform second; accept | returned and verified versions, second-version observations | retained first returned version, second verified | Rework and version lineage; no evidence deletion |
| Independently return both bounded versions | work and terminal outcome | second returned, unresolved terminal, latestVerified=0; paid state unaffected | Service remains unresolved even if financial transaction settled |

Replay from business-intelligence/aster-hall-service.html: select existing action, inspect projected native decision evidence, confirm or cancel; repeat native steps; use Case sources, completed decisions and full reconciliation to inspect the condition, request, invoice, work, evidence and journal. Explicitly capture executive evidence through the existing executive route, not on mode changes. Use native scoped restart after confirmation to compare paths. Reload starts a fresh session. No transfer, persistent progress or cross-source aggregation.

## Exact fields and negative cases

Authority: tools/bi-prototype/preview/aster-hall-service.js (blob c720f939e65e68286b68186ef708b2a059263382), aster-hall-controller.js (806ca51633959339ca5ab808870aa0b06a619f3d), aster-hall-service.html (514a1133e1c033f350c749c4226bea1d0ada5ae8), tools/aster-enterprise/e2.test.cjs (6f04f1caf2789b4997f0bb2635f5cf4af159cdc1).

- Source identity: evidenceReport.caseId, snapshot, asset, site, condition[].id/date/celsius/quality/operatingState; disposition.decision/actor/evidence/workOrder; state.commands[].id/action/actor/expectedRevision/caseId; state.revision. Original CA01-WATCH-01, follow-up CA01-WATCH-02; snapshot ASTER-HALL-CA01-20261014-R1. No fabricated readings.
- Purchase: state.purchasing.requests, erp.lines[0].po/quantity/priceCents/received, documents[0].status/evaluations, receipts[].id; report.finances.costRows[].openCommitment/receivedUninvoiced/invoiced/unpaid/paid (integer cents); exact native join through poLineId, receiptIds, requestId, reviewId and workOrder. Posted = paid + unpaid, received-not-invoiced included in open commitment.
- Work: evidenceReport.work[].id/version/status/actor/performedAt/verification.actor/evidence; verificationSources[].id/at/celsius/quality/operatingState; latestVerified. Native independent actor gate, two distinct good-quality comparable post-work readings below watch within 24 hours. First-work samples cannot verify the second work version.
- Negative controls: cancel preview leaves revision unchanged; stage before release, wrong actor, stale or altered command, duplicate ID conflict, receipt overrun, post/pay before matched receipts, mismatched supplier/price/currency, duplicate/missing observations, watch or unqualified/other-duty/above-watch/too-late evidence, second returned terminal, cross-scope reset or restore. Exact duplicate confirmation must not create another record. Native e2.test.cjs is the independent regression oracle, not replaced by presentation tests.
- The presentation's six-stage progress is a view of confirmed native state, not a score. Completed review, financially settled, work recorded, independently verified and unresolved are separate outcomes. No real savings, repair causality, compliance, employer deployment or human competence claim.

This is source-derived design and replay guidance, not an executed D30 test. Browser outcome parity, cancellation and interruption remain open. Independent selection belongs to the director.
