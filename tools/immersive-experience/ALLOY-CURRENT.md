# Alloy & Current — authoritative portfolio visual identity
**Decision:** Owner explicitly approved Alloy & Current on 2026-12-13 as the definite color swatch. Supersedes Modern Spectrum and all previous experimental palette decisions. Preserve this identity in subsequent creative iterations unless the owner explicitly changes it. This is approval of art direction, not authorization to merge or deploy.

| Token | Exact HEX | Intended design role |
| --- | --- | --- |
| cobalt | #2256D8 | Precision Cobalt: primary brand and engineering capability |
| graphite | #152B42 | Engineering Graphite: typography, authority and technical depth |
| cyan | #00B7D4 | Current Cyan: energy, measurement and instrumentation |
| jade | #00A67D | Performance Jade: improvement, governed work and momentum |
| lime | #B6DD42 | Kinetic Lime: sparse decorative emphasis, not status |
| metal | #A9B9C9 | Brushed Alloy: material detail and boundaries |
| slate | #486074 | Technical Slate: secondary typography |
| glacier | #E4EEF5 | Glacier: clean technical surfaces |
| ceramic | #F7FAFC | Ceramic White: dominant bright canvas |

Use physically inspired materials, bright neutral space, original high-fidelity engineering imagery, large product-led compositions, refined typography and restrained expressive gradients. Assets: cobalt to cyan. Workflows: deep jade (#00684F, derived text-safe role) to jade. Evidence: graphite to cobalt. Improvement: jade to lime used selectively; do not impose brand colors on status semantics. Derived cyan text #006F84 and jade tint #E1F4ED plus dark theme roles are implementation accessories, not revisions to the nine primary swatches. Approximate visual balance from approved concept: ceramic 48%, glacier/metal neutrals 18%, graphite 12%, cobalt 10%, cyan 5%, jade 5%, lime 2%; art-direction guideline, not forced pixel allocation. Contextual color associations guide design, not proof of visitor behavior. No unsupported KPI claims. Native CMMS, compliance, telemetry and analytical alarm/state colors remain under canonical domain contracts. Preserve labels and other noncolor indicators. Avoid generic dark-industrial or muted teal aesthetic as default, flamboyant consumer palette, copied visual identity, or arbitrary recoloring of real screenshots.

The [creative contract](CONTRACT.md) governs the full implementation scope; [creative state](STATE.md) records the current candidate and evidence. This file remains the single authoritative definition of the nine primary swatches and their roles.

## Implemented first increment
Parent PR103 0216fa3bb29e5fe51b0dc5c6cae755c23839fef2, tree 96e8214bcb178e350a7e94712d04bb1bbf9eb0d1; focused run 49173671252 passed, standard in progress at branching inspection. PR102 3cecbe8d24e02b5b452f9fab31a71c310be8f6e4 remains fully regression-tested fallback. Replace home-only palette tokens and all experimental decorative roles in bright-home.css, retain existing native markup except CSS cache version, keep original assets, routes, data engines, keyboard/no-script and viewport checks. Add all nine exact palette token assertions and selected gradient/lime assertions. Do not copy mockup or introduce its synthetic KPI figures. No binary or runtime dependency additions. Bright editorial homepage first; propagate stable named brand tokens to shared shell and public discovery routes incrementally after validation; canonical generators own generated pages. Physical-device/assistive-technology/human acceptance, exact regression, matched creative visual review, confidentiality and release authorization remain separate. Main unchanged.
