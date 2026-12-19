# Aster disruption release-profile hosted handoff

[Control decision](https://github.com/hfabro/operations-automation-portfolio/commit/6a81f6f1ae536da096dc53444b76a299a1c6553d). The reviewed runner stays at 49c7c9e755d54bbe8389c89dc795b1c9593e7fcd, tree cda841e77116fe51306e5ff67e2f55090e70586e. The job verifies it is the handoff's sole parent and switches to that exact checkout. It rehearses the approved 375-file release from ed74b4b and the 371-file immediate rollback from e0b24eb. The packaging source is neither the handoff nor the runner commit.

## Codex: check and run once

Verify the exact committed YAML and its three double-braced expressions, the two-file delta, and the trigger guard. Verify the new tag is absent, has not been used, and won't match another workflow. Only then, from the authorized hfabro account, push the single lightweight tag validate-aster-disruption-release-49c7c9e-once pointing at the exact reviewed handoff. Leave main, control, both candidate source refs, PR #127, and Pages settings untouched. Do not move or recreate the tag or rerun a failure. On uncertainty, check the existing tag and run before doing anything else.

## Read the receipts

Download the original ordinary artifact aster-disruption-release-proof-<run ID> within seven days. Preserve its run and artifact identity and GitHub digest. Review runner/handoff identities, exact manifests, public delta, 469 and 450 staged HTTP probes, both GNU tar archive receipts, 439 and 436 loopback live-audit probes, and three successful release-gate tests. Confirm six/four JavaScript MIME checks, both disruption routes on release and both 404s on rollback. The version of browser behavior already accepted at ed74b4b is unchanged; the hosted job does not repeat it.

No Pages environment, Pages artifact, deployment permission, production workflow change or release authorization. The ordinary artifact contains evidence only. GNU tar plus loopback does not prove real Pages artifact transport, cache behavior, live content types, or deployment. Return any failures as a hold.
