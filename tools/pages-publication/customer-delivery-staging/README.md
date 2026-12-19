# Increment 6 · Isolated customer-delivery staging

[Approved scope](https://github.com/hfabro/operations-automation-portfolio/commit/73a89e01982fc51753aad34830f4ba5d0dc1bcae). This staging-only successor uses the reviewed prototype fbfa62a. The delivery-risk page links to **Decide what to ship when the order is short**. The new session always starts with 18 accepted, six in Assembly, and zero shipped, regardless of the prior decision. The link back, explanation, and no-script fallback work without transferring data.

- **381 files, 62 pages, 20 author/test HTML exclusions:** adds customer-delivery index.html, model.mjs, view.mjs. Both modules equal the authoring sources byte for byte. The page reuses the disruption stylesheet and existing model dependencies.
- Only the delivery-risk entry HTML and enterprise route catalog change among prior public files; **376 unchanged**, none removed. The route has description metadata, is audited in the catalog, and intentionally remains noindex and absent from sitemap.xml.
- Exact staging payload SHA-256: `1750513297d214808b2705e238e47cc7de6df449275148a02e3755c1c974d339`. LF staging policy SHA-256: `68921ab1a2c230605c35e6e95fcdae8b700e9f0904f92725aa1efb1745af2fa1`.
- Immediate rollback is the already published 378-file Increment 5 release, source `5df0027f4c9fc3e797f916a15e85ef9b25677d0c`, payload `fa06d018071a8cda2fe039f8ef50a8891f4475e2a1cc9aca8fb08767b80af6db`. Its exact manifest remains unchanged. Existing release profiles are untouched.

## Reproduce

From the repo root, set REV to the exact candidate and WORK to an existing empty directory outside the checkout:

    node tools/aster-enterprise/build.mjs --check
    node tools/validate-site.mjs
    node --test tools/aster-enterprise/catalog.test.mjs tools/test-sitemap.mjs
    node tools/pages-publication/build.mjs "$REV" "$WORK/stage" --pilot-customer-delivery-staging
    node tools/pages-publication/verify.mjs "$WORK/stage" --pilot-customer-delivery-staging > "$WORK/stage-http.json"
    node tools/pages-publication/release-package.mjs aster-production-delivery-risk-release \
      5df0027f4c9fc3e797f916a15e85ef9b25677d0c \
      fa06d018071a8cda2fe039f8ef50a8891f4475e2a1cc9aca8fb08767b80af6db \
      "$WORK/rollback" "$WORK/rollback-http.json"
    node tools/pages-publication/customer-delivery-staging/verify-delta.mjs "$WORK/stage" "$WORK/rollback"

Use Playwright 1.62.1 and Chromium installed outside the checkout; set NODE_PATH to those dependencies and CHROMIUM_PATH if needed.

    CUSTOMER_STAGE="$WORK/stage" CUSTOMER_ROLLBACK="$WORK/rollback" \
      node --test tools/pages-publication/customer-delivery-staging/browser.test.mjs

The full validator covered 82 source HTML pages and 15 demos; 22 catalog and sitemap tests passed. HTTP verification checked 497 staged and 484 rollback responses. Both browser paths begin at the actual link, after a prior Increment 5 decision, and verify confirmation alone ships zero. Partial dispatch ships 18, leaving six backordered; hold reserves 18, leaves 24 open, and records zero shipped. Both servers verify keyboard and exact module MIME, plus unknown and author-only modules as 404. Filtered checks cover touch at 320/390 CSS px, reset/reload and no-script return.

A same-origin Chromium session retained old entry HTML before expiry and acquired the new entry after expiry without hard refresh. The reverse transition restored Increment 5; its alternate scenario completed, and both customer-delivery URL forms returned 404. The loopback harness uses a simulated four-second entry HTML freshness lifetime and 600-second module/CSS freshness; this is not production cache evidence.

No PR, profile change, hosted run, deployment or outside testing. Codex owns independent staging review.
