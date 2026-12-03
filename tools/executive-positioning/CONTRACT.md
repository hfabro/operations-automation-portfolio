# Executive positioning and evidence discovery — implementation contract and checkpoint

Date: 2026-12-03. Status: discovery prepared; implementation and release not yet warranted by observed human evidence.

## Authority and state
- Repository ID 1443678560; verified public main baseline `70e0b7e3835595d3c1ab35e650af001eaaa994a7`. Preserve production and rollback `9ca46583ea7214940615b15d9b2a9bbe44bd5b56`.
- Owner acceptance: [ACCEPTANCE-70e0b7e](https://github.com/hfabro/operations-automation-portfolio/blob/45dca4afab4c1663152168ecd21bb7cacc2d0b41/tools/owner-acceptance/ACCEPTANCE-70e0b7e.md). Independent findings: [assessment](https://github.com/hfabro/operations-automation-portfolio/blob/51a1ae7c3f0f524ad7a06eee8e675911381aa840/tools/acceptance-audit/ASSESSMENT.md). Corrective release: [release evidence](https://github.com/hfabro/operations-automation-portfolio/blob/1b065b358c033e6578e681c08ce60caaaa974ee8/tools/ux-acceptance/RELEASE-70e0b7e.md).
- Older improve/professional-positioning head d672182ce026bac408fee554dc36a5ca121f5203 is an ancestor of the baseline (0 ahead, 6 behind at preflight); preserve it, do not restart it. No open PR at preflight.
- AGENTS.md, README.md, RELEASE.md, SECURITY.md, COPYRIGHT.md and canonical source/projection contracts govern all changes. The public README identifies this as a proof-of-work portfolio, not an established consultancy.

## Decision and scope
Retain controlled maintenance. Increase clarity of professional leadership responsibility and selection of existing evidence only if the validation below shows a material communication problem, or the owner explicitly authorizes a bounded editorial candidate. No new demo, visual overhaul, framework, data model, telemetry, tracking, route, integration, dependency or numerical claim. No production change without exact-revision evidence and explicit release authorization.

| Finding | Source inspection on baseline | Proposed treatment (not approved release copy) |
| --- | --- | --- |
| PRO-01 | Homepage leads with facilities/maintenance work and 20 years of experience; About describes facilities/capital, procurement, utilities, compliance, maintenance planning and team leadership, but scope is distributed. The prior audit rated business-value communication 3/5. | Keep headline "From plant-floor risk to accountable decisions." Candidate supporting copy: "I lead facilities and maintenance work across asset reliability, capital projects, utilities and compliance. I use manufacturing systems, business intelligence and automation to connect operating risk and cost to accountable decisions." Retain the existing experience statement and résumé/credentials links. Consider surfacing already published leadership domains on About only if needed. |
| UX-01 | Homepage opening "Start management review" and review-path card "Review maintenance and spend" use identical guided management-review URLs. A repeated destination is not inherently a defect; the audit identified possible choice ambiguity. | If reviewers confuse depth/purpose, retain the primary executive CTA and consider labeling the secondary card "Inspect the data behind decisions", linking to the existing data-and-methods page. Match its description to table grain, measures, source lineage and reconciliation. Preserve the guided review elsewhere and validate the native destination. |

No new employer scale, budget, staffing, savings, credential, authority or deployment claim without documented publication clearance. Existing case studies differentiate implemented workflow evidence, illustrative scenarios and prototypes; keep those boundaries adjacent to claims. Do not disclose private source inputs, participant identities or raw feedback in public Git.

## Use existing evidence before building
Share the existing public homepage for general review; select a direct entry when targeting a specific role. These routes were inspected in the baseline sources; prior release tests cover representative journeys.
- Facilities leadership: work/industrial-facility/#workbench; work/facilities-decision-support/; work/facilities-digital-operations/.
- Maintenance and reliability: work/repair-or-replace/#workbench; demos/cmms-lifecycle/; business-intelligence/machine-intelligence.html.
- Manufacturing and operational excellence: demos/plant-operations-hub/; work/compliance-automation/; work/digital-kanban/.
- BI and analytics: business-intelligence/management-overview.html?review=1#management-review-guide; business-intelligence/data-and-methods.html; business-intelligence/document-inbox.html.
- Digital transformation: smart-factory/; demos/smart-factory-roadmap/; demos/connected-operations/.
- Recruiter: resume/; about/#credentials; homepage contact.

## Validation plan and decision gate
Start with the unchanged live site. An authorized independent human reviewer, not necessarily the owner, may conduct the following short, consented assessment. Aim for three unfamiliar people across executive/operations, technical and recruiting perspectives if practical. This is a small qualitative sample, not a statistically representative conversion study. No sign-in, tracking code, real operational data or unsolicited contact required. Keep raw notes privately; publish only anonymous aggregate observations if cleared.

Give the role context, not the desired answers or route instructions.
1. Open homepage. At approximately 10 seconds ask what professional role/scope is apparent. Record unprompted interpretation.
2. At 30 seconds ask the reviewer to find evidence relevant to their role. Record chosen path, backtracking and any confusion about duplicate entry points.
3. At 60 seconds ask them to explain one decision the portfolio supports, identify whether the evidence is fictional or professional experience, and identify the next action. Allow more time after recording the observation.
4. Score each criterion separately as met / partial / not met / not observed: leadership scope, evidence selection, decision comprehension, evidence boundary, next action. Note actual activation count, elapsed time and observed friction, not inferred conversion.
5. Investigate repeated confusion or a materially misleading interpretation. If evidence shows no material friction, retain production and close this discretionary initiative. If it supports a change, document the specific failure and select the smallest candidate; do not broaden scope. If human reviewers are unavailable, record blocked and keep the candidate conditional. Simulated audiences and browser agents can validate task reachability but cannot substitute for human comprehension.

Independent physical iOS/Android and native assistive-technology acceptance remain separate open controls in the owner record. Authorized testers may perform them; do not claim device emulation or synthesized speech closes those gates. Public field performance is unavailable per prior record; do not add analytics just to obtain it.

## Candidate acceptance (only after gate)
- Reverify repository ID, main, branch head and existing evidence. If main moved, reconcile the contract before changes.
- Prefer homepage and About copy changes only, and reuse existing links/components. Preserve hero hierarchy, direct résumé/credentials/contact, original gallery, Aster 2D-first and optional 3D, native history, query/fragment semantics, journal ownership, exports, and all generated systems/BI logic. Use canonical generators if affected; do not edit generated logic.
- Review public diff for scope and confidentiality. Test static/site validation and relevant existing regression suites, then required exact-candidate CI; compare matched desktop/mobile renders with accepted baseline and reference where relevant. Cover widths 320/390/768/1440, both themes, keyboard/focus, reduced motion, readable text/reflow, no clipping or unnecessary document overflow, direct routes, reload/back, link semantics, and no unexpected writes to saved journals.
- If copy changes, confirm the same evidence-boundary distinctions and professional claims against the accepted source text; do not upgrade a simulation to an achievement. Verify task reachability independently across Chromium, Firefox and WebKit. Repeat human protocol where feasible and report limitations. No numeric conversion or accessibility certification from heuristic checks.
- Record candidate commit, changed files, exact validation, unresolved limits, and normal-revert recovery. Open draft PR only for an actionable candidate or requested review; no merge/deploy until explicit owner approval per RELEASE.md. Verify deployment if authorized.

## Current checkpoint
Completed: repository identity and main/acceptance heads verified, prior positioning branch ancestry checked, production Home/About/Work/Smart Factory/Approach and case-study source reviewed, UX-01 duplicate URL confirmed, existing audience entry paths mapped, bounded candidate copy and validation protocol prepared. This document changes no runtime code.
Not executed: new participant study, physical hardware tests, native speech evaluation, candidate implementation, new CI/browser runs, comprehensive confidentiality clearance. No fabricated outcomes.
Next action: perform consented audience validation if available, or preserve maintenance and use existing role-specific routes. Codex may do a narrow baseline task-reachability comparison using existing tests and evidence only if it adds information; avoid repeating the entire acceptance suite without a change or new finding. Report back with a specific actionable finding or a no-change recommendation.
