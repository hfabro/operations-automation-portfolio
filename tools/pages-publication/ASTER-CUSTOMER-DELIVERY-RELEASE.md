# Increment 6 · Isolated release-profile proposal

[Approved review scope](https://github.com/hfabro/operations-automation-portfolio/commit/1bdc395d76171904afa8fa558cd08f48ed151336). This proposal is not release authorization. The only edit to the manual production workflow is the new profile choice. Its repository, owner, main, first-attempt, same-run artifact and protected Pages environment controls remain unchanged.

| Pin | Candidate | Immediate rollback (live Increment 5) |
|---|---|---|
| Profile | aster-production-customer-delivery-release | aster-production-delivery-risk-release |
| Source | `161e46a7c2e691ffc1db6d555b0dbce649345424` | `5df0027f4c9fc3e797f916a15e85ef9b25677d0c` |
| Tree | `fdb678f12c80009b39541f6695bb31f92d97f796` | `88d65d7f461d2550f718fd5f4f81465836d27da0` |
| Policy SHA-256 | `68921ab1a2c230605c35e6e95fcdae8b700e9f0904f92725aa1efb1745af2fa1` | `022a29cba5482495386ff0f68a515b235c0dcf0d754d4a1d54265c61992556fe` |
| Payload SHA-256 | `1750513297d214808b2705e238e47cc7de6df449275148a02e3755c1c974d339` | `fa06d018071a8cda2fe039f8ef50a8891f4475e2a1cc9aca8fb08767b80af6db` |
| Files / visitor pages | 381 / 62 | 378 / 61 |
| Staged probes | 497 | 484 |
| Loopback rehearsal of live audit | 447; ten JS MIME checks | 445; eight JS MIME checks and both customer-delivery URL forms return 404 |

The new package adds three files, changes delivery-risk entry HTML and the route catalog, and preserves the other 376 files. There are 20 author/test HTML exclusions in both packages. Both archives passed GNU tar verification including the hidden files. The eight-profile regression checks reject mismatched tuples, manifests and archives; corrupt or missing/extra archive entries; and incorrect JavaScript content types even when the bytes match. The rollback manifest remains byte-identical to the prior release.

## Proposed non-deploying Linux validation

In a fresh Linux checkout of the exact reviewed proposal with full Git history, Node 24, Python 3.12 and GNU tar:

    git rev-parse HEAD HEAD^{tree}
    git check-attr eol -- tools/pages-publication/production-pilot-customer-delivery-staging.json
    node --test tools/pages-publication/manual-cutover.test.mjs
    bash tools/pages-publication/rehearse-customer-delivery-release.sh "$RUNNER_TEMP/customer-delivery-proof"

Verify runner identity, both manifests and archive receipts, projected public delta, and both loopback audit reports. Retain the evidence directory only, not the packages or archives, in an ordinary validation artifact. Creating a hosted handoff and its trigger requires separate admission. Reuse the [accepted browser staging evidence](https://github.com/hfabro/operations-automation-portfolio/blob/161e46a7c2e691ffc1db6d555b0dbce649345424/tools/pages-publication/customer-delivery-staging/README.md), including local cache transitions. Loopback does not prove Pages artifact transport, live MIME or actual cache freshness.

After an owner-approved cutover, verify both live module content types, ordinary entry from fresh and previously primed browsers, both shipping decisions and return navigation. If separately authorized rollback is needed, use the exact 378-file tuple and confirm both customer-delivery URL forms are gone while the delivery-risk exercise still runs. No PR, hosted validation, activation, production changes or deployment in this proposal.

Next owner: Codex, for independent review.
