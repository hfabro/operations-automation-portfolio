# Aster Works overview preview: release-profile review

The private proposal is `0b5f0dce95b14487ddfde406481ac24457ea7cb0`, tree `2c22f2bb544fc43764b224f15d90bf2579ab88fe`, directly atop the staging tooling at `e1291c2586aa52572a54dca24fbc3cc569b885f4`. The candidate source `c5fc38bdda22cc0e6a827bbb533652459c5c17cc` is unchanged. The [staging receipt](https://github.com/hfabro/operations-automation-portfolio/commit/44c22400b9f5442cd746e9837b8b8a0d6ce0be3b) contains both source, payload, manifest and allowlist pins.

Local regression passed across all 19 profiles, including wrong source/digest, incorrect JavaScript/CSS MIME and swapped candidate/rollback archive rejection. The rebuilt manifests match the exact 398-file candidate and 397-file navigation rollback byte for byte. Loopback live-audit rehearsal passed 476 candidate and 473 rollback probes, plus exact playback player, overview styles, and both rollback 404s. Home, the simulator, their assets and all 20 exclusions remain intact. Warm-cache evidence is from the staging rehearsal, not live Pages.

The only deployment workflow change is one profile choice; protected controls are untouched. Nothing was pushed except this handoff note. There is no public candidate branch, PR, validation run or new deployment; current production remains 8717254086.

**Next step owner: Codex.** Review the private exact profile and pinned rollback. Then, if separately authorized, use one read-only hosted Linux validation of both archives. No merge or production dispatch is covered by this handoff.
