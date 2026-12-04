# S2 implementation checkpoint

The architecture source is [S2-TOPOLOGY.md](S2-TOPOLOGY.md) at `9471f47750969a54c737e4b770b43b357d41b1a2`. Protected main and Pages were verified at E2 production and immediate recovery `1a55be9ce24baac905928b95e5d01df73d131576`, tree `0adda5e6dfab9bb016678f4b1d1291b5abe180fc`. S1, E1 and P0 recovery references are preserved through PRs #52, #51 and #50.

## S2a canonical geometry

The pure topology module binds the released Reconfigure meeting band, validates a bounded divider and two fixed spine-opening slots, and derives gross areas, editable partition solids, area after the modeled partition and the logical connection graph. It verifies the complete proposed furniture state and returns explicit room reassignment records. It preserves valid furniture transforms and IDs and derives meeting-chair supply separately from the inherited 16-seat reference. The independent whole-square-millimetre oracles cover baseline, divider move, merge, split, boundary conditions, invalid geometry and furniture clearance. The existing studio entry points and both legacy exchange formats remain on their accepted code paths at this checkpoint.

Run `node --test tools/workplace-planning/*.test.mjs` and `node tools/workplace-planning/build-exchange.mjs --check`. The new tests are listed in the hosted static job for successor review.

The shared history now treats a topology-only change as an undoable transaction, retains the 40-entry cap, and rejects a preview after a history or demand change. The existing draft evaluator uses the canonical topology for furniture clearance, areas, physical chairs and the concept meeting gate. Architecture activation is unpriced and leaves electrical and specialist gates unresolved. The legacy v1/v2 evaluator continues on its accepted path. Next, wire v3 exchange and numeric Plan preview and confirmation into the session editor. Keep the original legacy source draft separate. S2b still owns the internal partition opening, WebGL synchronization, comparison and decision brief, rendered workflow validation and candidate acceptance. There is no release-ready S2 candidate at this checkpoint.
