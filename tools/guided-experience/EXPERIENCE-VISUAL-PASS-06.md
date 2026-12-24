# Experience visual pass 06 - native workplace furniture

Private parent 25d2ac744d3a67201657b5a8982fe2846b2284b4. This is actual native Three.js geometry, not a still picture. The generic furniture is original procedural artwork: desktop edge trim, four-leg metal frames, monitor and stand, keyboard and mouse, upholstered chair back and seat, arms, five-spoke bases and casters, conference table legs, and cabinet doors and pulls. All are visual representations of existing fictional furniture. No new furniture records, facility details, occupancy assumptions, floor geometry, placement, costs, clearance rules or approval authority were introduced.

The existing renderer retains demand-driven framing, shared materials, geometry disposal, Plan, and fallback. Selectable instance groups stay distinct, while decorative instances are merged by material and geometry type. Added shared cylinder geometry is disposed on cleanup. Existing cached Three.js r187 and esbuild are unchanged. Updated the cache-version chain through the native editor.

## Validation
- All 42 workplace model tests and 3 CF01 visitor boundary tests passed.
- Six native Chromium, Firefox and WebKit desktop/phone decision cases passed, all with actual WebGL. All three no-WebGL tests passed; scoped accessibility checks passed. Matched captures taken in Chromium with the same existing selected fictional option.
- Canonical pinned build and byte check passed. SHA256 f04baa536d2354d11274d1d9a18f8d51f762fef34b88cd2c2a6e61121b72ed95. Raw 587465 bytes, gzip 153708.
- Comparable local Edge renderer instrument readings (same 1440px viewport, DPR 1, existing guided decision and camera sequence; 12 alternating orbit updates):

| Metric | Parent | Candidate |
|---|---:|---:|
| Draw submissions, framed | 24 | 27 |
| Triangles, framed | 15036 | 97980 |
| Geometry resources | 1 | 2 |
| Texture resources | 3 | 3 |
| Median CPU submission measurement | 0.60ms | 0.80ms |
| Extra frames during 500ms idle | 0 | 0 |

The triangle increase is intentional visual detail; the merged groups keep submissions bounded. CPU submission timing is NOT GPU frame latency or physical handset performance. Native device and assistive technology validation remain open. Baseline bundle from the extracted earlier review matched the parent Git blob. The first benchmark attempt queried the stage ahead of native activation; final script waits for the actual canvas and produces matched results. Reproduce using workplace-furniture-render.cjs and the separate baseline/candidate route roots. The model, spatial source, fixture and wall geometry are unchanged.

No production change, push or public preview.
