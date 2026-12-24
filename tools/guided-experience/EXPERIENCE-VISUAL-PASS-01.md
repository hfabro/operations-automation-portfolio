# Experience pilots: visual pass 01

Private baseline: 4c55a0e6eb728bfb199fe5feaa9302cf6e8d7095 (all 17 interaction pilots). No public release.

## Art direction
The image illustrates the actual role and working surface, not the live evidence. Replace primitive desk/station illustrations with coherent material-led industrial photography in Alloy & Current tones. Keep evidence and controls as native DOM and source-model values. Avoid visually duplicating the same workstation as two distinct pieces of equipment. Do not fabricate literal industrial records, equipment readings, facility layouts or employer identifiers.

| Experience | Asset | Dimensions | Bytes | SHA256 |
|---|---|---:|---:|---|
| Contractor dispatch | demos/contractor-intake/art/service-desk.webp | 920 x 613 | 57140 | 0c67966292cd902622265e51517e522dd78f42b2185840ee91c5cf7327f2def0 |
| Condition-to-Action | demos/condition-to-action/art/packing-workstation.webp | 1000 x 667 | 63466 | 6babf5f30159d7bf3f79dac74f22c3a4ebd51b8b72f505b6ed53bfc802143f44 |

Provenance: original generated editorial imagery via built-in image generation; no third-party reference photo, real workplace, logos, readable documents or external asset. Prompt themes: realistically scaled factory service coordinator desk, clipboard, neutral industrial office; separately, realistic packing workstation, blue tote, generic blank document holder, scanner and carton. Resized and encoded as WebP quality 82 using Pillow. Native application loads each independently; private single-file reviews inline the assets only for offline use. Images are decorative; the authoritative scenario records are adjacent semantic DOM. No new dependencies.

## Qualification and review
- Source/model modules unchanged; only scoped HTML, CSS, new images, and private review-export support.
- Exact baseline and candidate portable exports compared at 390 and 1440 CSS pixels in offline Edge Chromium with reduced motion. All eight render checks passed; inspected image decode, no page errors and no horizontal overflow. The phone station photo increases workspace height modestly; decision controls remain in native order.
- Reproduction: use kanban-stockroom-review.cjs with contractor/condition and the existing esbuild installation, retaining the baseline exports. Run portfolio-visual-capture.cjs with baseline and candidate export folders and PLAYWRIGHT_MODULE/BROWSER_CHANNEL. The screenshots and receipt stay outside Git.
- This pass is visual, not publication or approval. Kanban and Ladder are state-driven diagrams: improve their artwork without replacing model projections or displacing hotspots. Later assess the remaining 17 together for visual consistency, and qualify the entire release. No physical-device, native assistive-technology or hosted acceptance is claimed.
- Both existing native model suites passed. All 48 width/theme native workflow cases passed (24 per demo, across Chromium, Firefox and WebKit), including scoped axe, keyboard, no-JS fallback and each portable full interaction path. No rules changed.
