# Portfolio first-visit navigation · Isolated release profile

[Admitted package](https://github.com/hfabro/operations-automation-portfolio/commit/184a2f90a76430e95c3c8967863d6d4750ff9180) and [reviewed Home contrast and Back evidence](https://github.com/hfabro/operations-automation-portfolio/blob/e18040b0e13cd9b3f5963d5a05b53e1f501bebf1/tools/pages-publication/first-visit/CONTRAST-BACK.md). This proposal is not release authorization. Its parent is the exact reviewed visitor tree. Relative to that parent, the proposal changes only packaging/test/review files, with zero changes to the 381 public files.

| Pin | First-visit release | Immediate rollback (live Increment 6) |
|---|---|---|
| Profile | `portfolio-first-visit-release` | `aster-production-customer-delivery-release` |
| Source | `e18040b0e13cd9b3f5963d5a05b53e1f501bebf1` | `161e46a7c2e691ffc1db6d555b0dbce649345424` |
| Source tree | `9c26d46f519f66020704509dff0de099fe423c23` | `fdb678f12c80009b39541f6695bb31f92d97f796` |
| Payload SHA-256 | `40750e62ba314311675a7099131c08fef5e180518bb303f49bf5305985cc1d96` | `1750513297d214808b2705e238e47cc7de6df449275148a02e3755c1c974d339` |
| Files / visitor pages | 381 / 62 | 381 / 62 |
| Loopback live-audit rehearsal | 450 probes: 12 JavaScript MIME, one versioned CSS MIME | 447 probes: 10 JavaScript MIME; separate versioned CSS probe |
| Staged HTTP | 497 probes | 497 probes |

Both use the existing customer-delivery policy `68921ab1a2c230605c35e6e95fcdae8b700e9f0904f92725aa1efb1745af2fa1`, with the same sorted paths, 44 live aliases, 20 required author/test exclusions and both hidden files. Against live Increment 6, 40 public files changed, 341 are byte-identical, none added or removed, and net size grew 2,000 bytes. Both exercise routes continue to exist after rollback. The rollback manifest reproduces the existing exact document SHA-256 `ce6dbd3a15cf73d2ee2d31e393ecc95b3e784ab63aa9791f3dbce06b0f989fd1`. No existing release profile pin changed. The manual workflow adds only the new choice; the repository/owner/main/first-attempt checks, protected Pages environment and same-run artifact identity gates remain intact.

## Local evidence and separately authorized Linux plan

Both packages rebuilt and passed GNU tar member, exact byte and hidden-file verification. The nine-profile regression passed, including crossed source/digest tuples, crossed manifests and archives in both directions, stale/missing/extra archive bytes, and valid-byte responses with wrong MIME. In a fresh checkout configured with CRLF conversion, all five policy files stayed LF and both manifest documents matched the normal rebuild byte for byte. The release audit explicitly checks the versioned Home stylesheet and the two content-versioned exercise view modules, with status, MIME and exact bytes. Rollback restores the old Home CSS query, whose status, MIME and bytes were independently probed.

For a later validation-only Linux run, separately admitted by Codex, check out exactly the reviewed proposal with complete history, Node 24, Python 3.12 and GNU tar; use a non-deploying job with repository contents read access only and no Pages environment:

```sh
git rev-parse HEAD HEAD^{tree}
git check-attr eol -- tools/pages-publication/allowlist.json tools/pages-publication/production-pilot*-staging.json
node --test tools/pages-publication/manual-cutover.test.mjs
bash tools/pages-publication/rehearse-first-visit-release.sh "$RUNNER_TEMP/first-visit-proof"
```

Retain only the generated evidence directory in an ordinary validation artifact (exact runner identity, both manifests and archive receipts, filtered delta and staged and loopback HTTP receipts). Do not upload a deployable Pages artifact or invoke deployment in this run. Independently review the archive and HTTP evidence before any integration request. Before any merge authorization, run all 12 normal required checks on the exact draft PR integration tree and compare the preview merge tree to the proposed one. After a separately authorized merge, require the normal post-merge suite on the exact main revision; merging alone does not authorize deployment.

Reuse the accepted Chrome first-visit, temporary-session, contrast, keyboard, no-JavaScript and warm-cache evidence. Firefox, WebKit and the private uncoached first-time visitor walkthrough remain open; no external testing was authorized. A local archive and HTTP rehearsal do not prove GitHub transport, live MIME or actual caching.

After separately approved publication, verify the published exact files, aliases, exclusions and versioned resources. Visit from a fresh browser and a previously primed browser without forced refresh, verifying direct Home/Work/Demos entry, both deadline handoffs, and confirmation-versus-dispatch. If separately approved rollback is needed, restore the pinned 381-file Increment 6 package and confirm the previous navigation, prior Home CSS query and existing shipment exercise. No PR, hosted run, tag, settings change or deployment was made in this proposal.

**Next step owner: Codex**, for independent technical review.
