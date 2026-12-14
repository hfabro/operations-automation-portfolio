# Bright home integration I3 — candidate contract

**Historical integration contract.** Selected asset recipes and boundaries below remain reproducible source records. For subsequent design decisions use [Alloy & Current](ALLOY-CURRENT.md), the [current creative contract](CONTRACT.md) and [state](STATE.md). The earlier bright-stage aesthetic is not the controlling palette; no old checkpoint authorizes a release.
Baseline main 69b8a3d91b2cbf42d1f8aaeaa98f5aa7811bcef5, tree 7a366c6cfed55fc0215e13df562ca5a42078128f; immediate rollback is this exact main revision if later released. Select D7 study 5a95560501054889f580a69e25a8a3c9643fde93, integration dedccd825a9cbb111b635fa7c1d560da58cd90a0, tree 18fa6f14141b587c271a551759c6ebd7c6134ee0. Hosted D7 visual run 49147537908 passed 24 scoped Chromium cases, including two gallery views/keyboard in six D cases. Artifact 16690740256, 26 screenshots, verified SHA-256 884eb901d602ce5b42d2c9a966f3bb5cc1b0dfed24aaa909eea8598b179b26e4. Actual alternate desktop gallery capture inspected. This does not validate production homepage integration or benchmark parity.
Integrate only selected assets, source recipes and native HTML/CSS into original home on a new main-based branch. Keep unchanged professional positioning, career facts, metadata, CSP, theme persistence, original native Aster Works capture and href, all original IDs and destination hrefs, review paths, evidence measures, gallery filters, connected BI, résumé, contact and application engines. Original hero native anchor stays present in default selected asset panel. Gallery is a separately labeled editorial illustration, not the canonical Aster Works model or employer site. No new runtime dependencies, external requests, JS or GPU work. New images total 289,278 bytes encoded (60,116 + 113,130 + 116,032); lower gallery and nondefault preview images marked lazy; actual transfer must be measured. Bright stages retain color even when user chooses dark shell; verify contrast and continuity. Keep existing source recipes in tools/immersive-experience/offline-render; do not admit discarded prototype HTML, older binaries or historical screenshot workflows. Preserve original PRs #97/#98 as recoverable experiments.
## Reproduce selected assets
From tools/immersive-experience/offline-render, Python/Pillow 12.3.0 with libwebp 1.6.0, g++ 14.2.0:
```sh
python refine_skid.py build_skid.py render.cpp /tmp/refined.cpp
python remove_baked_shadow.py /tmp/refined.cpp /tmp/clean.cpp
python studio_materials.py /tmp/clean.cpp /tmp/studio.cpp
g++ -std=c++17 -O3 -pthread -Wall -Wextra -Werror /tmp/studio.cpp -o /tmp/studio
/tmp/studio 1000 760 64 /tmp/studio.pam
python encode.py /tmp/studio.pam /tmp/skid-studio.webp
python build_gallery.py /tmp/studio.cpp /tmp/gallery.cpp
python gallery_views.py /tmp/gallery.cpp /tmp/views.cpp
g++ -std=c++17 -O3 -pthread -Wall -Wextra -Werror /tmp/views.cpp -o /tmp/views
/tmp/views 1100 760 24 /tmp/gallery.pam 0
python encode.py /tmp/gallery.pam /tmp/industrial-gallery.webp
/tmp/views 1100 760 24 /tmp/alternate.pam 1
python encode.py /tmp/alternate.pam /tmp/industrial-gallery-alt.webp
```
Expected SHA-256 studio fe84478a320111f14025410351ccf08f1ec807583c7fda240ac761973bd5d398, gallery 57cd05bf738ba31eccdc9455904f2ae821033ef76c8900b0ec3f07a46f52e7f2, alternate e09efafdd0d049dfc74c69a7afd8d47a4aae9a3bd49b148acfc6e6b3aeb06a0b. Exact selected blob identity from D7. Gallery default repeat verified locally, alternate and 64 spp studio repeat and cross-platform reproducibility unverified. Heuristic shading, simplified fictional geometry, guarded recipe substitutions; not physically accurate, not canonical facility geometry. 
## Acceptance
Run standard six hosted jobs unchanged; focused browser diagnostics on real served homepage (all perspective states, both angles, keyboard, themes, no-script, axe screening, viewport, asset payload and lab LCP/CLS); verify direct native destinations and retention, actual captures at 1440/390 and 320 reflow. Comparative matched reference renders, visual gap resolution, independent human/physical-device/accessibility acceptance, confidentiality, exact integration tree, rollback and owner release approval remain mandatory. No release authorization. Do not merge speculative studies; no production changes without approval.
