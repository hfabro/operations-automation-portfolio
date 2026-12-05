# P2 industrial planning

P2 starts from verified E3 production `762233af660885cc4d3e706b3b5c85e97e8cfdd8`, tree `342d3b40c2d4b14c68d8beb4e743da42fed5fde2`. It is the immediate rollback. [E3 release record](https://github.com/hfabro/operations-automation-portfolio/pull/57#issuecomment-7442357164)

The [planning contract](P2-INDUSTRIAL-PLANNING.md) and [reference modules](https://github.com/hfabro/operations-automation-portfolio/tree/01b8e3064c4d77f4242ac040ac57d6e433928a98/tools/planning-reference) came from the authorized `planning/s2-closeout-s3` revision. Node executed all 21 capacity/renovation and 25 industrial-constraints reference cases. Independent Decimal arithmetic reproduced the benchmark workload, finishing and high-demand cut fractions, and all four sensitivity NPVs to cents.

## P2a capacity checkpoint

The versioned source defines independent product, route, machine, calendar and product-operation-machine qualifications for one fictional week. A deterministic residual network allocates workload at a common proportional fulfillment fraction. Per-operation caps consume the same available machine hours as other operations. Network residual comparisons use 1e-9 hours and reconciliation uses 1e-7 hours. The 45-step fractional search is bounded by the reachable cut where applicable. A missing positive-capacity qualification is reported explicitly. Full-demand status is numerical capacity evidence.

Five native capacity tests passed. The baseline allocates approximately 1,444.47 of 1,530 good units/week, constrained by M4 finishing. At high demand, the +10% finishing scenario moves the constraint to the shared WC-A pool. P2b geometry and P2c investment and browser integration are pending. This fictional study has no physical site mapping or operational journal.
