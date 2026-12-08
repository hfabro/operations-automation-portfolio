# Post-migration dependency and provenance audit

Date: 2026-12-08. Source baseline: repository 1443678560, commit `c5bed8c2d2a2749736935be885a806d25f988c7c`, tree `04a057b9516d57c54c445544ad9559afe34f7653`. Immediate rollback: `72a7c7017987e183169d4e20e2c33a77ec5dea4a`. [PR #76 closeout](https://github.com/hfabro/operations-automation-portfolio/pull/76#issuecomment-7526187153). This is a bounded source-inspection checkpoint; no deletion, runtime modification or production authorization.

## Verified baseline and scope

The recursive Git tree returned 726 entries and was not truncated. Main matched the release commit and its first parent and candidate parent were verified through Git data. No open pull requests at initial inspection. Independently retrieved successful Pages jobs (3/3, run [48119798593](https://github.com/hfabro/operations-automation-portfolio/actions/runs/48119798593)), standard post-merge jobs (6/6, run [48119800730](https://github.com/hfabro/operations-automation-portfolio/actions/runs/48119800730)) and live diagnostic (1/1, run [48119943595](https://github.com/hfabro/operations-automation-portfolio/actions/runs/48119943595)). Live comparisons and browser evidence are reused from the closeout, not newly executed.

All 15 demo entry documents were inspected for direct script and stylesheet references to targeted legacy engines, per-demo scripts/styles and shared simulation assets.

| Entry route | Observed current application entry |
| --- | --- |
| service-intake; facility-leaks | annex-entry.js |
| ehs-control | environmental-entry.js |
| toolbox-talks | learning-entry.js |
| ladder-inspection | ladder-entry.js |
| digital-kanban | kanban-entry.js |
| electrical-analytics | electrical-entry.js |
| forklift-fleet | fleet-entry.js |
| plant-operations-hub | read-only directory; no targeted old engine or application entry |
| building-operations; cmms-lifecycle; compliance-workflow | route-local demo.js and demo.css (do not classify these as retired by basename) |
| connected-operations; smart-factory-roadmap; telemetry-explorer | route-local demo.js plus shared canvas-sim.js and demo-guide.js; Telemetry also loads device-preview.css |

No direct retired application-engine reference was observed in the eight guided route entry documents. This is not full static or dynamic dependency closure.

## Candidate inventory; no deletion authorized

| Candidate group | Paths | Known remaining dependency / treatment |
| --- | --- | --- |
| Operations runtime | scripts/operations-systems.js; scripts/operations-data.js | Fallback in canonical tools/build-system-pages.mjs; old fixture still consumed by tools/test-system-data.mjs |
| Workflow recreation | scripts/workflow-recreations.js; scripts/workflow-contracts.js | Same generator fallback; tools/validate-site.mjs reads recreation source for spatial contract, and tools/test-system-data.mjs reads contract source |
| Standalone Ladder | demos/ladder-inspection/demo.js, demo-data.js, demo.css | Current entry references the independent guide; remaining transitive, test, document and cache consumers not yet resolved |
| Standalone Kanban | demos/digital-kanban/demo.js, demo-data.js, demo.css | Same; retain until dependency, provenance and cache review |
| Shared UI and source | scripts/canvas-sim.js; scripts/demo-guide.js; assets/device-preview.css | Live consumers above; preserve |
| Historical evidence and image assets | work, assets/showcase, historical development records, approved career record | Preserve pending separate asset-specific review; visual and image metadata inspection still required |

The ten initial retirement candidates total 128,024 bytes using Git tree blob sizes (logical bytes, not recoverable storage). Do not treat an absence of references on entry HTML as proof of unused code or a reason to delete history. Existing public refs can still expose previous versions; deletion from a new tree does not erase them.

## Next audit gate

1. At the exact baseline, enumerate tracked source and runtime references using Git tree plus literal and symbol scans (including legacy globals, relative paths, dynamic loading, CSS URLs, generated outputs, test runners, workflow definitions, metadata and downloads). Classify each hit as runtime, canonical generation, active validation, documentation/history, or internal-to-retirement-group. Do not log private comparison inputs. Record paths and blob identity; investigate ambiguous/dynamic references and image contents separately. Review all public surfaces, not only demo entry HTML.
2. Replace the generator's reachable/unreachable legacy fallback with explicit supported-route handling, if demonstrated safe; maintain route catalog and generator checks. Replace obsolete legacy-only validation with tests of native successor invariants; map retained coverage before changing any test. Keep useful shared controls and independent career evidence.
3. Review current screenshots, showcase assets, fictional combinations, metadata, source claims, historical research licensing and tracked documentation. Preserve the owner-approved professional resume and associated career section. Do not claim private-system comparison, legal clearance or comprehensive secret/denylist assurance without appropriate evidence. All public refs are discoverable.
4. Only after the above gates, prepare a bounded isolated retirement candidate. Verify generated outputs, active imports, no-script/deep links, exact returning-parent cache, all six standard jobs, unchanged native ownership/exports and rollback. Require separate owner authorization before normal merge. Verify deployed bytes and affected behavior; retain previous Git history and backups. Never delete recovery sources without separate authorization.

## Open acceptance boundaries

Physical devices/native assistive technology, independent human visual benchmarking, private-system comparison and legal clearance, field performance, and M4 off-device recovery remain unverified. The connector's exact-source reads are not a local checkout; direct local Git access was unavailable. Continue the reference and provenance audit before any asset deletion or retirement release.

## Exact-tree reference audit and dependency isolation

[Hosted scan 48127335417](https://github.com/hfabro/operations-automation-portfolio/actions/runs/48127335417) completed on the exact PR #76 tree: 667 tracked files, 656 UTF-8 text files scanned, 11 binary files excluded, ten retirement candidates totaling 128,024 logical bytes. No direct active application reference to the ten candidates was reported; the Ladder/Kanban catalog co-occurrences resolve to their independent guide authority entries, not retired asset paths. Catalog tests assert the old authority paths are absent and remain useful negative guards. Other hits are historical documentation, internal retirement-group relationships, generator fallback and active validation dependencies.

The isolation increment removes the obsolete generator fallback and misleading dead disclosure branches, fails on unsupported route identity, replaces the obsolete spatial-source assertion with native annex geometry/identity coverage, adds a resolved HTML reference guard covering all ten retirement candidates, and keeps the system-data command as a compatibility entry for the current annex, learning, electrical and fleet native suites. Existing model tests already exercise the successor invariants: source identity and energy/peak reconciliation; SOC, equal-request energy conservation and charger occupancy; bounded non-overlapping annex locations, role/evidence gates and scoped restart; bilingual lessons, score, committed snapshots and per-topic isolation. Generator tests assert the exact seven routes and disallow retired script references and obsolete provenance wording. No runtime file, catalog, generated HTML, image or recovery ref changes are intended.

Retain the ten old files for now. Exact current runtime identity and successful hosted tests must be confirmed before accepting isolation. Older cached HTML, binary image provenance and visual content remain a separate release/retirement gate. The 11 excluded binary files are the OG image, eight showcase WebPs, approved resume PDF and historical comparison JPG; the approved resume is outside retirement scope. No private comparison inputs or source material were used. The public record does not imply historical content has been erased.

## Successor acceptance and retirement reassessment

PR #77 dependency isolation and PR #78 discovery changes are accepted. See [PR #78 receipt](https://github.com/hfabro/operations-automation-portfolio/pull/78#issuecomment-7530507773) and [retirement boundary](RETIREMENT-BOUNDARY.md) for the exact current-tree scan, one remaining Enterprise visual dependency, older cached-page references, and explicit transition requirements. Historical audit entries above describe their original baselines.
