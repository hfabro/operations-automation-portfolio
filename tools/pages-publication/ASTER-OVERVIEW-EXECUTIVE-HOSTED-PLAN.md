# Aster overview executive-link successor: hosted verification plan

Local-only workflow commit `35cad3de0dc25c9d2a1c703897ca122ba7dd93ec` (tree `a69953b23242f7f8a9426d0acad4064276939d67`) is directly atop PR #156 head `b1852ff3d542d069cff3e13ce4d486356d1e01c5`. It adds only the read-only Linux test workflow and archive verifier. The committed workflow has no Pages write, OIDC, deployment environment or deploy step. One first-attempt job is gated by repository, owner, and the exact tag `validate-aster-overview-preview-b1852ff-once`.

The local rehearsal and re-open of both archives passed for corrected source `ef458920e9c729b7b5771dc72d85c435ef921462` (398 files) and navigation rollback `32f39b738189a79074d3583fa63f529a37a9d2bd` (397 files). Prior hosted run 50731425712 used different bytes; do not reuse it as successor package evidence.

Neither the validation branch `validate/aster-overview-opening-once` nor the trigger tag has been published. [Integration run 50734239334](https://github.com/hfabro/operations-automation-portfolio/actions/runs/50734239334) is separate. Running the validation requires separate authorization to publish the exact public validation refs and trigger one job. No merge, deployment, or Codex session is authorized by this plan.

**Next step owner: Dot.** On approval, start the one validation-only run and download and verify both archives; keep the integration draft unmerged.
