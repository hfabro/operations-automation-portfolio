# Aster Works Increment 4: isolated visitor staging

[Approved staging scope](https://github.com/hfabro/operations-automation-portfolio/commit/93ce8cb9616b280b3374db03bd177f77f33b0e75). This is a non-deploying prototype, not a release profile. It is based directly on the reviewed authoring prototype 7d798e1. Build outputs, browser state and test tools are not published.

From the pilot, **Try a disruption after batch release** launches a fresh, separate session at enterprise/production-pilot/disruption/. A normal link returns to the existing pilot without transferring any state. Without JavaScript the link, scenario explanation and return work; there are no active exercise controls. The new route is audited in the enterprise catalog, noindexed and out of the sitemap. Reviewers can run the original pilot and the new exercise independently.

## Exact package and immediate rollback

- Add index.html, model.mjs, preview.css and view.mjs under enterprise/production-pilot/disruption/. The three non-HTML assets match reviewed authoring source bytes. The modules import the same public pilot baseline by relative path.
- Change only enterprise/production-pilot/index.html (one link) and enterprise/catalog-v1.json (one route). The 369 other existing public files, including the existing pilot JavaScript/CSS, overview and bootstrap, are unchanged. Stage: 375 files / 60 visitor pages / the same 20 author/test HTML exclusions.
- Immediate rollback is the currently deployed 371-file / 59-page aster-production-pilot-release, not the older 367-file rollback. It retains the original pilot and returns 404 for the new exercise. Both existing release profiles and policy files are unchanged.
- The additional staging flag selects exactly four files using its separate policy. The strict release wrapper does not accept the flag, the new stage tuple or its manifest as a release. The original stage mode still rejects the four new paths when given this candidate.

## Reproduce

From the repository root, set REV to the exact committed candidate and WORK to a fresh writable absolute directory **outside** the checkout:

    node tools/pages-publication/build.mjs "$REV" "$WORK/stage" --pilot-disruption-staging
    node tools/pages-publication/release-package.mjs aster-production-pilot-release \
      e0b24eb5ea7538263a11a30d35787b94c0b8d46c \
      94d939346e97a1148779b5b794b3ff6f2dec167f2e0139b5adc175e5839f5e43 \
      "$WORK/rollback" "$WORK/rollback-http.json"
    node tools/pages-publication/verify.mjs "$WORK/stage" --pilot-disruption-staging > "$WORK/stage-http.json"
    node tools/pages-publication/disruption-staging/verify-delta.mjs "$WORK/stage" "$WORK/rollback" > "$WORK/delta.json"

Use Playwright 1.62.1 and axe-core 4.14.0 installed outside the checkout. Set NODE_PATH to their node_modules and optionally CHROMIUM_PATH to an installed Chromium:

    DISRUPTION_STAGE="$WORK/stage" DISRUPTION_ROLLBACK="$WORK/rollback" \
      node --test tools/pages-publication/disruption-staging/browser.test.mjs

To open a local staged preview, run the following command and open the printed project URL with enterprise/production-pilot/ appended:

    node tools/pages-publication/serve.mjs "$WORK/stage"

The browser cache fixture uses the same loopback origin and context, with the pilot entry HTML private max-age=4, must-revalidate; other HTML no-store; and CSS/modules private max-age=600. The already rendered page and a normal HTTP cache hit may legitimately omit the entry before the old HTML expires. Normal navigation after expiry gets the revised entry. The reverse transition likewise waits for the staged entry HTML to expire before navigating back; the new exercise is 404 after rollback. No hard refresh, cache clearing or cache disabling is used. This is not measured live CDN behavior or a promise about Pages expiry.

Model, keyboard, touch layout at 320/390 CSS px, and automated accessibility are local checks. Physical Safari, native assistive technology and first-time visitor acceptance are separate. No outside testing, PR, hosted workflow or deployment is authorized.
