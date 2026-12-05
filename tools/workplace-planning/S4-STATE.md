# S4 renovation planning release

The verified S3 release and immediate S4a rollback is `3d1b7be48469c136a79842798098a441d60abf17`, tree `c3978eeaf6dababcb7a7ef495d4734fd5a2966fc`. See [S3 release evidence](https://github.com/hfabro/operations-automation-portfolio/pull/55), the [S4 contract](S4-RENOVATION.md) and [S4 integration preflight](https://github.com/hfabro/operations-automation-portfolio/blob/a88e6f9d37f1c93029506cf0801ce76bd0c7da72/tools/workplace-planning/S4-INTEGRATION-PREFLIGHT.md).

## S4a implementation

Open Workplace Planning Studio, choose **Renovation plan**, then **Review guided renovation**. Review the three phases and select a task for its owner, prerequisites and evidence. Change commissioning delay or swing capacity and eligibility to compare cases. Download the JSON evidence, or open the sealed proposal as a separate editable v3 layout draft through the existing editor. Active demand changes invalidate the review until a new proposal is sealed. The report is a read-only, deterministic overlay for the guided scope and stays in memory. Use existing layout export and restore for geometry recovery.

The native Studio and renovation planning use one shared pooled-demand and dedicated-allocation calculation. The report derives occupancy evidence from the existing geometry evaluator and separates permanent and temporary capacity, phase timing, and project allowances. The cost basis is independent from fixed-option lifecycle costs.

## Acceptance cases

- The guided v3 proposal contains 142 workstations, 16 physical meeting chairs in two modeled rooms, and 180.44 m² of modeled meeting band after the editable partition. The original historical observation remains 275/360 occupied desk-hours.
- With 48 eligible swing desks, the D2–D7 closure has zero shared shortfall and $51,110 modeled budget exposure. A one-day commissioning delay extends closure to D8 and exposure to $52,910.
- With 46 or 42 eligible swing desks, shared deficits are one and five respectively. A 48-desk swing pool accessible only to Business Services leaves Administration and Engineering 14 short. Zero swing desks leaves 47 short. Unknown capacity or eligibility remains unresolved.
- Both planned handback dates require independent readiness evidence and acceptance. The plan leaves actual handback unset and retains swing accommodation pending an accepted decision.

## Validation and recovery

Local evidence includes 52 native tests, 21 independent reference checks, 16 cross-oracle cases, three exact legacy scenario comparisons and twelve exact legacy brief comparisons. The native site and canonical Workplace, Aster and BI generator checks passed. Browser tests cover the phase and failure cases, current-demand resealing, actual report and v3 layout files with matching fingerprints, journal isolation, responsive reflow, keyboard and emulated touch, reduced motion and automated accessibility. Production is `a504f0015f6e50c1c2bef92909617b12b1eaf971`, tree `78d2d40496c1f6d363aed80b34c326bf732f2a03`. All six [post-merge checks](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47520579988) passed on the exact merge. [Pages](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47520579461) deployed it, and the twelve affected published files matched committed bytes. Live renovation, scoped downloads, v3 editing and recovery, and the S3 walkthrough passed. Rehearsing a first-parent revert reproduced the exact S3 rollback tree `c3978eeaf6dababcb7a7ef495d4734fd5a2966fc`. The [S4a release record](https://github.com/hfabro/operations-automation-portfolio/pull/56) carries the exact integration checkout, hosted results, lab metrics and rollback rehearsal.

Physical-device, native assistive-technology, field-performance and specialist facilities acceptance remain open. The permanent and temporary seat counts and costs are fictional planning evidence. S4b handback simulation is deferred. The architecture and preparation remain available on their planning refs.
