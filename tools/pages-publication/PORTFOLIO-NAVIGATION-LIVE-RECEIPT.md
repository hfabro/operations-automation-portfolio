# Portfolio navigation: live receipt

PR #155 merged as `ac939d919b3184a7f86399839003478b71d34d34`. All 12 required checks passed before and [after merge](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50725169556). The owner explicitly waived independent Codex review for this PR only and approved the protected Pages job. [Deployment 8717254086 / run 50726648673](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50726648673) finished successfully on attempt one at 22:16 Central, Dec 20, 2026.

The live workflow and separate HTTP replay verified the pinned source `32f39b738189a79074d3583fa63f529a37a9d2bd`: 397 manifest files, 45 route aliases, 20 publishing exclusions, zero failures. All three new versioned styles returned 200 with exact bytes and `text/css`. The current public change covers Home, Selected Work, Demos and their stylesheets only. A warm browser cache was rehearsed locally, not broadly measured in production.

The verified immediate rollback is still `living-plant-mobile-preview-release`, source `683aed2f81606885f4097d8807722177bfa19e6b`, former deployment 8714278896. Both packages passed [hosted archive validation](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50722614277). Rollback wasn't invoked. Private work and PR #127 were untouched.

**Next step owner: Dot.** Resume the portfolio audit; this deployment is closed.
