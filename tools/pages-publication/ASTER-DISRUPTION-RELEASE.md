# Aster Works Increment 4: isolated release-profile proposal

[Control decision](https://github.com/hfabro/operations-automation-portfolio/commit/f7584953f2eb26d4ecb4a72512490a748943810d) · [independently reviewed staging source](https://github.com/hfabro/operations-automation-portfolio/commit/ed74b4beaf72b98aaa88894f3804b5e0839d6e26). The profile is a candidate-only engineering change and is not production approval.

| Profile | Pinned source | Tree | Payload SHA-256 | Inventory |
|---|---|---|---|---|
| aster-production-disruption-release | ed74b4beaf72b98aaa88894f3804b5e0839d6e26 | 79e46992b4a695d11b33a02a05bc0671eb136b6b | d76f86af918adf4bddb12260d5fc00d4295b115f752fcc55d1d74f28f163d01e | 375 files, 60 pages, 20 author HTML exclusions |
| aster-production-pilot-release | e0b24eb5ea7538263a11a30d35787b94c0b8d46c | 2a3324607c9598bc78ff1d3e8b7994a3e194afd5 | 94d939346e97a1148779b5b794b3ff6f2dec167f2e0139b5adc175e5839f5e43 | 371 files, 59 pages, 20 author HTML exclusions; disruption directory and index both 404 |

The new combined policy SHA-256 is 2bd013ecadddc9113634743741e9c5197e23e3ad86271ab4677345e209bb491e. Both existing policies and the new explicit overlay stay unchanged, with LF checkout rules. The manifest gate extends the current pilot inventory by precisely the four reviewed visitor files and keeps the same exclusions. The earlier 367-file filtered strategy rollback and all other profiles remain intact. The immediate rollback for Increment 4 is today's 371-file pilot, not that older 367-file release.

## Local and hosted validation plan

1. From the exact reviewed runner commit with complete source history, use Node, Python and GNU tar to run the local rehearsal into a fresh absolute directory outside the checkout:

       bash tools/pages-publication/rehearse-disruption-release.sh "$RUNNER_TEMP/aster-disruption-proof"
       node --test tools/pages-publication/manual-cutover.test.mjs

   The rehearsal uses the production package wrapper for both profiles, compares the exact public manifest delta, verifies each GNU tar entry, and exercises the production live-audit code against loopback for both packages. The regression suite checks all six profiles, rejects stale/crossed tuples and archives, and checks missing or extra archive members and both new module MIME negatives. The ordinary evidence directory holds exact manifests and receipts, not a Pages deployment artifact.
2. Reuse the accepted [keyboard, mobile and same-context cache rehearsal](disruption-staging/README.md). Browser runtime, navigation and content are unchanged from ed74b4b. The prior cache simulation used four seconds for entry HTML; it is not live Pages TTL or cross-release production cache evidence.
3. After Codex review, if separately authorized, one validation-only Ubuntu job may run the focused package rehearsal at the exact candidate, with read-only contents, full history, no persisted credentials, no Pages environment, no Pages artifact actions and no deploy permission. Retain the exact manifests, manifest delta, archive and loopback audit receipts as an ordinary artifact. This is not the production upload/download path or a deployed-site observation. No hosted job has been staged or triggered by this proposal.
4. Before any release disposition, require the exact reviewed integration tree in the PR preview merge, all 12 required pre-merge checks for that tree, and all 12 post-merge checks for the exact main revision. Do not reuse CI on a different tree. Separate production authorization identifies the exact workflow revision, source and payload; environment approval stays owner-only.

## If separately approved for production

The candidate workflow changes only the profile choice. Both package and post-deploy rebuild use the same release wrapper; the first-attempt, owner/main/repository and same-run artifact gates are unchanged.

- Verify deployed byte/alias and exclusion coverage. The 375-file release checks the exercise directory/index and six JavaScript content types, including both disruption modules and the existing versioned bootstrap and overview. Check normal fresh and returning entry, independent session, no-script return, and baseline pilot. Observe live warm entry without forcing a reload if available; distinguish previously cached HTML from current served bytes.
- On a material failure, hold closure and preserve evidence. Only with separate owner authorization, rebuild and dispatch the exact 371-file pilot rollback, then confirm original pilot behavior and both disruption URLs returning 404. Expect four JavaScript MIME checks on the rolled-back pilot, along with the old byte, alias, and exclusion inventory.

**Next step owner: Codex.** Independently review the exact candidate and local evidence before any PR, hosted check or production activity.
