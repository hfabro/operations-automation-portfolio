# Aster Works production pilot · staged handoff only

[Director scope](https://github.com/hfabro/operations-automation-portfolio/commit/b5d709e967895dc904356353b93c0427fff3f197) · [reviewed pilot](https://github.com/hfabro/operations-automation-portfolio/commit/9d36334d69d1c88be72f2f756aeb890321b3a1fa) · [machine-readable manifest delta and rollback proof](evidence/production-pilot-staging-delta.json).

The candidate is based directly on accepted main `9b8e7b1e3abef21b532a4dcfdb2e9b3ff5ab2d04`. The Aster Works overview offers **Try production planning at Aster Works** and identifies it as a separate, temporary simulation. Both the unenhanced page and the mounted overview project the same single link. The pilot is a normal navigation out of the connected factory, not a new mounted route or a shared journal. Its own Back to Aster Works link works without script. The pilot stays out of the sitemap. Without JavaScript, its heading, explanation, baseline completion times and return link remain available; interactive controls are hidden.

The three public runtime assets are byte-identical to the independently reviewed code and stylesheet. The generated launch document changes only visitor framing and return navigation. The canonical authoring source, tests, loopback server and this evidence remain under `tools/`. No visitor data, tracking, storage, exports, or external assets were added.

## Package and boundaries

- **365 existing files byte-identical; 2 modified:** the Aster Works launch HTML and its generated mounted overview module. The first trial found that the linked static entry disappeared after the mounted view loaded; regenerating the overview fixed it. No CA-01 change.
- **4 files added:** `enterprise/production-pilot/index.html`, `model.mjs`, `pilot.css`, and `pilot.mjs` in that directory. No removed public files. **371 files / 59 visitor pages**.
- Candidate payload SHA-256: `6110660af02c9b65f9d1dcaf7da2f7a8217af74e95fb2ca7d5b6d9525caaed15`. The stage policy digest covers the exact production allowlist bytes followed by the exact staging overlay bytes. The default allowlist, manual release gate, deployed workflow and all approved profiles remain unchanged. The default builder refuses the new route and the existing release gate refuses this staging manifest.
- Local HTTP verified every listed file and directory alias against the manifest: **450 probes**, including the original 19 author/test HTML 404s plus the new pilot's author copy, and explicit 404 checks for non-visitor authoring paths, tests, evidence and release tooling. The staged `.mjs` files served with JavaScript MIME. WebKit, Firefox and Chromium exercised the staged pilot across 320, 390 and 1440 px: on-time maintenance, delayed-kit hold/revision, work/verification, both operator alternatives, keyboard gates, reset, no-script, and storage/asset isolation. The staged Chromium portfolio pass opened all 59 routes, exercised entry with and without script, and rechecked CA-01 and résumé smoke paths. All ten model tests passed. These are local checks, not hosted release or device evidence.

## Build and review the exact candidate

Run from the isolated candidate checkout. Keep outputs outside the repository.

```sh
node tools/aster-enterprise/build.mjs --check
node tools/guided-experience/cf02-generate-views.mjs --check
node tools/pages-publication/build.mjs "$(git rev-parse HEAD)" /tmp/aster-stage --pilot-staging
node tools/pages-publication/verify.mjs /tmp/aster-stage --pilot-staging
node tools/pages-publication/browser.cjs /tmp/aster-stage --pilot-staging
node tools/pages-publication/serve.mjs /tmp/aster-stage
```

Open the printed loopback URL and use the Aster Works entry. For focused browser verification, pass the exact loopback `…/operations-automation-portfolio/enterprise/production-pilot/` URL as `PILOT_STAGE_URL` to `node --test tools/aster-enterprise/production-pilot/browser.test.cjs`. Use `BROWSER_ENGINE=chromium|firefox|webkit` and the documented Playwright setup. The staged manifest is emitted as `manifest.json` outside `site/`, with the exact source and tree.

## Verified filtered rollback

Use the existing `strategy-clarity-release` profile, not branch-root publishing. Its already approved content source is `7056c01fb1036b9292b6124e77016e40ba4b3f17` and payload SHA-256 is `e2890e7440fde6fec95460265fee40774be66050d8cfa21758852f44fab209d6`. Rebuild with the default policy, with no staging flag. The exact manifest passed the current manual release gate. Locally verified all 367 regular archive members, both required hidden files, all 58 browser routes, and 434 HTTP probes including the pilot route and original 19 tool-page exclusions returning 404. The archive test was local; no live rollback was needed or executed. Any actual rollback still follows the owner-only gate.

**Next step owner: Codex.** Review the exact candidate, manifest and scope before admitting hosted validation. A later release package must separately verify the hosted MIME type, cached and fresh mounted overview behavior, the fixed-size release and archive gate changes, and an approved publication profile. Do not run the existing workflow with this staging archive.
