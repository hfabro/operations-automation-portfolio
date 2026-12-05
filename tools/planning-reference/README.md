# Isolated reference calculations — handoff

Status: planning-only, not integrated into any application, generator, hosted workflow or release. Repository ID 1443678560. Production E2 remains 1a55be9ce24baac905928b95e5d01df73d131576; protected main unchanged at verification. S2b remains fa6d84753601d371d0474bfd49707c6001ba197f. Do not merge this planning branch wholesale.

## Reference checkpoint

| Module | Commit | Executed reference tests |
| --- | --- | ---: |
| capacity-renovation.mjs | 903842471158bf90c51b55b85ad3f1f822d073ea | 21 (15 capacity, 6 renovation) |
| navigation-reporting.mjs | ac84747e27fe9f8b390d6e42419c480b2a4f8d81 | 28 (16 navigation, 12 reporting) |
| industrial-constraints.mjs | b747eac255e324a668d20a61d2c4eb1e5f23f746 | 25 (spatial, materials, flow, utilities and area constraints) |
| operational-transactions.mjs | 51b524aa54add4875bfc35449829b9fd93084787 | 28 (ladder, stock, scoped replay and failure controls) |

The identical function bodies and embedded test harnesses were executed in the isolated JavaScript environment before serialization into ES modules and committing. All 102 named cases completed without an assertion failure across two preparation increments. This includes 49 previously recorded cases and 53 additional cases; the earlier 49 were not rerun in the second increment. The committed files were subsequently retrieved and their blob identifiers, sizes, test counts and exports checked. The committed modules have not yet been independently executed under the repository's Node runtime; no browser, CI, integrated application, field or specialist test is claimed.

Run from repository root using a supported Node installation:

```sh
node --input-type=module -e "import {runReferenceTests} from './tools/planning-reference/capacity-renovation.mjs'; console.log(runReferenceTests())"
node --input-type=module -e "import {runReferenceTests} from './tools/planning-reference/navigation-reporting.mjs'; console.log(runReferenceTests())"
node --input-type=module -e "import {runReferenceTests} from './tools/planning-reference/industrial-constraints.mjs'; console.log(runReferenceTests())"
node --input-type=module -e "import {runReferenceTests} from './tools/planning-reference/operational-transactions.mjs'; console.log(runReferenceTests())"
```

Any assertion failure must block promotion of the affected reference. No dependencies beyond JavaScript built-ins.

## Adoption boundaries

- P2: solveCapacity is a bounded continuous same-rate fixed-mix residual-flow reference, with explicit compatibility, shared per-operation capacity, and setup reserves. It is not an integer lot schedule, a general manufacturing optimizer or a qualified machine-rate model. Bisection uses a numerical feasibility tolerance; very small residuals/fractions within tolerance must not be labeled actual fulfillment. Do not substitute hypothetical capacity for specialist approval or actual sales. Reconcile all proposed input schemas, missing evidence, rounding, allocation tolerances and source IDs with P2-INDUSTRIAL-PLANNING.md. Prefer independent oracle use first; adopt implementation only after reviewing target requirements and runtime tests.
- S4: schedule is a bounded prerequisite/DAG reference, not a crew schedule or accepted handback. poolPressure matches the existing continuous pooled-demand concept using all nonempty department subsets; reuse or extract the authoritative application function instead of maintaining duplicate production logic. renovationCase is the fixed hypothetical budget/swing-space scenario, not a general-purpose estimator. Dedicated demand, meeting availability, scope/geometry, infrastructure, closure and actual readiness evidence still require the contracted integrated model.
- S3: sweepPoint is a stop-at-first-contact continuous segment/expanded-rectangle reference. It uses a 260 mm square half-extent and tiny numerical backoff; no slide, frame loop, camera, renderer or complete building geometry. meetingNavigationFixture is intentionally an independent teaching fixture to exercise the solver, not a replacement for topology.js or shared renderer geometry. Actual application must derive colliders from the accepted S2 topology, furniture and wall geometry and verify scope, gaps, overlap, spawn, input, lifecycle and visual synchronization. No claim of accessible or approved physical route.
- E4: reconcileCostRows and distinctDocuments operate on already admitted projected facts; they do not validate native source journals, prove scope disjointness or authorize aggregation. The low-level row reducer is not an enterprise-total API. selectedCaseSettlement demonstrates restricted hypothetical two-case eligibility and unavailable-versus-zero semantics; no actual E3 data exists in this reference. Actual application must admit native replay/checkpoints, validate lineage/time/scope/coverage, preserve existing financial engine and report definitions, and separately approve eligible selected-case totals.

- P2b: industrial-constraints.mjs independently checks the fixed conceptual rectangle partition, nested equipment envelopes, rotation fit inside one declared connected component, conditional area ledgers, WIP bin/stack rounding, warehouse positions, declared loaded-trip distances and additive resource screens. Coordinates in the rectangle fixture are tenths of feet. Declared free components are fixture inputs, not a general connectivity solver. The reference does not prove physical routes, installation feasibility, specialist approval or cash savings. For the coincident WIP peak case, the extra 15 ft² handling requirement makes net potential area -15 ft², not a release. The two electrical increment cases (30/50 kVA) remain distinct.
- E3: operational-transactions.mjs is an independent fixed-case transition/conservation oracle, not the native purchasing engine, an authenticated workflow or a new production journal. Stock receipt IDs are fixed hypothetical admitted projections, not verified native receipt facts. Finance is explicitly null/not modeled; actual PO, invoice holds, posting and settlement must be supplied by the approved native replay/adapter under E3-OPERATIONAL-INTEGRATION.md. The one-occurrence ladder model and one-open-request stock model do not implement a general asset registry, multi-occurrence scheduling, reconciliation of count discrepancies or inventory valuation. The reference blocks transfer after an unresolved count discrepancy. Exact canonical replay detects invalid commands, conflicting IDs and inconsistent derived state, not forged but otherwise valid alternative histories. In-memory storage tests exercise stale-state, failed-write and isolated recovery behavior; browser storage, true multi-context concurrency, security boundaries, physical readiness and reviewer identities require integrated verification. No operational storage keys are registered by these modules. Use existing native controls and source facts; do not duplicate financial or safety authority.

## Continuation sequence

First complete S2 reporting and candidate assurance using tools/workplace-planning/S2-REPORTING.md. Do not begin future-phase implementation or transplant these references into S2 to consume remaining usage. On a later authorized increment, read that phase's contract and the actual accepted baseline, retrieve only the appropriate reference module, run its tests under Node and reconcile actual source interfaces. Reuse tested logic when justified; preserve native source authority and generated outputs. Add integration, negative, browser, hosted, confidentiality and rollback evidence through the established release procedure. No merge/deploy without owner approval.

Reference implementation choices, test fixtures and all financial/capacity inputs are independently fictional; no private material is required. These four small modules and this record supersede no accepted runtime source. Keep the original S2b checkpoint and current E2 release recoverable.
