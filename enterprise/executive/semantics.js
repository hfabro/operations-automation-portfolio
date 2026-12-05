// Semantic metadata only. Native source modules retain calculation authority.
const financeRules = {
  "ordered": [
    "What approved value is committed on the admitted PO lines?",
    "PO line × cost center",
    "Sum allocated approved quantity × price",
    "Approved PO lines only"
  ],
  "openCommitment": [
    "What approved value has not been billed?",
    "PO line × cost center",
    "Sum native open commitment",
    "Unbilled approved scope; includes received-uninvoiced"
  ],
  "receivedUninvoiced": [
    "What accepted receipt value is not yet invoiced?",
    "PO line × cost center",
    "Sum native received-uninvoiced value",
    "Accepted uninvoiced receipts; subset of open commitment"
  ],
  "invoiced": [
    "What net invoice value is posted?",
    "Invoice line × cost center",
    "Sum posted allocation amounts once",
    "Posted USD net invoices; excludes unposted or withdrawn"
  ],
  "unpaid": [
    "What posted balance remains unsettled?",
    "Invoice line × cost center",
    "Sum posted allocations less recorded settlement",
    "Posted USD net amounts only"
  ],
  "paid": [
    "What recorded simulated settlement has occurred?",
    "Invoice line × cost center",
    "Sum native paid allocations once",
    "Recorded simulated USD settlements"
  ]
};
const rows = [
  [
    "documents",
    "Distinct invoice documents",
    "documents",
    "How many native document records are admitted?",
    "Document ID within source namespace",
    "Count distinct document IDs",
    "All admitted native documents",
    "Procurement",
    [
      "purchasing"
    ]
  ],
  [
    "heldDocuments",
    "Held invoice documents",
    "documents",
    "Which documents require AP review?",
    "Document ID within source namespace",
    "Count documents with current Held status",
    "Held invoices only",
    "Procurement",
    [
      "purchasing"
    ]
  ],
  [
    "readyDocuments",
    "Ready invoice documents",
    "documents",
    "How many documents are ready for posting?",
    "Document ID within source namespace",
    "Count documents with current Ready status",
    "Ready invoices only",
    "Procurement",
    [
      "purchasing"
    ]
  ],
  [
    "heldCoding",
    "Held requisitions",
    "requisitions",
    "Which current requests need coding resolution?",
    "Purchase requisition ID",
    "Count unresolved native coding holds",
    "Held requests without a superseding request; not invoice holds",
    "Procurement",
    [
      "purchasing"
    ]
  ],
  [
    "codingCoverage",
    "Approved PO coding coverage",
    "ratio",
    "How much approved PO-line scope carries policy coding?",
    "Distinct approved PO line ID",
    "Native codedLines / poLines; zero denominator is not applicable",
    "Exclude unapproved and held requisitions",
    "Procurement",
    [
      "purchasing"
    ],
    "codedLines",
    "poLines"
  ],
  [
    "reviewedCases",
    "Reviewed maintenance cases",
    "cases",
    "How many cases have recorded reviews?",
    "Maintenance case ID",
    "Count latest review per distinct case",
    "Admitted maintenance journal",
    "Reliability",
    [
      "maintenance"
    ]
  ],
  [
    "handedOffCases",
    "Maintenance handoffs",
    "handoffs",
    "How many work handoffs are recorded?",
    "Native handoff ID",
    "Count native handoff records",
    "Admitted maintenance journal",
    "Reliability",
    [
      "maintenance"
    ]
  ],
  [
    "awaitingHandoff",
    "Released cases awaiting handoff",
    "cases",
    "Which released cases still lack a handoff?",
    "Maintenance case ID",
    "Count latest release reviews with no handoff",
    "Admitted maintenance journal",
    "Reliability",
    [
      "maintenance"
    ]
  ],
  [
    "awaiting",
    "Awaiting verification",
    "work cases",
    "Which current work cases need independent verification?",
    "Latest work version per case",
    "Native current awaiting-verification count",
    "Current source-linked latest records only",
    "Reliability",
    [
      "work",
      "purchasing",
      "maintenance"
    ]
  ],
  [
    "returnedWork",
    "Current returned work",
    "work cases",
    "Which current cases require rework?",
    "Latest work version per case",
    "Native current returned count",
    "Current source-linked latest records only",
    "Reliability",
    [
      "work",
      "purchasing",
      "maintenance"
    ]
  ],
  [
    "verifiedWork",
    "Current independently verified work",
    "work cases",
    "Which current cases have accepted latest evidence?",
    "Latest work version per case",
    "Native current verified count",
    "Current source-linked latest records only; retained/unavailable histories separate",
    "Reliability",
    [
      "work",
      "purchasing",
      "maintenance"
    ]
  ],
  [
    "caPaid",
    "CA-01 simulated paid",
    "USD net cents",
    "What is the settled value of this service case?",
    "Native invoice allocation within CA-01",
    "Native paid amount",
    "One admitted CA-01 case; no enterprise period claim",
    "Procurement",
    [
      "ca01"
    ]
  ],
  [
    "verifiedService",
    "Verified CA-01 work",
    "work cases",
    "Has the latest CA-01 work been verified?",
    "Latest work version in CA-01",
    "Native latestVerified result",
    "One bounded service case",
    "Reliability",
    [
      "ca01"
    ]
  ],
  [
    "expectedInspections",
    "Expected inspections",
    "occurrences",
    "What occurrence is expected in this inspection fixture?",
    "Asset × admitted inspection occurrence",
    "Native expected count",
    "One admitted asset and inspection period",
    "Frontline",
    [
      "ladder"
    ]
  ],
  [
    "inspections",
    "Performed inspections",
    "occurrences",
    "How many expected occurrences were performed?",
    "Asset × admitted inspection occurrence",
    "Native performed count",
    "Performed occurrence; responses are not occurrences",
    "Frontline",
    [
      "ladder"
    ]
  ],
  [
    "passedInspections",
    "Passed inspections",
    "occurrences",
    "How many performed occurrences passed?",
    "Asset × admitted inspection occurrence",
    "Native passed count",
    "Original recorded outcome; replacement does not rewrite it",
    "Frontline",
    [
      "ladder"
    ]
  ],
  [
    "critical",
    "Critical inspections",
    "occurrences",
    "How many occurrences have critical findings?",
    "Asset × admitted inspection occurrence",
    "Native critical occurrence count",
    "Count occurrence once, regardless of critical response count",
    "Frontline",
    [
      "ladder"
    ]
  ],
  [
    "criticalResponses",
    "Critical inspection responses",
    "responses",
    "How many checklist responses are critical?",
    "Occurrence × checklist response",
    "Native critical response count",
    "Admitted critical checklist responses only",
    "Frontline",
    [
      "ladder"
    ]
  ],
  [
    "correctiveCases",
    "Ladder corrective cases",
    "cases",
    "How many corrective cases arose?",
    "Corrective case ID",
    "Native corrective case count",
    "Admitted ladder case only",
    "Frontline",
    [
      "ladder"
    ]
  ],
  [
    "verifiedLadder",
    "Verified ladder corrective cases",
    "cases",
    "How many latest corrective work versions were verified?",
    "Corrective case × latest work version",
    "Native verified case count",
    "Admitted ladder case only",
    "Frontline",
    [
      "ladder"
    ]
  ],
  [
    "originalDisposition",
    "Original ladder disposition",
    "state",
    "Is the original asset available, held or retired?",
    "Original asset ID",
    "Native disposition state",
    "Recorded fictional disposition, not safety certification",
    "Frontline",
    [
      "ladder"
    ]
  ],
  [
    "replacementDisposition",
    "Replacement ladder disposition",
    "state",
    "Is the replacement ready in the scenario?",
    "Replacement asset ID",
    "Native disposition state",
    "Distinct replacement; latest independent verification required",
    "Frontline",
    [
      "ladder"
    ]
  ],
  [
    "stockPaid",
    "Replenishment simulated paid",
    "USD net cents",
    "What is the settled value of the replenishment case?",
    "Native invoice allocation within stock case",
    "Native paid amount",
    "One admitted replenishment case; not inventory fulfillment",
    "Procurement",
    [
      "stock"
    ]
  ],
  [
    "stockRequest",
    "Replenishment request status",
    "state",
    "Has the point-of-use request been filled?",
    "Item × point-of-use request ID",
    "Native request status",
    "Transfers, not payment, fill the request",
    "Frontline",
    [
      "stock"
    ]
  ],
  [
    "stockReceived",
    "Accepted stock receipts",
    "bundles",
    "How many bundles were accepted from the supplier?",
    "Receipt × item × unit",
    "Native accepted receipt quantity",
    "Admitted item and bundle unit",
    "Frontline",
    [
      "stock"
    ]
  ],
  [
    "transferred",
    "Transferred stock",
    "bundles",
    "How many bundles reached point of use?",
    "Transfer × item × request × unit",
    "Native transferred quantity",
    "Admitted transfers only",
    "Frontline",
    [
      "stock"
    ]
  ],
  [
    "centralStock",
    "Central stock balance",
    "bundles",
    "How many bundles remain in central stock?",
    "Item × central location × unit",
    "Native central balance",
    "Admitted item and location; unresolved count difference does not change books",
    "Frontline",
    [
      "stock"
    ]
  ],
  [
    "pointStock",
    "Point-of-use balance",
    "bundles",
    "How many bundles are at the point of use?",
    "Item × point-of-use location × unit",
    "Native point balance",
    "Admitted item and location",
    "Frontline",
    [
      "stock"
    ]
  ],
  [
    "stockTotal",
    "Total admitted stock",
    "bundles",
    "Does admitted stock conserve across the two locations?",
    "Item × two admitted locations × unit",
    "Native total balance",
    "Same item and unit only; transfers conserve total",
    "Frontline",
    [
      "stock"
    ]
  ],
  [
    "stockOutstanding",
    "Outstanding replenishment",
    "bundles",
    "How many bundles still need transfer?",
    "Item × point-of-use request × unit",
    "Native outstanding quantity",
    "Admitted request only",
    "Frontline",
    [
      "stock"
    ]
  ],
  [
    "occupancy",
    "Sampled occupancy",
    "ratio",
    "What proportion of sampled desk-hours was occupied?",
    "Existing layout × admitted sample intervals",
    "Native occupiedHours / availableHours; zero denominator not applicable",
    "Historical observation only; not forecast occupancy",
    "Facilities",
    [
      "occupancy"
    ],
    "occupiedHours",
    "availableHours"
  ],
  [
    "workplaceDemand",
    "Workplace desk demand",
    "desks",
    "What desk supply does the default scenario require?",
    "Workplace scenario × department/pool",
    "Native demand.total",
    "Published scenario; eligible supply rules retained",
    "Facilities",
    [
      "workplace"
    ]
  ],
  [
    "renovationDesks",
    "Proposed workstations",
    "desks",
    "How many workstations are in the sealed proposal?",
    "Sealed v3 layout revision",
    "Native geometry.workstations",
    "Guided proposal only",
    "Facilities",
    [
      "renovation"
    ]
  ],
  [
    "renovationChairs",
    "Proposed physical meeting chairs",
    "chairs",
    "How many physical chairs are in the modeled rooms?",
    "Sealed v3 layout revision × meeting room",
    "Native geometry.physicalChairs",
    "Physical chair count, not approved occupancy",
    "Facilities",
    [
      "renovation"
    ]
  ],
  [
    "renovationArea",
    "Partition-adjusted meeting band",
    "mm²",
    "What modeled area remains after the partition deduction?",
    "Sealed v3 layout revision × meeting band",
    "Native geometry.partitionAdjustedBandMm2",
    "Not full net usable area",
    "Facilities",
    [
      "renovation"
    ]
  ],
  [
    "renovationGap",
    "Shared desk shortfall during closure",
    "desks",
    "Does eligible temporary supply meet modeled demand?",
    "Renovation revision × closure phase × eligible pool",
    "Native phase sharedGap",
    "Closure phase; null if availability or eligibility unknown",
    "Facilities",
    [
      "renovation"
    ]
  ],
  [
    "handback",
    "Conditional handback",
    "relative working day",
    "When could planned handback occur?",
    "Renovation revision × handback milestone",
    "Native plannedDay",
    "Conditional only; not actual handback",
    "Facilities",
    [
      "renovation"
    ]
  ],
  [
    "budget",
    "Renovation project estimate",
    "USD modeled cents",
    "What is the scoped project allowance?",
    "Project revision × cost line",
    "Native budget.totalCents",
    "Admitted project scope only; not committed or paid cost",
    "Facilities",
    [
      "renovation"
    ]
  ],
  [
    "industrialDemand",
    "Industrial baseline demand",
    "good units/week",
    "What forecast good output is required?",
    "Study × product × scenario week",
    "Native baseline.totalDemand",
    "Unmapped fictional study; fixed product mix",
    "Manufacturing",
    [
      "industrial"
    ]
  ],
  [
    "industrialCapacity",
    "Industrial baseline output",
    "good units/week",
    "What good output does admitted capacity support?",
    "Study × product × scenario week",
    "Native baseline.totalOutput",
    "Continuous expected output; not actual production",
    "Manufacturing",
    [
      "industrial"
    ]
  ],
  [
    "industrialShortfall",
    "Industrial baseline shortfall",
    "good units/week",
    "What forecast demand remains unmet?",
    "Study × product × scenario week",
    "Native baseline.shortfall",
    "Same-demand baseline; continuous expected output",
    "Manufacturing",
    [
      "industrial"
    ]
  ],
  [
    "npv",
    "Industrial investigation NPV",
    "USD modeled cents",
    "What is the leading eligible investigation's modeled NPV?",
    "Study × selected alternative × incremental cash-flow year",
    "Native selected alternative finances.npvCents",
    "Same-demand S00 baseline; forecast sales and scenario assumptions; no investment approval",
    "Manufacturing",
    [
      "industrial"
    ]
  ],
  [
    "settlement",
    "Selected case settlement total",
    "USD net cents",
    "What is paid across the explicitly selected eligible hall cases?",
    "Two distinct admitted case × PO × invoice namespaces",
    "Sum only validated selectedSettlement components",
    "Two selected USD net paid checkpoints, same mode; not period or enterprise spend",
    "Procurement",
    [
      "ca01",
      "stock"
    ]
  ]
];

export function dictionary(nativeMeasures, pack) {
  const descriptor = id => [...(pack?.sources ?? []), ...(pack?.evidence ?? [])].find(row => row.id === id);
  const finance = Object.entries(financeRules).map(([id,rule])=>{
    const measure=nativeMeasures[id];
    if(!measure || typeof measure.label!=="string" || typeof measure.definition!=="string")throw Error("Missing native financial definition: "+id);
    return [id,measure.label,"USD net cents",...rule,"Procurement",["purchasing"],null,null,measure.definition];
  });
  return [...finance,...rows].map(([id,label,unit,question,grain,reducer,filters,owner,requiredSources,numerator=null,denominator=null,nativeDefinition])=>{
    const evidence = requiredSources.map(source=>descriptor(source));
    const sourceTime = requiredSources.map((source,i)=> {
      const d=evidence[i];
      return {source,mode:d?.mode??null,revision:d?.revision??null,effective:d?.effective??null,lastEvent:d?.lastEvent??null,
        precision:d?.timePrecision??null};
    });
    return {id,metricId:id,version:2,label,unit,question,grain,reducer,filters,numerator,denominator,
      definition:nativeDefinition??reducer,owner,source:requiredSources[0],requiredSources:[...requiredSources],
      basis:id==="settlement"?"Two individually identified selected case checkpoints; no common period":
        "Source-specific native checkpoint or disclosed planning/observation period",
      cutoff:sourceTime,
      coverage:{rule:"All required source checkpoints must be admitted; source-specific continuity and quality rules still apply.",
        admitted:requiredSources.filter((_,i)=>evidence[i]?.status==="available").length,required:requiredSources.length,
        sources:requiredSources.map((source,i)=>({source,status:evidence[i]?.status??"unavailable",detail:evidence[i]?.coverage??null}))},
      comparability:id==="settlement"?"Only the two selected, eligible, disjoint cases on the same mode and USD net basis":
        "Compare only equivalent source, scope, mode, unit, grain and time basis",
      aggregation:id==="settlement"?"Conditional sum of the two admitted case settlements":
        "Within the stated native grain only; no cross-source aggregation",
      unavailable:numerator?"Missing evidence or zero denominator yields no ratio; show numerator and denominator separately.":
        "Unavailable when required evidence is missing or incompatible; available zero is distinct.",
      drillthrough:requiredSources.map((source,i)=>({source,label:evidence[i]?.label??source,url:evidence[i]?.url??null,
        mode:evidence[i]?.mode??null,revision:evidence[i]?.revision??null}))
    };
  });
}

export function selectedSettlement(pack) {
  const ids=['ca01','stock'];
  const components=ids.map(id=>{
    const source=pack.sources.find(row=>row.id===id);
    const caseData=pack[id], invoice=caseData?.document, totals=caseData?.financial;
    const permitted=source?.status==='available' && source.mode===pack.mode && source.site==='aster-enterprise:hall' &&
      Number.isSafeInteger(source.revision) && invoice?.currency==='USD' && invoice.status==='Paid' &&
      typeof caseData.po?.id==='string' && typeof invoice.id==='string' &&
      Number.isSafeInteger(totals?.paid) && totals.paid>0 && totals.invoiced===totals.paid &&
      totals.unpaid===0 && invoice.headerNetCents===totals.paid;
    return {id,revision:source?.revision??null,timeBasis:source?.effective??null,paid:permitted?totals.paid:null,
      invoice:permitted?invoice.id:null,po:permitted?caseData.po.id:null};
  });
  const complete=components.every(row=>row.paid!==null) &&
    new Set(components.map(row=>row.invoice)).size===2 && new Set(components.map(row=>row.po)).size===2;
  return {label:'Selected case settlement total',mode:pack.mode,components,complete,
    coverage:components.filter(row=>row.paid!==null).length,
    paid:complete?components.reduce((sum,row)=>sum+row.paid,0):null,
    basis:'Cumulative simulated settlements from the two selected hall checkpoints. Each case has its own time basis.'};
}
