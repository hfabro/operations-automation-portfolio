# Codex-directed connected factory delivery

## Authority and responsibilities
Owner direction: Codex is the engineering director for the connected factory initiative. David retains scope, security, irreversible-action and exact-candidate production authority. AGENTS.md, RELEASE.md, SECURITY.md, native contracts and CONNECTED-FACTORY-DEMO-ONLY.md remain binding. Codex decisions must comply with them. GitHub is the durable coordination channel; this is an asynchronous handoff protocol, not a live inter-agent API.

Codex: inspect the current repository and evidence once; decide architecture, sequencing, canonical ownership, acceptance oracles, risk and bounded packages; review only meaningful integration results or exceptions. Prefer executable deterministic scripts, repository-native tools and bulk edits where justified. Avoid routine worker polling, repeated broad audits, duplicated context loading, and expensive reasoning for routine work. Codex may implement a materially difficult task itself if that is cheaper or safer, with exclusive ownership recorded first.

ChatGPT: execute admitted packages, implement, run focused checks, diagnose/fix ordinary failures, commit, reconcile evidence and advance to the next ready package without owner prompting. Do not re-litigate accepted decisions or invent new architectural scope. Escalate engineering decisions to the director via queue, not David; continue independent ready work. Escalate to David only for required owner authority or a material blocker preventing all useful progress.

GitHub Actions: deterministic generation, integrity/model checks, browser tests, rendering, reconciliation and evidence packaging. Avoid a separate full-suite run for each intermediate change; use existing milestone policy. Preserve mandatory exact-candidate acceptance and independent review, rollback and deployment verification.

## Coordination
Read WORK-QUEUE.md at the verified integration head before choosing work. Codex authors/revises the director plan and marks packages ready. ChatGPT may finish the pre-existing admitted scope under the bootstrap package while the initial director review is pending; this is not a Codex-authored decision. No unassigned expansion. Packages specify ID, owner, dependencies, base or required ancestor, exclusive paths/canonical owner, outcome, acceptance commands/oracles, evidence and stop/escalation conditions. Prefer one package spanning a coherent set of changes.

Use separate branch ownership for simultaneous work; a single integration writer at a time. Before commit verify expected current head; never force-update, overwrite concurrent changes or merge to main without exact owner approval. Reconcile drift before integration. Queue state is ready/active/blocked/verified/accepted; report actual result and exact SHA/run, distinguish worker verification from director or independent acceptance. Director updates package decisions; worker updates execution receipts only, without silently rewriting direction. If concurrent editing makes a queue update unsafe, record receipt in a distinct package file or PR comment and reconcile later.

## Cost discipline
Use the lowest reliable available model/effort for each class of task. Read targeted files and concise receipts, not entire histories. Prefer existing checked-in generators and tests; no invented APIs or credentials. Batch fetches within tool limits; after two similar failures diagnose rather than repeat. Keep bulky evidence out of public Git and preserve recoverable sources. Perform full mandatory validation at final milestone acceptance, not for status reporting. Use a single existing scheduled worker unless measured throughput justifies another. Scheduled runs are bounded and hourly; no guaranteed real-time dispatch, token-free AI execution or direct Codex invocation from ChatGPT.

## Final gate
Finish the whole agreed connected factory goal before requesting owner approval where feasible. Consolidate evidence, limitations, independent acceptance, exact candidate, rollback and release decision. No routine owner Continue prompts. Stop after accepted closure; no indefinite optimization.
