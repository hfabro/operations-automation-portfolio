# Workplace Planning Studio checkpoint

Draft [PR #50](https://github.com/hfabro/operations-automation-portfolio/pull/50) on `initiative/workplace-planning`. Production and rollback remain `9bdf6ee1df103ec964a27723e73ee3bba606dd18`. No production release is authorized.

| Scope | Exact revision and disposition |
| --- | --- |
| Initial contract | `716edf7afbe1feafed82544c4751d94e5e67894d` |
| Implemented studio checkpoint | `eeb552e121606183ed41459ba598a706f071f970`. Covers the initial P0 slice, including the text decision brief. |
| Successor contract | `271a0f345988b792f61df336d9b38cba32d59ab0`. Adds portable, validated local JSON layout exchange to P0. The successor changes only the contract. JSON exchange remains open. |

The [studio](../../work/workplace-planning/studio.html), [case study](../../work/workplace-planning/index.html), canonical fixture and pure model live together under Work. Work and Demos link to the studio. The default model recommends investigating consolidation and carries the unresolved specialist gates into the decision brief. Existing application routes, native demo navigation and journal ownership remain intact.

[Local validation](VALIDATION.md) covers seven independent model tests, Edge/Firefox/WebKit at four widths and both themes, matching preview/download, discovery and generation regressions. The local Connected BI suite passed 160 layouts and 72 integrated checks. [Implementation-head hosted run](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47268313588) had five successful jobs, including Firefox and the full BI suite. WebKit passed the studio checks before the contract update superseded the run. The [draft PR checks](https://github.com/hfabro/operations-automation-portfolio/pull/50/checks) track later exact revisions. Full hosted acceptance remains open.

## GPT review handoff

Review the [current contract](CONTRACT.md), the implemented studio, and the unchanged model results. Define the JSON document boundary before further implementation. The model currently derives seat points from rectangular spaces and applies approved permissions, costs and specialist gates from the fictional fixture. Resolve how editable objects will map to that authority, how edited geometry will invalidate evidence, and how a separate draft can be previewed, confirmed and re-exported without mutating baseline or established journals. Plan the testable schema, round-trip and failure cases first. Keep the text brief independent of layout exchange.

This checkpoint is for review and planning. Expanded P0 acceptance, P1/P2, merge and deployment remain pending.
