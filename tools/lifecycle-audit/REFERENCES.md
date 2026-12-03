# Exact reference register

Snapshot taken before publishing this audit branch. Full SHAs below are Git object identities. Remote branch names are relative to `refs/heads/`. “Outside main” counts commits at the tip or in its ancestry that protected main cannot reach. “Exclusive” counts commits reachable through that branch alone among the inventoried remote branches. An older ancestor can differ in tree bytes from today's release and still be fully recoverable through main.

Classification abbreviations are defined in [the recovery assessment](ASSESSMENT.md). For every release-retirement candidate, the replacement recovery ref is protected `refs/heads/main` at `70e0b7e3835595d3c1ab35e650af001eaaa994a7` and the row's exact immutable commit. All eligible rows are verified ancestors, with zero commits outside main and zero exclusive commits. No tracked branch-name dependency was found in the searched Markdown, YAML and JSON across public tips, no recorded PR uses an eligible branch as its base, and no inventoried local worktree has one checked out. GitHub links to a retired branch name could fail. Forks, bookmarks and external consumers remain outside this proof. Eligibility requires exact-head revalidation and separate owner authorization before any operation.

| Remote branch | Exact tip | Outside main / exclusive | Class | PR / local or dependency note |
| --- | --- | --- | --- | --- |
| `acceptance/owner-70e0b7e` | `45dca4afab4c1663152168ecd21bb7cacc2d0b41` | 2 / 1 | Evidence | Owner matrix, graphics driver and updated continuity record. |
| `audit/production-experience-9ca4658` | `51a1ae7c3f0f524ad7a06eee8e675911381aa840` | 1 / 1 | Evidence | Independent assessment, numeric evidence and reproduction drivers. |
| `content/clarify-browser-simulation-scope` | `1d7f35a53cbe89eb3aa646c7af8cdeeeccb213fe` | 0 / 0 | Eligible | [#27](https://github.com/hfabro/operations-automation-portfolio/pull/27) · Exact ancestor. Retain merged PR record and immutable commit. |
| `design/demo-product-ui` | `0b7585e8a8999a54acc78f1defa71db3417c29f4` | 0 / 0 | Eligible | [#9](https://github.com/hfabro/operations-automation-portfolio/pull/9) · Exact ancestor. Retain merged PR record and immutable commit. |
| `design/enterprise-demo-usability` | `c5baf390d851569947cee71804e800a960e4b019` | 0 / 0 | Eligible | [#10](https://github.com/hfabro/operations-automation-portfolio/pull/10) · Exact ancestor. Retain merged PR record and immutable commit. |
| `design/interactive-affordances` | `9fbc166c67f1f26d81495d8f935998e673028512` | 0 / 0 | Eligible | [#8](https://github.com/hfabro/operations-automation-portfolio/pull/8) · Exact ancestor. Retain merged PR record and immutable commit. |
| `design/modern-demo-surfaces` | `204520931a9aafacbbb4c7818ba67ac370e8c779` | 0 / 0 | Eligible | [#6](https://github.com/hfabro/operations-automation-portfolio/pull/6) · Exact ancestor. Retain merged PR record and immutable commit. |
| `design/modern-rounded-portfolio` | `f702c2449d160a0637518c2273e4e0cab610bde4` | 0 / 0 | Eligible | [#5](https://github.com/hfabro/operations-automation-portfolio/pull/5) · Exact ancestor. Retain merged PR record and immutable commit. |
| `design/streamline-systems` | `1f8f2fd46997fdfe5ab562fce74cd6ac4e86ddc8` | 0 / 0 | Eligible | [#7](https://github.com/hfabro/operations-automation-portfolio/pull/7) · Exact ancestor. Retain merged PR record and immutable commit. |
| `design/streamlined-portfolio` | `24736c24e0d9f00c5ab82d1675602f56209de033` | 0 / 0 | Eligible | [#4](https://github.com/hfabro/operations-automation-portfolio/pull/4) · Exact ancestor. Retain merged PR record and immutable commit. |
| `docs/current-portfolio-handoff` | `4bf68e53fe0263bf0347f453e368826175209b4f` | 0 / 0 | Eligible | [#40](https://github.com/hfabro/operations-automation-portfolio/pull/40) · Exact ancestor. Retain merged PR record and immutable commit. |
| `docs/refresh-published-bi-guide` | `9a551afb0f39dd38e721d9f900c94ce901874567` | 0 / 0 | Eligible | [#28](https://github.com/hfabro/operations-automation-portfolio/pull/28) · Exact ancestor. Retain merged PR record and immutable commit. |
| `feat/captured-invoice-preview` | `61daf932e82ae2fcd69b72ef4c18a2f25dc3393b` | 0 / 0 | Eligible | [#29](https://github.com/hfabro/operations-automation-portfolio/pull/29) · Exact ancestor. Retain merged PR record and immutable commit. |
| `feat/invoice-first-visit-guide` | `6296b7f197ce440ba3f8f54ef385a5042fb67f9d` | 0 / 0 | Eligible | [#33](https://github.com/hfabro/operations-automation-portfolio/pull/33) · Exact ancestor. Retain merged PR record and immutable commit. |
| `feat/management-source-invoices` | `01395a86a210c3845e452c2c1dee909462b90753` | 0 / 0 | Eligible | [#32](https://github.com/hfabro/operations-automation-portfolio/pull/32) · Exact ancestor. Retain merged PR record and immutable commit. |
| `feat/read-only-evidence-review` | `7fd408e49c378849637e94f1a28ad911935077cf` | 0 / 0 | Eligible | [#39](https://github.com/hfabro/operations-automation-portfolio/pull/39) · Exact ancestor. Retain merged PR record and immutable commit. |
| `feat/report-to-work-story-handoff` | `085176543d21003a56b2dc35f247f6f6ecb72257` | 0 / 0 | Eligible | [#35](https://github.com/hfabro/operations-automation-portfolio/pull/35) · Exact ancestor. Retain merged PR record and immutable commit. |
| `feat/source-invoice-staging` | `e3167cf806425359eaca4f96c312c5e015164850` | 0 / 0 | Eligible | [#30](https://github.com/hfabro/operations-automation-portfolio/pull/30) · Exact ancestor. Retain merged PR record and immutable commit. |
| `feat/source-invoice-walkthrough` | `fb01b29bec25956fab3d968c314d7ef8080579ac` | 0 / 0 | Eligible | [#31](https://github.com/hfabro/operations-automation-portfolio/pull/31) · Exact ancestor. Retain merged PR record and immutable commit. |
| `feat/work-to-management-review` | `363dd35b781769d6b8ac43de71b7620c87ebd6d6` | 0 / 0 | Eligible | [#36](https://github.com/hfabro/operations-automation-portfolio/pull/36) · Exact ancestor. Retain merged PR record and immutable commit. |
| `fix/demo-accessibility` | `83896649ff6e48e11ef7bd41eed2bcde499335c3` | 0 / 0 | Eligible | [#3](https://github.com/hfabro/operations-automation-portfolio/pull/3) · Exact ancestor. Retain merged PR record and immutable commit. |
| `fix/evidence-journal-source-provenance` | `4c26dc9798033be3e2c9a1801427bab4638af7a0` | 0 / 0 | Eligible | [#37](https://github.com/hfabro/operations-automation-portfolio/pull/37) · Exact ancestor. Retain merged PR record and immutable commit. |
| `fix/navigation-and-demo-flow` | `c4e82b09f474bac26ced361f16ceebf1fc9b0830` | 0 / 0 | Eligible | [#11](https://github.com/hfabro/operations-automation-portfolio/pull/11) · Exact ancestor. Retain merged PR record and immutable commit. |
| `fix/production-ux-acceptance` | `71a228fdec10311fa3acb505dbd77461caac613f` | 0 / 0 | Evidence | [#47](https://github.com/hfabro/operations-automation-portfolio/pull/47) · Exact authorized PR #47 head. Tree equals production. |
| `fix/public-release-audit` | `838cb26cb01de1bd40e7ccd9290ed5d6fcadbfdc` | 0 / 0 | Eligible | [#1](https://github.com/hfabro/operations-automation-portfolio/pull/1) · Exact ancestor. Retain merged PR record and immutable commit. |
| `fix/report-and-workflow-logic` | `40a65050750e2bdb18d97e1b21c31c61f03214e0` | 0 / 0 | Eligible | [#16](https://github.com/hfabro/operations-automation-portfolio/pull/16) · Exact ancestor. Retain merged PR record and immutable commit. |
| `fix/simulation-integrity` | `d27ed9e68d3c1a59d4e466b03fbd4171b22c82aa` | 0 / 0 | Eligible | [#17](https://github.com/hfabro/operations-automation-portfolio/pull/17) · Exact ancestor. Retain merged PR record and immutable commit. |
| `fix/telemetry-peak-description` | `1fab3d15db7960b08e25489e57d2c7064a136ec8` | 0 / 0 | Eligible | [#2](https://github.com/hfabro/operations-automation-portfolio/pull/2) · Exact ancestor. Retain merged PR record and immutable commit. |
| `improve/credible-demo-scale` | `411a08a87580642b896199e6ae2a892e88e167ec` | 0 / 0 | Eligible | [#13](https://github.com/hfabro/operations-automation-portfolio/pull/13) · Exact ancestor. Retain merged PR record and immutable commit. |
| `improve/electrical-heatmap` | `601066c8901ecc4929ee9cceb6622f541590657e` | 0 / 0 | Eligible | [#14](https://github.com/hfabro/operations-automation-portfolio/pull/14) · Exact ancestor. Retain merged PR record and immutable commit. |
| `improve/enterprise-showcase-20261201` | `dee280e2439a8ce398a2dbf3d17f5ced237ced37` | 0 / 0 | Evidence | [#41](https://github.com/hfabro/operations-automation-portfolio/pull/41) · Named Phase 1 integration checkpoint and PR #41. |
| `improve/executive-evidence-discovery` | `86f92892c0b6268c0f91dc754d0c94305e583e46` | 2 / 2 | Evidence | Conditional contract and no-change assessment. |
| `improve/focused-demo-entry` | `e837965255f7292dded9ed2912785d935fa2e436` | 0 / 0 | Eligible | [#12](https://github.com/hfabro/operations-automation-portfolio/pull/12) · Exact ancestor. Retain merged PR record and immutable commit. |
| `improve/hub-journal-source-labels` | `e62ed2e3d3ebcb58ce5142175affabd58de8d70a` | 0 / 0 | Eligible | [#38](https://github.com/hfabro/operations-automation-portfolio/pull/38) · Exact ancestor. Retain merged PR record and immutable commit. |
| `improve/immersive-industrial-intelligence` | `a668cc1e7d2f0a21afebc923b8bfdbd7132e1540` | 0 / 0 | Evidence | [#45](https://github.com/hfabro/operations-automation-portfolio/pull/45) · Named Phase 3 exact candidate and PR #45. |
| `improve/phase2-decision-cases` | `f28fd62b711026983ed91786970482b54699486e` | 0 / 0 | Evidence | [#44](https://github.com/hfabro/operations-automation-portfolio/pull/44) · Named Phase 2 exact candidate and PR #44. |
| `improve/portfolio-demo-experience` | `50ad414b3a4ae6de41673be44f73559006a6cf17` | 0 / 0 | Eligible | [#18](https://github.com/hfabro/operations-automation-portfolio/pull/18) · Exact ancestor. Retain merged PR record and immutable commit. |
| `improve/professional-positioning` | `d672182ce026bac408fee554dc36a5ca121f5203` | 0 / 0 | Evidence | [#46](https://github.com/hfabro/operations-automation-portfolio/pull/46) · Named Phase 4 exact candidate and PR #46. |
| `improve/smart-factory-evidence` | `475420a0bc9b360cc10d98658c00c2ddbb694a2b` | 0 / 0 | Evidence | [#43](https://github.com/hfabro/operations-automation-portfolio/pull/43) · Named Smart Factory exact candidate and PR #43. Local tip differs: `a910e57fc14d103329c78df9af7c1b1ee9b35c77`. |
| `improve/visitor-journeys` | `6b1b8a70efab4158154f9576933cf2460ed40b5c` | 0 / 0 | Eligible | [#15](https://github.com/hfabro/operations-automation-portfolio/pull/15) · Exact ancestor. Retain merged PR record and immutable commit. |
| `main` | `70e0b7e3835595d3c1ab35e650af001eaaa994a7` | 0 / 0 | Production | Protected Pages source. Retains the authorized head, exact rollback and sanitized root in its ancestry. Local tip differs: `ee79214386ed042667f684f9283684fd1c30b648`. |
| `maintenance/release-record-70e0b7e` | `1b065b358c033e6578e681c08ce60caaaa974ee8` | 1 / 0 | Evidence | Durable, directly linked release and rollback record. Commit also reached by owner acceptance. |
| `phase2/connected-business-intelligence` | `d79b9e29a2fd19a9107fb0fa7a7766cb8747d498` | 0 / 0 | Authoritative dependency | [#19](https://github.com/hfabro/operations-automation-portfolio/pull/19) · Named in the canonical BI README. Preserve the pointer until the instructions are reviewed. |
| `phase3/business-time-foundation` | `69793cae163dd956d54116c68f2dbdeb368f6b0c` | 0 / 0 | Authoritative dependency | [#21](https://github.com/hfabro/operations-automation-portfolio/pull/21) · Named in the exact main CI pull-request trigger. Preserve until triggers are explicitly reviewed. |
| `phase3/document-inbox` | `3ee0280091157489b3548f8afc5c7d1b29e127ee` | 0 / 0 | Eligible | [#22](https://github.com/hfabro/operations-automation-portfolio/pull/22) · Exact ancestor. Retain merged PR record and immutable commit. |
| `phase3/finance-policy-review` | `ca74ec2fbabb4ef9757007c51da00cf022bb3814` | 0 / 0 | Eligible | [#23](https://github.com/hfabro/operations-automation-portfolio/pull/23) · Exact ancestor. Retain merged PR record and immutable commit. |
| `phase3/management-overview` | `6b5f4edff2da16bfef3eb46d72c97761259986f4` | 0 / 0 | Eligible | [#20](https://github.com/hfabro/operations-automation-portfolio/pull/20) · Exact ancestor. Retain merged PR record and immutable commit. |
| `phase3/ubl-invoice-intake` | `0488a9c28c772e742ee207e945a8b7458f7ed026` | 0 / 0 | Blocked | [#24](https://github.com/hfabro/operations-automation-portfolio/pull/24) · Exact Git content remains on main, and a local worktree still uses this branch. Review the checkout and retain pointer until its role is resolved. |
| `phase4/finance-resolution` | `6cf48b2d863ba964870428a5f7b136c1b51ff2ab` | 0 / 0 | Eligible | [#25](https://github.com/hfabro/operations-automation-portfolio/pull/25) · Exact ancestor. Retain merged PR record and immutable commit. |
| `qa/wait-report-import-completion` | `430715da302be6d813db5c5a990f519c302aded1` | 0 / 0 | Eligible | [#26](https://github.com/hfabro/operations-automation-portfolio/pull/26) · Exact ancestor. Retain merged PR record and immutable commit. |
| `research/phase2-decision-experiments` | `3608f0b9549e542ff2b32073e17aca4d3de03201` | 3 / 3 | Unique historical | Three non-main commits. Original decision and WebGL test source, explicitly retained. |
| `research/phase2-experience` | `5d02fe730ccd09afd5f829e9e9d88e6b48df1976` | 2 / 2 | Unique historical | [#42](https://github.com/hfabro/operations-automation-portfolio/pull/42) · Two non-main commits. Separate experience lab and closed unmerged PR #42. Local tip differs: `96225daaec9969097a5af21b3895d9d0b1a6aa38`. |
| `test/native-review-failure-diagnostics` | `edf59034decb2a9f9ba265ca642c5e70c3bb0ef1` | 0 / 0 | Eligible | [#34](https://github.com/hfabro/operations-automation-portfolio/pull/34) · Exact ancestor. Retain merged PR record and immutable commit. |

There were no remote tags or advertised notes/replace refs. The 47 advertised pull head refs pair with the 47 API records below. All PR head objects were verified reachable from the inventoried branch set. Merged heads are also ancestors of main. Closed PR #42 and both unique research refs are retained.

| PR | State | Exact head and corresponding branch | Recorded merge commit |
| --- | --- | --- | --- |
| [#1](https://github.com/hfabro/operations-automation-portfolio/pull/1) | merged | `838cb26cb01de1bd40e7ccd9290ed5d6fcadbfdc` · `fix/public-release-audit` | `c30e7bec6511382067d805390ec6d7cfa39e7068` |
| [#2](https://github.com/hfabro/operations-automation-portfolio/pull/2) | merged | `1fab3d15db7960b08e25489e57d2c7064a136ec8` · `fix/telemetry-peak-description` | `99438e669953afd223bf90498fdd892c61e9f1ec` |
| [#3](https://github.com/hfabro/operations-automation-portfolio/pull/3) | merged | `83896649ff6e48e11ef7bd41eed2bcde499335c3` · `fix/demo-accessibility` | `c937c4c0e4632ed511a8d22fcae4b0b217c1df95` |
| [#4](https://github.com/hfabro/operations-automation-portfolio/pull/4) | merged | `24736c24e0d9f00c5ab82d1675602f56209de033` · `design/streamlined-portfolio` | `7b20a40f679bc5cbe6ec4935314be86a6947f648` |
| [#5](https://github.com/hfabro/operations-automation-portfolio/pull/5) | merged | `f702c2449d160a0637518c2273e4e0cab610bde4` · `design/modern-rounded-portfolio` | `d59647baafb11592e9204acdacba7c0215def165` |
| [#6](https://github.com/hfabro/operations-automation-portfolio/pull/6) | merged | `204520931a9aafacbbb4c7818ba67ac370e8c779` · `design/modern-demo-surfaces` | `5220a227e413fd19c299965a6fccb30f9381a6e6` |
| [#7](https://github.com/hfabro/operations-automation-portfolio/pull/7) | merged | `1f8f2fd46997fdfe5ab562fce74cd6ac4e86ddc8` · `design/streamline-systems` | `73cb7e5e4c2a6d54ac7bddb03f40647b42dfecd4` |
| [#8](https://github.com/hfabro/operations-automation-portfolio/pull/8) | merged | `9fbc166c67f1f26d81495d8f935998e673028512` · `design/interactive-affordances` | `f473263094b06529d5fc9f305eb2d7192089c48d` |
| [#9](https://github.com/hfabro/operations-automation-portfolio/pull/9) | merged | `0b7585e8a8999a54acc78f1defa71db3417c29f4` · `design/demo-product-ui` | `1f8ad8b5abc6df8e32b45ff25523ad621798d43c` |
| [#10](https://github.com/hfabro/operations-automation-portfolio/pull/10) | merged | `c5baf390d851569947cee71804e800a960e4b019` · `design/enterprise-demo-usability` | `38c8ce8dac0ec5f9a43b5c82f6e108fb67c8070c` |
| [#11](https://github.com/hfabro/operations-automation-portfolio/pull/11) | merged | `c4e82b09f474bac26ced361f16ceebf1fc9b0830` · `fix/navigation-and-demo-flow` | `dfd183992b2fcf1e5a7d1d33d0de6db7dafe1826` |
| [#12](https://github.com/hfabro/operations-automation-portfolio/pull/12) | merged | `e837965255f7292dded9ed2912785d935fa2e436` · `improve/focused-demo-entry` | `90b0888e7bf7f5364dc439dc564b54a0bdd6b172` |
| [#13](https://github.com/hfabro/operations-automation-portfolio/pull/13) | merged | `411a08a87580642b896199e6ae2a892e88e167ec` · `improve/credible-demo-scale` | `a14c51dcab697c17e6dd389f095f6e9e15080359` |
| [#14](https://github.com/hfabro/operations-automation-portfolio/pull/14) | merged | `601066c8901ecc4929ee9cceb6622f541590657e` · `improve/electrical-heatmap` | `f0ab294495de7207d767cc49b40bd409cb827e24` |
| [#15](https://github.com/hfabro/operations-automation-portfolio/pull/15) | merged | `6b1b8a70efab4158154f9576933cf2460ed40b5c` · `improve/visitor-journeys` | `94ab9d2280d01419e5aabaf4296ec7bc9ba30c2b` |
| [#16](https://github.com/hfabro/operations-automation-portfolio/pull/16) | merged | `40a65050750e2bdb18d97e1b21c31c61f03214e0` · `fix/report-and-workflow-logic` | `f452ca55ada0e6b12b405299755cb5fb3afad6e0` |
| [#17](https://github.com/hfabro/operations-automation-portfolio/pull/17) | merged | `d27ed9e68d3c1a59d4e466b03fbd4171b22c82aa` · `fix/simulation-integrity` | `9264d5076527bf43918e15d2a8d941a8307e8fbb` |
| [#18](https://github.com/hfabro/operations-automation-portfolio/pull/18) | merged | `50ad414b3a4ae6de41673be44f73559006a6cf17` · `improve/portfolio-demo-experience` | `899e91dae211a14a03e8dc0e48a40aeadcf611fc` |
| [#19](https://github.com/hfabro/operations-automation-portfolio/pull/19) | merged | `d79b9e29a2fd19a9107fb0fa7a7766cb8747d498` · `phase2/connected-business-intelligence` | `7d543ec1ae37ded90a5cb98f5c25a27a85e831ff` |
| [#20](https://github.com/hfabro/operations-automation-portfolio/pull/20) | merged | `6b5f4edff2da16bfef3eb46d72c97761259986f4` · `phase3/management-overview` | `2d857b18ff709af61ee4dcbfb85f745084cee5bc` |
| [#21](https://github.com/hfabro/operations-automation-portfolio/pull/21) | merged | `69793cae163dd956d54116c68f2dbdeb368f6b0c` · `phase3/business-time-foundation` | `69793cae163dd956d54116c68f2dbdeb368f6b0c` |
| [#22](https://github.com/hfabro/operations-automation-portfolio/pull/22) | merged | `3ee0280091157489b3548f8afc5c7d1b29e127ee` · `phase3/document-inbox` | `277fb4bb301c381dd278056ef0b739534f2a0c60` |
| [#23](https://github.com/hfabro/operations-automation-portfolio/pull/23) | merged | `ca74ec2fbabb4ef9757007c51da00cf022bb3814` · `phase3/finance-policy-review` | `e68a534e3005cc58bf21c1cf4d025bb5663f2f71` |
| [#24](https://github.com/hfabro/operations-automation-portfolio/pull/24) | merged | `0488a9c28c772e742ee207e945a8b7458f7ed026` · `phase3/ubl-invoice-intake` | `9a1804955068f8b435de03c7229430174c1217da` |
| [#25](https://github.com/hfabro/operations-automation-portfolio/pull/25) | merged | `6cf48b2d863ba964870428a5f7b136c1b51ff2ab` · `phase4/finance-resolution` | `8aadbf4ad7a3965343e61e0c969cbf10c80dfd22` |
| [#26](https://github.com/hfabro/operations-automation-portfolio/pull/26) | merged | `430715da302be6d813db5c5a990f519c302aded1` · `qa/wait-report-import-completion` | `5a4296a7041c8f11bc2560111b445998a4071129` |
| [#27](https://github.com/hfabro/operations-automation-portfolio/pull/27) | merged | `1d7f35a53cbe89eb3aa646c7af8cdeeeccb213fe` · `content/clarify-browser-simulation-scope` | `9642d6c84eb477f4b4bed3c49a013d4bbac16f39` |
| [#28](https://github.com/hfabro/operations-automation-portfolio/pull/28) | merged | `9a551afb0f39dd38e721d9f900c94ce901874567` · `docs/refresh-published-bi-guide` | `0622ba62611ed2b43883d2a206b0c96b2d5567b9` |
| [#29](https://github.com/hfabro/operations-automation-portfolio/pull/29) | merged | `61daf932e82ae2fcd69b72ef4c18a2f25dc3393b` · `feat/captured-invoice-preview` | `0c2ecc463c257b08f226bd41a0422d81b56dd993` |
| [#30](https://github.com/hfabro/operations-automation-portfolio/pull/30) | merged | `e3167cf806425359eaca4f96c312c5e015164850` · `feat/source-invoice-staging` | `dfdc93b927c579fcb1cc25fa70ea5f790fc60fff` |
| [#31](https://github.com/hfabro/operations-automation-portfolio/pull/31) | merged | `fb01b29bec25956fab3d968c314d7ef8080579ac` · `feat/source-invoice-walkthrough` | `62a46ff4f83d229ed50f72c69efc991d50ddfbcf` |
| [#32](https://github.com/hfabro/operations-automation-portfolio/pull/32) | merged | `01395a86a210c3845e452c2c1dee909462b90753` · `feat/management-source-invoices` | `c57ed33e62745ef4366e0baf21adbc824ea6a329` |
| [#33](https://github.com/hfabro/operations-automation-portfolio/pull/33) | merged | `6296b7f197ce440ba3f8f54ef385a5042fb67f9d` · `feat/invoice-first-visit-guide` | `28a9942b6747fb3181f543c5f8e8242bc4e2d663` |
| [#34](https://github.com/hfabro/operations-automation-portfolio/pull/34) | merged | `edf59034decb2a9f9ba265ca642c5e70c3bb0ef1` · `test/native-review-failure-diagnostics` | `9e0dd0bc9e70377b3b404f583c6c608f50927884` |
| [#35](https://github.com/hfabro/operations-automation-portfolio/pull/35) | merged | `085176543d21003a56b2dc35f247f6f6ecb72257` · `feat/report-to-work-story-handoff` | `4f3f2dfdb17777df76dd4cda4aa777e2cd269175` |
| [#36](https://github.com/hfabro/operations-automation-portfolio/pull/36) | merged | `363dd35b781769d6b8ac43de71b7620c87ebd6d6` · `feat/work-to-management-review` | `61741547f2c7239cb7fe18f2238f772a5f826cc0` |
| [#37](https://github.com/hfabro/operations-automation-portfolio/pull/37) | merged | `4c26dc9798033be3e2c9a1801427bab4638af7a0` · `fix/evidence-journal-source-provenance` | `73737faae09cac19e65cabbc38fc16632ef84fea` |
| [#38](https://github.com/hfabro/operations-automation-portfolio/pull/38) | merged | `e62ed2e3d3ebcb58ce5142175affabd58de8d70a` · `improve/hub-journal-source-labels` | `aa36821c2130e54645209b334cb594a820768845` |
| [#39](https://github.com/hfabro/operations-automation-portfolio/pull/39) | merged | `7fd408e49c378849637e94f1a28ad911935077cf` · `feat/read-only-evidence-review` | `8b79f2c39b5fa67e6a47d43b553c12fb08402de3` |
| [#40](https://github.com/hfabro/operations-automation-portfolio/pull/40) | merged | `4bf68e53fe0263bf0347f453e368826175209b4f` · `docs/current-portfolio-handoff` | `ee79214386ed042667f684f9283684fd1c30b648` |
| [#41](https://github.com/hfabro/operations-automation-portfolio/pull/41) | merged | `dee280e2439a8ce398a2dbf3d17f5ced237ced37` · `improve/enterprise-showcase-20261201` | `302101d7ccd35b6fbea1f8995ae713a5f7918f8e` |
| [#42](https://github.com/hfabro/operations-automation-portfolio/pull/42) | closed | `5d02fe730ccd09afd5f829e9e9d88e6b48df1976` · `research/phase2-experience` | — |
| [#43](https://github.com/hfabro/operations-automation-portfolio/pull/43) | merged | `475420a0bc9b360cc10d98658c00c2ddbb694a2b` · `improve/smart-factory-evidence` | `475420a0bc9b360cc10d98658c00c2ddbb694a2b` |
| [#44](https://github.com/hfabro/operations-automation-portfolio/pull/44) | merged | `f28fd62b711026983ed91786970482b54699486e` · `improve/phase2-decision-cases` | `568393acb764eb386dd4ca344a08bb07df6e0f84` |
| [#45](https://github.com/hfabro/operations-automation-portfolio/pull/45) | merged | `a668cc1e7d2f0a21afebc923b8bfdbd7132e1540` · `improve/immersive-industrial-intelligence` | `a39219c3e7cf4ad12754d2904e55565c46bc253e` |
| [#46](https://github.com/hfabro/operations-automation-portfolio/pull/46) | merged | `d672182ce026bac408fee554dc36a5ca121f5203` · `improve/professional-positioning` | `9ca46583ea7214940615b15d9b2a9bbe44bd5b56` |
| [#47](https://github.com/hfabro/operations-automation-portfolio/pull/47) | merged | `71a228fdec10311fa3acb505dbd77461caac613f` · `fix/production-ux-acceptance` | `70e0b7e3835595d3c1ab35e650af001eaaa994a7` |

## Distinct commits outside production

Repeated SHAs are listed only once. Branch path changes are relative to each branch's common ancestor with main.

| Commit | Retained through | Change scope |
| --- | --- | --- |
| `1b065b358c033e6578e681c08ce60caaaa974ee8` | `acceptance/owner-70e0b7e`, `maintenance/release-record-70e0b7e` | audit, acceptance or continuity documentation and test evidence |
| `45dca4afab4c1663152168ecd21bb7cacc2d0b41` | `acceptance/owner-70e0b7e` | audit, acceptance or continuity documentation and test evidence |
| `51a1ae7c3f0f524ad7a06eee8e675911381aa840` | `audit/production-experience-9ca4658` | audit, acceptance or continuity documentation and test evidence |
| `6cf7eea271d86c4c0dfa6af1514ed0752a7689e1` | `improve/executive-evidence-discovery` | audit, acceptance or continuity documentation and test evidence |
| `86f92892c0b6268c0f91dc754d0c94305e583e46` | `improve/executive-evidence-discovery` | audit, acceptance or continuity documentation and test evidence |
| `376c59d461aa8f209e1f14175267155e1b967e41` | `research/phase2-decision-experiments` | research source and documentation |
| `ab2c0b2b10aaf48db07b184b9b09c1b524893c41` | `research/phase2-decision-experiments` | research source and documentation |
| `3608f0b9549e542ff2b32073e17aca4d3de03201` | `research/phase2-decision-experiments` | research source and documentation |
| `96225daaec9969097a5af21b3895d9d0b1a6aa38` | `research/phase2-experience` | research source and documentation |
| `5d02fe730ccd09afd5f829e9e9d88e6b48df1976` | `research/phase2-experience` | research source and documentation |

## Actions payloads visible at snapshot

These short-lived archives are separate from Git refs and from CI run records. No archive deletion is recommended. Preserve the source and run identity even after service expiry.

| Artifact | Exact SHA / run | Reported bytes | Expiry shown by API | Retention |
| --- | --- | --- | --- | --- |
| github-pages 15759032367 | `70e0b7e3835595d3c1ab35e650af001eaaa994a7` · [run](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47172377950) | 2,454,183 | 2026-12-04T18:19:03Z | Production payload evidence |
| github-pages 15727556891 | `9ca46583ea7214940615b15d9b2a9bbe44bd5b56` · [run](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47119745852) | 2,444,321 | 2026-12-04T13:49:23Z | Rollback payload evidence |
| github-pages 15718615114 | `a39219c3e7cf4ad12754d2904e55565c46bc253e` · [run](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47104455753) | 2,389,521 | 2026-12-04T12:19:25Z | Historical payload, allow normal expiry |
| github-pages 15686375010 | `568393acb764eb386dd4ca344a08bb07df6e0f84` · [run](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47035731322) | 2,190,719 | 2026-12-04T04:30:23Z | Historical payload, allow normal expiry |

## Local refs and registered worktrees

Local inventory had 53 branch tips before publication, of which 49 matched remote tips, three differed, and one was the new isolated audit branch. No local branch carried a commit absent from the union of public branches. This records reachability, not equivalence of local files, ignored caches or private data. Local divergence is in the remote table. All registered worktrees returned a clean ordinary status at inventory time. Ignored files and other working directories are evaluated separately.

| Slot | Local branch | Exact tip at inventory | Status |
| --- | --- | --- | --- |
| 1 | `phase3/ubl-invoice-intake` | `0488a9c28c772e742ee207e945a8b7458f7ed026` | 0 tracked and 0 untracked status entries · retain pending separate local review |
| 2 | `improve/enterprise-showcase-20261201` | `dee280e2439a8ce398a2dbf3d17f5ced237ced37` | 0 tracked and 0 untracked status entries · retain pending separate local review |
| 3 | `main` | `ee79214386ed042667f684f9283684fd1c30b648` | 0 tracked and 0 untracked status entries · retain pending separate local review |
| 4 | `improve/immersive-industrial-intelligence` | `a668cc1e7d2f0a21afebc923b8bfdbd7132e1540` | 0 tracked and 0 untracked status entries · retain pending separate local review |
| 5 | `research/phase2-decision-experiments` | `3608f0b9549e542ff2b32073e17aca4d3de03201` | 0 tracked and 0 untracked status entries · retain pending separate local review |
| 6 | `research/phase2-experience` | `96225daaec9969097a5af21b3895d9d0b1a6aa38` | 0 tracked and 0 untracked status entries · retain pending separate local review |
| 7 | `improve/phase2-decision-cases` | `f28fd62b711026983ed91786970482b54699486e` | 0 tracked and 0 untracked status entries · retain pending separate local review |
| 8 | `audit/production-experience-9ca4658` | `51a1ae7c3f0f524ad7a06eee8e675911381aa840` | 0 tracked and 0 untracked status entries · retain pending separate local review |
| 9 | `audit/lifecycle-retention-70e0b7e` | `70e0b7e3835595d3c1ab35e650af001eaaa994a7` | 0 tracked and 0 untracked status entries · retain pending separate local review |
| 10 | `improve/professional-positioning` | `d672182ce026bac408fee554dc36a5ca121f5203` | 0 tracked and 0 untracked status entries · retain pending separate local review |
| 11 | `improve/smart-factory-evidence` | `a910e57fc14d103329c78df9af7c1b1ee9b35c77` | 0 tracked and 0 untracked status entries · retain pending separate local review |
