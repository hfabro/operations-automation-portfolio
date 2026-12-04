# Workplace Planning Studio checkpoint

Repository 1443678560 · `initiative/workplace-planning` · [Draft PR #50](https://github.com/hfabro/operations-automation-portfolio/pull/50)

| Scope | Revision and disposition |
| --- | --- |
| Protected main, deployed baseline and rollback | `9bdf6ee1df103ec964a27723e73ee3bba606dd18` |
| Original studio | `eeb552e121606183ed41459ba598a706f071f970` |
| Editor architecture handoff | `c0b1ce06f925a3334256ef4373bc1c57e6a07001` |
| Validated P0-E checkpoint | `8b3fa92d2be82e8fd1729221598dfc9c9253aaa8`, tree `67e3d1b29e2037d33d1a1e38b56492ce49fe4dcc`. [Six hosted jobs passed](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47326991125). |
| Integrated P0 application and harness | `89a19f3bc2d5d41e078b9ba4443e8b8170a9f200`, tree `085bfa0d94ddc7c9370e8439bb2f4c1831095d37` |

The [studio](../../work/workplace-planning/studio.html#layout-exchange) exports and imports a versioned local JSON layout. It validates the exact built-in context, stages the differences, lets the user keep or explicitly adopt demand assumptions, and confirms into a separate session draft. Imported records use the existing 2D and 3D views and editor commands. A downloaded file can restore a workspace after reload. The machine-readable schema and sample are published alongside the studio. [Exchange contract](JSON-EXCHANGE.md)

The independent six-desk example changes Reconfigure from 136 to 142 desks, including 90 shared. At default demand the shared planning shortfall drops from five to zero on the same 1,200 m² floor. The edited layout remains unpriced with unresolved load and specialist evidence. The original fixture, sampled 275/360 desk-hours, fixed-option ranking, spatial model, and renderer bundle are byte-identical to P0-E. The completed reference review carries forward.

[Integrated validation](VALIDATION.md#p0-x-portable-layout-exchange-validation) records real file receipts and uploads, source identity, regression, recovery, local WebGL and lab evidence. The [draft PR](https://github.com/hfabro/operations-automation-portfolio/pull/50) and [its checks](https://github.com/hfabro/operations-automation-portfolio/pull/50/checks) record the exact hosted integration run and tested tree. Physical devices, native assistive technology, field performance and specialist facilities acceptance remain separate.

Final [release-readiness assurance](VALIDATION.md#final-integrated-release-readiness-assurance) records the rendered journey, narrowly scoped corrections, source audit and verified recovery. The [draft PR](https://github.com/hfabro/operations-automation-portfolio/pull/50) records the exact successor head, matching integration tree and hosted validation. Owner acceptance and separate production authorization remain pending. P1/P2 follow a later handoff.
