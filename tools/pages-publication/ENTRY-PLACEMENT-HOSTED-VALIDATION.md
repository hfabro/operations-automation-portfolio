# Entry-placement hosted validation handoff

[Director admission](https://github.com/hfabro/operations-automation-portfolio/commit/05515c594171dd722ff54cfec5c03e8f2532c234) · [Exact profile and local receipts](https://github.com/hfabro/operations-automation-portfolio/blob/e150ececa01ba6ac54c0f7ccb3b81c2a9112ea5a/tools/pages-publication/ENTRY-PLACEMENT-RELEASE.md)

This branch contains one validation-only workflow and this handoff. It is a direct successor of the reviewed profile `e150ececa01ba6ac54c0f7ccb3b81c2a9112ea5a` (tree `c3d94fc9239c8c5a9193f2c6ffc6deabd5401366`). The workflow verifies the exact parent, tree, and two-path handoff diff, then runs from that reviewed checkout.

**Reserved trigger:** `validate-portfolio-entry-placement-release-e150ece-once`. Only Codex may start the single authorized run after verifying the committed YAML, exact handoff revision, and unused tag. The workflow accepts only an original tag-creation push by the owner in this repository and only attempt 1. No branch or manual trigger, persisted credentials, Pages artifact, deployment step, Pages environment, or write permission. It retains precisely 13 manifest, archive, HTTP, delta, gate, and provenance receipts as an ordinary artifact for seven days. Site archives are verified on the runner and are not uploaded.

Ubuntu 24.04, Node 24.24.0 and GNU tar rebuild the exact 381-file entry-placement candidate and live BI rollback through the pinned release gate. Archive and manifest checks, all eleven profile regressions, exact three-file delta, and 497 staged plus 453 loopback probes per package are required. Each package must return matching bytes and `text/css` at its own versioned Home stylesheet, retain both hidden files, pass all 20 author/test exclusions, and retain the versioned BI JavaScript and MIME checks. This run does not validate live Pages cache behavior, cross-engine navigation, or independent visitor comprehension.

**Next step owner: Codex.** Verify this exact handoff and the unused trigger before starting the one validation-only run. No PR, production approval, or deployment is part of this handoff.
