# Workplace Planning Studio checkpoint

This record preserves the P0 and S1 handoffs. The [portfolio release index](../redesign/PORTFOLIO-ACCEPTANCE.md#accepted-release-chain) identifies the deployed S1 through S4a revisions and evidence.

Repository 1443678560 · [Production release and owner acceptance in PR #50](https://github.com/hfabro/operations-automation-portfolio/pull/50)

| Scope | Revision and disposition |
| --- | --- |
| Historical E1 production and S1 base | `8e6958e6256f93ac26fe693a3df4191b7fdd4242`, same P0 runtime bytes. [E1 release and recovery](https://github.com/hfabro/operations-automation-portfolio/pull/51) |
| Verified P0 deployment | `632bc168d35f9a1a206eb39caf3f5aad89efa891`, tree `5670054487525c2218a24a18e6159e944a32a8a2` |
| Pre-P0 rollback | `9bdf6ee1df103ec964a27723e73ee3bba606dd18`, tree `8a1e051bf0d13c4e9bd842a1c8ff841e7d9a2315`. Rehearsed against the deployed merge. |
| Original studio | `eeb552e121606183ed41459ba598a706f071f970` |
| Editor architecture handoff | `c0b1ce06f925a3334256ef4373bc1c57e6a07001` |
| Validated P0-E checkpoint | `8b3fa92d2be82e8fd1729221598dfc9c9253aaa8`, tree `67e3d1b29e2037d33d1a1e38b56492ce49fe4dcc`. [Six hosted jobs passed](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47326991125). |
| Integrated P0 application and harness | `89a19f3bc2d5d41e078b9ba4443e8b8170a9f200`, tree `085bfa0d94ddc7c9370e8439bb2f4c1831095d37` |

The [studio](../../work/workplace-planning/studio.html#layout-exchange) exports and imports a versioned local JSON layout. It validates the exact built-in context, stages the differences, lets the user keep or explicitly adopt demand assumptions, and confirms into a separate session draft. Imported records use the existing 2D and 3D views and editor commands. A downloaded file can restore a workspace after reload. The machine-readable schema and sample are published alongside the studio. [Exchange contract](JSON-EXCHANGE.md)

The independent six-desk example changes Reconfigure from 136 to 142 desks, including 90 shared. At default demand the shared planning shortfall drops from five to zero on the same 1,200 m² floor. The edited layout remains unpriced with unresolved load and specialist evidence. The original fixture, sampled 275/360 desk-hours, fixed-option ranking, spatial model, and renderer bundle are byte-identical to P0-E. The completed reference review carries forward.

[Integrated validation](VALIDATION.md#p0-x-portable-layout-exchange-validation) records real file receipts and uploads, source identity, regression, recovery, local WebGL and lab evidence. [Post-merge validation](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47376692340), [Pages deployment](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47376691290) and [PR #50](https://github.com/hfabro/operations-automation-portfolio/pull/50) record verified production evidence.

The owner accepted the exact assurance successor before the protected merge. Physical devices, native assistive technology, field performance and specialist facilities acceptance remain open. The [S1 compatibility contract](S1-EXCHANGE.md) defines the separate S1 branch scope. S2 and later increments remain outside this checkpoint.

## S1 review checkpoint

Branch `initiative/workplace-spatial-s1` starts at the verified E1 production merge. The Studio exposes the immutable furniture catalog, separate workstation capacity and group transactions in the Furniture editor. Build the projections with `node tools/workplace-planning/build-exchange.mjs` and `node tools/immersive/build-scene.mjs --workplace`. Use the [S1 validation section](VALIDATION.md#s1-furniture-and-atomic-group-editing) and the draft PR for exact integration-tree evidence. E1 remains the recovery target for any future S1 release.
