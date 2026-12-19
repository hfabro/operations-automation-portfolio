# Increment 5 · Release-profile proposal

[Accepted staging and scope](https://github.com/hfabro/operations-automation-portfolio/commit/c4724de3beb1fdff68d5a0f43c631d116e1535a5). This is an isolated proposal, not a release or authorization. The only production workflow text change is a new profile choice. The workflow has not been activated or dispatched from this proposal.

| | Increment 5 candidate | Immediate rollback (current live Increment 4) |
|---|---|---|
| Profile | `aster-production-delivery-risk-release` | `aster-production-disruption-release` |
| Source commit | `06e8e69a98027682144c246f5db05d54464fcd6c` | `ed74b4beaf72b98aaa88894f3804b5e0839d6e26` |
| Source tree | `3a402b377b433c68fb19eb5f97909d6ace8828be` | `79e46992b4a695d11b33a02a05bc0671eb136b6b` |
| Policy SHA-256 | `022a29cba5482495386ff0f68a515b235c0dcf0d754d4a1d54265c61992556fe` | `2bd013ecadddc9113634743741e9c5197e23e3ad86271ab4677345e209bb491e` |
| Payload SHA-256 | `1c59419fa3a3300a4b5a927ab06fb810301c6f2efffd955bda85ac7ae5e04d07` | `d76f86af918adf4bddb12260d5fc00d4295b115f752fcc55d1d74f28f163d01e` |
| Files / visitor HTML | 378 / 61 | 375 / 60 |
| Staged HTTP probes | 484 | 469 |
| Loopback rehearsal of live audit | 443: 43 aliases, 20 author exclusions, 8 JS MIME checks | 441: 42 aliases, 20 author exclusions, 6 JS MIME checks, both delivery-risk URLs 404 |

The new staging policy is LF-pinned; the proposal does not change existing profile tuples or policy bytes. The candidate adds three files, changes only the disruption entry HTML and route catalog, and preserves the other 373 public files. Both locally recreated GNU tar archives passed the archive verifier, including the hidden paths. Tests exercise all seven pinned profiles, including rejection of crossed source/digest tuples and manifests/archives, changed bytes, missing or extra archive entries, and a wrong JavaScript MIME type even when the response body matches.

## Proposed Linux validation (no deploy)

From a fresh Linux checkout of the exact reviewed proposal with source history and GNU tar, Node 24 and Python 3.12:

    git rev-parse HEAD HEAD^{tree}
    git check-attr eol -- tools/pages-publication/production-pilot-delivery-risk-staging.json
    node --test tools/pages-publication/manual-cutover.test.mjs
    bash tools/pages-publication/rehearse-delivery-risk-release.sh "$RUNNER_TEMP/delivery-risk-proof"

Verify runner SHA/tree, the two package manifests, both archived inventories and hidden files, the public delta, and zero failures in both loopback live-audit receipts. Retain only the evidence directory, not the site or archive, in a non-Pages validation artifact. Any hosted validation workflow and its one-time trigger require separate admission and exact review. This proposal creates neither.

Reuse [the independently verified staging browser evidence](https://github.com/hfabro/operations-automation-portfolio/blob/06e8e69a98027682144c246f5db05d54464fcd6c/tools/pages-publication/delivery-risk-staging/README.md): both choices on both local servers, narrow touch, no-script, unchanged Increment 4 on rollback, and same-browser promotion and rollback after simulated HTML expiry. Loopback cache headers do not measure production freshness.

## Future production gates

Do not merge or dispatch on the strength of this document. The current repository-ID, owner-only, main-only, first-attempt checks remain; exact-source ancestry and exact package pins are checked before sealing. The real Pages archive must be verified from the same run before the protected `github-pages` approval and deployment. The live audit checks exact bytes, eight JavaScript content types on the new release, and the configured author exclusions. After an authorized cutover, check fresh and previously primed normal-browser entry, both decisions, and return to Increment 4. If owner-approved filtered rollback is required, use the exact 375-file tuple above and verify both delivery-risk page URLs return 404 and Increment 4 still works. No production settings, deployment, outside testing, PR, or hosted validation were performed by this proposal.

Next owner: Codex, for independent review of the exact proposal.
