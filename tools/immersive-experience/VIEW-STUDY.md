# Composition C and camera studies — 2026-12-13
Development-only visual exploration. Prior exact candidate b32a7299d64398bbc5a7a2c2dc500ae11fe84234. No production changes. Reuse the existing committed conceptual pump WebP; it is an illustrative object, not canonical Aster Works geometry. Composition C establishes a dark editorial palette, stronger typography and three direct native experience paths. No new dependencies or runtime business logic. Compare A, B and C before selecting a direction. C is intentionally dark; theme behavior and contrast require browser review.

## Reproduction
Build as in offline-render/README.md. The optional fifth positional argument after width, height, samples and output path is the camera preset: 0 (default original), 1 (reverse), 2 (detail). Other presets rejected. Only camera position, target and framing change. Geometry, material and shader definitions remain unchanged.
```sh
./render 1200 880 32 reverse.pam 1
python encode.py reverse.pam reverse.webp
./render 1200 880 32 detail.pam 2
python encode.py detail.pam detail.webp
```
Local compilation with original warnings-as-errors flags succeeded. Preset 0 at 48 spp reproduced the original 74,610-byte WebP SHA-256 6275b20a84b2a2ffa8ccdfcb918f903771d89eab84fae9e66533526e3338e084 exactly. Preset 1: 4.88 s, 66,764 bytes, SHA-256 fd2bb6efcae2261ceb8b80d2924751d51b5bd79295ca9d7b89d97131dd97c551. Preset 2: 11.31 s, 84,658 bytes, SHA-256 6548cc35ee21063b96a74ef88aa7a94b713356b09153e9de4c22c140f246f2ee. Both 1200x880, 32 spp, 5 threads, 123 primitives, 63 BVH nodes; alpha checks passed via existing encoder. Single measured runs, no comparative performance claims. Additional renders are reproducible studies and not tracked production assets.

## Visual proof and limitations
Offline composition C rendered with WeasyPrint 68.0 and rasterized at 96 DPI, with explicit desktop/mobile breakpoint rules, fixed page width, a simplified background override and viewport crop. This is NOT a browser capture or proof of responsive behavior. Paged layout wrapped navigation and issued font warnings; current visual proof cannot establish browser layout parity. Local interactive browser engines unavailable; previous administrator policy block not bypassed. No comparative reference screenshots available. No assertion of Fruup parity, validated equipment geometry or accessibility compliance. Preserve images outside Git as temporary QA; source is recoverable here. Next: approved interactive browser render, correct navigation/spacing, original material/geometry refinement, compare both benchmarks, retain direct routes and native workflows. CI does not replace visual review.
