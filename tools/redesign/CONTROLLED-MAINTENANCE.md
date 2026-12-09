# Controlled maintenance — independent demonstration transition closeout

Preparation checkpoint: accepted PR #81 `3038918d13d1ed01ef5dd823f5e58202e82dae87`, tree `aed787034052cfa3383b0c9770c25fe4f43a1e38`. Immediate rollback `ec7aedb7186d31593a9966971379e43dc9cae51b`, tree `f5b65916f88068a62565015347ed93cd294b783f`. [Production receipt](https://github.com/hfabro/operations-automation-portfolio/pull/81#issuecomment-7535606063). GitHub repository 1443678560, protected main and built Pages are release authority. This record is a documentation-only candidate until separately accepted; no new features or cleanup authorized.

## Release ledger

PRs #63–#81 below are verified merged chain metadata, with individual PRs as evidence authority. For #65 the owner explicitly accepted its documented split-validation exception; do not reinterpret this ledger as uniform original test coverage. Later release receipts govern their own exact revisions.

| PR | Scope | Merge SHA | First-parent rollback |
| --- | --- | --- | --- |
| [#63](https://github.com/hfabro/operations-automation-portfolio/pull/63) | CA-01 guide | `4bde59351b944dbedfe0fd7571adc883ab560856` | `384cc71713bc9b66398632eca6bb937ccedd7a08` |
| [#64](https://github.com/hfabro/operations-automation-portfolio/pull/64) | Building operations | `985652de60675c04316d10f8dfb79d6140d38e94` | `4bde59351b944dbedfe0fd7571adc883ab560856` |
| [#65](https://github.com/hfabro/operations-automation-portfolio/pull/65) | CMMS lifecycle | `00498c5bf6350cd516f851b7009ea5e3ae27e4e4` | `985652de60675c04316d10f8dfb79d6140d38e94` |
| [#66](https://github.com/hfabro/operations-automation-portfolio/pull/66) | Quality requirement lifecycle | `699cb70198f010c169de961d12db543548269035` | `00498c5bf6350cd516f851b7009ea5e3ae27e4e4` |
| [#67](https://github.com/hfabro/operations-automation-portfolio/pull/67) | Independent industry identity | `4ffeb2866daa676432a35e99a721d22d03432933` | `699cb70198f010c169de961d12db543548269035` |
| [#68](https://github.com/hfabro/operations-automation-portfolio/pull/68) | Independent manufacturing hall | `02af2aa3b50505b76ce886b47b02df152419c0bb` | `4ffeb2866daa676432a35e99a721d22d03432933` |
| [#69](https://github.com/hfabro/operations-automation-portfolio/pull/69) | Annex intake and response | `93049929efcc9e273edbae03ab9c3ecec09e4fc9` | `02af2aa3b50505b76ce886b47b02df152419c0bb` |
| [#70](https://github.com/hfabro/operations-automation-portfolio/pull/70) | Environmental controls | `1e3b7bc61e8e7866305b411b3fddb5df596c0cd6` | `93049929efcc9e273edbae03ab9c3ecec09e4fc9` |
| [#71](https://github.com/hfabro/operations-automation-portfolio/pull/71) | Bilingual learning | `f0fc7476bc08b566cba7605e8beab8b0b950a786` | `1e3b7bc61e8e7866305b411b3fddb5df596c0cd6` |
| [#72](https://github.com/hfabro/operations-automation-portfolio/pull/72) | Ladder asset assurance | `bb20cf5aeeaa837632ffcf8bc28cf2e9afaaba95` | `f0fc7476bc08b566cba7605e8beab8b0b950a786` |
| [#73](https://github.com/hfabro/operations-automation-portfolio/pull/73) | Inventory assurance | `b83c94a943ad94e93fb33e2742a2fbd8999c1bb0` | `bb20cf5aeeaa837632ffcf8bc28cf2e9afaaba95` |
| [#74](https://github.com/hfabro/operations-automation-portfolio/pull/74) | Kanban focus correction | `98619fb794207ba4dd81bb2cc0e91195827dc39e` | `b83c94a943ad94e93fb33e2742a2fbd8999c1bb0` |
| [#75](https://github.com/hfabro/operations-automation-portfolio/pull/75) | Electrical interval assurance | `72a7c7017987e183169d4e20e2c33a77ec5dea4a` | `98619fb794207ba4dd81bb2cc0e91195827dc39e` |
| [#76](https://github.com/hfabro/operations-automation-portfolio/pull/76) | Fleet assurance | `c5bed8c2d2a2749736935be885a806d25f988c7c` | `72a7c7017987e183169d4e20e2c33a77ec5dea4a` |
| [#77](https://github.com/hfabro/operations-automation-portfolio/pull/77) | Dependency isolation | `62422800542f895170a6573126102f21f80777eb` | `c5bed8c2d2a2749736935be885a806d25f988c7c` |
| [#78](https://github.com/hfabro/operations-automation-portfolio/pull/78) | Discovery provenance | `b7fa7194fb6e06295beb5d57275b91d5d2d7baae` | `62422800542f895170a6573126102f21f80777eb` |
| [#79](https://github.com/hfabro/operations-automation-portfolio/pull/79) | Enterprise preview and cache boundary | `00c8184751ed227743525e83f2f2564e12bf4c6f` | `b7fa7194fb6e06295beb5d57275b91d5d2d7baae` |
| [#80](https://github.com/hfabro/operations-automation-portfolio/pull/80) | Legacy runtime transition | `ec7aedb7186d31593a9966971379e43dc9cae51b` | `00c8184751ed227743525e83f2f2564e12bf4c6f` |
| [#81](https://github.com/hfabro/operations-automation-portfolio/pull/81) | Residual assets | `3038918d13d1ed01ef5dd823f5e58202e82dae87` | `ec7aedb7186d31593a9966971379e43dc9cae51b` |

Recent closure receipts: [#77](https://github.com/hfabro/operations-automation-portfolio/pull/77#issuecomment-7529438310), [#78](https://github.com/hfabro/operations-automation-portfolio/pull/78#issuecomment-7530507773), [#79](https://github.com/hfabro/operations-automation-portfolio/pull/79#issuecomment-7531802870), [#80](https://github.com/hfabro/operations-automation-portfolio/pull/80#issuecomment-7534171486), [#81](https://github.com/hfabro/operations-automation-portfolio/pull/81#issuecomment-7535606063). [PR #81 Pages](https://github.com/hfabro/operations-automation-portfolio/actions/runs/48191117267), [postmerge CI](https://github.com/hfabro/operations-automation-portfolio/actions/runs/48191117923), [live diagnostic](https://github.com/hfabro/operations-automation-portfolio/actions/runs/48191204803). Earlier E4 and owner acceptance evidence remains in [portfolio acceptance](PORTFOLIO-ACCEPTANCE.md); not re-executed here.

## Accepted asset disposition

- Eight legacy executable URLs: same-path projections from the [canonical recovery source](../guided-experience/legacy-recovery.js); original executable logic is no longer active main. Preserve all eight URLs, source and generator; [transition contract](../guided-experience/LEGACY-RECOVERY.md).
- Five old WebP preview URLs: neutral same-format and same-dimension retirement notices; preserve the three distinct image blobs, canonical generator and hash test; [asset contract](../guided-experience/RESIDUAL-ASSETS.md).
- Two route-local historical stylesheets: retained byte-identical for old no-script layout. Shared CSS/JS, native engines, canonical source/generator contracts, current imagery, approved resume and historical research remain in scope for preservation.
- Historical all-old cached scripts, offline copies, old alt text and already-open tabs cannot be remotely invalidated. Historical unsubmitted input is not migrated. These boundaries were owner accepted in #80/#81. No history rewrite, private-system clearance or claim of historical erasure.

## Reference inventory and recovery

[Independent hosted recovery rehearsal](https://github.com/hfabro/operations-automation-portfolio/actions/runs/48194602285), job 147930963868, diagnostic commit f4bad4725f29ae5cfa46dba70f61840fc273d78e. Verified public repository identity and protected main/built Pages; credential-helper-disabled fresh public fetch, exact remote head/tag manifest before and after, full fsck, bundle verification, mirror restoration with exact refs, full fsck of restored mirror, isolated no-commit first-parent revert with exact rollback tree `f5b65916f88068a62565015347ed93cd294b783f`. All 160 observed heads restored; no tags. Inventory includes the audit branch itself. [Reference inventory](REFERENCE-INVENTORY.tsv) preserves observed head identities and ancestry classifications; it is a point-in-time inventory, not live authority.

- Manifest SHA-256 (sorted objectname<TAB>refname lines): `8328feb273809cde5ed1c171edad7b85d0c80e19231053b1039b7f3e2aedd042`.
- Ephemeral bundle: 6,157,492 bytes, SHA-256 `1a71b6ec3343653e1d18c945b7467cd4159491d8fc1ab1ad8fad44095189d0ce`. Runner deleted temporary files; no bundle uploaded or retained. The checksum is a rehearsal observation, not an available backup.
- 84 heads reachable from accepted main, including main itself; 76 non-ancestor heads. Retain all non-ancestor heads pending individual evidence/branch-name dependency review; ancestor status alone is insufficient for deletion.
- Exact PR #81 tracked tree: 681 blobs by path, 7,764,077 logical bytes; GitHub repository size metadata 6,336 KiB at inventory time (different measure). No local workspace, Library, quota, Trash or private backup inventory was accessed or inferred. Storage benefit of bulk ref deletion is not established; defer deletion, preserve recovery sources.
- Independent durable backup remains **open**: authorized maintainer must create a fresh public-only bundle from all observed heads and tags in an independent storage destination, retain checksum and manifest, restore into a separate directory, verify all refs/objects and rollback tree, and record destination owner/access and restoration evidence without publishing private location/credentials. Prior private backup materials remain separate. Do not count hosted temporary restoration as durable off-device acceptance.

## Maintenance control

| Trigger | Owner/control | Execution and evidence | Exception/correction |
| --- | --- | --- | --- |
| Material public change | Authorized repository maintainer; exact candidate approval | Branch from protected main, canonical edits/regeneration, review source/metadata/fixtures, six jobs, focused tests, normal approved merge, exact Pages/CI/live receipt | Block on mismatch or regression; isolate corrective commit or first-parent revert under release controls |
| Source or projection drift | Maintainer; canonical contracts | Read README/AGENTS/RELEASE and affected source contract; run generator check and scoped regression | Reconcile before acceptance; no independent generated logic |
| Compatibility complaint | Maintainer; retained historical URLs | Reproduce exact cached/current states, no-script, query/fragment and storage boundaries; preserve input before explicit navigation | Record observed limits; avoid automatic refresh and unrelated journal writes |
| Backup/retention review | Owner or designated successor; independent backup and explicit deletion scope | Inventory current refs and evidence, reconcile exact manifest, restore proof, review storage benefit; preserve accepted and rollback refs | No deletion until independent backup, dependency review and explicit approval |
| Monitoring | Maintainer; GitHub Actions/Pages results and visitor reports | Review on each release or observed failure; retain exact revision evidence and confirm live availability | Investigate, reproduce, record corrective action; no assumed alerting outside configured workflows |

No further speculative feature redesign is required by this phase. Manual acceptance limits remain: physical devices and native assistive technology, representative users/independent human comparison, field Core Web Vitals, private-system comparison, and durable off-device recovery. Prior visual/browser evidence does not establish these. Maintain historical maturity labels and approved career evidence. Any future scoped feature or deletion follows [release controls](../../RELEASE.md).
