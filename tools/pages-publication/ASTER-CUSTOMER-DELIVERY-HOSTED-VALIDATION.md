# Increment 6 · Validation-only Linux handoff

[Approved scope](https://github.com/hfabro/operations-automation-portfolio/commit/c118599d38230fddf0db1eff1f7cad1e5ee47e26). The workflow verifies the handoff's exact two-file delta, then switches to its reviewed sole parent `68f665cd8c3507a267e20ae2e22b5c9b0ab8745b`, tree `9de3c13d52fdf70db405c8ad47abdcf2acc8572d`. The runner and handoff commits are not the visitor content sources.

- Release: `aster-production-customer-delivery-release`, source `161e46a7c2e691ffc1db6d555b0dbce649345424`, payload `1750513297d214808b2705e238e47cc7de6df449275148a02e3755c1c974d339`.
- Immediate rollback: `aster-production-delivery-risk-release`, source `5df0027f4c9fc3e797f916a15e85ef9b25677d0c`, payload `fa06d018071a8cda2fe039f8ef50a8891f4475e2a1cc9aca8fb08767b80af6db`.

Codex owns trigger review. Inspect the committed YAML, including the three double-braced expressions and owner, repository, tag creation, non-forced push and first-attempt guards. Verify `validate-aster-customer-delivery-release-68f665c-once` is absent, unused and matches no other workflow. Only then may the authorized owner account create that single lightweight tag at the exact reviewed handoff. Do not move, recreate, or rerun it; report a hold if the result is uncertain or fails.

Review the original ordinary evidence artifact `aster-customer-delivery-release-proof-<run ID>` within seven days: runner and handoff identities, two exact manifests, 381/378 archived files, 497/484 staged HTTP probes, 447/445 loopback audit probes, ten/eight JavaScript MIME checks, both rollback 404s, the three-added/two-changed/376-unchanged delta, and all three regression tests covering eight profiles. Record artifact ID and GitHub-reported digest. Reuse the independently accepted browser staging evidence.

Contents read only, no persisted credentials, no Pages environment or Pages artifact, and no deploy permission. No settings or production changes. GNU tar and loopback receipts do not establish real Pages transport, MIME or cache behavior.
