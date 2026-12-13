# Design system validation

**Historical validation record.** The evidence below belongs to the December 3 design harmonization initiative and its exact revisions. It is not a statement of current main, current Pages, or acceptance of the owner-approved Alloy & Current identity. For new creative acceptance use [creative state](../immersive-experience/STATE.md), [creative contract](../immersive-experience/CONTRACT.md) and the exact candidate's browser/regression evidence.

**Production baseline:** `1c0ba025e79473e52a83a85027a1f4c75ec023b8`. **Contract:** `fa05b8628507a3d390c263fed4054b055bb9d548`. **Four-surface pilot:** `9e8c8bd`. The draft PR identifies the exact integration commit and hosted run. Production still uses the baseline.

## Visual decision

Matched actual Edge opening renders at 390 × 844 and 1440 × 900. Production paired the cobalt homepage with a green management shell, a green-tinted fixed-light Hub wrapper and teal framing in Aster Works. Amazon Ergo used a restrained article canvas and separated editorial context from denser benchmarks. The portfolio keeps its own hero, typography, controls, content and authored imagery. The pilot harmonized the four frames without moving their content, and the shared treatments extended to the remaining applicable routes. [Matched portfolio renders](comparison.jpg) · [Reference](https://www.aboutamazon.com/amazon-ergo)

| Surface | Candidate treatment | Preserved visual boundary |
| --- | --- | --- |
| Home and editorial routes | Cobalt hierarchy, subtle cool editorial wash, slate surfaces and deep navy transitions. | Existing wording, layout, gallery, photography and card links. |
| Connected BI, all 16 published routes | Cobalt framing and owned controls. Management review gets a shallow editorial wash that fades into a neutral workspace. | The canonical preview has its own palette. Report charts, accrual/payment meaning, amber warnings, saved journals and page-level CSP remain scoped. |
| All 15 system and concept demos | The outer introduction, guide, navigation, footer and related links use the saved portfolio theme without another request. | Microsoft-style application panels and native simulated controls retain their fixed-light treatment where authored. CMMS still has its own adaptive product palette and theme control. |
| Aster Works | Fine, faded engineering grid in the opening. Slate controls and workspace meet the same portfolio header. | The map, scene, surfaces, utility overlays, failure markers and service legends retain their separate engineering palette and geometry. The scene bundle is byte-identical. |
| Engineering and proof illustrations | Portfolio-owned framing inherits the shared brand where applicable. | Independently meaningful drawing hues, chart series and categorical status accents remain scoped to their visuals. |

## Source ownership and checks

The marked token declarations in [styles.css](../../styles.css) are authoritative. Existing portfolio and BI variable names resolve to these tokens. [The design projection](brand.mjs) copies that block into the already-loaded demo workspace stylesheet and synchronizes the existing page-head metadata and preference boot. The demo boot is covered by an exact script hash, leaving the existing network admission rules in place. Generated system and BI pages still use their original generators. There are no new runtime requests or dependencies. The existing `portfolio-theme` key remains the only preference read or written by the theme controls.

For later changes, update the authored tokens or owners, run `node tools/design-system/brand.mjs`, then run the system and BI generators for affected projections. The matching `--check` modes verify generated consistency. Canonical simulation rules and business data were preserved.

- Edge baseline and candidate route inventory exercised all 49 portfolio routes in both themes at 390 CSS px. The candidate's initial full sweep identified wrapper text/surface contrast conflicts in dark demos. Follow-up resolved those conflicts in the shared wrapper. The existing final demo audit checked entry and expanded-help states across 152 combinations with no rule violations. The separate shell audit checked 56 combinations with no rule violations.
- Chromium, Firefox and WebKit checked representative editorial, BI, fixed-light and adaptive product shells and Aster Works at 320, 390, 768 and 1440 CSS px in both themes. The focused driver also verifies exact first-load browser chrome, stored appearance across native navigation, keyboard focus, reduced motion and unchanged journal storage. Chromium exercised forced colors and keyboard navigation to the angled plant view.
- Existing positioning, generator and Aster Works checks passed locally in Edge, including guided BI and no-script discovery, utility evidence, 2D default with no scene download, explicit 3D, and graphics-loss/focus recovery. The hosted workflow exercises the full route, accessibility and connected-workflow coverage on the exact candidate.

## Paired performance lab

Production source checkout versus the candidate on the same loopback server implementation and project path. Three alternating cold Edge contexts per route/width, 900 px height, 4× CPU, 150 ms latency, 200,000 B/s down and 93,750 B/s up. LCP is reported in ms as median / worst. CLS uses the largest startup session window. The responsiveness probe is a programmatic control activation through two animation frames. It includes scheduling and paints and is not field INP.

| Route / viewport | LCP baseline | LCP candidate | Worst CLS baseline → candidate | Requests baseline → candidate |
| --- | ---: | ---: | ---: | ---: |
| Home / 390px | 2188 / 2444 | 2164 / 2188 | 0.000 → 0.000 | 14 → 14 |
| Home / 1440px | 2200 / 2444 | 2216 / 2244 | 0.000 → 0.000 | 14 → 14 |
| Management BI / 390px | 2132 / 2244 | 2232 / 2384 | 0.000 → 0.000 | 30 → 30 |
| Management BI / 1440px | 2160 / 2184 | 2176 / 2308 | 0.003 → 0.003 | 30 → 30 |
| Plant Operations Hub / 390px | 928 / 932 | 944 / 952 | 0.199 → 0.199 | 12 → 12 |
| Plant Operations Hub / 1440px | 900 / 916 | 940 / 968 | 0.150 → 0.150 | 12 → 12 |
| Aster Works / 390px | 1800 / 2048 | 1804 / 1832 | 0.000 → 0.000 | 14 → 14 |
| Aster Works / 1440px | 1828 / 1860 | 1788 / 1812 | 0.000 → 0.000 | 14 → 14 |

Every candidate LCP sample was at most 2384 ms. The worst candidate interaction proxy was 117 ms, versus 98 ms on the baseline. Default 3D requests stayed at zero. Loopback raw response growth ranged from 883 to 6,306 bytes, with unchanged request counts. The Hub exceeded the 0.1 CLS target at both sampled widths (0.199 at 390 px and 0.150 at 1440 px). Both values were unchanged from baseline. The Aster Works startup correction held. The Hub's unrelated startup layout is a retained baseline limitation.

Physical mobile hardware, full native assistive-technology acceptance, participant comprehension and field performance remain separate acceptance items.

## Hub startup follow-up

The independently accepted visual baseline `29ce9747e6ea2e280ebc314da2853b7f2b58369e` is retained as the successor's ancestor. In a constrained cold trace on that baseline, inserting the directory into an initially empty `#system` pushed `.ops-footer` out of the first viewport. The help and restart row was then appended to the introduction, moving the top of `#system` down 54 CSS px. The first insertion was observed around 1.08 s, with desktop shifts reported around 1.19–1.26 s.

The system-page generator now emits the existing directory, calendar, and help row as Hub HTML using the dedicated Hub template. Native directory and contextual links work with scripts disabled. The shared workspace script enables the already-positioned restart control and keeps its existing confirmation. Other workflow views still render through their existing engines. The Hub no longer requests the data and rendering scripts that populated the directory. The demo series enhancement remains below the main content. No timers or guessed heights were added.

| Viewport | Accepted visual baseline CLS, three cold runs | Successor CLS, three cold runs | Median LCP before → after |
| --- | --- | --- | --- |
| 390 CSS px | 0.199, 0.199, 0.199 | 0.000, 0.000, 0.000 | 928 → 1024 ms |
| 1440 CSS px | 0.150, 0.150, 0.150 | 0.000, 0.000, 0.000 | 940 → 1028 ms |

The pairs used the same loopback project path, 900 px height, Edge, 4× CPU slowdown, 150 ms latency and 200,000/93,750 B/s transfer profile described above. The successor's worst LCP in this sample was 1044 ms. These lab results supersede the inherited Hub exception for this candidate. Physical-device usability and field performance remain unverified. [Independent visual acceptance](https://github.com/hfabro/operations-automation-portfolio/pull/49#issuecomment-7395462259)
