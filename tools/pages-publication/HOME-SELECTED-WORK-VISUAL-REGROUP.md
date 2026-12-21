# Portfolio visual regroup: Home and Selected Work

Planning only. Revised after PR #156 deployed and the independent live audit verified 398 files, 45 aliases, and 20 exclusions. Baseline: [deployment 50740439724](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50740439724), GitHub Pages deployment `8718887687`, main merge `6601d273044b9360a56bb9e0426000f14a8c575e`, published visitor source `ef458920e9c729b7b5771dc72d85c435ef921462`. This supersedes the *priority order* of the [earlier design brief](https://github.com/hfabro/operations-automation-portfolio/commit/82379c2a2c68e2d436f269ccc3af548190ea9a93), not its evidence boundaries.

## Design assignment, once David authorizes it

Design two annotated mockups, **Home** and **Selected Work**, at 390 and 1440 px. Show how the same designs adapt to 320 px. Use the existing portfolio palette, typography and public assets. Spend the design time on hierarchy, whitespace, fewer competing actions, and clearer captions. Identify exactly what stays, moves or becomes a simple link. Return design specs and local before/after previews to Dot. No product-code changes, PR, deployment, or simulator expansion in the design session. Stop after the two core pages if the allotted usage is tight. Dot implements and runs cross-browser validation later.

1. **Home:** Keep the main operations message, existing playing 16-second preview and **Play Aster Works Living Plant** together near the top. Play opens the full 06:00 shift in the same tab; do not turn the main action into the guided start. Keep Selected Work and Résumé easy to spot without giving them equal visual weight. Keep one short row of selected work rather than several overlapping demo menus. The payment snapshot and pump walkthrough belong under BI; propose compact links on Home and preserve the working targets. Keep contact and the short credibility summary.
2. **Selected Work:** Give the front row to Facilities Digital Operations, Financial, Energy & Capital Decisions, and Ladder Inspection. Make each card say what the visitor can inspect, and distinguish implemented case evidence from fictional exercises. QR Kanban remains a standalone demo with its case and working direct links, not another mechanic inside the plant. Keep the deeper catalog and evidence map; reduce their visual weight rather than deleting them. Make the filter useful for browsing the library, not a prerequisite to seeing featured work.
3. **Optional next design, separate deliverable:** Replace repeated Smart Factory Strategy copy with a single CA-01 diagram: read the compressor condition → choose Monitor or Release → on Release, record the work and verify it independently. Monitor does not release work; payment does not verify maintenance. Keep the official case link and the private compressor render out of scope.

## Keep visitor paths intact

| Current entry or fragment | Design treatment and fallback |
| --- | --- |
| Home `#selected-demos` | Retain the fragment and a useful route into the work/demo library. Preserve keyboard filtering and Back restoration, or specify an equivalent tested replacement before moving the gallery. |
| Home `#connected-bi` | Keep a brief BI entry, the JavaScript-off pump poster and a working direct BI link. Move the longer walkthrough rather than duplicating it. |
| Home `#evidence` | Preserve the anchor and direct evidence access if replacing the payment snapshot with a shorter BI bridge. Verify the destination actually exposes the intended evidence. |
| Home `#industrial-illustration` | Candidate to move: the two-angle industrial exhibition. Keep a compact Home anchor/link to the verified destination on the facility case. Label it as an original fictional editorial illustration, not an Aster Works view. |
| Home `#component-explorer` | Separate interactive nine-view exhibit. Keep in place for the first pass. Moving it later requires fixing the document-relative frame URLs and verifying its controls and no-JavaScript fallback. |
| Aster Works overview and mounted evidence view | Preserve the released first-screen Play and the current preview behavior, including the mounted poster and exit warning. No rework in this pass. |

Confirm mobile order with an unambiguous Play action beside the preview, readable labels at 320 px, no horizontal overflow in normal content, keyboard focus order, visible focus, text contrast, reduced-motion handling and working links with JavaScript disabled. Verify existing direct links, anchor landing and Back behavior. Keep preview pause and poster fallback. Use no invented outcomes, no private images, no new libraries, and no outside testers. Keep PR #127, CA-01 private work and Living Plant mechanics untouched.

**Next step owner: Dot.** This is the handoff, not authorization to start Codex or implement. Once the owner explicitly starts the larger visual pass, have Codex design the two surfaces against this baseline, then return the specs for Dot to implement.