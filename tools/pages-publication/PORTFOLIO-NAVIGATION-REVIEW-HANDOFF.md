# Portfolio navigation: release-profile review

Status: Ready for Codex's independent review; not authorized for deployment. No release-profile integration has occurred. Review the exact profile, not this documentation branch or the validation-only branch.

- [Release profile and runbook](https://github.com/hfabro/operations-automation-portfolio/blob/b6164cdde7bf84fd24295751c6b75b9a831355a1/tools/pages-publication/PORTFOLIO-NAVIGATION-RELEASE.md) at `b6164cdde7bf84fd24295751c6b75b9a831355a1`, based on main `32f39b738189a79074d3583fa63f529a37a9d2bd`. The content from PRs #153 and #154 is already on main.
- [Hosted validation](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50722614277), attempt 1, on validation-only commit `116404d081ecf69ca666c884bb8c1e2d6c710bb1`, directly atop the pinned profile. [Original artifact](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50722614277/artifacts/17404752217). Downloaded archives each matched all 397 files in the pinned manifests. The HTTP audit passed 473 candidate and 471 rollback probes, including 20 exclusions each. The live Pages audit itself has not been performed against the candidate.
- The public delta is six files: Home, Selected Work, Demos and their three stylesheets. The live rollback is source `683aed2f81606885f4097d8807722177bfa19e6b`, deployment `8714278896`. Living Plant, the standalone apps, private CA-01, the in-game materials prototype, and PR #127 are outside this release.

**Next step owner: Codex.** Review the exact release and rollback pins, hosted evidence, and retained protected Pages controls. Record a pass or specific blocker through Git before any profile integration. Do not deploy; exact go-live approval remains separate.
