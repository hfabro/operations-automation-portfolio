# Filtration-skid procedural asset study
Development-only successor to PR97 candidate 99ac04371da7d35996ed99ca636805001f35ead0, isolated on design/filtration-skid-study to avoid cancelling its running standard CI. Source-only experiment. No production changes. Original fictional concept, no canonical facility relationship, engineering dimensions, numeric gauge readings or equipment performance assertions. Reuse the existing renderer's intersection, BVH, lighting and encoder implementation; generate a disposable C++ translation unit with an alternate procedural scene and camera. Do not maintain generated renderer or commit large raw intermediates. Before use in production refactor the scene interface, remove brittle textual source substitutions, use continuous rounded geometry and improve material/lighting fidelity.

## Reproduction (run from offline-render/)
```sh
python build_skid.py render.cpp /tmp/skid.cpp
g++ -std=c++17 -O3 -pthread -Wall -Wextra -Werror /tmp/skid.cpp -o /tmp/skid
/tmp/skid 1000 760 24 /tmp/skid.pam
python encode.py /tmp/skid.pam /tmp/skid.webp
```
Input renderer Git blob 96175d9d85c1ce8df1ec917fd6720dd73862a388; generator Git blob ca8839f9c7f2ab75293c95b454b09a6567493113; g++ 14.2.0, Pillow 12.3.0/libwebp 1.6.0. Two local executions: 4.72 and 5.05 seconds respectively, first using original renderer, second using exact updated renderer. Both: 380 analytic primitives, 255 BVH nodes, five threads, 24 spp, 1000x760, 79,220 bytes RGBA WebP, alpha extrema 0/255 verified by encoder. Byte-identical output SHA256 49f94500632e11626f55f96c93137a374bcb108fb9e866af93a6abf4d3830cdb. No cross-platform reproduction claim. Image not committed: reproducible study only; retain scene source, not unaccepted output. Limitations: stepped shoulders, simplified flange/valve/instrument geometry and direct lighting; no photorealistic parity claim. No website or browser integration yet.

## Prior candidate visual evidence
Run 49140033569 passed 18/18 scoped Chromium cases, 12 stable PNG captures, matching desktop light/dark facility probe, integration 7686646e4bc9322afd524f578c69d7ff6127df8a tree 630062da38c1bb353a85a3e8c448fdeb2dc1f4b9 identical to candidate. Artifact 16686857049 digest SHA256 d59ad278866c316c54d0cab0f99e4e2bd218ecabb0823d0d6f97e1efbc646dae verified on download; corrected desktop dark facility image visible. Standard run 49140033591 still in progress at inspection (two jobs passed). Do not supersede PR97 until that evidence is collected. Comparative reference screenshots, independent human acceptance and real-device accessibility remain outstanding.
