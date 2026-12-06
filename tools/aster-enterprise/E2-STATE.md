# Aster Works E2 implementation state

## G2 interface note

The preceding E2 implementation is retained as the native service-engine contract and recovery record. The current G2 candidate changes the public CA-01 presentation to a state-derived, one-decision-at-a-time guide. It removes the visitor role selector and checkpoint/report file controls while retaining this journal's v1 key/envelope and all engine APIs. See [`tools/guided-experience/STATE.md`](../guided-experience/STATE.md) for exact candidate and browser evidence. Do not interpret the historical paragraph below that refers to checkpoint recovery UI as the current visitor interface.

Production and rollback remain `3e11c507acbe8e2851dac2da2350de03dcb86456` (S1). Architecture checkpoint `efa99b23a96d65ae15b69cce83841501d9c65615` is the parent planning baseline on `initiative/aster-e2`. See [the service contract](E2-SERVICE-JOURNEY.md).

E2a admits one immutable purchasing profile. The original default purchasing API remains the Lakeside profile. The CA-01 inspector and enterprise catalog open a separate native workspace without recording a command. A reviewed release, coded request and PO approval require individual role, preview and confirmation. An isolated, bounded command stream replays into the native engine and writes one stored value after verification. The three legacy checkpoint and report hash oracles reproduce the released bytes.

The October 14 source observation stays at date precision. Its original time, timezone and duty are unavailable. The fictional follow-up sample declares reference duty at 08:30 UTC on November 16, 2026. The technician's fictional work versions are dated November 17 and, if returned, November 18 at 10:00 UTC. The fixture owns two distinct 85/86 °C readings for each version at 11:00 and 12:00 UTC. A separate simulated verifier needs two good observations at that duty below the 90 °C watch threshold within 24 hours after that work. The scoped lesson supports one rework and retains the returned version. The scenario establishes neither causation nor physical compliance.

E2b adds the two receipts, native document matching and accounting, separate settlement authority, independent work verification, scoped report and exact checkpoint recovery. Purchases, receipts and posted invoice IDs are namespaced to CA-01. The v1 service journal persists commands in a single session key and stores no caller-supplied coding, derived totals or measurements. Checkpoint recovery accepts the exact canonical UTF-8 download up to 32 KiB after replay and confirmation. Stale writes, storage failures and malformed checkpoints preserve the last stored value.

## Verification and continuation

Use `node --test tools/aster-enterprise/e2.test.cjs tools/aster-enterprise/catalog.test.mjs`, the canonical projection checks, and `node tools/aster-enterprise/e2-browser.cjs` with the existing Playwright and axe paths. The fixture oracles cover the $480 open commitment, $240 receipt proxy, held and ready invoice, $480 posted/unpaid and $480 settled. Settlement leaves verification open. The latest accepted work version contributes exactly one count. Legacy Lakeside baseline checkpoint and report hashes are fixed regression oracles.

The exact candidate integration tree, release gate and rollback rehearsal are recorded in the E2 pull request. Physical devices, native assistive technology, field performance and specialist acceptance remain open. S1 remains production and the immediate E2 recovery target.
