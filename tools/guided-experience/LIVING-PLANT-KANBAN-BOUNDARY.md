# Living Plant: manager decision and standalone Kanban boundary

Status: proof of concept only. Production and simulator public files unchanged.

## Decision
Reuse Lakeside's existing 09:00 kit approval after the manager releases WO-413. Do not introduce another Aster Hall material gate: all four Aster Hall batches are already issued materials at 06:00, and the 09:30 decision is a qualified-capacity recovery, not a shortage.

At Lakeside show one kit required, none received, and maintenance cannot start until an accepted receipt. Approval places the existing simulated $480 supplier order only. Deferral leaves a carryover without ordering, receiving, payment or performed work. The approved branch still records receipt, performance, independent verification and payment as separate events.

Optional "See how replenishment works" disclosure links to the existing QR Digital Kanban exercise in a new tab. It explains that QR Kanban demonstrates an **internal** stock transfer and partial fulfillment; WO-413's kit is **supplier-purchased**. The exercise is independent, not another way to procure this kit. No identifiers, state or records move between the two. The visitor can make either manager decision without leaving the game. Keep ladder and other specialist experiences standalone by the same rule.

## Proof
Private source proof changes the Lakeside presentation only; no reducer, storage, route, asset geometry, or simulation state changes. Typecheck, build and all 42 existing model tests passed. Twelve local browser cases (Chromium, Firefox and WebKit at 390 and 1440 CSS pixels, both choices, without WebGL) confirmed the exact demo destination in a separate tab, unchanged journal and zero storage on return, and both existing decision outcomes. The pre-existing large lazy 3D chunk warning remains. This is not release acceptance; physical devices and release checks were not run. No simulator code or artifacts are included in this public handoff.

Next: review this single interaction before admitting an exact release candidate. If a true production-stock shortage is wanted later, scope it separately with independent stock and material issue, unchanged 09:30 baseline, and reconciled batch results.