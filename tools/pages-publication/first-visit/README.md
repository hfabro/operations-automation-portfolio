# Portfolio first-visit navigation candidate

Scope: [control decision 7e3553a](https://github.com/hfabro/operations-automation-portfolio/commit/7e3553afd9f3220eb6c293ad145d37c73fcfd750).
Base is the live Increment 6 merge `725d05a366faddd967b112860711ba9bd3a54897`. This is an isolated review candidate, not a release profile or deployment.

- Home, Work and Demos launch production directly and link separately to the enterprise overview. Home retains its service, résumé, contact and separately labeled 3D facility destinations. The Demos challenge link keeps its original anchor. The mounted overview comes from the generated static markup.
- The planning page links the four exercises without carrying over state. The delivery-risk result links to customer delivery after either choice; no-script readers have an ordinary link and return route. Both choices start the same fixed shipment exercise. Confirming the partial plan ships zero; dispatch records 18 once and leaves six backordered. The hold and detailed reconciliation stay intact.
- [Exact public path, hash and byte delta](public-delta.json): 381 files and 62 visitor pages; no adds or removals, 39 changes and 342 identical, +1,711 net bytes. Of the 39 changes, 28 existing BI/enterprise entry files only repoint to the new content-versioned bootstrap. BI source, Approach, exercise models, route catalog, sitemap, release workflows and source allowlists did not change. The package still excludes the same 20 authoring/test HTML routes.

## Reproduce

Run from the repository root with Node and Playwright Chromium installed. The servers run on loopback.

```sh
node tools/validate-site.mjs
node tools/aster-enterprise/build.mjs --check
node tools/build-bi-pages.mjs --check
node tools/guided-experience/cf02-generate-views.mjs --check
node tools/test-bi-page-build.mjs
node tools/test-card-links.mjs
node --test tools/test-sitemap.mjs tools/aster-enterprise/catalog.test.mjs tools/guided-experience/cf02-routes.test.mjs tools/aster-enterprise/production-pilot/model.test.mjs tools/aster-enterprise/production-pilot/delivery-risk/model.test.mjs tools/aster-enterprise/production-pilot/customer-delivery/model.test.mjs

node tools/pages-publication/build.mjs "$(git rev-parse HEAD)" /tmp/first-visit-candidate --pilot-customer-delivery-staging
node tools/pages-publication/build.mjs 161e46a7c2e691ffc1db6d555b0dbce649345424 /tmp/first-visit-rollback --pilot-customer-delivery-staging
node tools/pages-publication/verify.mjs /tmp/first-visit-candidate --pilot-customer-delivery-staging
node tools/pages-publication/first-visit/browser.cjs /tmp/first-visit-candidate /tmp/first-visit-rollback
```

## Observed here

Full site validator passed (82 source HTML pages and 15 demos); 49 model/catalog/sitemap/route tests passed. Aster, mounted view and BI projections matched. The card-surface, separate-link, keyboard and no-script regression passed. The filtered HTTP audit passed 497 probes, including authoring exclusions and public module MIME.

Chromium 158.0.8127.0 on Linux: one link activation from each entry, ordered Home keyboard traversal, four pilot links, both delivery-risk finishes, Tab from the focused result heading to its next-exercise link, the fixed shipment fixture, confirmation/dispatch/hold/reset and no-script links in both directions. Touch emulation at 320 and 390 CSS px exercised both paths without page-level overflow. The retained-cache loopback rehearsal changed from live Increment 6 to the candidate and back by normal navigation after simulated HTML expiry (3 s HTML, 600 s modules), without a cache clear. It observed the new bootstrap, mounted view and both exercise module requests. The rollback package rebuilt to the existing Increment 6 digest.

This is automated engineering coverage, not first-time visitor comprehension, physical-device or native assistive-technology acceptance. Firefox/WebKit and live cache behavior were not newly measured. No visitors were recruited, and nothing was deployed.

**Next step owner: Codex.** Independently review the isolated branch, exact delta and evidence. No PR, hosted run or release authorization is implied.
