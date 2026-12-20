# Three-site homepage preview: live release receipt

[PR #147](https://github.com/hfabro/operations-automation-portfolio/pull/147) merged at `2bd05785fcd0ddd8f32d82f4da22147f961598fa`. All 12 required jobs passed on the corrected draft and on [main run 50674115116](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50674115116). The owner approved production separately and approved the protected Pages environment. [Cutover 50675267932](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50675267932) completed successfully; deployment 8710831740.

The filtered audit matched all 397 files, 45 directory aliases, and 20 exclusions on its second probe. The first probe had one transient 503 on unchanged ladder CSS. The live response served the MP4 as video/mp4 and supported a 206 byte-range request. Both simulator start modes and their direct URL forms passed. Visitor source `72a8d0be553a4c2e5cd7637335452f83d2d2a62e`, payload `96ff732e6a900303c25f72dc66feb7c2ebb384e15217dc6d6db46dcaa5a29a16`.

Live Chromium at 390 and 1440 CSS px verified playback, loop wrap, pause, and both simulator starts. The 390 px Chromium reduced-motion check verified a still image and explicit playback. Playwright WebKit at 390 CSS px verified playback, tap-to-pause and both starts without a test-driven seek; the replay that combined a forced seek with immediate keyboard pause was not accepted as evidence. Physical Safari remains unverified.

The exact 393-file Living Plant release remains the immediate rollback. No rollback, private Site changes, CA-01 work, or PR #127 changes were made.

**Next step owner: Dot.** This release is closed; no further work is queued.
