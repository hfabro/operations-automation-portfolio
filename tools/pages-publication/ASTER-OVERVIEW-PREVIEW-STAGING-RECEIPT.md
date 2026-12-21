# Aster Works preview: private staging receipt

Staging only. Source `c5fc38bdda22cc0e6a827bbb533652459c5c17cc`, tree `c04e0e2617b1938afd1539779aadc1377de81622`. Staging-only tooling `e1291c2586aa52572a54dca24fbc3cc569b885f4` has source as its direct parent. Both commits remain local; this receipt is the only handoff publication. No draft PR, Actions run, release profile, or deployment was started.

| | Aster candidate | Immediate rollback |
| --- | --- | --- |
| Visitor source | c5fc38bdda22cc0e6a827bbb533652459c5c17cc | 32f39b738189a79074d3583fa63f529a37a9d2bd |
| Allowlist SHA-256 | 73388e498473bf657d48b5d1638459de5e4fe6e07d1299348724052f267b0982 | 1ce72861e95aa26a0c3aebf5b96f63c669e9858d1b6931ba319e99e98481ded1 |
| Payload SHA-256 | 4fa748ec191a07b327b1b5b75868d5e77320502398344f56f63bf18305da8972 | e919ca3b2d9485681f0087817a7a8b79607ce93da4b5cb4a1cc6640cc64fb905 |
| Manifest SHA-256 | e15d7879877d846bfbdf08dc69e50f53a6e4b37a258f105f26e21d59411b3f97 | 0c082f584b9058959f343eb566f3706c58cc5c1e0a91c3733af50b10d0e46a4e |
| Inventory | 398 files; 63 HTML; 20 exclusions | 397 files; 63 HTML; 20 exclusions |
| Local HTTP probes | 519 passed | 518 passed |

The only added visitor file is `enterprise/gameplay-preview.js`; 29 paths were changed and 368 match rollback byte for byte. Home, the existing video and poster, and the simulator match. The normal inventory rejects the candidate without the explicit one-file overlay. Both archives passed byte/mode and hidden-file checks, and a fresh CRLF checkout reproduced both manifest hashes with the overlay pinned to LF.

Same-origin WebKit at 390 px, without clearing the cache, transitioned from the navigation package to the candidate after simulated old HTML expiration, loaded the exact versioned CSS, bootstrap, mounted view and player with verified MIME and bytes, played the loop, and restored the prior page on rollback. The player route returned 404 when rolled back; Home still linked to Living Plant. In-session behavior remains poster-only when the document forbids video (see the [source receipt](https://github.com/hfabro/operations-automation-portfolio/commit/743717219b8ea6778fd5a797fe6765d200e7c573)). Live deployment 8717254086 (navigation release) was unchanged. Physical iPhone Safari, live cache, and mandatory hosted integration checks are open.

**Next step owner: Dot.** Prepare a separately scoped release profile for these exact inputs; preserve the live navigation package as rollback and the existing owner-only deployment gate.
