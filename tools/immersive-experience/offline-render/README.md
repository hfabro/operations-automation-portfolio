# Offline industrial asset rendering proof
Original conceptual pump assembly, independently fictional. Not canonical Aster Works geometry, an engineering model, or a production asset. No employer inputs, external assets, runtime packages, or image generation services. C++17 uses analytic primitives, median-split BVH, pixel-seeded sampling, procedural material grain, three sampled area lights, shadow tests, one secondary reflective bounce, transparent background with shadow alpha. This is a small illustrative renderer, not a physically validated path tracer or million-triangle benchmark.

## Reproduce (personal Linux environment)
```
g++ -std=c++17 -O3 -pthread -Wall -Wextra -Werror render.cpp -o render
./render 1200 880 48 pump.pam
python encode.py pump.pam pump.webp
```
Encoding requires Python and Pillow with WebP support. PAM is intermediate; retain source and approved WebP, not large intermediates. The fixed pixel seeds remove dependence on thread scheduling; cross-platform byte equivalence has not been established. The output was generated with 5 CPU threads, 123 primitives, 63 BVH nodes, 48 samples/pixel and a measured 9.17 s wall time for rendering (one local run; excludes encoding). Final WebP 74,610 bytes; alpha extrema 0 and 255. SHA-256 6275b20a84b2a2ffa8ccdfcb918f903771d89eab84fae9e66533526e3338e084. Visual inspection completed; no browser or production acceptance. Not a claim of equipment accuracy or comparative visual parity with reference.
