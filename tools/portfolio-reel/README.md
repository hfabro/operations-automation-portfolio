# Home portfolio reel and demo grounding

The Home preview is a muted 28-second reel. The Play Aster Works Living Plant link still opens the full 06:00 shift, not the supporting tools. The standalone clips are illustrative snapshots taken from the actual working demos, not footage of a real factory or employer systems. No narration is required. The caption and adjacent text are readable without playback.

| Time | Source | What to notice |
|---|---|---|
| 0–16 s | Existing approved Living Plant footage for Aster Hall, Lakeside and Larkspur | Capacity, disruptions, quality output and delivery are modeled in the simulator. |
| 16–20 s | BI Management Overview, guided example | Purchase commitment, received-not-invoiced, posted invoices and cash paid are distinct measures. |
| 20–24 s | QR Digital Kanban, simulated tag KB-FX-43 | Stock eligibility and a request are not the same as a confirmed delivery. |
| 24–28 s | Ladder Inspection, simulated tag TAG-LAQ-21 | Record observations for independent review; the demo is not equipment authorization. |

The captions use existing project type and navy/blue tones. The reel uses only first-party portfolio footage and screenshots with original fictional records and no real equipment, employer connection, worker records or production-system access. The portfolio also includes separately labeled professional work and attributed public historical research.

Capture and rebuild locally with the existing Playwright/Chrome setup: `node tools/portfolio-reel/capture.cjs ABSOLUTE_OUTPUT_DIR/frames`, then `python tools/portfolio-reel/render.py ABSOLUTE_OUTPUT_DIR ABSOLUTE_FFMPEG_EXE` (Windows Segoe UI fonts; FFmpeg with drawtext and libx264). Run `node tools/portfolio-reel/verify.cjs` with PLAYWRIGHT_MODULE set, plus the site and source-projection validators. Output is H.264, 800 x 450, no audio, with fast-start metadata. The 16-second enterprise preview is intentionally unchanged.

Use the non-deploying portfolio-reel staging mode to build the exact candidate. The previous editorial mode and pinned production release remain unchanged. Publishing still requires an exact release profile, CI and owner approval.

Local verification: 401 files and 63 visitor pages in the candidate, and the live 400-file editorial rollback matched its pinned manifest. Chrome verified muted autoplay, keyboard Pause and opening layout at 320, 390 and 1440 px; reduced-motion and no-JavaScript visitors get the static poster. FFmpeg decoded the complete reel. Media SHA-256: e1141689aaa210efad027d37e8f1c31710ac753aff862c005397b64ac0305fe8. Physical-device and hosted validation remain open.
