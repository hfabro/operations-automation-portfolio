import { source, scenarios, sensitivities, operations, products, machines } from './fixture.js?v=20261207.p2r2';
import { areaFt2, geometry } from './plan-source.js?v=20261207.p2r2';
import { decisionBrief, evaluateStudy, sensitivityRows } from './study.js?v=20261207.p2r2';

const get = id => document.getElementById(id);
const html = (id, value) => { get(id).innerHTML = value; };
const put = (id, value) => { get(id).textContent = value; };
const esc = value => String(value).replace(/[&<>"']/g, character =>
  ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[character]);
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits:2 });
const fixed = new Intl.NumberFormat('en-US', { minimumFractionDigits:2, maximumFractionDigits:2 });
const dollars = new Intl.NumberFormat('en-US', { style:'currency',currency:'USD' });
const n = value => value === null ? 'Unknown' : number.format(value);
const money = cents => dollars.format(cents / 100);
const array = rows => rows.map(row=>'<div><dt>'+esc(row[0])+'</dt><dd>'+esc(row[1])+'</dd></div>').join('');
const decisions = { BASELINE:'Baseline', DEMAND_SHORT:'Demand shortfall', BLOCKED:'Blocked',
  HOLD_FOR_EVIDENCE:'Evidence hold', INVESTIGATE:'Investigate', WEAK_CASE:'Weak investment case' };
const gateLabels = { NA:'Outside this scope', UNRESOLVED:'Unresolved', FAIL:'Fails screen', MODELED_PASS:'Modeled pass' };
let study, selected;

function table(caption, columns, rows, wide = columns.length > 4) {
  return (wide ? '<p class="study-scroll-hint">Scroll for all columns.</p>' : '') +
    '<div class="study-table' + (wide ? ' wide' : '') + '" role="region" tabindex="0" aria-label="' + esc(caption) + '">' +
    '<table><caption>' + esc(caption) + '</caption><thead><tr>' + columns.map(label=>'<th scope="col">'+esc(label)+'</th>').join('') +
    '</tr></thead><tbody>' + rows.map(([label,...cells])=>'<tr><th scope="row">'+esc(label)+'</th>' +
      cells.map(cell=>'<td>'+esc(cell)+'</td>').join('')+'</tr>').join('') + '</tbody></table></div>';
}

function settings() {
  return { sensitivity:get('sensitivity').value, delay:Number(get('delay').value), setupM4:Number(get('setup').value),
    staggered:get('wip').value === 'staggered', warehouseIncrement:Number(get('warehouse').value), panelIncrement:Number(get('panel').value) };
}

function drawCapacity() {
  const cap = selected.capacity;
  html('study-headline', [
    ['Demand', n(cap.totalDemand), 'good units / week'], ['Modeled output', n(cap.totalOutput), 'good units / week'],
    ['Unmet demand', n(cap.shortfall), 'good units / week']
  ].map(([label,value,unit])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'<small>'+esc(unit)+'</small></dd></div>').join(''));
  const binding = cap.bindingMachines.slice().sort();
  put('study-status', selected.id + ' · ' + selected.label + ' · ' +
    (binding.length ? 'Binding capacity: ' + binding.join(', ') + '.' :
      cap.fullDemand ? 'Numerically supports the selected demand.' : 'Qualified capacity is incomplete.'));
  const scale = Math.max(1, ...cap.stages.map(row=>row.required));
  const limited = new Set(cap.bindingTasks.map(id=>cap.tasks.find(task=>task.id===id).operation));
  html('capacity-chart',
    '<p class="study-legend"><span><i aria-hidden="true"></i> Required hours</span><span><i class="allocated" aria-hidden="true"></i> Allocated hours</span></p>' +
    '<div class="stage-grid">' + cap.stages.map(row =>
      '<div class="stage-row' + (limited.has(row.id) ? ' is-binding' : '') + '"><strong>' +
      esc(row.name + (limited.has(row.id) ? ' · Binding' : '')) + '</strong>' +
      '<svg viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect class="chart-track" width="100" height="24"/>' +
      '<rect class="chart-demand" width="' + 100 * row.required / scale + '" height="10"/><rect class="chart-allocated" y="14" width="' +
      100 * row.allocation / scale + '" height="10"/></svg><small>' + esc(fixed.format(row.required) + ' h required · ' +
      fixed.format(row.allocation) + ' h allocated') + '</small></div>').join('') + '</div>');
  html('machine-table', table('Comparable hours per machine', ['Machine','Net h','Setup h','Allocated h'], cap.loads.map(row=>
    [row.id + ' · ' + machines.find(m=>m.id===row.id).name + (binding.includes(row.id) ? ' · binding' : ''),n(row.available),n(cap.machineTime.find(item=>item.id===row.id).setup),n(row.allocated)])) +
    '<p>' + esc(cap.groupLoads.map(row=>row.group+' · '+n(row.allocated)+' / '+n(row.available)+' h allocated').join(' · ')) + '</p>' +
    (cap.limits.length ? '<p>' + esc(cap.limits.map(limit=>limit.machine + ' ' + limit.operation + ' may use up to ' + limit.hours +
      ' h from the same machine-hour pool.').join(' ')) + '</p>' : ''));
  html('product-table', table('Continuous fixed-mix output', ['Product','Demand','Output','Shortfall'],cap.productOutput.map(row=>
    [row.id+' · '+products.find(p=>p.id===row.id).name,n(row.demand),n(row.output),n(row.demand-row.output)])) +
    '<p>' + esc(fixed.format(cap.required) + ' h demanded across operations · ' + n(cap.totalMachineHours) +
      ' h available across machines. Shared machine hours are counted once. Benchmark starts from 40 scheduled less 4 maintenance hours per machine; setup is explicit.') + '</p>' +
    '<p>' + esc('Demand density is ' + new Intl.NumberFormat('en-US',{maximumFractionDigits:4}).format(cap.demandDensity) +
      ' final good units per production ft² per week. Output is a continuous flow estimate.') + '</p>');
  drawRoute();
}

function drawRoute() {
  const operation = get('operation').value;
  const cap = selected.capacity;
  const stage = cap.stages.find(row=>row.id===operation);
  const tasks = cap.tasks.filter(row=>row.operation===operation);
  html('routing-table', table(stage.name + ' · selected basis',['Product','Input units','Cycle min','Yield','Qualified'],tasks.map(row=>
    [row.productId+' · '+products.find(p=>p.id===row.productId).name,n(row.requiredUnits),n(row.cycleMinutes),n(row.yield*100)+'%',row.qualified.join(', ')])) +
    '<p class="study-boundary">' + esc('A single-operation ceiling of ' + n(stage.compatibleMaximum) +
      ' h assumes its qualifying hours are available. Several operations can draw on the same machines.') + '</p>');
}

function drawing() {
  const focus = get('plan-focus').value;
  const shell = geometry.shell;
  const feature = [...geometry.zones,...geometry.envelopes,...geometry.components].find(row=>row.id===focus);
  function rect(row, type) {
    return '<rect class="' + type + (row.id === focus ? ' plan-active' : '') + '" x="' + row.left + '" y="' +
      (shell.top-row.top) + '" width="' + (row.right-row.left) + '" height="' + (row.top-row.bottom) + '"/>';
  }
  const zoneNames={production:'Production',wip:'WIP',raw:'Raw',finished:'Finished',warehouse:'Warehouse',
    utilities:'Utilities',office:'Office',support:'Support',circulation:'Circulation',restricted:'Restricted',unallocated:'Unallocated'};
  const cx=row=>(row.left+row.right)/2,cy=row=>shell.top-(row.top+row.bottom)/2;
  const labels=geometry.zones.map(row=>'<text class="plan-label" text-anchor="middle" dominant-baseline="middle" x="'+cx(row)+'" y="'+
    (row.id==='unallocated'?shell.top-row.top+32:cy(row))+'">'+esc(zoneNames[row.id])+'</text>').join('');
  const components=geometry.components.map(row=>'<text class="plan-scale" text-anchor="middle" x="'+cx(row)+'" y="'+(cy(row)+20)+'">'+esc(n(areaFt2(row))+' ft²')+'</text>').join('');
  const equipment=geometry.envelopes.map(row=>'<text class="plan-label" text-anchor="middle" dominant-baseline="middle" x="'+cx(row)+'" y="'+cy(row)+'">'+row.id+'</text>').join('');
  const width=shell.right-shell.left,height=shell.top-shell.bottom;
  html('study-drawing','<svg viewBox="-65 -40 '+(width+100)+' '+(height+100)+'" role="img" aria-labelledby="plan-svg-title plan-svg-desc">'+
    '<title id="plan-svg-title">Dimensioned conceptual study floor plan</title><desc id="plan-svg-desc">'+
    esc('North-up '+width/10+' by '+height/10+' foot conceptual area partition. Six cell envelopes in Production; two separate free components. '+
      (feature?feature.label+' is emphasized.':'M7 is excluded; neither orientation fits.'))+'</desc><g>'+
    geometry.zones.map(row=>rect(row,'plan-zone')).join('')+'</g>'+
    geometry.envelopes.map(row=>rect(row,'plan-feature')).join('')+geometry.components.map(row=>rect(row,'plan-component')).join('')+
    rect(shell,'plan-shell')+labels+equipment+components+
    '<text class="plan-scale" x="7" y="-12">N ↑</text><text class="plan-scale" x="'+width/2+'" y="'+(height+42)+'" text-anchor="middle">'+width/10+' ft east–west</text>'+
    '<text class="plan-scale" x="-28" y="'+height/2+'" text-anchor="middle" transform="rotate(-90 -28 '+height/2+')">'+height/10+' ft north–south</text></svg>');
  put('plan-selection',feature?feature.label+' · '+n(areaFt2(feature))+' ft² · '+n((feature.right-feature.left)/10)+' × '+n((feature.top-feature.bottom)/10)+' ft.':
    'M7 · '+geometry.addition.width/10+' × '+geometry.addition.depth/10+' ft. The model found no single component that fits either orientation.');
}

function drawSpace() {
  const { plan, placement, materials, flow, infrastructureView } = study.physical;
  html('plan-stats',array([['Gross',n(plan.grossFt2)+' ft²'],['Allocated',n(plan.allocatedFt2)+' ft²'],
    ['Production envelopes',n(plan.envelopeFt2)+' ft²'],['Unallocated',n(plan.unallocatedFt2)+' ft²']]));
  html('zone-table',table('Plan areas',['Zone','Area ft²'],plan.zones.map(row=>[row.label,n(row.areaFt2)])) +
    '<p>' + esc(n(plan.unexplainedFt2)+' ft² unexplained. Envelopes occupy '+n(plan.envelopeCoverage*100)+'% of Production and are included in its area.') + '</p>');
  html('placement','<p><strong>M7 fit fails.</strong> ' + esc(n(placement.requiredFt2)+' ft² are required. The largest connected component has '+
    n(placement.largestFt2)+' ft² out of '+n(placement.aggregateFt2)+' ft² fragmented area.') + '</p>' +
    table('Unallocated components',['Component','Width ft','Depth ft','Area ft²'],plan.components.map(row=>[row.label,n(row.widthFt),n(row.depthFt),n(row.areaFt2)])));
  const m=materials, w=m.warehouse;
  html('materials', '<p class="study-status">' + esc('Shared staging: ' + n(m.netPotentialFt2) + ' ft² net potential after ' +
    n(m.additionalHandlingFt2) + ' ft² of additional handling. Warehouse: ' + w.proposed + ' / ' + w.positions +
    ' positions, ' + w.shortfall + ' short.') + '</p>' +
    table('Peak storage evidence',['Case','Units','Bins','Positions','ft²'],
      [['Dedicated',m.dedicated.peak,m.dedicated.bins,m.dedicated.positions,m.dedicated.areaFt2],
      ['Shared',m.shared.peak,m.shared.bins,m.shared.positions,m.shared.areaFt2],['Raw',m.raw.peak,m.raw.bins,m.raw.positions,m.raw.areaFt2],['Finished',m.finished.peak,m.finished.bins,m.finished.positions,m.finished.areaFt2]],false) +
    '<p>' + esc(n(m.meanDemandProxy) + ' average units by demand proxy. Peak, rack levels and handling inputs are fixed separate hypotheses, not an approved storage or lifting plan. ' +
      n(w.storageFt2) + ' ft² of ' + n(w.grossFt2) + ' ft² warehouse gross is modeled storage.') + '</p>');
  const flowScale = Math.max(flow.existingFt, flow.proposedFt);
  html('material-flow','<p>' + esc(n(flow.existingFt) + ' → ' + n(flow.proposedFt) + ' loaded-trip-ft/week. ' +
    n(flow.reductionMin) + ' minutes/week less loaded travel at the declared speed.') + '</p>' +
    '<div class="study-flow-bars">' + [['Existing path basis',flow.existingFt],['Proposed path basis',flow.proposedFt]]
      .map(([label,distance])=>'<div><span>' + esc(label) + '</span><meter min="0" max="' + flowScale +
        '" value="' + distance + '" aria-label="' + esc(label+' in loaded-trip-feet per week') + '"></meter></div>').join('') + '</div>' +
    '<details><summary>Declared trips and distances</summary>' +
    table('Same loaded trips, two path bases',['Path','Trips','Existing ft/trip','Proposed ft/trip','Handling min/trip'],flow.details.map(row=>
      [row.id,row.trips,row.existing,row.proposed,row.handling])) + '</details>' +
    '<p class="study-boundary">Full-base-forecast comparison: one loaded trip per container, separately rounded per product and edge. Distances are independent of the drawing; excludes return trips and delay. No cash credit.</p>');
  html('utilities','<p>' + esc(infrastructureView.panelBasis + '. Numerical headroom does not confer specialist acceptance.') + '</p>' +
    table('Separate utility boundaries',['Resource','Unit','Available','Existing','Reserve','Increment','Remaining','Numerical screen'],
      infrastructureView.utilities.map(row=>[row.label,row.unit,n(row.available),n(row.existing),n(row.reserve),n(row.increment),
      n(row.remaining),gateLabels[row.numerical]])) +
    '<details><summary>Installation and specialist evidence</summary>' +
    table('Installation screens',['Review','Screen','Evidence'],infrastructureView.reviews.map(row=>[row.label,gateLabels[row.status],row.evidence])) + '</details>');
  drawing();
}

function drawInvestments() {
  const { finances:f, gates } = selected;
  const lead = study.alternatives.find(row=>row.id===study.investigation[0]);
  html('recommendation', lead ? '<p><strong>' + esc('Investigate ' + lead.id + ' · ' + lead.label) +
    '</strong></p><p>' + esc(money(lead.finances.npvCents) + ' modeled NPV. It leads the eligible numerical investigation cases. Specialist and commercial evidence remains open.') + '</p>' :
    '<p><strong>Resolve demand or evidence before advancing an option.</strong></p><p>No scenario meets the investigation screen under these assumptions.</p>');
  html('selected-investment',array([['Selected option',selected.id+' · '+decisions[selected.decision]],
    ['Five-year NPV',money(f.npvCents)],['Unmet good units / week',n(selected.capacity.shortfall)]]));
  html('comparison',table('Alternatives at current assumptions',['Alternative','Five-year NPV','Decision screen','Good units/wk','Unmet/wk'],
    study.alternatives.map(row=>[row.id+' · '+row.label,money(row.finances.npvCents),decisions[row.decision],n(row.capacity.totalOutput),n(row.capacity.shortfall)])));
  const payback=f.simplePayback===null ? 'No positive annual net cash for simple payback.' : 'Simple payback ' +
    n(f.simplePayback) + ' years' + (f.paybackBeyondHorizon ? ' · beyond this horizon.' : '.');
  html('cash','<p><strong>' + esc(selected.id+' · '+decisions[selected.decision]) + '</strong></p>' +
    '<p>' + esc(money(f.annualContributionCents)+' annual incremental contribution · '+money(f.annualOpexCents)+
      ' annual operating cost. ' + payback) + '</p>' +
    '<p class="study-boundary">' + esc(f.recoveryYear ? 'Discounted recovery by year '+f.recoveryYear+'.' : 'No discounted recovery within the modeled horizon.') + '</p>' +
    table('Incremental cash and present value',['Year','Timing','Net amount','Present value'],
      f.rows.map(row=>[row.year,row.timing,money(row.netCents),money(row.presentCents)])));
  html('gates',table(selected.id + ' applicability and evidence',['Gate','Screen','Evidence'],
    gates.filter(row=>row.status!=='NA').map(row=>[row.label,gateLabels[row.status],row.evidence]))+
    '<details><summary>Outside-scope checks</summary>' + table('Applicability',['Gate','Reason'],
      gates.filter(row=>row.status==='NA').map(row=>[row.label,row.evidence])) + '</details>' +
    (selected.area ? '<p>' + esc('Area ledger: ' + (selected.area.potentialFt2===null ? 'unresolved' : n(selected.area.potentialFt2)+' ft² conditional') +
    '. ' + selected.area.evidence) + '</p>' : ''));
  html('sensitivity-table','<p class="study-boundary">Benchmark setup and on-time cash. Each row solves its own same-demand S00 comparison.</p>' +
    table('Demand, rate and cost overlays',['Case','Demand','Good units/wk','Unmet/wk','Binding equipment','NPV'],sensitivityRows(selected.id)
      .map(row=>[row.label,n(row.demand),n(row.output),n(row.shortfall),row.bindingMachines.slice().sort().join(', ') || 'None on this basis',money(row.npvCents)])));
}


function drawPilot() {
  for (const button of document.querySelectorAll('[data-pilot-option]')) {
    const row = study.alternatives.find(item => item.id === button.dataset.pilotOption);
    button.setAttribute('aria-pressed', String(row.id === selected.id));
    put('pilot-'+row.id, decisions[row.decision]+' / '+money(row.finances.npvCents)+' NPV');
  }
  const delta = selected.capacity.totalOutput - study.baseline.totalOutput;
  const failed = selected.gates.filter(row => row.status === 'FAIL').length;
  const unresolved = selected.gates.filter(row => row.status === 'UNRESOLVED').length;
  const next = { INVESTIGATE:'Advance to evidence review, not approval.', BLOCKED:'Hold the proposal; resolve failed screening gates.',
    DEMAND_SHORT:'Revisit the capacity approach; demand remains unmet.', HOLD_FOR_EVIDENCE:'Hold until the required evidence is verified.',
    WEAK_CASE:'Revisit the investment economics.', BASELINE:'Use as the reference for incremental decisions.' }[selected.decision];
  html('pilot-verdict','<strong>'+esc(decisions[selected.decision]+' / '+selected.label)+'</strong><p>'+
    esc((delta >= 0 ? '+' : '')+n(delta)+' good units/week vs. reference · '+money(selected.finances.npvCents)+' modeled NPV · '+
      failed+' failed / '+unresolved+' unresolved checks')+'</p><p>'+esc(next)+'</p>');
}

function update(recompute = true) {
  if (recompute) study = evaluateStudy(settings());
  selected = study.alternatives.find(row=>row.id===get('scenario').value);
  get('decision-scenario').value = selected.id;
  drawCapacity();
  drawPilot();
  drawSpace();
  drawInvestments();
  html('source-note','<p>'+esc(source.id+' · '+source.effective+' · '+source.period+' · '+source.owner+'. '+source.quality+'.')+'</p><p>'+
    esc(selected.finances.basis.sales+' '+selected.finances.basis.timing+' at '+n(selected.finances.basis.discount*100)+'%. '+
    selected.finances.basis.costs+' '+selected.finances.basis.additionalBenefits)+'</p>');
  drawBrief();
}

for (const id of ['scenario','decision-scenario']) {
  for (const scenario of scenarios) get(id).add(new Option(scenario.id+' · '+scenario.label,scenario.id));
}
for (const item of sensitivities) get('sensitivity').add(new Option(item.label,item.id));
get('sensitivity').value = 'base';
for (const item of operations) get('operation').add(new Option(item.name,item.id));
get('operation').value = 'O3';
for (const row of [...geometry.zones,...geometry.envelopes,...geometry.components]) get('plan-focus').add(new Option(row.label,row.id));
get('plan-focus').add(new Option('Hypothetical M7 envelope','M7'));
for (const id of ['sensitivity','delay','setup','wip','warehouse','panel']) get(id).onchange = () => update();
get('scenario').onchange = () => update(false);
for (const button of document.querySelectorAll('[data-pilot-option]')) {
  button.addEventListener('click', () => { get('scenario').value = button.dataset.pilotOption; update(false); });
}
get('pilot-open-brief').addEventListener('click', () => {
  const brief = get('decision-brief');
  brief.open = true;
  drawBrief();
  brief.querySelector('summary').focus();
  brief.scrollIntoView({block:'start',behavior:'instant'});
});
get('decision-scenario').onchange = event => { get('scenario').value = event.target.value; update(false); };
get('operation').onchange = drawRoute;
get('plan-focus').onchange = drawing;
function drawBrief() {
  if (!study || !selected || !get('decision-brief').open) return;
  put('decision-brief-json',JSON.stringify(decisionBrief(study,selected.id),null,2)+'\n');
}
get('decision-brief').addEventListener('toggle',()=>{if(get('decision-brief').open)drawBrief();else put('decision-brief-json','');});
update();
get('study-app').hidden = false;
get('study-startup').hidden = true;
