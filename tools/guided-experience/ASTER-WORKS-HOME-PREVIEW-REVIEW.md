# Aster Works three-site homepage preview: release-review handoff

The owner accepted the revised cut for preparation. Aster Hall, Lakeside and Larkspur have separate recorded gameplay shots, followed by the executive district. The homepage Play action, 06:00 and 09:30 starts, existing cards, and all simulator bytes are unchanged. The preview is a muted 16.15-second MP4, not an embedded application. Playback is visibility-gated, pausable, reduced-motion aware, and independent of the native launch link.

The private candidate pins a 397-file package at payload `1569bcce2f6178e15eb9d22fdaf4dedf88986e3dbe2f921d3eb977498adf8a56` (see the exact profile in the candidate checkout). The release and existing 393-file rollback rebuilt with identical manifests across the two checkouts, and passed 518 and 514 staging HTTP checks plus GNU tar archive verification. The full release-profile regression passed, including cross-package rejection. Local same-browser navigation verified the loop wraps, the poster survives a missing MP4, both simulator starts work, and rollback removes the preview and restores the unchanged launch without clearing cache.

The deployment workflow proposal only adds a profile choice and does not change the approval gate. Live Pages, PR #127, CA-01, the owner-only Site, and production settings were untouched. No candidate branch, PR, Actions run or deploy started. Physical Safari and live MP4 cache/MIME remain unverified.

**Next step owner: Codex.** Independently review the private profile, exact candidate/rollback evidence, and staged scope before admitting it to hosted integration. Merge and production each still require exact owner approval.
