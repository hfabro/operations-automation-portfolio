# BI first-visit navigation · isolated release profile

[Independent review and scope](https://github.com/hfabro/operations-automation-portfolio/commit/6cfa33002f1e3dfac752c1da03590c7770998be2). The proposal changes zero public files relative to the accepted BI source. The manual Pages workflow only adds the new choice. Existing profile pins and owner, first-attempt, main, same-run artifact and protected environment gates are unchanged. This is not release authorization.

| Pin | BI candidate | Immediate rollback (live portfolio first-visit release) |
|---|---|---|
| Profile | `portfolio-bi-first-visit-release` | `portfolio-first-visit-release` |
| Source | `6f316b65467f1854a03ff878e09ed6b6771e544a` | `e18040b0e13cd9b3f5963d5a05b53e1f501bebf1` |
| Tree | `cbae21ca8eab85083329633360f6d59708a5a5b6` | `9c26d46f519f66020704509dff0de099fe423c23` |
| Payload SHA-256 | `b0c34c8fa7a01e29590bf17f8ed1af2eb03d41bae0253fbf8b7255b137a16523` | `40750e62ba314311675a7099131c08fef5e180518bb303f49bf5305985cc1d96` |
| Manifest document SHA-256 | `17780242a6ad01bab66555e2f24257405899b31c28df16c4bc45529de798f5bc` | `fcc186db02a9e30699a6327113643adcf023bb379fa1a4b301f303805b7ccbf3` |
| Files / visitor pages | 381 / 62 | 381 / 62 |
| Staged HTTP probes | 497 | 497 |
| Loopback live-audit probes | 453; 15 JavaScript MIME checks | 450; 12 JavaScript MIME checks |

Both use the existing customer-delivery inventory and policy SHA-256 `68921ab1a2c230605c35e6e95fcdae8b700e9f0904f92725aa1efb1745af2fa1`, with identical paths, 44 aliases and 20 author/test exclusions. Across candidate vs live there are 33 changed public files, 348 byte-identical, no adds/removes, and +1,351 bytes. GNU tar verified both packages, including their two required hidden files. The ten-profile regression rejects switched tuples, manifests and archives in both directions even though both inventories are identical. MIME rejection is exercised with correct response bytes and deliberately incorrect response headers.

## Proposed validation-only Linux job

After separate admission, use a fresh Linux checkout of the exact reviewed proposal with complete Git history, pinned Node 24, Python and GNU tar. Rehearse both releases without contacting Pages or starting a deployment:

```sh
git rev-parse HEAD HEAD^{tree}
git check-attr eol -- tools/pages-publication/allowlist.json tools/pages-publication/production-pilot*-staging.json
node --test tools/pages-publication/manual-cutover.test.mjs
bash tools/pages-publication/rehearse-bi-first-visit-release.sh "$RUNNER_TEMP/bi-first-visit-proof"
```

Verify runner identity, both exact manifests, archive receipts, delta, and staged and loopback HTTP receipts. Retain only the evidence directory as an ordinary validation artifact. The release checks exact bytes and JavaScript MIME for the query-versioned bootstrap, mounted-route dispatch, BI showcase view and controller. The regression matches those URLs against actual generated references. Prior release checks for the versioned Home CSS, both exercise views and overview module are retained on both sides of rollback. The rollback restores the previous BI landing and still serves the customer-delivery exercise.

Reuse the [reviewed Chromium, accessibility, same-session and local cache evidence](bi-first-visit/README.md). Required cross-engine integration CI, live MIME and warm-cache behavior, and the private first-time walkthrough are separate. Require the full exact-tree integration CI before any merge request, then the normal post-merge and owner-approved Pages workflow. No PR, hosted run or trigger, merge, or deployment was started here.

**Next step owner: Codex** for independent review of the proposal.
