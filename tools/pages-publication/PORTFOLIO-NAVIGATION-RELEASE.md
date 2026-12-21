# Portfolio navigation release package

Preparation only. This carries the two navigation merges already on main: Home (#154) and Selected Work/Demos (#153). It does not admit the private materials scenario or change the live site.

| | Candidate | Immediate rollback |
|---|---|---|
| Profile | portfolio-navigation-release | living-plant-mobile-preview-release |
| Source | 32f39b738189a79074d3583fa63f529a37a9d2bd | 683aed2f81606885f4097d8807722177bfa19e6b |
| Payload SHA-256 | e919ca3b2d9485681f0087817a7a8b79607ce93da4b5cb4a1cc6640cc64fb905 | a43e1fb1dd5510090460e73f4145c0b23870da2c79ecbab8754b01e193d72914 |
| Manifest SHA-256 | 0c082f584b9058959f343eb566f3706c58cc5c1e0a91c3733af50b10d0e46a4e | c951b146fe11f4b9dc8db5de375b538ec7aaaacd70208874325676ecc0753db0 |
| Visitor inventory | 397 files / 63 HTML | 397 files / 63 HTML |

Six files change: Home, Selected Work, Demos and their three stylesheets. The other 391 files, including the bigger homepage preview media and layout stylesheet, the simulator, and the standalone apps, match the current live release. Both local archives verified against every manifest file, including both hidden files and 20 publishing exclusions. The exact navigation merge passed [all 12 post-merge jobs](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50720297050).

The local warm-cache test used one WebKit context at 390 px and ordinary navigation through Home, Work and Demos. Each new page requested its new stylesheet; reverting to the pinned rollback restored all three previous layouts without clearing cache. This is not a live Pages cache test. The proposed audit verifies each navigation stylesheet URL, exact bytes and CSS content type, while keeping existing preview, simulator and evidence checks.

The workflow proposal adds one profile option, preserving the manual dispatch, owner, main-only, first-attempt, same-run archive, and protected Pages environment controls. The package does not authorize hosted validation or production. Live deployment 8714278896 remains the rollback baseline. Hosted validation and any subsequent merge/activation or deployment are separate decisions.
