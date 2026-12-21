# Aster Works overview preview release profile

Review only. Adding this manual profile choice does not activate a deployment. The reviewed content and the live navigation package are fixed inputs.

| | Release | Immediate rollback |
| --- | --- | --- |
| Profile | aster-overview-preview-release | portfolio-navigation-release |
| Source | ef458920e9c729b7b5771dc72d85c435ef921462 | 32f39b738189a79074d3583fa63f529a37a9d2bd |
| Payload SHA-256 | 878a1b72eb993ce8c70cfc99814315e22fa0f2235bbdeb8485a00c50a305dcb0 | e919ca3b2d9485681f0087817a7a8b79607ce93da4b5cb4a1cc6640cc64fb905 |
| Manifest SHA-256 | 3293e8a6cf42333b2f9488671c719f6cceb05e153f766cbf969e5ada3c41c91a | 0c082f584b9058959f343eb566f3706c58cc5c1e0a91c3733af50b10d0e46a4e |
| Files / HTML / exclusions | 398 / 63 / 20 | 397 / 63 / 20 |

## Verify first

- Rebuild candidate and rollback using the immutable profile tuples under `release-package.mjs`; compare the exact manifest SHA-256 values recorded here. Pull actual hosted candidate and rollback archives from one validation-only Linux run when separately authorized, and verify exact membership, bytes, modes and hidden files under GNU tar. Neither branch nor an Actions test tag is required to review locally.
- Preserve the current deployment (8717254086) until the application’s release gates are satisfied and the owner approves the exact tuple. The main-only, owner-only, first-attempt, same-run artifact and protected environment controls are unchanged. Run all mandatory PR and post-merge jobs on their exact commits before deployment.
- Verify the live publication manifest, directory URLs, 20 exclusions, exact Home/Work/Demos styles, Aster overview CSS and player JavaScript, and existing Living Plant inputs. A Linux loopback cannot speak for live cache or iPhone autoplay: check the standalone journey and the poster-only evidence entry separately.
- Authorized recovery uses the navigation profile above, not a return to branch-based publishing. It must restore the previous overview and show 404 for the plain and versioned player URLs. The Home clip and Living Plant stay available in both packages.

Local rehearsal: 476 release and 473 rollback HTTP inventory/asset probes with zero failures. The separate overview check verified the exact new CSS/player and the old stylesheet/two player 404s. See the [staging receipt](https://github.com/hfabro/operations-automation-portfolio/commit/44c22400b9f5442cd746e9837b8b8a0d6ce0be3b) for archive, CRLF and warm-browser evidence.

The initial hosted archive proof is historical: the successor restores the executive evidence link to the first screen, with the original layout assertion kept. The candidate is pinned anew; the live rollback tuple remains unchanged.
