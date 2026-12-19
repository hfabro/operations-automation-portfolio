# Increment 5 · Isolated visitor staging

[Approved staging scope](https://github.com/hfabro/operations-automation-portfolio/commit/3bca25e2ff41d969218771051b2be8480ceae165). This extends the independently reviewed authoring commit `2bc5d9045974768c3f0d2367e1062fa645d48b94` and does not provide release eligibility.

The existing disruption exercise links to **Compare options when delivery is at risk**, which starts a separate temporary session and links back. The visitor template explains the task with or without JavaScript, and the no-script path cannot record decisions. There is no record transfer. The existing pilot entry, controls, styles, modules, and shared factory navigation remain intact.

## Package and rollback

- Stage: **378 files, 61 visitor pages**, and 20 author/test HTML exclusions. Payload SHA-256 `1c59419fa3a3300a4b5a927ab06fb810301c6f2efffd955bda85ac7ae5e04d07`. Staging policy SHA-256 `022a29cba5482495386ff0f68a515b235c0dcf0d754d4a1d54265c61992556fe`.
- Added only `enterprise/production-pilot/delivery-risk/{index.html,model.mjs,view.mjs}`. Both modules are byte-identical to the reviewed authoring source. The page reuses the disruption stylesheet and the modules import the existing disruption and original pilot models. The new route is audited, noindexed and outside the sitemap.
- Changed only `enterprise/production-pilot/disruption/index.html` and `enterprise/catalog-v1.json` among existing public files. No removals; 373 other public files are unchanged. CI has a narrow JavaScript MIME rule for the two new modules, not for arbitrary or authoring modules.
- Immediate rollback is the current `aster-production-disruption-release`, source `ed74b4beaf72b98aaa88894f3804b5e0839d6e26`, 375 files / 60 pages. Its exact payload remains `d76f86af918adf4bddb12260d5fc00d4295b115f752fcc55d1d74f28f163d01e`. Existing release profile definitions are unchanged.

## Reproduce the local evidence

From the repository root, set REV to the exact staging commit and WORK to an existing empty writable directory outside the checkout. Make sure the exact rollback source above is available locally.

    node tools/aster-enterprise/build.mjs --check
    node --test tools/aster-enterprise/catalog.test.mjs tools/test-sitemap.mjs
    node tools/pages-publication/build.mjs "$REV" "$WORK/stage" --pilot-delivery-risk-staging
    node tools/pages-publication/verify.mjs "$WORK/stage" --pilot-delivery-risk-staging > "$WORK/stage-http.json"
    node tools/pages-publication/release-package.mjs aster-production-disruption-release \
      ed74b4beaf72b98aaa88894f3804b5e0839d6e26 \
      d76f86af918adf4bddb12260d5fc00d4295b115f752fcc55d1d74f28f163d01e \
      "$WORK/rollback" "$WORK/rollback-http.json"
    node tools/pages-publication/delivery-risk-staging/verify-delta.mjs "$WORK/stage" "$WORK/rollback" > "$WORK/delta.json"

With Playwright 1.62.1, Chromium and axe-core 4.14.0 installed outside the checkout, set NODE_PATH to the dependency directory and optionally set CHROMIUM_PATH. Then run:

    DELIVERY_STAGE="$WORK/stage" DELIVERY_ROLLBACK="$WORK/rollback" \
      node --test tools/pages-publication/delivery-risk-staging/browser.test.mjs

The HTTP inventory checks 484 local staged responses and 469 rollback responses. Browser checks cover both decisions by keyboard on both the repository and filtered servers; positive JavaScript MIME and negative module routes; both decisions by touch at 320 and 390 CSS px; and no-script entry and return. Waiting preserves the 18 accepted units with six open in Assembly at minute 480 and no actual minute-525 result; the alternate path achieves 24 with Batch 4 inspected before Batch 3. The temporary session starts empty and issues materials once. The rollback exercise completes Increment 4 with 24 accepted at minute 375, while both delivery risk URL forms return 404.

The same-context cache fixture uses loopback HTML max-age=4 seconds for the existing disruption entry and max-age=600 seconds for the shared stylesheet and JavaScript. It checks the old entry before expiry, normal navigation to the new entry after expiry, and normal return to the old entry after rollback and expiry. It does not clear cache or force refresh. The local headers are not measurements of production Pages caching. No physical Safari, native assistive technology, outside visitor testing, hosted job, PR, or deployment is part of this work.

Next owner: Codex, for independent staging review.
