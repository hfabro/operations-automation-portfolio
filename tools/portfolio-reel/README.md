# Home portfolio walkthrough

A 39-second, silent product walkthrough grounded in working UI. Use an overview shot to orient the viewer, show one action at a time, then hold on its outcome. The visible pointer follows the actual click coordinates; highlights and the tighter views are editorial overlays, not invented product output. The captions carry the story without sound. The Home text is a standalone explanation for people who skip the video.

| Time | Demonstration | Visible payoff |
|---|---|---|
| 0–3 s | Open inside Aster Hall | See at a glance that this is a playable factory simulation. |
| 3–10 s | Move Batch 4 in the 09:30 guided scenario | Cut closer to the shift journal: the manager approval and planning assignment are recorded. Approval does not mean work has finished. |
| 10–17 s | Select Cash paid in the BI guided example | Cut closer to the $1,250 cost-center allocation, distinct from committed or unpaid amounts. |
| 17–24 s | Scan the fictional Kanban stock-point tag | See the stock and reorder limit that govern eligibility, not a claim that material was delivered. |
| 24–31 s | Scan the expected ladder asset tag | The asset match opens evidence entry, not equipment authorization. |
| 31–39 s | Pull back to Lakeside, Larkspur and the district | Show the three-site context and point visitors to the full shift. |

Editing references: [TechSmith product demo workflow](https://www.techsmith.com/blog/make-demo-video/) informed the storyboard; [Screen Studio focus guidance](https://screen.studio/guide/auto-zoom) informed cut-ins around important clicks; [Wistia homepage video guidance](https://wistia.com/blog/dos-and-donts-of-homepage-videos) informed the short silent format and independent on-page explanation. No third-party footage, graphics, templates or narration were copied.

Repeat locally: run `node tools/portfolio-reel/capture.cjs ABSOLUTE_OUTPUT_DIR/frames` with Playwright/Chrome, then `python tools/portfolio-reel/render.py ABSOLUTE_OUTPUT_DIR ABSOLUTE_FFMPEG_EXE` (Windows Segoe UI fonts, drawtext, libx264). Run `node tools/portfolio-reel/verify.cjs`. H.264, 800 × 450, muted, fast start. Enterprise retains its separate 16-second gameplay preview. The original portfolio footage and captured examples are the only visual sources. No live plant connection or employer data.

Use the non-deploying portfolio-reel staging mode for packaging. The current 400-file editorial rollback is unchanged.
