# BI first-visit landing candidate

[Admitted scope](https://github.com/hfabro/operations-automation-portfolio/commit/d6045a946821d814cea2874427845af97b9ab1bc). Isolated child of deployed main `8a75c1e9c66fc6c920d14ca494dbab0a0cef8223`. No PR, hosted validation, release-profile change, or deployment.

- **Start the machine-to-business workflow** leads the three native links. **View a completed example** keeps the guided review intent and guide fragment; **Review this session** keeps the current-source intent and guide fragment. With JavaScript on, the approved router consumes the query flags and retains the guide fragment. With it off, the exact native URLs remain usable and the static notice makes no claim about session state.
- The existing showcase controller reports **No records yet** only after validating the current session and distinguishes recorded activity from unavailable sources. The business models, storage policy, routing, evidence controls and management review logic were not changed. Reload still starts a new session. No example data is copied into the current session.
- [Exact public delta](public-delta.json): 381 files, 62 visitor pages; 33 public files changed, 348 unchanged, none added or removed, +1,351 bytes. Of the 33 changes, 28 are shared bootstrap reference substitutions only. The remaining paths are the BI landing HTML, its controller, mounted view, mounted dispatch module, and bootstrap. Controller preload and dynamic import, mounted dispatch and mounted view all use content-based keys. The rollback is the existing first-visit release, source `e18040b`, payload beginning `40750e62`.

## Reproduction and evidence

Run in the repository root with the existing Playwright and axe-core configuration:

```sh
node tools/validate-site.mjs
node tools/test-bi-page-build.mjs
node tools/guided-experience/cf02-generate-views.mjs --check
node --test tools/guided-experience/cf02-routes.test.mjs
node tools/test-bi-public.mjs --journeys-only
node tools/pages-publication/build.mjs "$(git rev-parse HEAD)" /tmp/bi-entry-release --pilot-customer-delivery-staging
node tools/pages-publication/build.mjs e18040b0e13cd9b3f5963d5a05b53e1f501bebf1 /tmp/bi-entry-rollback --pilot-customer-delivery-staging
node tools/pages-publication/verify.mjs /tmp/bi-entry-release --pilot-customer-delivery-staging
node tools/pages-publication/bi-first-visit/browser.cjs /tmp/bi-entry-release /tmp/bi-entry-rollback
```

Full source validator, three projections, eight route tests, 497 staged HTTP probes and 79 integrated BI checks passed. The integrated replay independently reconciled the exact populated journal evidence before and after visiting the completed example. The focused Chromium replay checked native link intent, desktop Tab order, 320/390 CSS px touch, 1440 px keyboard, exact guide mode, empty/current records, fresh reload, no-JavaScript entry, and a retained-cache transition forward and back without a forced reload. The loopback cache proof is not live-host behavior. No Firefox/WebKit, physical-device or independent first-time comprehension pass is claimed. Private walkthrough criteria are provided to the owner separately.

**Next step owner: Codex** to review the exact candidate.
