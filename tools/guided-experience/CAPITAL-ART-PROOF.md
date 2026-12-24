# Capital review: first realistic art proof (private)

This commit continues the six-pilot mechanics baseline `dfcb717ca1aa84959130053489744a3acbd8d9b7`. It only replaces the crude inline motor art with an original illustrative setting, and adds a responsive picture and verification. Finance and maintenance assumptions, controls, charts, domain logic, recommendation and temporary records remain unchanged. Not a live asset photo, exact equipment depiction, CAD model, or evidence of actual operating conditions. No release authority.

## Art direction and provenance

Original ImageGen concept, 2026-12-23. Visual reference: accepted fictional factory-tour aesthetic (office, receiving, utilities) in the existing repository, inspected for composition and materials; no third-party reference image supplied to the generator. Original 1536 x 1024 PNG SHA-256 `8731caab27b0a323359b1008b67a8b8a9a388ba83326610b79247fae452509ac`; uncompressed master retained privately outside Git under private-art-masters/capital-review. No employer photographs, logos, confidential information or borrowed artwork. Original generation is not a reproducible physical equipment model; the derivative conversion is pinned via the included recipe with Pillow 13.0.0. Review against physical plausibility before any public release.

Prompt: Premium photorealistic architectural editorial photo of a fictional manufacturing capital-review meeting table. Eye-level wide shot, walnut laminate table, charcoal upholstered chairs, blank engineering paper, closed brushed aluminum laptop, machined steel ring and pen, glass overlooking a clean shop with dark graphite mullions, blue structural steel, natural daylight, realistic full-sized enclosed machining centers and carts, yellow pedestrian lane markings. Realistic physical materials and scale; no branding, fake dashboard, charts, readable text, real company, people, or claims. Central composition suitable for desktop and mobile crops.

| Asset | Dimensions | Bytes | SHA-256 |
|---|---:|---:|---|
| capital-review-desktop.webp | 1200 x 450 | 105872 | 93ded27c191b57179aa4a166bef0e0fe87575c7355f7ab50270a009b98b924d5 |
| capital-review-phone.webp | 720 x 430 | 69106 | a84bf7ee7b26126a6aed95faa6fc3c25d6b0a38654981dee4bfd37517c5c5119 |

Artwork sets context only. All quantitative information is native HTML and model-driven, not baked into an image. Native picture selects one independent WebP; portable review embeds only the two admitted asset paths. Native decode verified at each width and portable decode at desktop and phone, without external services.

## Validation

- Native model and UI source byte-identical to baseline. Model oracle passes, all 24 Chromium/Firefox/WebKit width x theme scenarios pass (320, 390, 768, 1440; light and dark), including 30/42/60-hour control, tie at 42 hours ($97,500 each), 60 hours saves modeled $22,500 with replacement, record, stale assumption, reload reset, no overflow, scoped axe, no-script and portable Edge offline.
- Actual desktop and portrait phone captures inspected. Image makes the scene substantially more credible; additional vertical space pushes the final note slightly below desktop fold. No action removed; mobile cost panel remains accessible via the existing jump.
- Five fresh Edge 159.0.4402.78 contexts per width, local unthrottled, DPR 1, reduced motion, identical ready definition (load, visible controls, optional image decoded). 390 x 844 median 221.0 -> 246.1 ms, transfer 177809 -> 245719 bytes. 1440 x 900 median 213.6 -> 227.7 ms, transfer 177809 -> 282485 bytes. These are local samples, not field results; no physical Safari or mobile GPU measurements. Raw runs and browser receipt are in capital-art-benchmark-receipt.json. Portable HTML 393333 bytes.
- Reproduce: set PLAYWRIGHT_MODULE, AXE_CORE_PATH, BROWSER_CHANNEL, PLAYWRIGHT_BROWSERS_PATH, CAPITAL_EXPECT_ART=1; run capital-art-benchmark.cjs with output JSON path; use kanban-stockroom-review.cjs with esbuild path, output HTML and capital target; set CAPITAL_PORTABLE and CAPITAL_CAPTURE, run capital-review-browser.cjs. Run on the pinned baseline with CAPITAL_EXPECT_ART unset for comparative benchmark (copy test script only). Exact recovery is the parent commit.

Private visual feedback remains outstanding. Retain baseline, do not push or publish. Apply the higher standard to meaningful scene assets after review, not to dashboards where a real interface is already authentic.
