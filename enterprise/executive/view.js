export const esc = value => String(value??'Unavailable').replace(/[&<>"']/g,
  char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const money = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const number = new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
const percent = new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:1});
export const usd = value => value==null?'Unavailable':money.format(value/100);
export const n = value => value==null?'Unavailable':number.format(value);
export const link = (url,text) => '<a href="'+esc(url)+'">'+esc(text)+'</a>';
const paragraph = text => '<p>'+esc(text)+'</p>';
const missing = () => paragraph('This capture has no admitted evidence for this source.');
const rowsOr = (rows, fn) => rows?.length ? fn(rows) : paragraph('No records at this revision.');
const day = value => value==null?'Open':'D'+value;
const readable = value => ({MODELED_PASS:'Modeled pass',FAIL:'Fails modeled check',UNRESOLVED:'Evidence required',
  UNKNOWN:'Evidence required',NA:'Not applicable',CONDITIONAL:'Conditional',MODELED_FULL:'Full modeled demand',
  CONSTRAINED:'Demand shortfall',NO_AVAILABLE_QUALIFICATION:'Qualification missing',NO_DEMAND:'No modeled demand',
  BASELINE:'Baseline',INVESTIGATE:'Investigate',HOLD_FOR_EVIDENCE:'Hold for evidence',DEMAND_SHORT:'Demand shortfall',
  BLOCKED:'Blocked',WEAK_CASE:'Weak case',FIT_FAIL:'No fit',FIT_PASS:'Modeled fit'}[value]??value);
const interval = phase => day(phase.start)+' to '+day(phase.finish);
const machines = value => value.length?value.join(', '):'None on this basis';

export function table(title,labels,rows) {
  return '<div class="exec-table" role="region" aria-label="'+esc(title)+'" tabindex="0"><table><caption>'+
    esc(title)+'</caption><thead><tr>'+labels.map(label=>'<th scope="col">'+esc(label)+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(([head,...values])=>'<tr><th scope="row">'+esc(head)+'</th>'+values.map(value=>'<td>'+esc(value)+'</td>').join('')+'</tr>').join('')+
    '</tbody></table></div>';
}

function facts(values) {
  return '<dl class="exec-facts">'+values.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>';
}
const disclosure = (label,contents) => '<details class="exec-nested"><summary>'+esc(label)+'</summary>'+contents+'</details>';

const relation = ({relation,capturedRevision,currentRevision}) =>
  'r'+capturedRevision+' → '+(currentRevision==null?'unavailable':'r'+currentRevision)+' · '+relation;

export function reliability(pack, sources) {
  const {maintenance,work}=pack.lakeside, ca=pack.ca01;
  const context=!work?'Work journal unavailable.':work.context?'Both linked journals are admitted. Compare ancestry on each version.':
    'Current work context is unavailable. Recorded history remains visible and current totals are withheld.';
  return '<h3>Lakeside maintenance</h3>'+(maintenance?facts([
    ['Reviewed cases',n(maintenance.reviewed)],['Purchasing handoffs',n(maintenance.handedOff)],['Released, awaiting handoff',n(maintenance.awaitingHandoff)]
  ])+rowsOr(maintenance.reviews,rows=>table('Condition dispositions',['Case','Decision','Reviewer','Revision','Reason'],
    rows.map(row=>[row.caseId,row.decision,row.actor,'r'+row.revision,row.note])))+
    rowsOr(maintenance.handoffs,rows=>table('Purchasing handoff references',['Case','Asset','Request','Work order'],
      rows.map(row=>[row.caseId,row.asset,row.requestId,row.workOrder]))):missing())+
    '<p>'+link(sources.maintenance.url+'#condition-review','Open native condition review')+'</p>'+
    '<h3>Lakeside work and verification</h3>'+paragraph(context)+(work?facts([
      ['Awaiting verification',n(work.awaiting)],['Returned for rework',n(work.returned)],
      ['Latest verified with current ancestry',work.context?n(work.verified.current):'Unavailable']
    ])+rowsOr(work.records,rows=>table('Recorded work versions',['Work record','Fictional work time','Independent review','Purchasing ancestry','Maintenance ancestry'],
      rows.map(row=>[row.id+(row.isLatest?' · latest':' · earlier'),row.performedAt+' · '+row.reference,row.verificationStatus+
        (row.review?' · '+row.review.reason+(row.review.snapshot?' · '+row.review.snapshot:''):''),
      relation(row.purchasing),relation(row.maintenance)]))):missing())+
    '<p>'+link(sources.work.url+'#history-heading','Open native work history and evidence')+'</p>'+
    '<h3>CA-01 service case</h3>'+(ca?facts([
      ['Simulated settlement',usd(ca.financial.paid)],['Latest independently verified',n(ca.verification)],
      ['Seeded condition date',ca.observation.date]
    ])+rowsOr(ca.work,rows=>table('Separate CA-01 versions',['Work record','Version','Review status'],
      rows.map(row=>[row.id,n(row.version),row.status]))):missing())+
    '<p>'+link(sources.ca01.url+'#work-heading','Open CA-01 work and verification')+'</p>';
}

export function frontline(pack, sources) {
  const {ladder,stock}=pack;
  return '<h3>Ladder inspection and disposition</h3>'+(ladder?facts([
    ['Performed / expected',n(ladder.measures.performed)+' / '+n(ladder.measures.expected)],
    ['Passed / critical',n(ladder.measures.passed)+' / '+n(ladder.measures.criticalOccurrences)],
    ['Original asset',ladder.disposition.original],['Replacement asset',ladder.disposition.replacement]
  ])+rowsOr(ladder.work,rows=>table('Corrective work versions',['Work record','Version','Review'],
    rows.map(row=>[row.id,n(row.version),row.status]))):missing())+
    '<p>'+link(sources.ladder.url+'#evidence','Open native inspection and verification evidence')+'</p>'+
    '<h3>Stock request and transfer</h3>'+(stock?facts([
      ['Case status',stock.status],['Supplier receipts',n(stock.inventory.received)+' bundles'],
      ['Point-of-use transfers',n(stock.inventory.transferred)+' bundles'],['Central / point of use',n(stock.inventory.central)+' / '+n(stock.inventory.point)+' bundles'],
      ['Simulated settlement',usd(stock.financial.paid)]
    ]):missing())+'<p>'+link(sources.stock.url+'#stock-evidence','Open native stock receipts and transfers')+'</p>';
}

export function renovation(view, source) {
  const during=view.phases.find(row=>row.id==='during');
  const swing=during.pools.find(row=>row.id==='swing');
  const departments=new Map(view.demand.departments.map(row=>[row.id,row.label]));
  return facts([['Temporary desks during closure',n(swing.capacity)],['Maximum eligible-desk deficit',n(during.sharedGap)],
    ['Modeled handback',day(view.handback.plannedDay)+' · '+readable(view.handback.status)],['Project estimate',usd(view.budget.totalCents)]])+
    paragraph('Closure lasts '+view.schedule.closureDays+' working days. Swing-space access: '+swing.access.map(id=>departments.get(id)).join(', ')+
      '. Retain swing accommodation until handback is accepted in a separate decision.')+
    table('Workspace availability by phase',['Phase','Working days','Dedicated desks','Shared desks','Shared deficit','Screen'],
      view.phases.map(row=>[row.label,interval(row),n(row.dedicated),n(row.shared),n(row.sharedGap),readable(row.status)]))+
    disclosure('Inspect eligible demand by department group',during.pressure?table('Eligible shared desk supply during closure',
      ['Departments','Required','Eligible desks','Deficit'],during.pressure.rows.map(row=>
        [row.departments.join(' + '),n(row.required),n(row.available),n(row.deficit)])):paragraph('Temporary capacity or access is unresolved.'))+
    disclosure('Inspect closure milestones and specialist reviews',
      table('Work sequence',['Milestone','Period','Prerequisites','Evidence'],view.schedule.tasks.map(row=>
        [row.label,interval(row),row.after.join(', ')||'None',row.evidence]))+
      table('Readiness gates',['Review','Status'],view.readiness.map(row=>[row.label,readable(row.status)])))+
    '<p>'+link(source.url,'Open the native renovation plan and assumptions')+'</p>';
}

export function industry(view, row, source) {
  const baseline=view.alternatives.find(item=>item.id==='S00');
  const qualification=['demand','qualification','workrate'];
  const install=row.gates.filter(gate=>!qualification.includes(gate.id)&&gate.status!=='NA');
  const fit=value=>readable(value);
  return facts([['Qualified capacity',readable(row.qualification)],['Modeled shortfall',n(row.shortfall)+' good units/week'],
    ['Investigation disposition',readable(row.decision)],['Incremental modeled NPV',usd(row.finances.npvCents)]])+
    paragraph('Physical site is unassigned. Both cases use '+n(row.demand)+' good units per week of fixed-mix demand.')+
    '<dl class="exec-capacity">'+[baseline,row].filter((item,index)=>index===0||item.id!==baseline.id).map(item=>
      '<div><dt>'+esc(item.id+' '+item.label)+'</dt><dd><meter min="0" max="'+esc(item.demand)+'" value="'+esc(item.output)+
      '" aria-label="'+esc(item.label+' modeled output')+'"></meter><span>'+esc(n(item.output)+' of '+n(item.demand))+'</span></dd></div>'
    ).join('')+'</dl>'+
    paragraph('Binding machines · baseline '+machines(baseline.bindingMachines)+' · selected '+machines(row.bindingMachines)+'.')+
    table('Qualification and capacity gates',['Gate','Status','Basis'],row.gates.filter(gate=>qualification.includes(gate.id)).map(gate=>
      [gate.label,fit(gate.status),gate.evidence]))+
    disclosure('Inspect installation constraints',table('Installation and evidence gates',['Gate','Status','Basis'],
      install.map(gate=>[gate.label,fit(gate.status),gate.evidence]))+
      paragraph('Conceptual screening and specialist review apply to the independent planning study.'))+
    disclosure('Inspect incremental economics',facts([
      ['Capital estimate',usd(row.finances.capitalCents)],['Annual modeled contribution',usd(row.finances.annualContributionCents)],
      ['Annual modeled net',usd(row.finances.annualNetCents)],
      ['Simple payback',row.finances.paybackYears===null?'Unavailable':n(row.finances.paybackYears)+' years']
    ])+table('Same-demand incremental cash flows',['Year','Timing','Modeled net','Present value'],
      row.finances.rows.map(flow=>[n(flow.year),flow.timing,usd(flow.netCents),usd(flow.presentCents)]))+
      paragraph(row.finances.basis.sales))+
    (row.id===view.decision[0]?disclosure('Inspect demand and rate sensitivities for '+row.id,
      table('Native capacity and NPV sensitivities',['Demand case','Output / demand','Binding machines','Modeled NPV'],
        view.sensitivity.map(caseRow=>[caseRow.label,n(caseRow.output)+' / '+n(caseRow.demand),machines(caseRow.bindingMachines),usd(caseRow.npvCents)]))):'')+
    '<p>'+link(source.url+'#capacity','Open qualified capacity')+' · '+link(source.url+'#space','Open installation screening')+
    ' · '+link(source.url+'#decision','Open native investment case')+'</p>';
}

export function metricCards(definitions, metrics, sourceId) {
  const selected=definitions.filter(item=>item.source===sourceId);
  const values=new Map(metrics.map(row=>[row.id,row]));
  return selected.map(def=>{
    const metric=values.get(def.id);
    const ratio=def.denominator!==null;
    const display=metric.status==='available'?(ratio?percent.format(metric.value):
      def.unit.startsWith('USD')?usd(metric.value):n(metric.value)+' '+def.unit):
      (metric.status==='not-applicable'?'Not applicable':'Unavailable');
    const basis=[['Business question',def.question],['Grain',def.grain],['Calculation',def.reducer],['Filters',def.filters],
      ['Cutoff',def.cutoff],['Coverage required',def.requiredCoverage],['Comparability',def.comparability],
      ['Aggregation rule',def.aggregation],['Unavailable rule',def.unavailable],['Accountable role',def.owner],
      ['Source coverage',metric.sourceCoverage.map(row=>row.id+': '+row.status+(row.revision===null?'':' · '+row.revision)).join(' / ')]];
    if(ratio) basis.unshift(['Numerator / denominator',n(metric.numerator)+' / '+n(metric.denominator)]);
    if(metric.reason) basis.unshift(['Evidence status',metric.reason]);
    return disclosure(def.label+' · '+display,facts(basis)+'<p>'+link(def.drillthrough.url,'Open native source')+'</p>');
  }).join('');
}
