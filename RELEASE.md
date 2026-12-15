# Release and recovery

[Current state](tools/redesign/STATE.md) indexes the accepted application release, exact evidence and known-good rollback. Use a fresh clone or fetch the protected remote `main`. Confirm the repository ID, remote branch, open changes and latest GitHub Pages build before treating a checkout as release authority. GitHub Pages publishes the root of `main` over HTTPS. An authorized maintainer needs repository and Pages access.

## Prepare and validate

1. Branch from verified `origin/main`. Review the entire public diff under [AGENTS.md](AGENTS.md), [SECURITY.md](SECURITY.md) and [COPYRIGHT.md](COPYRIGHT.md), including developer files, metadata and downloads. Keep private sources and recovery materials outside public Git. Preserve simulated-data boundaries, attribution and license notices.
2. Follow the [fresh-machine prerequisites and local commands](README.md#fresh-machine-prerequisites). Validate scope and links. For application changes, run the static and relevant canonical generator, model, browser and accessibility checks. Reuse existing evidence when the affected files have identical bytes. For documentation-only changes, explicitly verify the changed-file list and unchanged application blobs.
3. Open a draft PR with exact head and base SHAs, evidence, recovery revision and remaining acceptance limitations. Use the [validation workflow](.github/workflows/validate.yml) on the PR. Confirm all six named release gates pass and verify the tested integration tree. Compatibility (firefox) and Compatibility (webkit) are aggregate gates: require the three exact expected compatibility shard calls for each engine to finish successfully in the same run. Inspect the six shard results in addition to the six named gates; missing, skipped, cancelled or failed results do not qualify. The reusable shard workflow preserves the approved test inventory. With the candidate based on current main, the PR test-merge tree should match the candidate tree. If main moves or the integration tree differs, reconcile and revalidate the resulting candidate. Branch protection enforces two required checks. The release standard includes the complete six-gate suite and all required shard execution evidence. No reduction in required tests or branch protection.

## Authorize, publish and verify

1. Obtain independent review and explicit owner authorization for the exact candidate. Immediately before merging, recheck the head SHA, protected main, Pages baseline, test-merge tree, check run, and rollback. Ready the draft only after authorization. Use a normal merge commit with protection enabled. With GitHub CLI, use `gh pr merge PR_NUMBER --merge --match-head-commit CANDIDATE_SHA`, replacing the placeholders.
2. Record the resulting merge SHA, first parent and tree. Confirm the tree matches the reviewed integration tree. Verify the Pages deployment reached success for the merge SHA and all six named post-merge CI gates and all six underlying compatibility shards passed on that exact SHA. For the Pages check, use:

   ```text
   gh api repos/hfabro/operations-automation-portfolio/pages/builds/latest --jq '{commit,status}'
   ```
3. Verify affected live files against committed bytes after HTTP decoding. Smoke-test the affected public routes under the Pages project path and check for browser errors. For application releases, exercise relevant responsive layouts, navigation, workflows and journal boundaries. For documentation-only releases, verify the affected published documents and representative unchanged application routes. Record the exact deployed SHA, Pages and CI run links, smoke results, limitations and rollback in the release PR or linked immutable evidence. Keep the state index current when the application baseline or recovery scope changes.

## Recovery

The [portfolio acceptance record](tools/redesign/PORTFOLIO-ACCEPTANCE.md#independent-recovery) specifies the stand-alone public clone rehearsal and indexes the accepted release chain. Preserve the exact production and first-parent SHAs in the release receipt.

The [controlled-maintenance record](tools/redesign/CONTROLLED-MAINTENANCE.md) and [reference inventory](tools/redesign/REFERENCE-INVENTORY.tsv) index the independent public-source restore rehearsal and retention decisions. A successful fresh clone or temporary hosted bundle restore establishes reconstructability from public Git, not a durable off-device backup. Before deleting any reference, refresh its identity, ancestry, branch-name dependencies, evidence and recovery needs; verify an independently stored backup and its isolated restore, then obtain explicit owner approval for the exact deletion scope. Do not treat an ancestor-only classification, a runner's temporary bundle, a checksum without the corresponding retained bytes, or a repository size estimate as a deletion authorization.

Start from current remote main on a recovery branch. Identify the specific regression, the release merge to revert and its verified first parent. Prepare and review a normal revert with `git revert -m 1 RELEASE_MERGE_SHA`, replacing the placeholder. With no intervening changes, verify the revert tree against the known-good tree before publication. With intervening changes, review the revert diff and confirm that it preserves unrelated work. A narrowly scoped corrective commit is also an option under the same review and authorization requirements.

Run the applicable checks and use the same authorized release procedure. Verify the recovered deployment SHA, live bytes and smoke routes. The sanitized public root `1d999b64babcafc7829700098b3d83309a732bfc` remains a historical recovery reference. Publish from reviewed public history and retain the originals of all private backups. Restore private backup copies in an isolated location, verify objects and references with `git fsck --full`, and keep historical private content separate from the public release. Some ZIP extractors omit empty `refs/heads` and `refs/tags` directories in bare mirrors. Recreate those empty directories in the extracted copy when necessary.

## BI projection release checks

Regenerate with `node tools/build-bi-pages.mjs` after canonical simulation changes. Verify check mode and public project-path acceptance. The CI build check rejects edited or stale generated artifacts and unrecognized output. Retain the historical research-data license exception and notice. During an authorized BI release, verify the deployed routes, downloads, navigation, shared theme and a representative journal handoff.
