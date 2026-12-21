# Codex brief: from plant tour to proof

Planning only. Baseline: verified live navigation deployment 8717254086, main merge `ac939d919b3184a7f86399839003478b71d34d34`, published source `32f39b738189a79074d3583fa63f529a37a9d2bd`. The direction is not permission to start a Codex task, change product code, open a PR, or deploy. Codex directs design; Dot remains production implementation writer. Leave PR #127 and private work untouched.

## What the audit found

This pass checked nine live routes in scripted Chrome at 390×844 and 1440×900 after navigation went live. Positions are approximate at those viewports, not field performance or first-time user evidence. All nine returned HTTP 200; this pass did not exercise each interactive state.

- [Facilities Digital Operations](https://hfabro.github.io/operations-automation-portfolio/work/facilities-digital-operations/), [Financial, Energy & Capital Decisions](https://hfabro.github.io/operations-automation-portfolio/work/facilities-decision-support/), [Ladder Inspection](https://hfabro.github.io/operations-automation-portfolio/work/ladder-inspection/), [QR Kanban](https://hfabro.github.io/operations-automation-portfolio/work/digital-kanban/), and [Telemetry & Energy](https://hfabro.github.io/operations-automation-portfolio/work/telemetry-energy/) ran about 5,750 to 6,900 CSS px on mobile. The scan found no visible image, video, canvas or accessible SVG figure in their main content. Their demos and exact evidence matter more than the number of screens.
- Ladder already links directly to the independent demo in the first screen, but the explanation of handling a failed inspection starts near 3,970 px. That's a strong candidate for an early visual: scan QR → confirm asset identity → fail inspection → open corrective action → close with evidence. Use the existing assurance asset only if its labels match the supplied evidence and are readable at phone width. Do not imply a successful demo run was an actual inspection.
- The [utility tracing](https://hfabro.github.io/operations-automation-portfolio/work/facility-utility-tracing/) and [repair-or-replace](https://hfabro.github.io/operations-automation-portfolio/work/repair-or-replace/) cases already orient the visitor around a tool and a model boundary, with distinct supply and downtime visuals. Keep them. Borrow that hierarchy rather than adding decorative renders or another 3D pass.
- Follow the prior [entry and strategy audit](https://github.com/hfabro/operations-automation-portfolio/commit/12b7191dded037cb9d600d599bab216822538d3b). The current case visual gap is real, but it follows the two entry points below in priority.

## Paste-ready assignment for one Max session

Read this brief and the linked audit, verify main and the two live routes, then design one coherent visitor package. Produce production-ready visual specifications and browser-rendered mobile and desktop mockups locally only; use the repository's current theme, approved visitor-safe copy and existing assets. Do not write or commit product code, open a PR, deploy, alter project rules, or spend time rediscovering all 63 pages. Return work to Dot for implementation and cross-browser review. Work in this order and checkpoint after each core surface:

1. **Aster Works orientation** (`enterprise/index.html` and its owning projection, if generated): put one unmistakable Living Plant action in the first screen at 390 px, with a labeled three-site visual for Aster Hall, Lakeside and Larkspur. Reuse the existing district art if it identifies the sites clearly. Keep production exercises, the standalone facility explorer, and the executive evidence review visually distinct. Do not change the playback or simulator.
2. **Smart Factory Strategy** (`smart-factory/index.html`): bring one illustrated chain near the top: CA-01 compressor condition → Monitor or Release → separately verified work record. Make the illustration replace repeated explanatory text, not add another section. A supplier PO or paid invoice is not proof that a technician completed work. Preserve every direct evidence link and place the deeper roadmap below this example. Use simple HTML/SVG with readable text on phone; no new libraries or third-party services.
3. **Optional only after both core mockups pass:** design one reusable case-study opening tested on Ladder Inspection: problem → decision → evidence, with existing artwork or a compact diagram. Keep the current demo link, results and technical detail. Return the Ladder design separately so Dot can stop without expanding the core scope.

### Done means

- Show the three designs only if complete: actionable specifications and before/after at 390 and 1440 px, intended behavior at 320 px, proposed touched files, exact link destinations, asset provenance, and a short rationale for anything removed or demoted. If only one core page is polished, hand that off with the remaining gap; don't leave three partial screens.
- State how Dot should verify keyboard focus order, control labels, contrast, no horizontal overflow, reduced-motion behavior, no-JavaScript links, and existing deep links. No new upload/storage or third-party dependencies. No invented claims or measurements.
- No broader home refresh, BI reorganization, private CA-01 render promotion, new Living Plant scenario, or release operations in this session. Keep Ladder and QR Kanban standalone. Hold back enough allowance for one independent review instead of asking Codex to do routine CI or shipping.

GPT-6.3 Astra Max is the intended Plus setting if shown in the installed Codex client. A five-hour window is an allowance reset period, not five guaranteed hours of agent work. Check both balances before starting. Do not assume higher entitlement, task duration, or available account usage from this brief.

**Next step owner: Dot.** Keep the brief ready; launch nothing without David's direction. 
