# Aster Works executive-link successor: hosted archive proof

[Run 50734792622](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50734792622) passed on its first attempt at validation commit `35cad3de0dc25c9d2a1c703897ca122ba7dd93ec`, directly atop PR #156 profile head `b1852ff3d542d069cff3e13ce4d486356d1e01c5`. This is the single authorized validation-only run for the corrected visitor package. Linux verified all 19 release profiles. The downloaded [artifact](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50734792622/artifacts/17409627164) was reopened locally against both pinned manifests.

- Release: `ef458920e9c729b7b5771dc72d85c435ef921462`, 398 files, payload `878a1b72eb993ce8c70cfc99814315e22fa0f2235bbdeb8485a00c50a305dcb0`, manifest `3293e8a6cf42333b2f9488671c719f6cceb05e153f766cbf969e5ada3c41c91a`, hosted tar SHA-256 `aa5399f664d479b0ad46d1c777feef3df503d1253499030e98f07d51c1f9ed3e`.
- Rollback: `32f39b738189a79074d3583fa63f529a37a9d2bd`, 397 files, exact current live navigation package, hosted tar SHA-256 `226c5b5779f95d7205fb0fa0c927aa236f97bccb34840b692d7023c61a672ae4`.
- HTTP rehearsals: 476 release / 473 rollback, zero failures, 20 exclusions each, and 404 for both player URL forms on rollback. No live Pages or physical-device claims.

The [integration run](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50734239334) remains separate. Production deployment 8717254086 and PR #127 were left unchanged. No merge, deployment, rerun or Codex session was started.

**Next step owner: Dot.** Monitor mandatory integration checks and report readiness; do not merge or deploy without separate approval.
