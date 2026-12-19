# Aster Increment 5 · Validation-only Linux handoff

[Approved handoff scope](https://github.com/hfabro/operations-automation-portfolio/commit/4bdc10b349ad2f0315ea1c6b9df2712d041fb3bf). The workflow verifies that its tagged handoff differs from its sole parent only by this note and the workflow. It then switches to the exact reviewed runner `19ea6da4e012d9a4efbed0fd92a5a2acb1629785`, tree `2e60553225d7a5d2aad18a017a7c799ddae46452`. Neither the tagged handoff nor the runner commit is the source of the visitor files.

- Release: `aster-production-delivery-risk-release`, source `06e8e69a98027682144c246f5db05d54464fcd6c`, payload `1c59419fa3a3300a4b5a927ab06fb810301c6f2efffd955bda85ac7ae5e04d07`.
- Immediate rollback: `aster-production-disruption-release`, source `ed74b4beaf72b98aaa88894f3804b5e0839d6e26`, payload `d76f86af918adf4bddb12260d5fc00d4295b115f752fcc55d1d74f28f163d01e`.

## Codex owns the trigger

Inspect the exact committed workflow, including its three double-braced expressions, the repository/owner/tag-creation/first-attempt guards, and the two-file delta. Confirm `validate-aster-delivery-risk-release-19ea6da-once` is absent, unused, and does not match any other workflow. Only after that verification, the authorized owner account may create the single lightweight tag at the exact reviewed handoff. Do not move, recreate, or rerun the trigger. If there is a failure or uncertainty, check the existing tag and run and report the hold. This branch has no branch-push or dispatch trigger.

## Review the original evidence

The ordinary artifact `aster-delivery-risk-release-proof-<run ID>` retains only evidence for seven days: runner and handoff identities; the toolchain; both exact manifests and archive receipts; the three-added/two-changed/373-unchanged delta; 484/469 local HTTP inventory probes; 443/441 loopback live-audit probes; and all three gate regression tests covering seven profiles. Verify eight/six JavaScript MIME results and HTTP 404 at both delivery-risk URL forms on rollback. Preserve the run/artifact identity and GitHub-reported digest. The job reuses, rather than reruns, the accepted staging browser evidence.

This job has contents-read permission and no persisted checkout credentials, Pages environment, Pages artifact, or deploy permission. It neither stores a site payload nor modifies the production workflow or settings. GNU tar and loopback proof do not establish actual Pages artifact transport, live content types, or production cache behavior.
