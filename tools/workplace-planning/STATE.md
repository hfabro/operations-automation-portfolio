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

## JSON exchange architecture review — implementation ready

The [JSON exchange implementation addendum](JSON-EXCHANGE.md), committed at `e74752719a5116e29842dbc1e4b837577d7d6db6`, resolves the open document boundary in the review handoff above. It specifies explicit editable workstation objects, immutable canonical context, local strict import, separate draft history, cost/evidence invalidation, export and assistant instructions, bounded geometry, accessibility/security controls and regression oracles. It supplements the successor contract; no broader scope expansion.

Source inspection covered fixture/model/studio, existing model tests, repository governance and exact PR state. Independently derived conceptual geometry arithmetic confirms the four built-in configurations (120/136/144/160 desks) and the six-desk synthetic reconfigure variant (142 desks: 52 dedicated + 90 shared) fit the specified envelope and strip checks. This is not an application test. The existing occupancy, cost and recommendation baselines must remain unchanged. Edited draft costs and affected approvals stay unresolved until separately supported.

At review, protected main remained `9bdf6ee1df103ec964a27723e73ee3bba606dd18`; the recorded [Pages run](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47257538677) succeeded on that SHA, and [baseline CI](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47257536318) recorded six successful jobs. Candidate run 47269870205 was still underway when reviewed. Recheck all refs, deployed revision and exact-head CI on arrival; no runtime or release acceptance is implied by these documentation commits.

Next: implement the addendum incrementally on the existing branch and draft PR #50; preserve the initial studio checkpoint and tests. First establish canonical schema and independently checked round trip, then actual object evaluation, then local preview/confirm/recovery UX, then documentation and full acceptance checks. Stop at validated draft candidate, without merge or deployment. No private reference files or source code are required.

## Owner-directed sequencing: 3D editor first

[EDITOR-3D.md](EDITOR-3D.md), committed at `2908a292c1031f7b66dbf66f007c6a1796619db9`, is the current implementation priority and supersedes earlier sequencing. Implement P0-E (shared explicit object model and genuine interactive 3D/2D editor) before P0-X (external JSON import/export). Both remain P0 release requirements. Keep JSON-EXCHANGE.md as the common domain and future exchange contract; defer the external parser, file exchange and assistant prompt until the editor checkpoint is accepted. Preserve fixed-option analytics, baseline, existing studio and prior independent six-desk reference. Reuse Aster Works' pinned rendering/build approach without changing its accepted generated artifacts. No private artifacts needed. Stop at validated P0-E draft checkpoint on PR #50, no merge/deploy; report actual runtime and physical-device/AT limitations. This is a documentation-only priority update, not editor implementation or testing.
