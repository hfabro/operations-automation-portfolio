# P2 — industrial capacity, layout and investment decision support

Status: proposed architecture and independent arithmetic only. Prepared against verified E2 production 1a55be9ce24baac905928b95e5d01df73d131576 and recoverable S2b fa6d84753601d371d0474bfd49707c6001ba197f. Reconcile with actual accepted predecessor at implementation; follow AGENTS.md, RELEASE.md, SECURITY.md, COPYRIGHT.md, tools/workplace-planning/CONTRACT.md and tools/aster-enterprise/CONTRACT.md. The agreed roadmap remains S2 -> S3 -> S4/E3 as separately accepted increments -> P2 -> E4. No P2 implementation, dependency change, merge or deployment authorized by this document.

## Scope and provenance

Create an independent fictional Aster Works industrial planning study, not a claim that the existing manufacturing hall or Lakeside assets have these capacities or dimensions. The existing hall is 27 x 17 m with different asset IDs, utility quantities and scope. P2 is a distinct conceptual 100 x 100 ft site-study model; do not map its M1-M7, utility panels, product routes or cash flows onto existing physical assets, or sum these with enterprise operations. Company affiliation is a clearly labeled planning context; physical site mapping remains unassigned until a verified scope decision. Preserve existing site identities, live routes, work/repair-or-replace and the 74 kWth / 50 Nm³/h / 114 kW hall model unchanged.

The numerical baseline below is reconciled from previously authored independent fictional capacity, spatial/economics and validation specifications. This public contract contains only invented teaching inputs and generalized methods. No employer documents, source system identifiers, private source names, proprietary process data, spreadsheets, drawings, actual costs or scans. Prior specifications remain private/immutable. The workbook concept was not built or tested; no workbook is required for the browser implementation. Corrections below supersede earlier illustrative sensitivity assumptions only in the new scoped P2 model. Do not claim capacity, actual sales, ROI, engineering approval or a finite production schedule as observed performance. The useful result is a defensible investigation decision that reconciles all constraints before ranking options.

## P2a — demand, routing and compatibility-constrained capacity

Create one immutable source revision and scenario overlay schema with stable scoped IDs, effective period, units, provenance, ownership and quality. Planning period one synthetic representative week, 50 operating weeks/year, 5 production days/week. Products A/B/C; operations O1 cutting, O2 forming, O3 finishing, O4 inspection/packing; sequential process with no rework. Every quantity is a continuous expected flow, not integer lot or guaranteed executable shipment. Cycles are minutes per processed input unit; yields independent good-output/input factors, no additional OEE. No setup only for this deterministic benchmark; explicit setup reserve inputs for sensitivity, not implicitly zero in general. Machine hours comparable basis =40 scheduled -4 maintenance =36 net each. Do not subtract already incorporated availability losses again.

| Product | Final good units/week | O1/O2/O3/O4 cycle min | O1/O2/O3/O4 yield | Incremental sold contribution USD/good unit |
| --- | ---: | --- | --- | ---: |
| A | 600 | 1.5 / 2 / 1.2 / 1 | .99 / .98 / .99 / .99 | 8 |
| B | 480 | 2 / 1.5 / 1.8 / 1.2 | .98 / .97 / .98 / .99 | 10 |
| C | 450 | 2.5 / 2.2 / 1.4 / 1.5 | .99 / .98 / .97 / .98 | 12 |

| Machine | Logical group | Admitted operations for A/B/C in benchmark | Net h/week | Envelope ft² |
| --- | --- | --- | ---: | ---: |
| M1 | WC-A | O1 | 36 | 180 |
| M2 | WC-A | O1,O2 | 36 | 200 |
| M3 | WC-A | O2 | 36 | 190 |
| M4 | WC-B | O3 | 36 | 220 |
| M5 | WC-B | O4 | 36 | 160 |
| M6 | WC-B | O4 | 36 | 160 |

Explicitly author one qualification per product-operation-machine admitted pair; operation-level membership alone is not authority for arbitrary future products. The benchmark assumes identical per-product/operation cycle basis across its qualified alternatives. Refuse unsupported machine-dependent rates or rework unless a new model contract is approved; do not solve different rates with a naive hour-flow graph. Missing values/qualification evidence must remain unknown or rejected, never silently zero. Define source/period/snapshot, product, ordered routing step, physical machine, logical work center, qualification, capacity calendar, scenario and assumption records separately. Product, step, machine and period keys unique; no ambiguous wildcard qualification or hidden double-count. Preserve source inputs when overlays change.

Back-propagate Qinput[p,o]=D[p]/product(yield[p,k], k=o..last). Workload h[p,o]=Qinput*cycleMin/60. Rate increase r means divide cycle time by 1+r, not multiply by 1-r. Demand load and allocated feasible load are separate. Use continuous proportional final-good fulfillment f in [0,1], same mix for all products; no integer schedule claim. Determine maximum supported f for fixed mix with all qualified resource capacities using small deterministic bipartite flow: source -> product-operation nodes demanded hours*f -> compatible machine nodes -> sink remaining comparable hours (after independently declared setup reserve). Use bounded residual-flow algorithm with deterministic sorted IDs and documented numeric tolerance; validate each allocation sum, qualification and machine capacity independently. Feasibility monotone in f; either exact cut bound or bounded bisection with tolerance (e.g. 1e-9 fraction), recompute final feasible allocation. Do not report global optimization of product mix, batches, staffing, or time sequencing. Reuse deterministic allocation preference M1 then M2 for O1, M3 then M2 for O2, M4 for O3, M5 then M6 for O4 where consistent with flow; record actual algorithm and no unsupported tie-breaking claims. S03 can be modeled as a conditional hypothetical M6 O3 qualification with 4 h O3 allocation limit, shared M6 total36; use constrained edge/shared subnode cap, not extra 4 unaccounted hours. S07 adds M7 O3 36h as hypothetical only, not existing inventory. Missing setup/shift/qualification evidence in generalized cases blocks eligibility. If fixed-mix flow generalized beyond benchmark is not warranted, implement explicit equivalent constraint model and validate all admitted scenarios; do not silently assume f=36/O3 for every case.

Independent oracles:
- O1/O2/O3/O4 demanded hours =53.45332943340667 / 51.28534125485698 / 38.13160453942352 / 31.277571634714494; total174.14784686240165. Available total216. WC-A 104.73867068826365 vs108; WC-B total69.40917617413801 vs108, yet O3 qualified M4 alone36, overload2.13160453942352, load105.92112372%. Required allocation M1 36 O1, M2 17.4533294334 O1 +15.2853412549 O2, M3 36 O2, M4 38.1316045394 O3 (NOT executable), M5 31.2775716347 O4, M6 zero. Actual proportional feasible allocation must cap M4 and scale all steps to f.
- S00 f=0.9440987452489785; output1444.471080230937; unfulfilled85.528919769063; A/B/C outputs566.4592471494 /453.1673977195 /424.8444353620. Demand density1530/2400=.6375 demanded good units/production ft²/week; not observed throughput.
- +10% O3 rate ->34.66509503584 h, full-demand numerical capacity. A true 10% cycle-time reduction ->34.31844408548 h; label separately. Threshold rate increase5.92112372%. M4 extra4 net h gives40 and full-demand numerical capacity. Test setup34+3>36, duplicate loss basis, missing/duplicate inputs, yield out of bounds, incompatible M6 hours, shared machine double-count, zero demand and no qualified machine; return explicit status and diagnostic. Full demand numerical capacity is necessary but not sufficient for actual investment recommendation.

## P2b — spatial, materials and infrastructure constraints

Use independently fictional orthogonal plan with x east/y north, lower-left origin, feet; convert consistently only at render boundary. Do not reuse workplace metre coordinates or tie to actual hall geometry. Gross100x100=10000 ft². Canonical nonoverlapping first-level strip polygons x=0..100:
| Category | y from..to ft | Area ft² |
| --- | --- | ---: |
| Production | 0..24 | 2400 |
| WIP staging | 24..31 | 700 |
| Raw materials | 31..38 | 700 |
| Finished goods | 38..44.5 | 650 |
| Shared warehouse | 44.5..52 | 750 |
| Utilities | 52..56.5 | 450 |
| Office | 56.5..64.5 | 800 |
| Employee support | 64.5..69 | 450 |
| Circulation | 69..82 | 1300 |
| Restricted | 82..85 | 300 |
| Unallocated | 85..100 | 1500 |
Allocated8500 (includes restricted/circulation, not usable area); unexplained0. Production envelopes are subareas, not additive: y0..20; M1 x0..9, M2 x10..20, M3 x21..30.5, M4 x32..43, M5 x44..52, M6 x53..61. Total1110 ft², 46.25% of production category, other1290 not automatically available. Use exact rational/integer fixed-point coordinate area accounting (e.g. tenths ft for this fixture); no arbitrary free geometry edits until contract extended. Unallocated strip partitioned by idealized zero-thickness barriers x30,65 into connected rectangles450,525,525. M7 20x30 envelope600 ft² cannot fit any single component (check both orthogonal orientations, not just aggregate area). Do not silently remove barriers or treat restricted area as vacant. Geometry proof for this teaching fixture only; actual transport, turning, maintenance and other clearances remain separate.

Area-change ledger: S04 physically vacates200, reuses80 aisle +40 staging, net80 potentially production-ready; S05 39 gross storage release minus15 additional handling=24 net conditional; S06 vacates120 minus50 reused utility/support=70 conditional; S08 adds1000 gross construction,650 net new,350 support/circulation/utility. These are illustrative scoped area budgets, not admitted exact post-edit polygons. Label potential/conditional until a separate proposed nonoverlapping spatial overlay proves locations; do not present geometry edits or "space reclaimed" as verified from numeric ledger alone. S09 adds S04+S05 only if disjoint; potential104, not confirmed production area. Recompute all allocation sums per scenario; no area cash credit. P2b first release may display exact baseline and M7 rejected envelope plus ledger alternatives; any editable overlays must validate geometry, IDs and affected infrastructure, no unverified generated drawing.

WIP: demand-proxy mean153 =306/day *0.5 day, not measured or sustained throughput; separate assumed coincident peak285. Independently admitted hypothetical staggered shared case; don't derive peak reduction merely from sharing. Bins=ceil(peak/unitsPerBin); floor positions=ceil(bins/stack); storage positions*footprint*handling factor. Factor1.5 includes internal aisle/handling; no additional duplicate charge.
| Product | Dedicated peak units | Hypothetical shared peak | Units/bin | Stack levels | Footprint ft² |
| --- | ---: | ---: | ---: | ---: | ---: |
| A | 120 | 100 | 20 | 2 | 12 |
| B | 90 | 75 | 15 | 1 | 10 |
| C | 75 | 50 | 25 | 2 | 16 |
Dedicated15 containers/11 floor positions/192 ft²; shared12/9/153; gross39 minus separately scoped15 handling=24 potential. Simultaneous original peaks in shared case retain192 before added handling; no assumed release. Warehouse750 gross, authorized storage500, 40 admitted floor positions, current peak32, incremental10 ->42, short2; remaining250 gross not proof of space. Missing peak/stack/position evidence unresolved. Separate average, peak, physical containers, approved stack and positions.

Material flow, independently supplied path distances (not derived from abstract strip geometry and not actual routes): speed180 ft/min, no wait/empty travel admitted. Use table of loaded trips/week, existing/proposed path ft per trip, load/unload min per trip:
| Edge | Trips | Existing | Proposed | Handling |
| --- | ---: | ---: | ---: | ---: |
| Receiving-Raw |12|80|60|2|
| Raw-O1 |10|60|45|3|
| O1-O2 |10|50|35|2|
| O2-O3 |9|70|50|2|
| O3-O4 |9|45|40|2|
| O4-FG |8|65|50|2|
| FG-Shipping |8|90|70|2|
4335 ->3290 loaded-trip-ft/week, -1045 (24.106%); 166.083333 ->160.277778 min/week, -5.805556 min. No empty trips, congestion, actual recovered labor or cash savings inferred. Show schematic arrows/table with exact declared distance basis, not a claimed computed physical route. Any true routed path model later requires admitted aisle graph and endpoint/access evidence.

Infrastructure additive headroom only where meaningful: available-existing coincident-reserve-increment, explicit units and local distribution basis. Numeric sufficiency is a screen, not specialist approval. M7 hypothetical demands and known conflicts:
| Resource | Available | Existing | Reserve | Increment | Remaining | Scope |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Main electricity kVA |550|380|70|50|50| Screen pass |
| Local P1 kVA |140|105|20|50|-35| Screen fail |
| Air generation CFM |460|330|70|40|20| Screen pass |
| Air branch CFM |unknown|unknown|10|30|unknown| unresolved |
| HVAC tons |72|54|10|6|2| Screen pass |
| Process cooling gpm |90|70|10|15|-5| Screen fail |
Prior illustrative panel test used30 incremental kVA -> -15. Preserve as separate test case; the proposed new M7 local requirement is50, so -35 under conservative same-load assumption. Do not mix two demand assumptions into a single approved panel record. Exact panel allocation/voltage/protection and coincident demand require Engineering confirmation. Installation opening8 ft vs proposed9-ft transport requirement fails simplified width screen. Crane5-ton nominal vs2-ton proposed lift requires independent lift plan, simultaneous load, rigging and structural verification; do not add unrelated loads/reserves arithmetically as if generic kVA headroom. Foundation12,000-lb proposed point load, branch pressure/quality, fire water120gpm incremental and structural/fire evidence unresolved. Mandatory registered reviews include geometry, qualifications, rate/staffing, electrical distribution, cooling/air, foundation, crane/rigging, access, fire/EHS, continuity and economic source. Record applicability and reason; missing required evidence unresolved, known shortfall fails; do not declare engineering PASS from available capacity or funded upgrade. Alternative mitigation must be separate version with validated capacity, cost and duration. Keep numerical screen and specialist acceptance distinct even where fictional benchmark assumes screening applicability.

## P2c — investment comparison, sensitivity and evidence

Baseline is same-demand no-intervention proportional feasible output, not full theoretical forecast. Assume all incremental modeled good output can be sold up to corresponding forecast, with per-product net contribution above. Clearly label assumption; not actual sales or measured cost savings. 50 weeks/year, five end-year periods, 10% discount, year-zero capital, no terminal/residual, tax, financing, inflation or depreciation in this scenario. Keep distinct from existing workplace 6% real case and repair/replace comparison; no generic company discount rate claim. Cash flow IDs unique, source/scope/year/overlap group; no double counting contribution, gross revenue, area and handling. Monetary source rates integer cents; retain calculation precision for fractional planning units, round only display or specified cash-flow boundaries, document method; do not call estimated fractional cents posted ledger. Net annual contribution for original-demand full-capacity alternatives=41925.94106326611 (A13416.30114, B13416.30114, C15093.33878). Five-year PV annuity3.790786769408448. No actual incremental benefit for area-only changes under unchanged bottleneck. Illustrative scenario table, model derive values, not hardcoded UI:

| ID | Change | Capital USD | Annual extra operating USD | Output/week under hypothesis | NPV USD | Decision screen |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| S00 | Maintain constrained baseline |0|0|1444.471080|0| Demand unmet |
| S01 | O3 +10% rate |25000|3000|1530|122559.94| Conditional numerical full-demand |
| S02 | M4 +4 net h |5000|8000|1530|123606.01| Conditional numerical full-demand |
| S03 | Hypothetical M6 O3 qualification, cap4h |18000|1500|1530|135246.12| Qualification unresolved |
| S04 | Rearrangement +80 potential ft²/flow |20000|0|1444.471080|-20000| Demand unmet |
| S05 | Shared WIP +24 potential ft² |40000|0|1444.471080|-40000| Peak/geometry unresolved |
| S06 | Utility relocation +70 potential ft² |30000|1000|1444.471080|-33790.79| Specialist unresolved |
| S07 | Add hypothetical M7 O3 |150000|9000|1530|-25184.78| Geometry/local utilities/access fail; qualification unresolved |
| S08 | Add1000 gross/650 potential net new ft² |900000|15000|1444.471080|-956861.80| Demand unmet; design unresolved |
| S09 | S01+S04+S05 |85000|3000|1530|62559.94| Shared peak/geometry unresolved |
Hypothetical output for blocked alternatives is conditional capacity-only, not executable or eligible. S01/S02 no additional utility load admitted for numerical lesson; rate sustainability, staff/shift/maintenance limits and actual approval remain conditional. S02 higher NPV than S01 by1046.06615 under benchmark; S03 higher hypothetical NPV but not eligible without qualification. Rank only after mandatory modeled screens and full demand; if specialist approvals missing, recommend investigation of conditional options, not investment authorization. Compare simple payback only if positive steady annual net cash; distinguish payback outside 5-year horizon, negative NPV and discounted recovery. No payback or dollars/ft² where denominator<=0.

Sensitivity: calculate all resource constraints and same-demand S00 each time. Test one-factor and combined overlays. Prior high-demand example considered only O3 and overstated output. Corrected independent calculations:
| Case | Demand factor | O3 rate factor | Capital factor | Opex factor | Feasible hypothetical final good/week | Unmet/week | NPV USD |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | .9 |1.1|.9|.9|1377|0|-32735.12|
| Base |1|1.1|1|1|1530|0|122559.94|
| High |1.1|1.1|1.2|1.2|1577.64079794184|105.35920205816|203812.97|
| Stress |1.2|1.05|1.3|1.4|1516.69463424248|319.30536575752|85786.58|
High-demand WC-A required115.21253775709 h vs108; f<=108/115.21253775709=.937397978575069, now binding instead of O3. O3-only bound would overstate output1588.918... and NPV224768.95. Same-demand S00 output1444.47108023094, incremental annual contribution65279.27338769795, capex30000, extra opex3600. Use corrected high oracle as regression for bottleneck migration. Low demand S00 already fulfills1377, no incremental contribution despite rate improvement. Stress O3 binding. Delay sensitivity shifts benefit/cost dates explicitly; one-year delay with unchanged t0 and no year1 operating net benefit uses years2..5, no flat NPV multiplier. Include source-rate, setup, yield, staffing, WIP, utility and cost sensitivity as admitted inputs only, not speculative defaults.

## Product architecture and implementation boundaries

Canonical pure model + immutable versioned fixtures, separate demand/routing, allocation, spatial/flow, gates, cash flow and report functions, scoped IDs and unit dictionary; one-way dependency graph input -> workload -> compatible allocation -> space/WIP/flow -> infrastructure -> economics -> recommendation. No derived totals imported as authority or finance feedback increasing demand. Use existing static site design and source generators where appropriate; verify actual public route and ownership before implementation. One new coherent industrial planning route in Work with enterprise contextual link (study-only, physical site unassigned); no duplicate ERP, no new 3D until decision value established, no global mutable journal or backend. Initial visitor journey: understand demand -> identify bottleneck/compatibility -> compare interventions -> inspect floor/WIP/utility constraints -> test scenario economics/sensitivity -> export decision brief with exact input and unresolved gates. Interactive scenario and sensitivity controls plus tables, dimensioned accessible plan and from-to flow summary. No user-selectable generic arbitrary geometry at first; use bounded scenario controls. Preserve independently fictional inputs in public fixture and expected results, no private context required for Codex. Provide compact data-only report/download with scenario/source/period/units, allocations/required vs feasible values, gates, assumptions and financial rows. If adding JSON recovery later, explicit schema, bounded strict validation and recomputation; do not change workplace v1/v2/v3. No credentials, network, external data or unnecessary dependencies. Excel companion deferred until explicitly requested and native workbook evaluated; no claimed 23-sheet implementation.

Sequence P2a capacity+compatibility and independent tests; P2b geometry/WIP/flow/infrastructure and numerical screens; P2c economics+comparison+decision evidence and integrated UX. Commit recoverable increments, pause at boundaries; no partial public release. Verify actual accepted predecessor and avoid conflict with E3/E4. Test baseline workload/yield and every scenario, qualified vs incompatible, shared machines, demand growth/bottleneck shift, rate vs cycle time, invalid/missing inputs, disjoint/overlap/fragmented area, M7 fit both rotations, WIP roundings, shared peak and warehouse shortfall, flow arithmetic, local gate vs generation, missing specialist evidence, distinct electrical increment scenarios, conditional sales and same-demand baseline, no duplicated benefits, positive payback/negative NPV, delay and high corrected sensitivity. Numeric test tolerance explicitly recorded. Tests derive independently expected values, not round UI values. Verify exact v1/v2/v3 workplace bytes, accepted S2/S3/S4 evidence, original hall services, E2 scoped journal/settlement/rework, Lakeside hashes, existing financial models, routes, catalog and canonical generators. Browser acceptance Chromium/Firefox/WebKit, desktop/mobile 320/390/768/1440, themes, keyboard/touch/reduced motion, no overflow, automated accessibility, report download and source lineage, profile comparable lab performance. Full six hosted jobs on exact integration tree, confidentiality/license review, isolated revert to accepted baseline and draft PR; owner approval before merge/deploy. Physical-device/native AT/field/specialist acceptance separate. Stop after acceptance checkpoint, no E4 expansion.

Preparation performed: exact source inspection of existing repository and independent arithmetic using fictional baseline, reconciliation of high-demand migration and identified input conflicts. No application, allocation solver, browser, Excel or specialist tests executed. Any new qualifications, constraints and scenario scope decisions here are proposed illustrative assumptions.
