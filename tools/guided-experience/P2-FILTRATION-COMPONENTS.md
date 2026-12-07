# Independent filtration component planning — prospective P2 source contract

Status: design and numerical proof only, not a runtime migration or a release candidate. Base G4A 985652de60675c04316d10f8dfb79d6140d38e94; independent industry increment 2d5cc9074557a81b4725c7a63b25886ea028db02. Existing P2 source aster-p2-study-r1 remains authoritative for the current app. Do not represent these assumptions as actual costs, rates, quoted equipment, schedules or site measurements. No physical site assignment. Approved professional background unchanged.

## Process and product scope

A small fictional sheet-metal component cell supplies parts to a filtration equipment assembly operation outside this study. Output unit is one inspected, edge-finished formed component, not a finished collector or filter cassette. Three product families share four sequential operations with no rework: O1 cut blank, O2 bend/form, O3 edge finishing/deburr, O4 inspection and packing. No coating, welding, final assembly, filter performance test or engineering specification implied. Cycle times refer to repetitive processed input units after setup, not full manufactured equipment. Independently invented rates, yields, weekly order mix and net contribution; not transformed production inputs. Validate actual process, staffing, safety, commercial and equipment basis before any real application.

| Product ID | Illustrative component | Weekly good-unit demand | Cycle minutes O1/O2/O3/O4 | Step yields O1/O2/O3/O4 | Net contribution USD/good unit |
| --- | --- | ---: | --- | --- | ---: |
| A | Filter-cassette frame rails | 520 | 1.8 / 2.6 / 1.5 / 1.1 | .995 / .985 / .99 / .995 | 6.50 |
| B | Enclosure access panels | 390 | 2.5 / 2.1 / 2.0 / 1.4 | .99 / .98 / .985 / .99 | 11.50 |
| C | Duct transition panels | 310 | 3.0 / 2.8 / 2.2 / 1.6 | .985 / .975 / .985 / .99 | 14.50 |

M1 cutting cell; M2 flexible cut/form cell (one exclusive cell-hour, no concurrent operation); M3 forming cell; M4 edge-finishing cell; M5 and M6 inspection/pack cells. M6 trial alternative adds portable edge-finishing capability with a shared cap of four hours, not another resource. Qualifications remain explicit per product and operation; equal rate on admitted alternatives is an assumption, not measured equipment equivalence. Existing 40 scheduled less 4 maintenance hours per resource retained as a disclosed hypothetical calendar; zero setup is benchmark only, sensitivity reserve retained. Keep logical M/O/A/B/C IDs inside their source revision; do not join them to physical hall or Lakeside assets.

## Independent numerical acceptance oracle

Back-propagate good demand through remaining yields for each step, multiply by cycle/60. Total demand 1,220 good units/week; full-demand stage hours O1 49.8854848699, O2 52.7229087118, O3 38.1849083734, O4 27.1233270731. Shared upstream pool O1/O2 102.6083935817 hours versus 108 available. Baseline M4 36h gives fraction .942780840219704, output 1150.19262506804 and shortfall 69.80737493196. Baseline no investment; 50 weeks, five end-year periods, 10% discount retained as explicit fictional analytical choices (not enterprise defaults).

| Alternative | Hypothesis | Capital USD | Annual incremental cost USD | Base output/week | Five-year NPV USD |
| --- | --- | ---: | ---: | ---: | ---: |
| S00 | Maintain baseline | 0 | 0 | 1150.192625 | 0 |
| S01 | O3 rate +10% | 18000 | 2600 | 1220 | 106191.64 |
| S02 | M4 +4 net h | 3500 | 6500 | 1220 | 105907.57 |
| S03 | Hypothetical M6 O3 qualification, cap4h | 13000 | 2200 | 1220 | 112707.95 |

All full-demand cases above yield annual incremental contribution 35361.44074422 before incremental opex, assuming all added modeled good output sells at stated contribution. Higher S03 hypothetical NPV does not establish eligibility: qualification and safe process/staffing validation remain unresolved. S01 and S02 are conditional investigation options; never imply approval. +10% demand produces 1,342 forecast, and S02/S03 finishing capacity remains binding at 1277.99180563 output (upstream cut permits approximately 1284.1 units/week). Low demand 1,098 is fully supported without intervention at zero setup reserve; positive capital and opex cannot be recovered from incremental contribution in that profile. Stress +20% with +5% rate hypothesis remains constrained. Rate improvement means dividing cycle by 1+r, not subtracting r from cycle.

## Integration boundary and required follow-through

- Use a new source revision for the migrated study (proposed aster-p2-study-r2); preserve source r1 as immutable history. Preserve route/fragment/role semantics, period grain, all other independent models, model algorithm and explicit evidence gates. Update canonical fixture.js rather than a parallel runtime fixture. Reconcile economics and every numerical test against independent oracles, not just snapshot replacement. Maintain original solver edge case tests. Update studio.js product display and source provenance, index.html copy and cache/version contracts.
- Source identity consumers: enterprise/executive/evidence.js currently hardcodes aster-p2-study-r1; prefer deriving the admitted revision from canonical source where compatible, and validate imported report identity rather than silently treating old evidence as current. enterprise/executive/planning.js imports evaluateStudy; tools/aster-enterprise/catalog.mjs imports studySource.id; regenerate catalog and landing page via owning generator. Exact output expectations in p2-capacity.test.mjs, p2-economics.test.mjs, p2-browser.cjs and e4-evidence.test.mjs need explicit new oracles. Inspect all runtime and test consumers after integration.
- Spatial/material scope is intentionally not migrated here. Existing 100x100 ft strip plan, envelopes, WIP peaks, bin/stack dimensions, trips, warehouse occupancy, M7 utility loads, installation/rigging/foundation assumptions, and S04-S09 cost assumptions are legacy generic fictional inputs. Do not assert that those match the new components. Independently design compatible storage, handling, equipment envelopes and site constraints before changing source revision; use part dimensions, material/lot grain, safe handling, inspection and separation needs, utility duty and cost hypotheses. Recalculate area, WIP, trips, infrastructure and all ten economic alternatives. No capacity cash credit for area alone. Existing hall, journal or actual facility data must not be used as proxy. Keep physicalSite null. No engineering or investment authorization.
- First verify this limited proposal against native buildWorkload and solveAllocation without altering runtime. Closed-form independent cuts for these particular qualifications are O1<=72, O2<=72, O1+O2<=108, O3<=36+admitted increment, O4<=72, with M6 shared cap and sufficient M5 packing headroom verified for tested cases. These are not a general substitute for residual solver. Test base, low/high/stress, setup reserve, trial cap and qualification rejection; then retain the exact proof receipt. Separate later integrated browser, accessibility, actual render, source/metadata and full six-job acceptance.

Initial prospective probe run 47891173326 stopped at the high-demand binding-machine assertion. Independent output and economic arithmetic through that point reconciled. The proposed upstream-binding prediction was incorrect: 40 / 38.1849083734 < 108 / 102.6083935817, so edge finishing remains the active cut. Corrected only prospective contract and probe; no native solver change. All remaining cases and existing regressions must complete on the successor.

## Completed prospective proof — 2026-12-07

Exact revision 6ff2790c4fe4849182e7a39046c163bfdd48c1bb, tree 0e38d5d69a27679abfa7dac7424f7c2945077236 passed [hosted run 47891353128](https://github.com/hfabro/operations-automation-portfolio/actions/runs/47891353128), job 146882169018. Exact checkout log independently verified. All 48 capacity cases (four demand profiles × three setup reserves × four alternatives) reconciled with independent compatible-pool cuts using native buildWorkload and solveAllocation; invalid qualification rejected, shared M6 cap and machine allocation bounds preserved. The accompanying prospective contribution and NPV arithmetic is independent, not execution of the native economics module on the new source revision. Existing P2 capacity/constraints/economics and E4 evidence regression suites passed 22/22 tests using the unchanged production P2 fixture. Catalog projection check passed. At three hours setup reserve in the base profile, none of S01–S03 meets full demand (1159.78, 1182.14, 1182.14 good units/week); positive modeled NPV is not a substitute for capacity eligibility. At high demand with zero setup S02/S03 remain finishing constrained; upstream shared capacity has only a small margin. Retain exact probe revision and job as recoverable proof; remove temporary workflow and probe from the active diff so they do not become a second source of truth. This consolidation is documentation-only; no additional execution claimed. Next: develop independent component dimensions, storage and physical installation assumptions, reconcile all ten scenarios, then implement the source revision and consumers as an integrated candidate. Existing runtime, journal scopes and production unchanged.

## Physical source and full alternative migration — development candidate

Advance the canonical source to aster-p2-study-r2 on the isolated branch. The conceptual 120 x 90 ft area partition reconciles 10,800 gross, 10,152 allocated, 648 unallocated, 3,024 production, 1,328 cell envelopes and 1,696 other production ft². Neither 18 x 18 ft free component fits the proposed 20 x 22 ft M7 envelope. Remaining area is not automatically usable; cell envelopes and the 12-ft circulation band do not establish approved clearances or a routed aisle network. Coordinates are independent invented partitions. No physical site assigned.

| Product | Maximum illustrative flat blank in | Container in | Units/container | Rack levels | Dedicated/shared WIP peak | Raw/FG peak |
| --- | --- | --- | ---: | ---: | --- | --- |
| A | 36 x 4 x .048 | 48 x 24 | 24 | 2 | 120 / 96 | 96 / 72 |
| B | 24 x 20 x .060 | 36 x 30 | 12 | 1 | 60 / 48 | 48 / 36 |
| C | 30 x 18 x .060 | 48 x 36 | 10 | 1 | 50 / 30 | 40 / 30 |

Assume near-net raw stock coupons, repetitive trim/form/edge finishing and inspection, one container per loaded movement, no material mass-yield or actual load-rating claim. Rack levels describe separate supported positions, not direct stacking approval. Handling multiplier 1.5; dedicated 230 units/15 containers/13 floor positions/182.25 ft², staggered 174 units/11 containers/9 floor positions/123 ft², gross 59.25 less 24 additional handling =35.25 conditional release. Coincident -24 ft². Raw 141 ft² and finished 111.75 ft² are separately scoped fixed peak estimates, not scaled with demand sensitivities. Warehouse 1,260 gross, 30 positions x16 ft² x1.5=720 ft² modeled, 22 occupied; +10 ->32/30, two short; +8 ->30/30. No implied physical or safety acceptance.

Full base-forecast loaded trips by seven edges 92,92,91,88,87,86,86 from per-product rounded container moves at yield-adjusted operation inputs and final good demand. Existing/proposed declared distances 65/50,90/70,48/36,56/44,40/32,82/64,70/56 ft; handling 3,2,2,2,2,2,3 min/trip. Independently chosen 120 ft/min arithmetic basis, not safe speed instruction. 40,108 ->31,292 loaded-trip-ft/week, reduction 8,816 (21.9807%), 73.4667 min/week. Handling 1,422 min unchanged. No travel-derived labor or monetary credit; not derived from schematic paths and no executable shipment claim.

M7 screening remains conditional and blocked. Independent utility screen headroom main electrical +18 kVA, P1 -19 kVA (alternate 20 kVA increment ->-4), air generation +12 CFM, branch unknown, HVAC +1.5 tons, dust extraction airflow -300 CFM. Distinct compressed-air and extraction quantities, not interchangeable; nominal airflow arithmetic cannot verify capture, static pressure or fire protection. Dry finishing does not require the former generic process-cooling hypothesis. 8 ft opening vs 8.5 ft transport width fails; nominal lift capacity, 1.6-ton proposed lift and 2,400 lb support reaction remain specialist evidence holds. No equipment specification or engineering approval. Rate/M6 qualification scenarios retain dust, fire and air review requirements without admitting invented incremental loads.

| Scenario | Capital USD | Annual extra USD | Base NPV USD | Base decision |
| --- | ---: | ---: | ---: | --- |
| S00 | 0 | 0 | 0 | Demand short |
| S01 | 18000 | 2600 | 106191.64 | Investigate |
| S02 | 3500 | 6500 | 105907.57 | Investigate |
| S03 | 13000 | 2200 | 112707.95 | Hold qualification |
| S04 | 14500 | 0 | -14500.00 | Demand short |
| S05 | 22500 | 500 | -24395.39 | Demand short |
| S06 | 24500 | 900 | -27911.71 | Demand short |
| S07 | 96000 | 7200 | 10754.02 | Blocked despite positive NPV |
| S08 | 420000 | 11500 | -463594.05 | Demand short |
| S09 | 55000 | 3100 | 67296.24 | Hold area evidence |

All costs independently invented allowances, not quotations; S09 sums S01/S04/S05 without overlapping cash benefit. S04 160 vacated minus 90 reused =70 ft², S06 96 minus 56=40, S08 1,200 gross minus 440=760 potential; S09 105.25 only if disjoint, otherwise unknown. Area-only cases add no output or cash credit. S07 base output reaches forecast, high demand upstream pool binds at 1284.105475 good units/week; S01 high-demand remains M4 constrained at 1265.2118876. Native capacity, economics, constraints and executive tests must reconcile the new independent values, preserving adversarial cases. Catalog version 1 revision e4-r3 derives study revision from canonical fixture. Executive registry r3 derives industrial lane revision from the same source. Version changed module graph and route entrypoints; no production transition claim without actual retained-cache rehearsal. Runtime migration and source tests are not deployed acceptance; all six gates, browser evidence, confidentiality and owner approval remain required.
