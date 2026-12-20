# Portfolio homepage focus: merged, not deployed

[PR #149](https://github.com/hfabro/operations-automation-portfolio/pull/149) merged by owner authorization as 049b2333324a6f9681326aa2d7aae73738d3607e. The actual merge has approved head ef7da4b6d3274b0aa075db022973596369025da9 and base 172f3edfaa56531276a90bdcb1f3598f80777722 as parents. Its tree c6179f1c1593b79bfe97529df33ef5ff330f47b6 matches the checked preview.

[PR validation](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50686280291) passed 12/12 on the exact approved head. The previous run exposed a stale facility test; the test now taps the gallery disclosure before opening the same facility route. All 397 visitor files were unchanged by that correction. The exact filtered candidate has 63 visitor HTML pages and 20 publishing exclusions. Payload SHA-256: e5904040f6b09b8f96a6a6277a2453f883157b7eecd2cf26d92163935e1851ef.

[Post-merge validation](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50688122520) was queued at merge verification. Pages remains at deployment 8710831740 on 2bd05785fcd0ddd8f32d82f4da22147f961598fa. PR #148 also remains undeployed. Release profiles and deployment workflows were not changed, and no Pages run was dispatched.

**Next step owner: Dot.** Verify the post-merge CI result when reviewing this revision. Preparation of a release profile and production deployment are separate dispositions; any later rollback profile must match the actually live package, not assume PR #148 went live.
