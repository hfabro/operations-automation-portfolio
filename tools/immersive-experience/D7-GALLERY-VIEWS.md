# D7 — two consistent editorial camera views
D6 candidate 33a00f7de74b5c086af12d59444eb3e947abcc2a, integration fbd193e57f4e5f29179653a674eb1debf627e549, matching tree be46390c017505162a3b1bf83061cd73273340b1. Hosted run 49146671258 passed 24 scoped Chromium cases. Artifact 16690031407 SHA-256 f4abec99b9f35a75986239d2973a3ecfcff1207f393f0328e6538efc0bdc5c26 verified after download, 24 screenshots. Desktop opening and mobile full-page inspected; action bottoms 780/743/748px at 320/390/1440 widths. New gallery and hero visible. Comparative reference parity remains unverified.
D7 preserves D6's opening exhibit, narrative and native routes. Add an independent gallery radio group to switch the original fictional exhibition illustration between two front camera angles. No geometry, material, lighting or model changes; not live equipment states or canonical Aster Works geometry. The alternate is an offline WebP; one additional 116,032-byte asset, no extra runtime dependency or GPU computation. Both assets may load on initial navigation; quantify actual transfer at production acceptance. Preserve keyboard, selected-state underline, responsive image framing, reduced motion and static fallback. Capture extends existing 24 cases to both gallery views and radio arrow keys, verifies source and frame containment, retains original view for prior motion probes, and adds alternate gallery captures at 390/1440 light.
## Reproduce
Generate gallery.cpp exactly as D6; from offline-render:
```sh
python gallery_views.py gallery.cpp views.cpp
g++ -std=c++17 -O3 -pthread -Wall -Wextra -Werror views.cpp -o views
./views 1100 760 24 original.pam 0
python encode.py original.pam original.webp
./views 1100 760 24 alternate.pam 1
python encode.py alternate.pam alternate.webp
```
Local compile succeeded. Default view reproduced original D6 WebP SHA-256 57cd05bf738ba31eccdc9455904f2ae821033ef76c8900b0ec3f07a46f52e7f2 byte-for-byte in 14.78s. Alternate render 15.34s; 442 primitives, 255 BVH nodes, 5 threads, 24 spp, 1100x760, alpha extrema 0/255, bbox (33,21,1067,668). Alternate SHA-256 e09efafdd0d049dfc74c69a7afd8d47a4aae9a3bd49b148acfc6e6b3aeb06a0b; blob 6fd9efdd885d95b50476256ed3124f996deda65d. Recipe exact blob ee41d34345b30df4e57b97bc6b91b29e3e5ba62e. Alternate repeat and cross-platform reproducibility unverified. Scene remains stylized. D7 browser run, manual inspection, matched reference review, accessibility and release acceptance pending. No production changes.
