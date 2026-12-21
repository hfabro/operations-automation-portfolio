# Living Plant mobile preview release profile

Packages the exact merged PR #151 source. No visitor changes are introduced by this profile, and it does not authorize a production dispatch. Only the phone layout changes; the video and desktop layout are unchanged.

| | Proposed release | Immediate rollback |
| --- | --- | --- |
| Profile | living-plant-mobile-preview-release | portfolio-home-focus-release |
| Source | 683aed2f81606885f4097d8807722177bfa19e6b | 049b2333324a6f9681326aa2d7aae73738d3607e |
| Payload SHA-256 | a43e1fb1dd5510090460e73f4145c0b23870da2c79ecbab8754b01e193d72914 | e5904040f6b09b8f96a6a6277a2453f883157b7eecd2cf26d92163935e1851ef |
| Manifest SHA-256 | c951b146fe11f4b9dc8db5de375b538ec7aaaacd70208874325676ecc0753db0 | dbe7dd94b4b0cb8fb91c06250795bba69b1e50600ac7449bdedcbfc5fc9a006e |
| Visitor inventory | 397 files / 63 HTML | 397 files / 63 HTML |

Rollback matches live deployment 8713366445. Only the Home HTML and its versioned preview CSS differ. Both archives passed GNU tar verification and retain all 20 publishing exclusions. In the local warm-cache rehearsal, the preview widened from 183 to 352 CSS px at a 390 px viewport, and switching back restored the previous width without clearing cache. This does not establish live Pages cache behavior.

The proposed live audit verifies the exact versioned preview stylesheet and existing trailer, poster, simulator entries and factory modules. The workflow adds only a profile choice; its owner, main-only, first-attempt, same-run artifact and protected environment controls are unchanged.

Next: validation-only hosted packaging, review and integration. The owner must separately authorize a production dispatch. After an approved deployment, verify the live homepage and both simulator entries. If authorized to recover, deploy the pinned rollback and verify its prior layout.
