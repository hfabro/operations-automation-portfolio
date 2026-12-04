# Workplace Planning Studio checkpoint

Repository 1443678560 · `initiative/workplace-planning` · [Draft PR #50](https://github.com/hfabro/operations-automation-portfolio/pull/50)

| Scope | Revision and disposition |
| --- | --- |
| Protected main, deployed baseline and rollback | `9bdf6ee1df103ec964a27723e73ee3bba606dd18` |
| Original studio | `eeb552e121606183ed41459ba598a706f071f970` |
| Editor architecture handoff | `c0b1ce06f925a3334256ef4373bc1c57e6a07001` |
| Tested P0-E application and harness | `5b1ec2df224128a7a15cd532813785c73bd1def7`, tree `bc86e7f023ba990027fc2aaa3e77945531393eca` |

The [studio](../../work/workplace-planning/studio.html) supports a dimensioned Plan, opt-in WebGL 3D, shared selection, bounded session alternatives, snapped drag and millimetre placement, rotation, duplication, removal, clearance previews, undo/redo and a parent diff. On desktop the views can be inspected together. Narrow layouts switch views. The keyboard and touch path uses a named workstation selector and the same numeric commands. Plan editing remains available after 3D failure. Built-ins and drafts share the same planning engine.

The six-desk example recalculates Reconfigure from 136 to 142 desks, including 90 shared. At default demand the shared planning shortfall changes from five to zero on the same 1,200 m² floor. Electrical load, draft costs and affected specialist reviews remain unresolved. The sampled 275/360 desk-hours and fixed-option recommendation retain their source boundaries.

The mandatory authorized reference review is complete. Decisions adopted for the synthetic editor include a canonical object registry, commit-on-release gesture history, immutable alternatives, separate peak and sampled denominators, pool eligibility, spatial fit before aggregate area, and uncertainty for unverified local loads and costs. The public implementation uses original synthetic assets. Detailed reference material is held outside this repository.

[Validation](VALIDATION.md#p0-e-editor-validation) records model reconciliation, rendered interaction, responsive screening, recovery and the measured lab profile. [PR checks](https://github.com/hfabro/operations-automation-portfolio/pull/50/checks) and the PR description record hosted integration evidence for the review head. Physical devices, native assistive technologies, field performance and specialist facilities acceptance remain separate.

Stop at independent review of the P0-E draft. [External JSON exchange](JSON-EXCHANGE.md), P1/P2 and production release require a later handoff.
