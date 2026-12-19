# Aster release-profile hosted validation handoff

Control decision: c2c3014709b73d8cc0cbd43a17ff9b6cdde339cf.
Run only the reviewed handoff commit. Its sole parent is
06a0b47b59a752fd4afa4180750127c2d5915ee5 (tree
af451f7793d9286a3155b718f16130c20561c54c). The job verifies the parent,
switches to it, and runs its unchanged rehearsal. It pins the pilot
6dbc1ca188ca6f7aeadf026631db7e330f7f496f and filtered rollback
7056c01fb1036b9292b6124e77016e40ba4b3f17, not the runner or handoff
commit as release content. The earlier e3c3fee build is used only as
the stale-cache negative control.

## Codex: preflight and run once

Verify the exact handoff commit and its two-file delta, that the proposed
tag is absent and has not previously been used, and that pushing it
will not match another workflow. From the authorized owner session
(hfabro), create and push only the exact
refs/tags/validate-aster-release-profile-06a0b47-once tag pointing at
the reviewed handoff commit. Do not move, delete/recreate, or reuse the
tag, rerun a failed attempt, trigger the production workflow, or alter
main, control, Pages settings, or PR #127. On uncertainty, verify the
existing ref and run before taking any further action.

## Receipt disposition

Review the job logs and download the original ordinary
aster-release-profile-proof-<run ID> artifact before its seven-day
retention expires. Preserve the run and artifact IDs and GitHub-reported
artifact digest. Cross-check handoff.txt and runner.txt, both manifests,
450 pilot and 434 rollback HTTP checks, 371/367 file archive receipts
and 20/19 excluded authoring URLs, the pilot route 404 after rollback,
the three gate tests and the Chromium warm-cache negative control,
promotion and rollback. Each approved tuple is checked in the job.
A failure is a hold, not permission to retry or change scope.

This job uses no Pages environment, Pages artifact, or deployment
permission. The ordinary ZIP holds receipts and manifests, not a Pages
payload. The GNU tar and browser checks use loopback; they do not verify
actual Pages artifact transport, production cache, or live MIME.
An exact production release requires separate owner approval.
