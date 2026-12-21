# Home portfolio walkthrough

A 39-second, silent product trailer grounded in working UI. Use an overview shot to orient the viewer, show one action at a time, then hold on its outcome. The visible pointer follows the actual click coordinates; highlights and the tighter views are editorial overlays, not invented product output. The captions carry the story without sound. The Home text is a standalone explanation for people who skip the video.

| Time | Demonstration | Visible payoff |
|---|---|---|
| 0–10 s | Open inside Aster Hall | See at a glance that this is a playable factory simulation. |
| 10–16 s | Move Batch 4 in the 09:30 guided scenario | Cut closer to the shift journal: the manager approval and planning assignment are recorded. Approval does not mean work has finished. |
| 16–22 s | Select Cash paid in the BI guided example | Cut closer to the $1,250 cost-center allocation, distinct from committed or unpaid amounts. |
| 22–28 s | Scan the fictional Kanban stock-point tag | See the stock and reorder limit that govern eligibility, not a claim that material was delivered. |
| 28–34 s | Scan the expected ladder asset tag | The asset match opens evidence entry, not equipment authorization. |
| 34–39 s | Pull back to Lakeside, Larkspur and the district | Show the three-site context and point visitors to the full shift. |

Editing references: [TechSmith product demo workflow](https://www.techsmith.com/blog/make-demo-video/) informed the storyboard; [Screen Studio focus guidance](https://screen.studio/guide/auto-zoom) informed cut-ins around important clicks; [Wistia homepage video guidance](https://wistia.com/blog/dos-and-donts-of-homepage-videos) informed the short silent format and independent on-page explanation. No third-party footage, graphics, templates or narration were copied.

Repeat locally: run `node tools/portfolio-reel/capture.cjs ABSOLUTE_OUTPUT_DIR/frames` with Playwright/Chrome, then `python tools/portfolio-reel/render.py ABSOLUTE_OUTPUT_DIR ABSOLUTE_FFMPEG_EXE` (Windows Segoe UI fonts, drawtext, libx264). Run `node tools/portfolio-reel/verify.cjs`. H.264, 800 × 450 at 60 fps, muted, fast start. Enterprise retains its separate 16-second gameplay preview. The original portfolio footage and captured examples are the only visual sources. No live plant connection or employer data.

Use the non-deploying portfolio-reel staging mode for packaging. The current 400-file editorial rollback is unchanged.

Editorial pass: open on the actual Aster Hall interruption with an amber headline; use short action-to-result chapter beats, a cyan evidence accent, and a rapid three-shot closing montage. Narration is on-screen text only. There is no audio track.

The opening stays on the Aster Hall interruption for 10 seconds. Motion-compensated interpolation fills the recorded camera moves at 60 fps. Cursor motion is recaptured at 38 eased positions from the verified click coordinates rather than stretched from the eight-frame path. Results and chapter lengths are unchanged. The final export decoded at 39.40 seconds, 60 fps; the sampled second of opening camera motion contained 60 distinct decoded frames.
