# Aster Works Living Plant: live release receipt

- PR #146 merged as `dc65e2f67e153f7f2a53b3b7d48dd0b4c84fbc6f`, tree `688cc374a2866a6b2bd510774a73c9c5d86121b9`. Required PR and main validation passed 12/12 each: runs [50663381846](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50663381846) and [50665811447](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50665811447).
- Following owner approval, the protected Pages environment published the verified artifact in [run 50668016668](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50668016668), deployment 8709916463. The package, deploy, and live verification jobs succeeded on the single workflow run. Source `be9c95b9b1d08e1ab577bceed491c99f75556a06`; 393 files; payload `149776253860855c012da369b08fc11273c712f61d5e498db0078cb5ac2c7024`.
- The [live audit](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50668016668/artifacts/17382737985) matched 393 files, 45 aliases and 20 exclusions on probe 3, with all four simulator entry URL forms and versioned Home stylesheet verified. Each of the first two probes recorded one transient 503 on a different unchanged resource. There was no redeployment.
- Independent live Chromium smoke passed at 320, 390 and 1440 px for homepage CTA visibility and contrast after stylesheet load, the 06:00 full shift and 09:30 guided start, 3D and no-WebGL paths, Batch 4 decision/journal/reset, and native return links without JavaScript. An initial test sampled the homepage before its stylesheet loaded; the settled check passed without a code change. Physical Safari and live returning-browser cache behavior were not tested.
- The previous exact 381-file Cards package remains the pinned rollback. Neither rollback nor unrelated CA-01 or PR #127 work was touched.

**Next step owner: Dot.** Release validation is complete. No further changes are queued.

