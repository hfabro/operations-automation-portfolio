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

## First-screen wireframes for design review

These are layout sketches, not the final art direction. Use the real portfolio names, not illustrative claims. Do not add a replacement image where a section is cut.

**Home**

```text
PHONE                                  DESKTOP
[David H. Fabro]             [Menu]    [David H. Fabro]     Work · Demos · About · Résumé
Better decisions for safer,            Better decisions for safer,  ┌───────────────────┐
more reliable operations.              more reliable operations.    │ Existing gameplay │
[Play Aster Works Living Plant]         [Play Aster Works Living Plant]│ preview + pause   │
┌───────────────────────────────┐     Selected Work · Résumé        └───────────────────┘
│ Existing gameplay + pause    │     ───────────────────────────────────────────────────
└───────────────────────────────┘     Selected work: three case teasers, one library link
16-second gameplay preview
Selected Work · Résumé
```

- Phone order: purpose → Play → existing preview → secondary links. Keep Play visible on arrival and adjacent to the media; let the preview use the available width. Do not make playing the video a condition of launching the simulator.
- Desktop order: one text column and one preview column, before selected work. Keep Play equally clear with the video blocked, paused or replaced by the reduced-motion poster. Navigation labels above are schematic; the first pass does not remove global routes. Below the hero, keep one short work sample, one BI bridge, and the existing routes to qualifications and contact.
- Home does not need a new hero render, a second Play prompt in the gallery, or a second decision dashboard.

**Selected Work**

```text
PHONE                                  DESKTOP
Selected Work                          Selected Work
[Brief guide to case vs demo]           [Brief guide to case vs demo]
[Featured project, one per row]         [Facilities ops] [Energy & capital] [Ladder safety]
  What I built / what to inspect         Case study       Case study          Case study · Demo
  [Read case] [Try demo, if relevant]    ─────────────────────────────────────────────────
[Browse all work]                      [Browse all work: existing filters, evidence map]
```

- Make the case title the primary link; use a separate **Try the demo** only when the destination is genuinely a different interactive experience. Do not nest one clickable area inside another. Show where data is fictional or outcomes are modeled.
- Use a real screenshot or a compact explanatory visual only if it helps explain that case. Borrow the hierarchy from utility tracing and repair-or-replace, not their imagery. Featured cases should be visible before filtering; existing project URLs, the full library and the evidence map remain. Keep QR Kanban reachable in the library without forcing it into Living Plant.

**Review checkpoint:** At 390 px, locate Play, identify the clip as a preview and find the qualifications/work paths without a tutorial. On Selected Work, identify what a case proves and tell where the separate demo starts. Compare the first screen at 320, 390 and 1440 px, verify keyboard order and links without scripts, and test reduced motion, camera-gallery legacy anchors, and browser Back. This is a scripted design check, not first-time visitor comprehension testing. The first pair of mockups is the deliverable; defer optional work until both are coherent.

## Implementation preflight: references verified on the deployed source

- **Do not delete both WebPs when cutting the Home exhibit.** `leadership/index.html` still loads `industrial-gallery.webp` as its opening editorial image. Keep that image and its published entry until Leadership has a separately reviewed replacement or removal. `industrial-gallery-alt.webp` has no other visitor HTML reference in the scanned source; keep the source in Git and consider dropping only its published entry after checking all release and rollback paths. This narrows “retire the exhibit” to the two-angle Home experience, not wholesale deletion of the art.
- **Keep old Home fragments working without JavaScript.** Use a plain facility link under the preserved `#industrial-illustration` fragment and a compact link group at `#explore-perspectives` once the switcher is gone. Keep Work/library, facility, and executive evidence paths reachable; check exact destinations. Preserve `#selected-demos` keyboard filter, direct entry, return and Back behavior, and `#connected-bi` BI route plus its JavaScript-off poster.
- **Replace obsolete widget assertions with visitor-path coverage.** `tools/immersive-experience/home-browser.cjs` checks both camera radios and the gallery paths, `home-focus-contract.cjs` checks the perspective controls, and `tools/positioning/verify.cjs` already asserts the legacy fragment is visible without scripts. Update the old controls assertions only when there is an approved replacement; keep the direct-link and JavaScript-off checks. Also run `tools/test-browser.mjs`, `tools/test-engine-compatibility.mjs`, and the BI discovery checks in `tools/test-bi-public.mjs`. These are identified dependencies, not newly executed browser tests.

**Next step owner: Dot.** This is the handoff, not authorization to start Codex or implement. Once the owner explicitly starts the larger visual pass, have Codex design the two surfaces against this baseline, then return the specs for Dot to implement.