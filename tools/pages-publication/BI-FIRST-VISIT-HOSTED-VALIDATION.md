# BI first visit · hosted validation handoff

[Approved handoff scope](https://github.com/hfabro/operations-automation-portfolio/commit/67fce84476392e305c764825415b386d1739a30e). This isolated commit prepares the job only. No tag, PR, hosted run, merge or deployment was started.

- Verify that the handoff's sole parent is `72012b327f0270c700fb3671adf8ec4f68329300`, tree `b5355715c414cf71312458ef409806464a66048b`; the only child changes are this note and the validation workflow. Shell steps run from the exact reviewed parent.
- **Codex only:** review the committed expressions and verify that `refs/tags/validate-portfolio-bi-first-visit-release-72012b3-once` is absent before starting the authorized first run. Do not move, recreate or retry the trigger. The job is new-tag-only, owner-only and first-attempt-only, with contents read access, no persisted checkout credentials, no Pages environment, no Pages artifact, and no deploy permission.
- The Ubuntu 24.04 job rebuilds the two pinned 381-file packages, rehearses both GNU tar archives, runs all ten profile regressions, and verifies exact manifest, delta and loopback receipts. In particular it checks the versioned BI bootstrap, mounted-route dispatch, showcase view and controller, and preserves prior versioned checks on the live rollback.
- Review the single ordinary evidence artifact `portfolio-bi-first-visit-release-proof-<run-id>`, retained seven days. It holds manifests, archive verification receipts, delta, HTTP results, toolchain and runner identity, not the site or archives. Hosted success is not live MIME/cache proof, a cross-engine browser pass, or authorization to integrate or publish.

**Next step owner: Codex.**
