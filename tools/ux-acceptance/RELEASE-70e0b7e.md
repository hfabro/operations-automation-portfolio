# Corrective release record

| Item | Verified value |
| --- | --- |
| Repository | hfabro/operations-automation-portfolio · 1443678560 |
| Authorized candidate | `71a228fdec10311fa3acb505dbd77461caac613f` |
| Deployed merge | `70e0b7e3835595d3c1ab35e650af001eaaa994a7` |
| Verified deployed tree | `4a948f19405023722af54c58c63a3eed0bcf7466` · identical to candidate and preflight test merge |
| First parent and rollback | `9ca46583ea7214940615b15d9b2a9bbe44bd5b56` |
| Independent audit | `51a1ae7c3f0f524ad7a06eee8e675911381aa840` |
| Release review | [PR #47](https://github.com/hfabro/operations-automation-portfolio/pull/47) |
| Pages | [Production site](https://hfabro.github.io/operations-automation-portfolio/) · [deployment run](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47172377950) · deployment 8264985255 |
| Post-merge CI | All six jobs passed · [Exact released revision validation](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47172380017) |

GitHub Pages published the root of protected `main` over HTTPS. The successful deployment and latest Pages build identify the deployed merge. Decompressed public response bytes for the three generated demo pages, the two workflow scripts, the Aster Works HTML/CSS/JS, and the retained scene bundle matched the deployed Git objects.

## Production browser checks

- Edge at 390 and 1440 CSS px verified the Plant Operations Hub handoffs to Facilities queue, Completion administration, and Management snapshot. Each advertised control was selected, visible and focused. Mouse, keyboard and touch emulation, direct fragment entry, reload, Back/Forward and same-document fragments preserved the intended views. Local and session storage remained unchanged by the handoffs.
- Blocking the primary `plant.js` request exposed accessible reload guidance and the link to the original cooling case. Reload after restoring the module rendered the 2D plan and recovered keyboard focus from the fallback link. The existing no-script summary remained available.
- Aster Works passed default 2D, angled view, asset selection, camera controls, Crossing A, and cooling, compressed air and electrical scenario reconciliation. Explicit 3D rendered on both viewports. Simulated failures and context loss preserved the 2D fallback, focus and reactivation. The retained bundle had matching bytes and one explicit production response of 152,911 gzip-encoded body bytes (583,234 decoded, 153,211 browser transfer bytes including reported response headers).
- Representative portfolio discovery and BI journeys passed. Home linked to the read-only management review, finance detail and source evidence, Smart Factory, capital and inspection examples, credentials, résumé and contact. The current-journal report and Connected BI machine replay were reached through normal navigation. The replay changed its displayed time without changing local or session storage. The résumé matched its approved hash. Signed-in LinkedIn access was deferred.
- Checked browser scripts reported no unexpected page exceptions. Deliberate network blocking and simulated graphics errors were handled by the expected recovery paths.

## Production startup measurements

Fresh Edge contexts on Windows, 900 px viewport height, 4× CPU throttle, 150 ms latency, 200,000 B/s download and 93,750 B/s upload. Each sample made 14 recorded document/resource requests and zero optional 3D requests before explicit activation. No document overflow or unexpected failed HTTP responses were observed on these pages.

| Width | CLS samples · median/worst | LCP samples · median/worst |
| --- | --- | --- |
| 390 px | 0, 0, 0 · 0/0 | 1200, 1108, 1100 ms · 1108/1200 ms |
| 1440 px | 0, 0, 0 · 0/0 | 1124, 1120, 1092 ms · 1120/1124 ms |

These browser and network samples are laboratory measurements of the live site. They do not establish field Core Web Vitals, better LCP relative to the loopback preflight, or physical-device performance.

## Recovery and maintenance

If a material regression requires recovery, branch from current `main` and prepare a reviewed normal revert using `git revert -m 1 70e0b7e3835595d3c1ab35e650af001eaaa994a7`. Verify the tree against the retained first-parent baseline if no intervening changes exist. Run required checks, use the authorized Pages process, then verify the new deployment revision, live bytes and smoke paths. See [RELEASE.md](../../RELEASE.md). Preserve the audit branch, pinned dependency build instructions, canonical sources, and exact corrective candidate.

The owner accepted the scoped confidentiality limitation. Organization-specific denylist clearance and comprehensive secret auditing remain unverified. Physical-device usability and real-device graphics recovery, native assistive technology, signed-in LinkedIn, participant comprehension and field performance remain deferred. The active corrective scope is closed after exact-release verification. Track future material issues under controlled maintenance and retain UX-01 and PRO-01 as deferred findings.
