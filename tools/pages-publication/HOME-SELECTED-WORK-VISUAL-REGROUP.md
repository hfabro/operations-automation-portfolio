# Portfolio visual regroup: Home and Selected Work

Planning only. Revised after PR #156 deployed and the independent live audit verified 398 files, 45 aliases, and 20 exclusions. Baseline: [deployment 50740439724](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50740439724), GitHub Pages deployment `8718887687`, main merge `6601d273044b9360a56bb9e0426000f14a8c575e`, published visitor source `ef458920e9c729b7b5771dc72d85c435ef921462`. This supersedes the *priority order* of the [earlier design brief](https://github.com/hfabro/operations-automation-portfolio/commit/82379c2a2c68e2d436f269ccc3af548190ea9a93), not its evidence boundaries.

## Design assignment, once David authorizes it

Design two annotated mockups, **Home** and **Selected Work**, at 390 and 1440 px. Show how the same designs adapt to 320 px. Use the existing portfolio palette, typography and public assets. Spend the design time on hierarchy, whitespace, fewer competing actions, and clearer captions. Identify exactly what stays, moves or becomes a simple link. Return design specs and local before/after previews to Dot. No product-code changes, PR, deployment, or simulator expansion in the design session. Stop after the two core pages if the allotted usage is tight. Dot implements and runs cross-browser validation later.

1. **Home:** Keep the main operations message, existing playing 16-second preview and **Play Aster Works Living Plant** together near the top. Play opens the full 06:00 shift in the same tab; do not turn the main action into the guided start. Keep Selected Work and Résumé easy to spot without giving them equal visual weight. Keep one short row of selected work rather than several overlapping demo menus. The payment snapshot and pump walkthrough belong under BI; propose compact links on Home and preserve the working targets. Keep contact and the short credibility summary.
2. **Selected Work:** Give the front row to Facilities Digital Operations, Financial, Energy & Capital Decisions, and Ladder Inspection. Make each card say what the visitor can inspect, and distinguish implemented case evidence from fictional exercises. QR Kanban remains a standalone demo with its case and working direct links, not another mechanic inside the plant. Keep the deeper catalog and evidence map; reduce their visual weight rather than deleting them. Make the filter useful for browsing the library, not a prerequisite to seeing featured work.
3. **Optional next design, separate deliverable:** Replace repeated Smart Factory Strategy copy with a single CA-01 diagram: read the compressor condition → choose Monitor or Release → on Release, record the work and verify it independently. Monitor does not release work; payment does not verify maintenance. Keep the official case link and the private compressor render out of scope.

## Subtract before redesigning

Review the first-visit routes for distinct jobs: **Home** introduces David and offers one flagship experience; **Selected Work** proves the work; **Demos** offers focused hands-on tasks; **Aster Works** is the fictional company and playable shift; **BI** shows transaction and evidence traceability. Do not carry a section forward just because it already exists.

| Finding from the deployed source | Disposition for design review |
| --- | --- |
| Two-angle Home exhibition: two views of the same fictional model, explicitly not the working Aster Works geometry | **Cut from the public-facing design.** No relocation or replacement render. The interactive facility explorer already has utility dependencies and an asset inspector. Keep artwork/source in Git; check references before later removing published asset entries. |
| Home repeats the same destinations in decision cards, quick links, Systems at work, and the Assets/Workflows/Evidence switcher | **Consolidate.** Keep the Living Plant preview and Play, a short Selected Work entry, résumé/contact, and one route to deeper demos. Retire the duplicate switcher if its unique destinations are retained. Don't remove keyboard or no-JS paths without an equivalent. |
| Home's payment snapshot and pump walkthrough overlap the dedicated BI hub | **Demote to a BI link**, not a second dashboard on Home. Preserve the existing anchor and no-JS poster contract until its successor is tested. The actual examples and temporary-session behavior stay in BI. |
| Demos leads with Living Plant again even though Home and Aster Works already lead people into the full shift | **Make Demos about short tasks.** Keep the full-shift link as a secondary option. Group focused exercises by what visitors can decide, and label them as separate sessions that do not update the running plant. |
| The interactive Component Explorer and facility explorer answer different questions | **Keep distinct.** A component visual is worth retaining if it makes an evidence question clearer; the facility explorer answers which systems and loads depend on which utilities. Don't combine them with the retired editorial exhibition. |
| Ladder and QR Kanban demonstrate specific workflows not replaced by a full-shift game | **Keep standalone.** Feature them through Work or Demos. Bring a decision into Living Plant only if it can change the shift and leave a credible operating record. |

This is a targeted content/route review, not proof that every portfolio page has been dispositioned or that any cut is already shipped. Before implementation, inventory inbound fragments and case links and retain exact direct URLs where possible. Demos changes are a later follow-up, not a third core mockup.

## Keep visitor paths intact

| Current entry or fragment | Design treatment and fallback |
| --- | --- |
| Home `#selected-demos` | Retain the fragment and a useful route into the work/demo library. Preserve keyboard filtering and Back restoration, or specify an equivalent tested replacement before moving the gallery. |
| Home `#connected-bi` | Keep a brief BI entry, the JavaScript-off pump poster and a working direct BI link. Move the longer walkthrough rather than duplicating it. |
| Home `#evidence` | Preserve the anchor and direct evidence access if replacing the payment snapshot with a shorter BI bridge. Verify the destination actually exposes the intended evidence. |
| Home `#industrial-illustration` | Retire the two-angle industrial exhibition from the visitor experience. Do not transplant it to the facility case. Point old links at a useful entry to the interactive facility explorer and keep source assets in Git. |
| Home `#component-explorer` | Separate interactive nine-view exhibit. Keep in place for the first pass. Moving it later requires fixing the document-relative frame URLs and verifying its controls and no-JavaScript fallback. |
| Aster Works overview and mounted evidence view | Preserve the released first-screen Play and the current preview behavior, including the mounted poster and exit warning. No rework in this pass. |

Confirm mobile order with an unambiguous Play action beside the preview, readable labels at 320 px, no horizontal overflow in normal content, keyboard focus order, visible focus, text contrast, reduced-motion handling and working links with JavaScript disabled. Verify existing direct links, anchor landing and Back behavior. Keep preview pause and poster fallback. Use no invented outcomes, no private images, no new libraries, and no outside testers. Keep PR #127, CA-01 private work and Living Plant mechanics untouched.

**Next step owner: Dot.** This is the handoff, not authorization to start Codex or implement. Once the owner explicitly starts the larger visual pass, have Codex design the two surfaces against this baseline, then return the specs for Dot to implement.