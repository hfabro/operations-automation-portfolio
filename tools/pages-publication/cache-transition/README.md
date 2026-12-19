# Aster pilot · mounted cache-transition correction

[Director scope](https://github.com/hfabro/operations-automation-portfolio/commit/0256a722e55b3df7f5a77803198c5b89c1a2a138) · [prior staged failure control](https://github.com/hfabro/operations-automation-portfolio/commit/e3c3feead90960846f91510f415391242d85e748) · [original hosted run](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50445919147).

The generated overview bytes are unchanged from the accepted staging candidate. The bootstrap now loads `factory-views/overview.js?v=589025bc4ef1895a`. The resulting bootstrap content digest changes its one shared URL from `?v=be86bfd58869eaca` to `?v=3c14ea00b361821a`, recorded in `tools/factory-bootstrap-path.cjs`. The BI and enterprise projections and all authored enterprise bootstrap references agree with that authority. Runtime pilot files, author/test exclusions, publication policy and workflow are unchanged.

## Exact public manifest changes

[Machine-readable path and byte delta plus cache observations](manifest-delta.json). The successor still contains 371 files and 59 visitor pages and has payload SHA-256 `5efadb4ecf2c9b9d5b1c0c5d5d1c71e2ebe89311749a216ee8a280e753c13e1b`.

- Relative to the accepted stage, **30 files changed and 341 remained identical**, with no additions or removals. The bootstrap changed only its overview import URL. Each of the other 29 files changed exactly one bootstrap reference: **15 factory HTML entry documents and 14 compatibility modules**. This includes 11 BI HTML documents, 11 BI compatibility modules, four enterprise HTML documents and three enterprise compatibility modules. The generated BI manifest also updates source hashes; it remains outside the public filter.
- Relative to the rollback package, **31 existing files changed, 336 are identical and four were added**, with no removals. The additional modified file is the previously admitted mounted overview containing the pilot link. The four pilot runtime files are identical to the prior staged candidate.
- Local staged traversal opened all 59 routes, rechecked CA-01 and résumé paths, and verified 450 HTTP probes including all 20 author/test HTML exclusions. The 367-file rollback still passes its current release manifest gate and 434 HTTP probes; the pilot route returns 404. The existing BI and enterprise generator checks, 15 direct entry and 14 compatibility identity checks, 11 focused unit tests, and general site validation passed.

## Same-origin cache proof

Chromium 158 used one loopback origin serving verified filtered packages. HTML was served no-store. For the two affected modules the harness set a simulated private 600-second lifetime and kept the full query in the cache key. These are test settings, not claims about browser/CDN headers in production.

1. Fresh and repeat-warm successor visits both exposed exactly one pilot entry after mounting.
2. With both rollback modules warmed, the old staged source still **lost the pilot link** after mounting, with no module network requests. This is the failure control, not a live result.
3. In a separate warmed session, normal navigation to the corrected package fetched **both new versioned module URLs**, showed one pilot link, and it opened the isolated simulation. Entering through Executive evidence and moving to the overview in the same mounted document also showed one working link, reusing the new cache entries.
4. Switching back to the exact rollback in that same browser context reused the original module URLs already in cache, removed the link and made the pilot route return 404. No cache clearing, reload workaround or cache-disabled navigation was used.
5. The no-script entry, baseline explanation and return link worked. Live Pages MIME and CDN behavior remain unverified.

## Reproduce

Build the exact successor and prior stage with `tools/pages-publication/build.mjs <SHA> <fresh output directory> --pilot-staging`. Build rollback source `7056c01fb1036b9292b6124e77016e40ba4b3f17` without the flag. Run `node tools/pages-publication/cache-transition/browser.cjs SUCCESSOR_OUTPUT ORIGINAL_STAGE_OUTPUT ROLLBACK_OUTPUT` with Playwright available and optionally `CHROMIUM_PATH` pointing to an installed Chromium binary. This is a local test only.

**Next step owner: Codex.** Independently review the exact candidate and its byte delta. No hosted rerun, PR, release profile, workflow, deployment or rollback is authorized here.
