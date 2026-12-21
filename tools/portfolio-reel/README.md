# Home portfolio walkthrough and demo grounding

The Home preview is a muted, 44-second walkthrough. The Play Aster Works Living Plant link opens the full 06:00 shift, not the supporting tools. The reel uses the approved three-site gameplay recording and actual before/after browser states. The pointer and click ring are editorial overlays on real interactions, not invented game output. The caption and adjacent explanation are available without playback.

| Time | Real demo action | Result shown |
|---|---|---|
| 0–16 s | Tour Aster Hall, Lakeside and Larkspur | Three fictional sites model production and delivery constraints. |
| 16–23 s | Choose Move Batch 4 in the separate 09:30 guided scenario | The shift journal records the manager approval and planning assignment. Approval does not mean work has finished. |
| 23–30 s | Select Cash paid in the BI guided example | The fictional $1,250 payment is allocated to its cost center. It is not the purchase commitment or unpaid balance. |
| 30–37 s | Scan the fictional Kanban stock-point tag | Stock and reorder limits determine eligibility. A stock request is not a physical delivery. |
| 37–44 s | Scan the expected ladder asset tag | A matching tag opens observations for review; it is not equipment authorization. |

The reel uses only first-party portfolio footage and screenshots with original fictional records, no employer data or production-system access. The portfolio labels professional work and attributed public historical research separately.

To rebuild from repository root: run `node tools/portfolio-reel/capture.cjs ABSOLUTE_OUTPUT_DIR/frames` with the existing Playwright/Chrome setup, then `python tools/portfolio-reel/render.py ABSOLUTE_OUTPUT_DIR ABSOLUTE_FFMPEG_EXE` (Windows Segoe UI, FFmpeg with drawtext and libx264). Run `node tools/portfolio-reel/verify.cjs` with PLAYWRIGHT_MODULE set. Output is H.264, 800 × 450, muted, with fast-start metadata. The Enterprise overview retains its established 16-second gameplay preview.

Use the non-deploying portfolio-reel staging mode for the candidate. The live editorial rollback retains its pinned 400-file manifest. Nothing is deployed by capture, render, testing or staging.
