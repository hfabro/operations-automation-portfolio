# Aster Works executive entry correction

The mandatory checks on [run 50732709150](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50732709150) showed that the **Open executive evidence review** link fell below the first viewport. The product fix puts it beside the Living Plant entry on both direct and in-session overview variants. The existing E4 viewport assertion was not changed. Chrome, Firefox and WebKit each passed E4 at 320, 390, 768 and 1440 px, including role navigation, axe, journals and replayable comparisons.

- [Draft PR #156](https://github.com/hfabro/operations-automation-portfolio/pull/156) successor `b1852ff3d542d069cff3e13ce4d486356d1e01c5`, preview merge tree verified identical `2b0f16bb86af951966586818f541fc6059457505` as merge commit.
- New source `ef458920e9c729b7b5771dc72d85c435ef921462`; payload `878a1b72eb993ce8c70cfc99814315e22fa0f2235bbdeb8485a00c50a305dcb0`; manifest SHA-256 `3293e8a6cf42333b2f9488671c719f6cceb05e153f766cbf969e5ada3c41c91a`. The old candidate tuple is rejected.
- Locally verified both archives, 476/473 live-audit rehearsal checks, and a same-origin WebKit forward/rollback rehearsal without clearing cache. The rollback is the same 397-file live navigation payload and the new package has 398 files. Home, the video, the simulator and the evidence document media policy are unchanged.

The older hosted archive proof is historical and does not establish the changed candidate bytes. Only the normal draft integration workflow is starting. No new hosted packaging run, Codex session, merge or deployment was started.

**Next step owner: Dot.** Monitor the new exact integration run. The changed package still needs separately authorized hosted archive validation before a release.
