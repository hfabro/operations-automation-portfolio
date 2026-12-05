// Semantic definitions describe existing native projections only; no replacement accounting or workflow engine.
const financialIds = ["ordered","openCommitment","receivedUninvoiced","invoiced","unpaid","paid"];
const financialQuestions = ["What approved purchase value is in scope?","What approved value remains unbilled?","What accepted receipt value is not yet invoiced?","What net invoice amount has been posted?","What posted amount remains unpaid?","What simulated settlement has been recorded?"];
// id, label, unit, source, numerator/value path, owner, question, grain, reducer, filters, optional denominator path, required source IDs.
const specs = [
  [
    "documents",
    "Distinct invoice documents",
    "count",
    "purchasing",
    "lakeside.finance.invoiceCount",
    "Procurement",
    "Which invoice documents are represented?",
    "One native document ID within the journal namespace",
    "Native distinct document count; not invoice allocation count",
    "All native selected documents, including withdrawn if retained"
  ],
  [
    "heldDocuments",
    "Held invoice documents",
    "count",
    "purchasing",
    "lakeside.finance.heldInvoiceCount",
    "AP reviewer",
    "How many invoices require review?",
    "One native document ID",
    "Native distinct held document count",
    "Current status Held"
  ],
  [
    "readyDocuments",
    "Ready invoice documents",
    "count",
    "purchasing",
    "lakeside.finance.readyInvoiceCount",
    "AP reviewer",
    "How many invoices are ready to post?",
    "One native document ID",
    "Native distinct ready document count",
    "Current status Ready"
  ],
  [
    "heldCodingRequests",
    "Held requisitions",
    "count",
    "purchasing",
    "lakeside.finance.heldCodingRequests",
    "Procurement",
    "How many unresolved coding holds remain?",
    "One native requisition ID",
    "Count native unresolved coding holds",
    "Exclude retained holds superseded by a reviewed replacement"
  ],
  [
    "codingCoverage",
    "Approved-line coding coverage",
    "ratio",
    "purchasing",
    "lakeside.finance.codingCoverage.codedLines",
    "Finance policy owner",
    "What share of approved PO lines carry the native coding rule?",
    "Distinct approved PO line ID",
    "Coded approved PO lines / all approved PO lines",
    "Exclude held or unapproved requisitions",
    "lakeside.finance.codingCoverage.poLines"
  ],
  [
    "reviewedMaintenance",
    "Reviewed maintenance cases",
    "count",
    "maintenance",
    "lakeside.maintenance.reviewed",
    "Reliability",
    "How many cases have a recorded review?",
    "Distinct maintenance case ID",
    "Count latest reviewed case IDs",
    "Native latest case review, not event count"
  ],
  [
    "handedOffMaintenance",
    "Handed-off maintenance cases",
    "count",
    "maintenance",
    "lakeside.maintenance.handedOff",
    "Reliability",
    "How many governed maintenance handoffs exist?",
    "Native maintenance handoff record",
    "Count native admitted handoffs",
    "Do not infer completed work from a handoff"
  ],
  [
    "awaiting",
    "Awaiting verification",
    "count",
    "work",
    "lakeside.work.awaiting",
    "Independent verifier",
    "Which work cases await independent verification?",
    "Latest work version per case",
    "Native current-context awaiting verification count",
    "Latest versions with current linked source ancestry",
    null,
    [
      "purchasing",
      "maintenance",
      "work"
    ]
  ],
  [
    "returnedWork",
    "Returned current work",
    "count",
    "work",
    "lakeside.work.returned",
    "Independent verifier",
    "Which current work requires rework?",
    "Latest work version per case",
    "Native current-context returned count",
    "Latest versions with current linked source ancestry",
    null,
    [
      "purchasing",
      "maintenance",
      "work"
    ]
  ],
  [
    "servicePaid",
    "CA-01 simulated settlement",
    "USD net cents",
    "ca01",
    "ca01.financial.paid",
    "Treasury",
    "What net amount was settled in this service case?",
    "Approved PO line × cost center within CA-01",
    "Native paid total; same accounting authority as purchasing",
    "Admitted CA-01 case only"
  ],
  [
    "verifiedService",
    "Verified CA-01 work",
    "count",
    "ca01",
    "ca01.verification",
    "Independent verifier",
    "Has the latest service work been independently verified?",
    "One latest work version in the CA-01 case",
    "Native latestVerified indicator",
    "Do not count returned predecessor as verified"
  ],
  [
    "expectedInspections",
    "Expected inspections",
    "count",
    "ladder",
    "ladder.measures.expected",
    "Frontline",
    "What inspection occurrence is expected?",
    "One asset × admitted period × occurrence ID",
    "Native expected occurrence count",
    "Fixed fictional November 2026 occurrence"
  ],
  [
    "inspections",
    "Performed inspections",
    "count",
    "ladder",
    "ladder.measures.performed",
    "Frontline",
    "Was the expected inspection performed?",
    "One asset × admitted period × occurrence ID",
    "Native performed count",
    "Not-found is unresolved, not performed"
  ],
  [
    "inspectionCompletion",
    "Inspection completion",
    "ratio",
    "ladder",
    "ladder.measures.performed",
    "Frontline",
    "What share of expected occurrences was performed?",
    "One asset × admitted period × occurrence ID",
    "Performed / expected",
    "Admitted occurrence only; not compliance certification",
    "ladder.measures.expected"
  ],
  [
    "passedInspections",
    "Passed inspections",
    "count",
    "ladder",
    "ladder.measures.passed",
    "Safety reviewer",
    "How many performed occurrences passed?",
    "One asset × admitted period × occurrence ID",
    "Native passed occurrence count",
    "Exclude any recorded exception"
  ],
  [
    "critical",
    "Critical inspections",
    "count",
    "ladder",
    "ladder.measures.criticalOccurrences",
    "Safety reviewer",
    "How many occurrences have critical responses?",
    "One asset × admitted period × occurrence ID",
    "Native critical occurrence count",
    "Count an occurrence once regardless of response count"
  ],
  [
    "criticalResponses",
    "Critical responses",
    "count",
    "ladder",
    "ladder.measures.criticalResponses",
    "Safety reviewer",
    "How many critical checklist responses were recorded?",
    "Occurrence × checklist response",
    "Native critical response count",
    "Not an occurrence or corrective-case count"
  ],
  [
    "correctiveCases",
    "Corrective cases",
    "count",
    "ladder",
    "ladder.measures.correctiveCases",
    "Safety reviewer",
    "How many corrective cases were opened?",
    "Distinct native corrective case ID",
    "Native corrective-case count",
    "One case can contain multiple critical responses"
  ],
  [
    "verifiedCorrective",
    "Verified corrective cases",
    "count",
    "ladder",
    "ladder.measures.verifiedCases",
    "Independent verifier",
    "How many corrective cases have the latest work verified?",
    "Latest work version per corrective case",
    "Native verified case count",
    "Preserve prior failure and returned work"
  ],
  [
    "originalRetired",
    "Original assets retired",
    "count",
    "ladder",
    "ladder.measures.originalRetired",
    "Safety reviewer",
    "Was the original asset retired in this case?",
    "Original admitted asset ID",
    "Native retirement indicator",
    "Replacement is a separate asset"
  ],
  [
    "replacementReady",
    "Replacements ready in scenario",
    "count",
    "ladder",
    "ladder.measures.replacementAvailable",
    "Independent verifier",
    "Is the separate replacement ready in the fictional case?",
    "Replacement candidate asset ID",
    "Native availability indicator",
    "Only after independent verification; no physical certification"
  ],
  [
    "stockPaid",
    "Replenishment simulated settlement",
    "USD net cents",
    "stock",
    "stock.financial.paid",
    "Treasury",
    "What amount was settled for replenishment?",
    "Approved PO line × cost center in stock case",
    "Native paid total",
    "Payment does not fulfill stock request"
  ],
  [
    "receivedStock",
    "Accepted stock receipts",
    "bundles",
    "stock",
    "stock.inventory.received",
    "Receiving",
    "How many bundles were accepted?",
    "Accepted native receipt × item",
    "Native accepted receipt quantity",
    "Admitted item and bundle unit only"
  ],
  [
    "transferred",
    "Transferred stock",
    "bundles",
    "stock",
    "stock.inventory.transferred",
    "Restocker",
    "How many bundles reached point of use?",
    "Admitted transfer × item × request",
    "Native accepted transfer quantity",
    "Transfers do not increase total inventory"
  ],
  [
    "centralStock",
    "Central stock",
    "bundles",
    "stock",
    "stock.inventory.central",
    "Inventory reviewer",
    "What is the modeled central book balance?",
    "One item × central location",
    "Native opening + receipts − transfers balance",
    "Admitted book balance; not actual physical count"
  ],
  [
    "pointStock",
    "Point-of-use stock",
    "bundles",
    "stock",
    "stock.inventory.point",
    "Inventory reviewer",
    "What is the modeled point-of-use balance?",
    "One item × point location",
    "Native accepted transfer balance",
    "Admitted item only"
  ],
  [
    "totalStock",
    "Total stock",
    "bundles",
    "stock",
    "stock.inventory.total",
    "Inventory reviewer",
    "Is admitted stock conserved?",
    "One item across two admitted locations",
    "Native opening + receipts; transfers conserve total",
    "Do not combine different items or units"
  ],
  [
    "outstandingStock",
    "Outstanding replenishment quantity",
    "bundles",
    "stock",
    "stock.inventory.outstanding",
    "Restocker",
    "How much of the request remains unfilled?",
    "One admitted replenishment request × item",
    "Native requested less transferred quantity",
    "Zero before request is not a fulfilled request"
  ],
  [
    "observedDeskHours",
    "Occupied sampled desk-hours",
    "desk-hours",
    "occupancy",
    "evidence.occupancy.value.occupiedHours",
    "Facilities",
    "How much occupancy was observed in the sample?",
    "Existing layout × admitted sample slot",
    "Native sampled occupied desk-hours",
    "Historical sample only"
  ],
  [
    "availableDeskHours",
    "Available sampled desk-hours",
    "desk-hours",
    "occupancy",
    "evidence.occupancy.value.availableHours",
    "Facilities",
    "What is the sampled availability denominator?",
    "Existing layout × admitted sample slot",
    "Native available desk-hours",
    "Same historical sample only"
  ],
  [
    "occupancy",
    "Sampled occupancy",
    "ratio",
    "occupancy",
    "evidence.occupancy.value.occupiedHours",
    "Facilities",
    "What fraction of sampled desk-hours was occupied?",
    "Existing layout × admitted sample slot",
    "Occupied / available desk-hours",
    "Historical sample, not forecast or utilization for the enterprise",
    "evidence.occupancy.value.availableHours"
  ],
  [
    "workplaceDemand",
    "Workplace desk requirement",
    "desks",
    "workplace",
    "evidence.workplace.value.demand",
    "Facilities",
    "How many desks does the active default planning case require?",
    "One disclosed layout demand scenario",
    "Native forecast dedicated + required shared desks",
    "Default fictional demand, not observed occupancy"
  ],
  [
    "budget",
    "Renovation project estimate",
    "USD modeled cents",
    "renovation",
    "evidence.renovation.value.budget.totalCents",
    "Facilities",
    "What project allowance applies to the admitted proposal?",
    "One sealed proposal × project cost line",
    "Native incremental project allowance total",
    "Default project scope and conditional five-day closure; separate from lifecycle cost"
  ],
  [
    "plannedHandback",
    "Conditional handback day",
    "relative working days",
    "renovation",
    "evidence.renovation.value.handback.plannedDay",
    "Facilities",
    "When does the modeled schedule permit conditional handback?",
    "One sealed proposal × scheduled milestone",
    "Native dependency-derived planned day",
    "Not accepted or actual handback"
  ],
  [
    "industrialOutput",
    "Industrial modeled good output",
    "good units/week",
    "industrial",
    "evidence.industrial.value.capacity",
    "Manufacturing planning",
    "What output can the baseline fixed mix support?",
    "One independent site study × weekly scenario",
    "Native qualified shared-machine allocation output",
    "Unmapped physical site, continuous expected good units"
  ],
  [
    "npv",
    "Leading investigation NPV",
    "USD modeled cents",
    "industrial",
    "evidence.industrial.value.alternative",
    "Manufacturing planning",
    "What is the modeled NPV of the leading eligible investigation?",
    "One admitted scenario × same-demand counterfactual × cash-flow year",
    "Native discounted incremental cash-flow total",
    "Default five-year study; no approval or commercial validation"
  ]
];
const cutoff = {
  "purchasing": "Cumulative state at one replayed purchasing revision; no period-flow claim.",
  "maintenance": "Recorded maintenance case history at the captured native revision.",
  "work": "Latest work version at capture; both native source histories must admit current ancestry.",
  "ca01": "Single replayed service case; seeded observation is date-only and not a settlement timestamp.",
  "ladder": "Single fictional November 2026 inspection and corrective case.",
  "stock": "Single replayed replenishment case; not a physical count or accounting period.",
  "occupancy": "Admitted historical Existing-layout observation and its actual sample date.",
  "workplace": "Published default scenario and fixture reference date; not current user edits.",
  "renovation": "Published guided sealed proposal, default assumptions and relative working days.",
  "industrial": "Published default weekly planning study and five-year economic horizon; physical site unassigned."
};

export function dictionary(nativeMeasures, descriptors = []) {
  const finance = financialIds.map((id,index) => {
    const m=nativeMeasures[id];
    if (!m || typeof m.definition !== 'string') throw Error('Missing native financial definition: '+id);
    return [id,m.label,'USD net cents','purchasing','lakeside.finance.totals.'+id,'Procurement',financialQuestions[index],
      'Approved PO line × cost center; posted invoice allocations counted once',m.definition,
      'Native Lakeside USD net stage; exclude unposted amounts from posted/paid and do not add overlapping stages'];
  });
  return [...finance,...specs].map(([id,label,unit,source,valuePath,owner,question,grain,reducer,filters,denominatorPath=null,requiredSources=[source]])=>{
    const descriptor=descriptors.find(row=>row.id===source);
    return {id,metricId:id,version:2,label,unit,definition:reducer,owner,source,question,grain,reducer,filters,
      numerator:denominatorPath?valuePath:null,denominator:denominatorPath,cutoff:cutoff[source],basis:cutoff[source],
      valuePath,requiredSources,requiredCoverage:'All listed sources must be admitted; native projection must supply a valid value.',
      aggregation:'Use only the declared source, scope, mode and grain. No cross-source or overlapping-stage addition.',
      comparability:'Compare only like measurement, scope, assumptions, unit and cutoff; planning and observations remain separate.',
      unavailable:denominatorPath?'Missing or invalid evidence is unavailable; zero denominator is not applicable.':'Missing or invalid evidence is unavailable, not zero.',
      drillthrough:{sourceId:source,url:descriptor?.url??null}};
  });
}

// Resolve only the fixed value paths above against the admitted read-only evidence pack.
function valueAt(pack,path) {
  if (!path) return null;
  const [first,...rest]=path.split('.');
  let value=first==='evidence'?Object.fromEntries((pack.evidence??[]).map(row=>[row.id,row])):pack[first];
  for (const key of rest) value=value?.[key];
  return value??null;
}

export function metricEvidence(pack,nativeMeasures) {
  const descriptors=[...pack.sources,...pack.evidence];
  const definitions=dictionary(nativeMeasures,descriptors);
  return definitions.map(def=>{
    const required=def.requiredSources.map(id=>descriptors.find(row=>row.id===id));
    const covered=required.every(row=>row?.status==='available');
    const numerator=valueAt(pack,def.valuePath), denominator=valueAt(pack,def.denominator);
    const valid=def.unit==='USD modeled cents'?Number.isFinite(numerator):
      def.unit==='good units/week'?Number.isFinite(numerator)&&numerator>=0:
      Number.isSafeInteger(numerator)&&numerator>=0;
    let status='unavailable', value=null, reason='Required source or valid native projection unavailable.';
    if (covered&&valid) {
      if (def.denominator) {
        if (Number.isSafeInteger(denominator)&&denominator>=0&&numerator<=denominator) {
          if (!denominator) {status='not-applicable';reason='Zero denominator.';}
          else {status='available';value=numerator/denominator;reason=null;}
        }
      } else {status='available';value=numerator;reason=null;}
    }
    // A zero outstanding quantity before request creation is not an admitted fulfilled-request measure.
    if (def.id==='outstandingStock'&&pack.stock?.status==='Expected'&&covered) {
      status='not-applicable';value=null;reason='No request has been opened.';
    }
    const descriptor=descriptors.find(row=>row.id===def.source);
    return {id:def.id,version:def.version,source:def.source,mode:descriptor?.mode??null,scope:descriptor?.site??null,
      revision:descriptor?.revision??null,effective:descriptor?.effective??null,unit:def.unit,status,value,reason,
      numerator:def.denominator&&covered&&valid?numerator:null,
      denominator:def.denominator&&covered&&Number.isSafeInteger(denominator)&&denominator>=0?denominator:null,
      sourceCoverage:required.map((row,index)=>({id:def.requiredSources[index],status:row?.status??'unavailable',revision:row?.revision??null})),
      drillthrough:def.drillthrough};
  });
}

export function selectedSettlement(pack) {
  const ids=['ca01','stock'];
  const components=ids.map(id=>{
    const source=pack.sources.find(row=>row.id===id);
    const caseData=pack[id], invoice=caseData?.document, totals=caseData?.financial;
    const permitted=source?.status==='available' && source.mode===pack.mode && source.site==='aster-enterprise:hall' &&
      Number.isSafeInteger(source.revision) && source.revision>=0 && invoice?.currency==='USD' && invoice.status==='Paid' &&
      typeof caseData.po?.id==='string' && typeof invoice.id==='string' &&
      Number.isSafeInteger(totals?.paid) && totals.paid>0 && totals.invoiced===totals.paid &&
      totals.unpaid===0 && invoice.headerNetCents===totals.paid;
    return {id,revision:source?.revision??null,timeBasis:source?.effective??null,timePrecision:source?.timePrecision??null,paid:permitted?totals.paid:null,
      invoice:permitted?invoice.id:null,po:permitted?caseData.po.id:null};
  });
  const complete=components.every(row=>row.paid!==null) &&
    new Set(components.map(row=>row.invoice)).size===2 && new Set(components.map(row=>row.po)).size===2;
  return {label:'Selected case settlement total',mode:pack.mode,components,complete,
    coverage:components.filter(row=>row.paid!==null).length,
    paid:complete?components.reduce((sum,row)=>sum+row.paid,0):null,
    basis:'Cumulative simulated net USD paid at the two selected hall revisions. Source dates describe the fixtures and do not establish a common settlement period.'};
}
