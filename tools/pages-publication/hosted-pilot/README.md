# Aster Works · one hosted validation handoff

[Director authorization](https://github.com/hfabro/operations-automation-portfolio/commit/d2cbc5fe0207cf4e781bd35b5aa24c5518edcc08) · [accepted staging source](https://github.com/hfabro/operations-automation-portfolio/commit/e3c3feead90960846f91510f415391242d85e748). This handoff adds one validation-only workflow to a **non-triggering candidate branch**. No run has been started from this receipt. Do not merge the validation job or touch main, Pages settings, profiles, deploy or rollback.

## Codex: verify, then initiate once

1. Read the exact handoff commit on `candidate/aster-production-hosted-handoff`. Verify the sole parent is `e3c3feead90960846f91510f415391242d85e748` and the only changes are the new validation workflow and four files in this directory. Confirm that main, PR #127, the staging branch, release workflow, and control scope have not drifted and that no run exists for this request.
2. Inspect [.github/workflows/aster-production-pilot-validation.yml](../../../.github/workflows/aster-production-pilot-validation.yml). It matches only the creation push of `refs/tags/validate-aster-production-pilot-e3c3fee-once` in repository ID 1443678560, by the authenticated repository owner `hfabro`, on attempt one. It has one job, read-only repository contents, pinned actions, and no Pages environment, deploy action, repository writes, or credentials persisted on checkout. Its only remote output is one short-lived ordinary validation artifact.
3. If authorized, while authenticated as the repository owner, verify the trigger tag does not exist and then use a **single non-force push** of the full reviewed handoff commit to that tag. Do not push a branch or open a PR to trigger the job:

   ```sh
   git ls-remote origin refs/tags/validate-aster-production-pilot-e3c3fee-once
   # Stop if any result is printed, the lookup fails, or the reviewed run already exists.
   git push origin FULL_REVIEWED_HANDOFF_SHA:refs/tags/validate-aster-production-pilot-e3c3fee-once
   ```

   Branch-only `workflow_dispatch` is not used because this workflow does not exist on main. GitHub supports [push triggers on workflows not merged into the default branch](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#push). Check the triggered workflow name, tag, exact head and attempt before treating it as the authorized run. If no run appears or the job skips or fails, preserve the finding and return it without deleting or moving the tag, rerunning, or trying a different trigger.

## Expected evidence

- **Staging:** source `e3c3feead90960846f91510f415391242d85e748`, tree `799b209ef51f85f309f388324d6928e31c1c1aff`, payload `6110660af02c9b65f9d1dcaf7da2f7a8217af74e95fb2ca7d5b6d9525caaed15`, 371 files, 59 visitor HTML, 20 excluded author/test pages.
- **Rollback proof only:** source `7056c01fb1036b9292b6124e77016e40ba4b3f17`, tree `c2e633116d3756d9f579dc3e77964b5db56bd269`, payload `e2890e7440fde6fec95460265fee40774be66050d8cfa21758852f44fab209d6`, 367 files, 58 visitor HTML, 19 excluded author/test pages and pilot route 404. The original release gate is checked, never invoked to deploy.
- Both exact manifests, archive member proofs, exact-byte HTTP inventories, ordinary validation tar files, Chromium path checks, and cache observations. The same-run artifact is downloaded by ID and compared byte for byte before the job finishes. The job does not produce a Pages deployment artifact.

## Local rehearsal and interpretation

Both manifests, the HTTP checks, and both archive proofs passed in a local dry run. Chromium verified the staged entry after mounting, both module MIME types, the cached same-release entry, and the no-script entry/return. Under a **deliberately simulated 600-second browser cache lifetime on the unchanged overview module URL**, promoting from rollback to staging left the entry absent in the mounted overview until the cache was cleared. The job checks that this effect is observed and named; it is not release acceptance. It is not evidence that the live CDN uses this TTL or serves either MIME type. Before release, separately verify the approved cache-transition handling and real Pages delivery. No code or route changes to resolve cache behavior are authorized by this handoff.

**Next step owner: Codex.** Verify this job at the exact handoff revision, initiate the single validation run, then review its evidence. Stop before any release work.
