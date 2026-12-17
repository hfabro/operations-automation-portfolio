# D24 · UX-01.1 and UX-02 review packet

Status: comparison complete for director selection; no release or promotion. Authority ed3ddd2100f04a0d9d25afc29b1165f8b9c9081e; PR125 baseline eb42608745fb42e80089d4ffb5f35c5cb3ab0b24, tree 6fb8dbf29d4aa736c16a759073ed4ac6f304299e; rollback 7998e06d3ac5e7817c60055e8e5ec5eebbecf274. Tested builder b74a85a5c047acb7d7bb1fd6161a7be64feb2644, tree 9268389d41360f5f48171c18ec6d0f698601aaf7. See METHODS.md for reproducible construction and consent-based protocol. Results-only record; no builder change.

## A · Mobile entry selection

Baseline [50130322161](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50130322161): 6/7 jobs; 58 distinct route entries at two widths, 116 observations with no measured overflow/runtime failures in that route inventory. No claim that route enumeration is a human dead-end study. Baseline WebKit capture failures retained; diagnostic [50130724057](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50130724057) 2/2, isolated 200% text overflow. Owner-reported performance wrapping not reproduced in the measured 390px profiles. Resume and decision labels wrap in baseline. All comparisons preserve same destinations and direct CA-01 activation.

| Variant | Primary width / top at 390x844 | Resume width / top | Illustration top | Disposition |
|---|---|---|---|---|
| Control | 138 / 276 | 66 / 276 | 442 | retain; baseline 3/3 |
| A | 354 / 276 | 172 / 324 | 543 | reject; 4 existing home cases and 390 positioning assertion |
| B | 354 / 795–796 | 172 / 843–844 | 318 | reject; short viewport decision not visible, 320 positioning assertion |
| C | 354 / 276 | 172 / 329 | 495 | reject; 2 existing home cases, artwork begins >445 and perspective action visibility; positioning passed |

Units CSS px. Primary label two lines on control, one on all alternatives. All had 436px document width at 390px with doubled root text, existing overflow outside edited hero in project region; not a new regression and not an accepted accessibility waiver. All standard 390x844 observations had no measured horizontal overflow. B puts three perspectives before the primary; A/C keep one-click decision and visible qualification path at 390x844. C is the least disruptive alternative by existing positioning tests, but the full-width CTA plus readable secondary rows consume the extra vertical space. Preserve accepted artwork/controls rather than shrinking text, hiding destinations or weakening tests. No paired homepage/guide build because no home treatment met gates.

Matched [50131836675](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50131836675), 11/15 jobs overall; control 3/3; A/B/C 2/3 each; guide 2/3. All 15 builds and reverse-delta steps passed. Candidate trees A 351be8d1a38918d9b7c1f5fee47372d4efc0d639, B 60093d0cfacb660e2e9e772682e0b310f5c1f4b9, C a696e602636f18484a0b7c8ee7c315b96e659088, guide 41d9953f22e4ebfa394b1ee75d2f8cb74f6a7831. Exact outputs are disposable, reconstruct with builder; not merged.

Matched initial and scrolled capture sets at all Chromium widths (320/375/390/720/768/1440 and 390x650), light/dark; no-script, forced colors, failed image, increased text and reduced-motion conditions, plus 390/1440 cross-engine. The 200% root text simulation is not full browser zoom equivalence. For visual comparison, use same named PNGs (home-390-844-light-js-none-normal-default.png and corresponding scrolled, dark, desktop profiles) in the following artifact sets. Artifacts retained seven days; hashes here identify exact archives. No image binaries committed. Combined contact sheets were not created, and independent human visual inspection is not claimed; this is an explicit review limitation.

| Chromium set | Artifact ID | Archive SHA256 |
|---|---|---|
| Control | 17150094963 | 6f9f1872180bb4b54ed9b51c60e0c1d2418fe0f45d06d08e708a1ef426d4c2ba |
| A | 17152497757 | ffb851300b045c5f0db1ae42d73f058ba7a36644a97ff06f1acb22d42a9288a1 |
| B | 17150129883 | fabc1e3e72d18be90e8bfc18037389456d19428b5c1e17936a1bf3ccd2dfda3f |
| C | 17153825629 | 1d52a419f4a6c77c7c54fdd31f9ddebe31986c506ebe7552969788dcfc00aafa |
| Guide | 17153155945 | 60aa492f3dfea154d1b3f060448766c56e17f988c91ae927a6d351e5170d2568 |

All Firefox/WebKit capture artifact IDs are available in the same run. No field performance, human comprehension, physical device, native AT, or exhaustive new keyboard/menu/touch task timing claimed. Existing positioning/no-script and native consequence tests cover their original cases; new full route-by-route focus and touch audit not completed. No participant contacted; METHODS protocol remains proposed.

## B · Optional CA-01 guide

Recommend optional disclosure for independent review, not adoption. Native case-record summary and three-control opening remain unchanged. Only explanatory HTML and scoped CSS plus corresponding deterministic projections; generator repeat checks and reverse recovery passed. At 390x844 first evidence y385, monitor y582 and release y571, same as baseline. No competing state, actions, journal, model or workflow. Not a mode switch. Direct disclosure/resize/cancel invariant passed. Native model/browser steps passed Chromium, Firefox and WebKit in matched run.

Final [50134225812](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50134225812) 5/5 at QA 04e108904e5ff80f96cffc99d3beaa64ccd986bf, tree 120c26b7239028b524e86b61a338c21d422afe70. Chromium control job 154589325460 vs guide job 154589325523: parsed CF02_LIFECYCLE_PASS summaries compare 104 of 105 fields exactly equal; only intended Hall markup digest changed (2e08a90a9dda1801bae84242f444df1084fdee1bf3deb5a264ca9630f4097306 -> 5f933286a82aca2e2bd71d52da0826b4be700f3a05e7fc332fd209acc7e8eec7). Hall trace digest equal ba27c29f11e4ef9f0ea6a27733c0219b4aa5dd4c2ba65b24919497271a633c7e. Monitor confirmed, release 11 commands, paid 48000 cents, independently verified count 1, scoped reset, wrong actor refusal, fragment navigation; legacy values preserved 14; errors/transfers empty. Explicit capture, stale refusal, cancellation, tab isolation, reload, canonical history and no-script assertions passed. Firefox consequence job 154589325517 and WebKit 154589325657 passed unchanged oracles. WebKit runtime job 154589324755 four profiles zero CSP, overflow or errors, disclosure read-only verified.

Capture limitation: [50133154951](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50133154951) and [50133684809](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50133684809) each 0/2 strict jobs, each with 8 clean no-capture profiles and 8 capture profiles with two enforced inline style-src-elem events. Both control and guide affected; ordinary screenshot also reproduced it. No application change, CSP relaxation or assertion suppression. Final run deliberately excludes screenshot instrumentation for runtime proof, not equivalent visual acceptance. Separate retained visual sets from matched comparison include this limitation.

Cache boundary: bright-home.css version owned by brand generator; Hall generated public HTML/CSS/manifest and mounted hall.js require nested module/bootstrap dependency review on any promoted release. Cold tests intentionally do not establish warm cache compatibility. All checked refs remain independent; rollback ancestor verified. No production/Pages write.

## C · ED-02 separate result

See [ED-02 results](https://github.com/hfabro/operations-automation-portfolio/blob/99581fbbcf16ff9e5e50dd71ea0fe3336761ce53/tools/immersive-experience/ed-02/RESULTS.md). 7/7 groups, 512 exact seeded cases, sparse paired median 5.1889535ms versus 0.010079ms, only that fixture. Retain oracle, recommend event candidate, no visitor integration.

## Director decisions

Retain PR125 homepage. Review optional guide on actual devices/AT and matched visual captures; determine if explanatory benefit justifies promotion, including future cache/version proof. Accept or reject bounded ED-02 recommendation independently. Consider separate admission for existing large-text overflow outside hero and eventual fuller human task study; no expansion in D24. Review outstanding evidence gaps explicitly, not as passes. No owner selection or production approval requested.
