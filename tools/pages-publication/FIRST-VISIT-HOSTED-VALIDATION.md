# Portfolio first visit · isolated hosted validation handoff

[Admitted scope](https://github.com/hfabro/operations-automation-portfolio/commit/2c917f82590d60d069ce897673caaf7a58cf3d10). This commit prepares the handoff only. No trigger, PR, hosted run, merge, or deployment was started.

- Verify the handoff tip against its sole parent `b314f3494f92a7f518613557d4612d7c17395396` (tree `84b4fbf80e497923a67a0c1f8b4a1d92e3ddf2af`). The two-file delta is the validation workflow and this note. The job inspects that delta and runs from the parent checkout, not from a moving branch.
- **Codex only:** separately verify the actual workflow, the exact handoff ref, and absence of `refs/tags/validate-portfolio-first-visit-release-b314f34-once` before the authorized first run. If the tag is already present or the scope differs, stop; do not move, recreate, or retry the trigger. The workflow is tag-only and requires a new tag push by the owner, in the exact repository, with a first-attempt guard. It has no Pages environment, deploy action, Pages artifact, or write token; checkout credentials are not persisted.
- Ubuntu 24.04 with the pinned Node action/version, Python and GNU tar rebuilds both exact 381-file packages and runs the nine-profile validation suite. The versioned release CSS and both versioned exercise views are checked for MIME and exact bytes. The immediate rollback is the live Increment 6 package, including its prior Home CSS query. Exact manifest digests and archive, local HTTP, delta and rollback assertions must all pass.
- Verify artifact `portfolio-first-visit-release-proof-<run-id>` from the same first attempt. It holds only the two exact manifests, archive/staged/loopback receipts, public delta, toolchain, test results and runner/handoff metadata; expiry seven days. The archives and deployable site are not uploaded. The loopback reports do not prove live Pages cache, transport or MIME behavior.

A hosted pass does not authorize a PR, merge, deployment, or outside testing.
**Next step owner: Codex.**
