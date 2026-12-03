# PRO-01 and UX-01 disposition

**Recommendation: retain production and make no application changes.** PRO-01 and UX-01 remain conditional observations in controlled maintenance. The proposed copy and route change are plausible editorial alternatives. The evidence establishes their likely effects on wording and placement, while material improvement in audience comprehension and choice remains unverified.

## Verified basis

Repository `hfabro/operations-automation-portfolio`, ID `1443678560`. Pages and remote `main` both identify `70e0b7e3835595d3c1ab35e650af001eaaa994a7`. Contract `6cf7eea271d86c4c0dfa6af1514ed0752a7689e1` is one commit above that baseline and adds only the contract. The earlier Phase 4 candidate remains an ancestor. Production's rollback `9ca46583ea7214940615b15d9b2a9bbe44bd5b56`, audit checkpoint, and release and owner acceptance records remain recoverable. [Contract](CONTRACT.md) · [Independent audit](https://github.com/hfabro/operations-automation-portfolio/blob/51a1ae7c3f0f524ad7a06eee8e675911381aa840/tools/acceptance-audit/ASSESSMENT.md) · [Owner acceptance](https://github.com/hfabro/operations-automation-portfolio/blob/45dca4afab4c1663152168ecd21bb7cacc2d0b41/tools/owner-acceptance/ACCEPTANCE-70e0b7e.md)

| Finding | Independent assessment | Evidence threshold for reconsideration |
| --- | --- | --- |
| PRO-01 · Leadership scope | The opening already uses “I lead,” names facilities and maintenance and ties systems, BI and automation to reliability, risk and cost decisions. About supplies team leadership, maintenance planning, facilities management and cross-stakeholder capital, procurement, utilities and compliance context. The contract wording would move several of those domains up and make them easier to name, while adding reading load and potentially implying direct ownership across all listed domains. It would add no evidence of role scale, authority or outcomes. The earlier business-value rating of 3/5 and director-scope observation are evaluator judgments. | Reopen if unfamiliar reviewers repeatedly miss the leadership responsibility, mistake the role for software delivery, or cannot identify an operating decision despite finding the evidence. Use approved language that preserves the distinction between leadership, coordination and modeled examples. |
| UX-01 · Executive and technical discovery | Both executive labels lead to the same guided review. They serve different entry contexts: an opening action and a labeled maintenance/spend decision in the review index. The latter does not promise a technical destination. The methods page is already a distinct native destination in Connected BI and the Approach section. Moving it into the earlier review index could reduce scroll distance for a visitor who prefers that index. The tested section-jump paths would each take two activations, and replacing the card would remove one in-context executive entry. No evidence shows visitors make the wrong choice or backtrack because the links repeat. | Reopen if unfamiliar technical reviewers repeatedly choose the guided preview while looking for table grain, lineage or reconciliation, then backtrack or give up. Compare the original and revised index against the same task. Preserve the primary executive action. |

## Targeted live browser evidence

One focused Edge 158 test at each of **390 × 844 CSS px** (touch emulation) and **1440 × 900 CSS px** (mouse). It checked only the relationship between opening positioning, the review index, and the existing technical route. All clicks/taps used the public production page. Browser observations describe reachability, geometry and actual destinations.

| Observation | 390 px | 1440 px |
| --- | --- | --- |
| Opening leadership paragraph and executive CTA top edges at initial scroll position | 261 px and 462 px | 384 px and 551 px |
| Review index's duplicate destination top edge at initial scroll position | 1,253 px | 978 px |
| Opening **Start management review** | 1 activation · guided review open | 1 activation · guided review open |
| **Review paths** → **Review maintenance and spend** | 2 activations · same URL and guided state | 2 activations · same URL and guided state |
| **Connected BI** section jump → **Inspect data and methods** | 2 activations · independent methods route | 2 activations · independent methods route |

The existing methods link begins at y=5,487 px and y=4,051 px respectively when measured from the unscrolled opening, so the section jump materially shortens the scrolling path for someone who uses it. The destination rendered “A dashboard should explain its numbers” and included grain, source and reconciliation evidence. Neither methods rendering produced document overflow or page exceptions. Earlier exact-release and owner acceptance cover the deeper executive allocation flow and other role journeys. No candidate browser render or additional hosted CI was needed for this documentation-only finding.

## Human gate

**BLOCKED.** No authorized unfamiliar participants or consented observations were available. Neither this check nor the prior seven-role acceptance journeys measured what a person could explain in 10, 30 or 60 seconds, their spontaneous choice of evidence, or conversion. The existing role-specific direct links are available for sharing. If the gate becomes actionable, use the contract's short unaided protocol and record anonymized observations. Otherwise preserve the current copy and routes. No runtime files, linked professional material, public claims, journals, or canonical sources changed.
