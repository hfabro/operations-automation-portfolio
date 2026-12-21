# Larger mobile preview: merge-only handoff

PR #151 merged at 683aed2f81606885f4097d8807722177bfa19e6b, tree 177da647ee9f215d58b894c4494264f5cbfef16d. [Post-merge run](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50697431514): all 12 jobs passed on attempt 1; no release dispatched.

- Exact candidate payload SHA-256 a43e1fb1dd5510090460e73f4145c0b23870da2c79ecbab8754b01e193d72914. Manifest SHA-256 c951b146fe11f4b9dc8db5de375b538ec7aaaacd70208874325676ecc0753db0.
- Exact rollback is still-live deployment 8713366445, source 049b2333324a6f9681326aa2d7aae73738d3607e, profile portfolio-home-focus-release, payload SHA-256 e5904040f6b09b8f96a6a6277a2453f883157b7eecd2cf26d92163935e1851ef and manifest SHA-256 dbe7dd94b4b0cb8fb91c06250795bba69b1e50600ac7449bdedcbfc5fc9a006e.
- Both rebuilt GNU tar packages validated (397 files, 63 visitor HTML pages, 20 excluded authoring and test pages). The only published file delta is index.html and assets/living-plant-preview.css. The candidate references the stylesheet with v=7d786dd6e4295638.
- In one simulated 390 px WebKit session using the exact packages, the preview changed from 183 to 352 CSS px without clearing the cache. Rollback restored 183 px. The video and desktop layout are unchanged. This was a local rehearsal, not a claim about live Pages caching.

The production site has not changed. No release profile or hosted packaging validation was started. Any deployment needs its own owner decision.
