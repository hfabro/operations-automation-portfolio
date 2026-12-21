# Dual-film private staging disposition

The owner liked both exports. Dot staged the shorter 46.5-second Living Plant loop next to the existing Play button. The 98.25-second portfolio film is an explicit same-origin link; it is not preloaded or part of Home autoplay. Both media assets and the poster match the reviewed exports. The visible HTML overview carries the story without playback. The existing career proof and Enterprise preview are intact.

Local candidate `8cf54de7bc1b4605cc7d8d9913d0bbfaf68c20c2`, tree `3b669711eac83d73d3af4032527f89596ba9a40b`; 403 files / 63 visitor pages, payload SHA-256 `a79348b87912a0e99b8709beaa600e43c65221e38095a053b35edf4f90212a18`. Compared with the live 400-file rollback, only the 22 public copy pages already in scope changed; three approved media files were added and 378 files were byte-identical. No removals. Live editorial rollback `16763f62de463304479e9725c9a246926d3d8814` rebuilt and matched its pinned manifest. Previous draft #158 head remains unchanged and is not this candidate.

Local site validator, discovery tests, Chrome positioning at five widths, autoplay and keyboard Pause, reduced-motion/no-JavaScript, and 390 px explicit full-film media response passed. Home requested no full-film bytes. The duplicate career-proof marker in the old draft is resolved in this private successor without changing the positioning assertion. Cross-engine hosted integration, production release profile and publication remain unstarted. Media was not pushed.

## Owner-directed placement successor

The full 1:38 film now occupies the homepage hero with native, click-to-play controls and its own poster. The 47-second cut is in **How to play Aster Works**, beside the simulator launch on desktop and immediately after it on narrow screens. Its muted autoplay remains limited to viewport visibility. The reviewed video bytes are unchanged. The full film remains on demand; Chrome saw no request before intentional playback. Keyboard, static fallbacks, first-screen fit, adjacent tutorial launch, five-width positioning, and the site validator all passed.

Local candidate `47a347349ad3a94eb6a7cb0df3ede2713e3fde22`, tree `81833ab7bf854c4a1ba4ea35dae03b4be18e895a`: 405 files / 63 pages, payload SHA-256 `4e31ad7f8261c1b2586a28e0274d24cbdbfacfd36460c1efed52c2617d0c2b1f`. Current 400-file live rollback unchanged. Neither candidate nor media was pushed; no hosted validation or deployment started.

## Visibility autoplay successor

Both Home films start muted when at least 35% of the player is in view and pause when scrolled out of view. Explicit pauses persist on return. The tutorial loops; the main portfolio film plays once and can be replayed. Both defer their media request until visible or explicitly started, and default to posters under reduced motion or no JavaScript. The long film and short tutorial stay in the owner-directed positions. The selected video files are byte-identical.

Local candidate `07143bb4a8170f35f1076140afc100930f681b4a`, tree `876b006d5dd7969dc495e3e5d6c7f8196f46637e`: 406 files and 63 pages, payload SHA-256 `61a2a73ef382be041e69ff31e51027a7445a126e92d1106face8e11a6424259e`. Chrome passed both videos' visibility and keyboard controls at 320, 390 and 1440 px, and positioning passed at all five widths. Site validator passed. Production rollback remains the same 400-file package. Nothing pushed, deployed, or sent to Codex.

## Owner-authorized release validation

The owner requested validation, merge, and deployment. [Draft PR #158](https://github.com/hfabro/operations-automation-portfolio/pull/158) now points to release-profile commit `0aab690d131dd805261bbc7eadec00f2cdef0775`, tree `39e1f64da4c6f7c2da217920de4c6e136fd79023`; verified GitHub preview `b76ece462492acc30ec9265519a30c4cd562d520` matches that tree and the exact base and head. The protected release workflow adds `portfolio-film-release` and preserves owner approval. Its payload source is the exact 406-file staged commit `07143bb4a8170f35f1076140afc100930f681b4a`; the immediate rollback is the currently live 400-file `portfolio-editorial-release` (deployment `8735378276`).

Both local builds and GNU tar archives matched; 527 candidate and 521 rollback staged HTTP checks passed. The complete release-gate regression suite passed, including negative digest, archive, and MIME checks. A separate rehearsal of the live probe passed all 492 candidate and 480 rollback probes, with four new versioned film-media MIME checks; the new film assets return 404 on rollback. [Exact GitHub integration run](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50887379899) is pending. No merge or deployment started.

## Protected merge

All 12 jobs passed in [pre-merge integration](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50887379899) on exact head `0aab690d131dd805261bbc7eadec00f2cdef0775`. [PR #158](https://github.com/hfabro/operations-automation-portfolio/pull/158) merged through normal branch protection at `7569a56451d5cb4d99b3e4d35c7980418cea7405`. Main and both parents were checked, and the merge tree `39e1f64da4c6f7c2da217920de4c6e136fd79023` matches the tested preview. [Post-merge validation](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50889578104) is pending before deployment. The live editorial deployment `8735378276` is unchanged.

## Live production closeout

[Post-merge validation](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50889578104) passed all 12 jobs on main `7569a56451d5cb4d99b3e4d35c7980418cea7405`. The already approved exact `portfolio-film-release` package passed [GitHub packaging, protected deployment and live verification](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50891908136). The live Pages deployment is `8738262549` on that merge. A separate 390 px mobile-emulated Chrome check of the real URL verified actual muted playback for the main film and the Aster Works tutorial when each entered view, offscreen pause, keyboard Pause, and the adjacent blue link to the full Living Plant shift. This browser check does not imply in-flight buffering is canceled. Immediate rollback remains the verified prior 400-file `portfolio-editorial-release`.
