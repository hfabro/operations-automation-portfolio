# Smooth-vessel and studio-reflection study
Development-only refinement of 02d6bb62c32ea4c6383ae92960aed10c16a6291d. Keep original skid recipe and renderer intact. This generator uses exact-match guarded substitutions; it is an experiment, not the eventual maintainable scene API. Replace stacked cylinder shoulder slices with analytic ellipsoids overlapping the cylinder body at tangential equators. Add neutral procedural studio environment and strip-shaped reflections, reduce ambient term and secondary reflection intensity. Not a physically validated BRDF/path tracer, not full GI or verified equipment geometry. No new dependencies or production runtime.
## Reproduce
From offline-render, with renderer blob 96175d9d85c1ce8df1ec917fd6720dd73862a388 and build_skid.py blob ca8839f9c7f2ab75293c95b454b09a6567493113:
```sh
python refine_skid.py build_skid.py render.cpp /tmp/refined.cpp
g++ -std=c++17 -O3 -pthread -Wall -Wextra -Werror /tmp/refined.cpp -o /tmp/refined
/tmp/refined 1000 760 24 /tmp/refined.pam
python encode.py /tmp/refined.pam /tmp/refined.webp
python -c "from pathlib import Path; s=Path('/tmp/refined.cpp').read_text(); Path('/tmp/geometry-test.cpp').write_text(s[:s.index('int main(')] + '\\n' + Path('ellipsoid-test.inc').read_text())"
g++ -std=c++17 -O3 -pthread -Wall -Wextra -Werror /tmp/geometry-test.cpp -o /tmp/geometry-test
/tmp/geometry-test
```
Local compile and five analytic ray/normal tests passed (external hit, internal exit, third axis, tangent, miss). Two single-run renders 4.74 and 4.31 seconds; 314 primitives, 243 BVH nodes, five threads, 24 spp, 1000x760, RGBA WebP 79,636 bytes, alpha extrema 0/255. Byte-identical repeat SHA256 07c810bb36d90e23a6a41db666384229a78baa1bb92224049a566e05d0597844. Original 380 primitives/79,220 bytes; 17.4% reduction in primitive count is not a general speedup claim. Visual comparison of same-camera outputs shows smooth shoulders and more defined reflections; geometry remains simplified and lighting heuristic. Experimental image not tracked; regenerate from sources. Comparative reference captures, browser integration, continuous scene architecture, independent acceptance remain open. PR97 remains pinned to 99ac04371da7d35996ed99ca636805001f35ead0 while standard validation runs. No deployment.
