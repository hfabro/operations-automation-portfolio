# 17 project experiences — private integrated candidate and recovery

Scope: the native portfolio visitor candidate after completed visual review of all 17 experiences. No push, PR, hosted workflow, merge or deployment was initiated. The new mode is deliberately a local staging mode, not a selectable live release profile.

## Exact identities

| | Candidate | Live recovery |
|---|---|---|
| Source revision | b339a71f039be2200d77de89e64dc4afaa0a77a9 | c9ec35bef810c5fa1b7fd0a335cc274dc0b94a8a |
| Tree | 5793b7e3efed1c1c3230244837fe906d9668566f | 6009b1b8916ccf4437c7095dea3c4c4f8d491fbd |
| Visitor files / pages | 453 / 67 | 416 / 64 |
| Payload SHA-256 | 6fd32c30810808caf96885c859d8e8a52aea7a0540d1f65e3f25c2fbffcabddd | ba1b5ed10417160d21f98f923fb68afd7ce72c1adecf46ae3da0dd9261174a0c |
| Manifest SHA-256 | 5af58e962509181b1173ea9681c46697c37a60196cfc43869ce2b108aa40fba6 | df5c0cbea323088da1546eba9db96a18ec244e25d21bca2f0f8beade16b0239c |

The confirmed live GitHub Pages deployment 8786035981 reports success at the recovery merge SHA; the main head matched at the check. The candidate descended from the merged content parent 13b8fdb9be5a2a3ee718ade174da15f45e1311b5, whose tree equals the live merge tree. The candidate carries 360 identical, 56 changed, 37 added visitor files; none removed. The accepted live payload matches the original cutover manifest byte inventory. It was rebuilt, not an inferred rollback.

## Integration changes

Admitted the exact 37 visitor paths in the new staging overlay. Added canonical metadata, generated brand declarations, consistent cached shared navigation and direct discovery for the two new guided exercises. Service continuity links to the high-level management review; legacy accepted work remains recoverable and no new technical diagram is exposed. Added the skip link. Existing business calculations and state transitions remain unchanged from the independently tested visual candidate. Shared series sequence now checks exactly 16 entries. No hidden authoring, test or Git files enter the visitor package.

## Evidence

- Site validation: 87 source HTML pages, 17 demo pages, links, fragments, policy, metadata, sitemap, leakage indicators, JS syntax passed. Brand projection and system-page regeneration passed. Sitemap: 20 tests.
- Candidate built twice to the same manifest bytes. Candidate HTTP: 581; rollback HTTP: 541. Twenty author/test URL exclusions remain in each. Additional 82 same-origin no-store HTTP checks verified all 37 additions return in candidate and are absent on rollback, and four shared route bodies match their pinned manifest.
- All 17 experience routes in the staged candidate opened at 390 and 1440 px: 34 browser cases. The two new exercises have working shared series navigation and discovery from Selected Work. Management-only continuity route is discoverable from the systems page.
- Contractor and Condition journeys each passed 24 engine/width/theme cases and model checks; Continuity passed six engine/viewport cases including its disposition gates and scoped accessibility.
- GNU tar and canonical Python verifier both passed candidate and recovery archives: 453 and 416 regular files respectively, both required hidden files, 20 exclusions. No duplicate tar archives retained.
- Governance regression: all 99 tests passed with GNU tar and an explicit installed Python. Initial Windows run exposed a CRLF-sensitive workflow-text test and the platform tar/Python defaults; normalized only CRLF in the exact workflow assertions and selected the supported GNU tar/Python without weakening any archive or workflow gates.
- Original GitHub run 51293670983 receipts downloaded before expiration, retaining original extracted bytes locally. The hosted manifest payload exactly matches the local recovery. Original cutover files: archive-proof.json SHA256 628767d35a673588343a46c4fd5e4a535d6d48d23f5c1aa855812ad1322f2aaf; manifest.json d4541572b178b830fcf560cc2edba14545890bdcee2baaf19f9f47a2aef5c418; staged-http.json a2a94bb57562634238ea38bbc5d76b728d183317ec663751ed8967fa59e4bc5c. Original live verification attempt-1.json 65c9891d3431def2ee26acff9c7c69074151b00f4d5409d1c725771215cd7db6.

Machine-readable candidate manifest and packaged browser/recovery receipts are in the evidence directory. Remaining local receipts are preserved with the private staging output. Reproduce with build.mjs and verify.mjs using --experience-staging for the candidate and --route-editorial-staging for the live recovery, respectively; use experience-package-smoke.cjs and experience-recovery-smoke.cjs for the specific gates.

Qualification limits: no current hosted CI for this candidate, physical Safari/device or native assistive-technology acceptance, and no claims of live Pages warm-cache behavior. Full cross-route and compatibility qualification before a separately authorized release is still needed. The existing manual deployment profile remains unchanged.
