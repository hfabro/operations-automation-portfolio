# Aster Works E1 state

This is the historical E1 checkpoint. For current production, see the [portfolio release index](../redesign/STATE.md) and [E4 production evidence](E4-STATE.md).

| Authority | Revision |
| --- | --- |
| Repository | hfabro/operations-automation-portfolio, ID 1443678560 |
| Verified E1 production | `8e6958e6256f93ac26fe693a3df4191b7fdd4242`, tree `97b60bba265d186ebbdaaf1e793edc34fd8ca95b`. [Release, acceptance, live checks and recovery rehearsal](https://github.com/hfabro/operations-automation-portfolio/pull/51) |
| Verified P0 release and E1 rollback | `632bc168d35f9a1a206eb39caf3f5aad89efa891`, tree `5670054487525c2218a24a18e6159e944a32a8a2`. [P0 release and recovery](https://github.com/hfabro/operations-automation-portfolio/pull/50) |
| Pre-P0 recovery | `9bdf6ee1df103ec964a27723e73ee3bba606dd18`, tree `8a1e051bf0d13c4e9bd842a1c8ff841e7d9a2315` |
| Architecture checkpoint | `cc0be4e579e1af6ff8cf4d0a611a20c6d71550d3` |
| Reconciled architecture | `9d964131c72f5eda846493669da495cb162ec178`, ordinary merge retaining both histories |

## Source and architecture decisions

- [The version 1 catalog](catalog.mjs) assigns all 51 pre-E1 public HTML routes and the enterprise overview to 22 primary source families. Families identify authority, grain, scope, named scenarios where present, measures, dependencies, controls and journal ownership. Some families cover multiple native scenarios with their boundaries stated. Relationships apply only to explicitly listed identities.
- Company/site affiliation is fictional reference metadata. The hall, Larkspur and Lakeside retain `aster:works`, `larkspur / north / north-01` and `Lakeside / PUMP-04 / WO-413`. The catalog leaves other cohorts unmapped. It owns no operating facts, layout geometry, policy or source storage. The model's air load reconciles to 50 Nm³/h from 18 + 8 + 24. The early planning table misstated 83 Nm³/h. The actual hall model remained unchanged.
- Existing Lakeside releases, approvals, inventory acceptance, invoice controls, separate payment and work verification belong to the native journals. Current, guided and dated reporting have different scopes. The E1 route navigates to these controls with the existing query/fragment contract. Location and role labels supply context to the visitor and grant no permissions. Historical BPI Challenge research remains a separately attributed external dataset.
- Keep the [workplace layout/1 contract](../workplace-planning/JSON-EXCHANGE.md) intact. The site overlay lives outside locked context and fingerprints. [The spatial roadmap](SPATIAL-P1.md) and E2–E4 remain outside this draft.

## Review checkpoint

Enter from Home, Work or Demos, or open [the overview](../../enterprise/index.html). The generated landing page and versioned catalog come from `node tools/aster-enterprise/build.mjs`. Native links preserve direct site and role entry without loading the applications on the overview. The site directory is a navigation model. Physical plans and service diagrams remain in their source applications.

[Validation evidence](VALIDATION.md) records the pre-release browser, measurement and scope checks. The [E1 production receipt](https://github.com/hfabro/operations-automation-portfolio/pull/51) records acceptance and publication. The separate [S1 compatibility contract](../workplace-planning/S1-EXCHANGE.md) governs spatial work on top of this baseline.
