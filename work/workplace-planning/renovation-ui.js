const get = id => document.getElementById(id);
const set = (id, text) => { get(id).textContent = text; };
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 });
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 2 });
const cash = cents => currency.format(cents / 100);
const day = value => 'D' + value;
const days = (from, until) => until === null ? 'From ' + day(from) : from === until ? day(from) : day(from) + '–' + day(until);
const amount = value => value === null ? 'Unknown' : String(value);
const capacityLabel = { MODELED_PASS: 'Meets modeled demand', FAIL: 'Capacity shortfall', UNKNOWN: 'Evidence incomplete' };
const controls = ['renovation-delay', 'renovation-swing', 'renovation-access'];

export function connectRenovation({ snapshot, openLayout, table, escape }) {
  const button = get('renovation-review');
  const result = get('renovation-results');
  const options = get('renovation-controls');
  let generation = 0, boundScenario, sealed, report, module;
  let selectedTask = 'partition';

  const status = text => set('renovation-status', text);
  const scenarioKey = scenario => JSON.stringify(scenario);
  const getInput = () => ({
    delay: Number(get('renovation-delay').value),
    swingDesks: get('renovation-swing').value === '' ? null : Number(get('renovation-swing').value),
    access: get('renovation-access').value || null
  });

  function cards(rows) {
    return rows.map(([label, value]) => '<div><span>' + escape(label) + '</span><strong>' + escape(value) + '</strong></div>').join('');
  }

  function phaseContent(phase) {
    const shared = phase.sharedGap === null ? 'Shared shortfall unknown' : phase.sharedGap === 0 ? 'No shared shortfall' :
      phase.sharedGap === 1 ? '1 shared desk short' : phase.sharedGap + ' shared desks short';
    const pools = phase.id === 'during' ? '<span class="renovation-basis">' + escape(phase.pools.map(pool =>
      pool.label + ' (' + amount(pool.capacity) + ')').join(' · ')) + '</span>' : '';
    return '<p>' + escape(amount(phase.dedicated) + ' dedicated · ' + amount(phase.shared) + ' shared · ' + shared) + pools + '</p>' +
      '<p>' + escape(phase.meetings.rooms + ' meeting rooms · ' + phase.meetings.seats + ' seats') +
      '<span class="renovation-basis">' + escape(phase.meetings.basis) + '</span></p>';
  }

  function drawSelectedTask() {
    const { tasks } = report.schedule;
    const task = tasks.find(item => item.id === selectedTask);
    const phase = module.phaseAt(report, task.start);
    for (const button of get('renovation-timeline').querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.task === task.id));
    }
    const dependencies = task.after.map(id => tasks.find(item => item.id === id).label).join(' · ') || 'Project start';
    get('renovation-task').innerHTML = '<p><strong>' + escape(task.label) + '</strong> · ' + escape(days(task.start, task.finish)) + '</p>' +
      '<dl class="renovation-task-evidence"><div><dt>Owner</dt><dd>' + escape(task.owner) + '</dd></div>' +
      '<div><dt>Prerequisites</dt><dd>' + escape(dependencies) + '</dd></div><div><dt>Evidence required</dt><dd>' +
      escape(task.evidence) + '</dd></div></dl>';
    const sourcePools = phase.pools.map(pool => [pool.label, pool.source, amount(pool.capacity),
      pool.access === null ? 'Unknown' : pool.access.map(id => report.demand.departments.find(item => item.id === id).label).join(', ')]);
    const evidence = phase.pressure
      ? table('Shared demand by eligible group', ['Department group', 'Required', 'Available', 'Short'], phase.pressure.rows.map(row =>
        [row.departments.join(' + '), row.required, row.available, row.deficit]))
      : '<p>Shared continuity is unresolved until temporary desk availability and eligibility are confirmed.</p>';
    get('renovation-selected-phase').innerHTML = '<p><strong>' + escape(phase.label + ' · ' + capacityLabel[phase.status]) + '</strong></p>';
    get('renovation-pressure').innerHTML = table('Shared desk availability at ' + day(task.start),
      ['Pool', 'Scope', 'Desks', 'Eligible users'], sourcePools) + evidence +
      table('Dedicated seat assignments', ['Department', 'Required', 'Available'],
        phase.allocations.map(row => [row.label, row.required, row.supply]));
  }

  function draw() {
    const { geometry, schedule, phases, budget, handback, source, demand } = report;
    get('renovation-summary').innerHTML = cards([
      ['Permanent workstations', geometry.workstations],
      ['Physical meeting chairs', geometry.physicalChairs],
      ['Planned handback', day(handback.plannedDay) + ' · Conditional'],
      ['Project budget exposure', cash(budget.totalCents)]
    ]);
    const during = phases.find(phase => phase.id === 'during');
    const worst = during.pressure?.worst;
    const continuity = during.status === 'FAIL'
      ? (worst?.deficit ? worst.departments.join(' and ') + ' face a modeled shortfall during closure. ' : 'The closure plan falls short. ') +
        'Review swing capacity or eligibility before proceeding.' :
      during.status === 'UNKNOWN' ? 'Confirm temporary desk availability and eligibility before relying on closure capacity.' :
        'The proposed swing pool meets modeled desk demand during closure.';
    set('renovation-handoff', continuity + ' Keep swing accommodation until a separate handback decision is accepted.');
    get('renovation-phases').innerHTML = phases.map(phase => '<article class="renovation-phase">' +
      '<h4>' + escape(phase.label) + '</h4><span class="renovation-period">' + escape(days(phase.start, phase.finish)) + '</span>' +
      '<p><strong>' + escape(capacityLabel[phase.status]) + '</strong></p>' + phaseContent(phase) + '</article>').join('');
    get('renovation-timeline').innerHTML = schedule.tasks.map(task => '<li>' +
      '<button type="button" class="plan-secondary" data-task="' + escape(task.id) + '" aria-pressed="false" aria-controls="renovation-task">' +
      '<span>' + escape(days(task.start, task.finish)) + '</span>' + escape(task.label) + '</button></li>').join('');
    drawSelectedTask();
    get('renovation-budget').innerHTML = '<p>' + escape(budget.basis) + '</p>' +
      table('Fictional incremental budget', ['Cost line', 'Quantity', 'Unit allowance', 'Amount'], budget.rows.map(row =>
        [row.name, row.quantity + ' ' + row.unit, cash(row.unitCents), cash(row.amountCents)])) +
      '<p>On schedule ' + cash(report.budgetSensitivity.onTimeCents) + ' · One-day delay ' + cash(report.budgetSensitivity.delayedCents) +
      '. The contingency is a reserve.</p><p>Excluded scope includes ' + escape(budget.exclusions) + '</p>';
    get('renovation-readiness').innerHTML = '<p>Handback is conditional. Planned task dates confer no actual completion or approval.</p>' +
      table('Open readiness checks', ['Review', 'Evidence'], report.readiness.map(row =>
        [row.label, row.evidence ?? 'Review required before handback']));
    get('renovation-source').innerHTML = '<dl class="renovation-task-evidence"><div><dt>Source</dt><dd>' +
      escape(source.layoutRevision + ' · ' + source.snapshot + ' · ' + report.project.revision) +
      '</dd></div><div><dt>Sealed layout</dt><dd><code>' + escape(source.proposalFingerprint) +
      '</code></dd></div><div><dt>Plan revision</dt><dd><code>' + escape(report.revision) + '</code></dd></div>' +
      '<div><dt>Active demand</dt><dd>' + escape(demand.total + ' desks · ' + demand.dedicated + ' dedicated · ' +
        demand.shared + ' shared at ' + demand.loading + '% loading') + '</dd></div>' +
      '<div><dt>Modeled geometry</dt><dd>' + escape(number.format(geometry.partitionAdjustedBandMm2 / 1e6) +
        ' m² after the editable partition · ' + geometry.grossAreaM2 + ' m² gross floor') + '</dd></div>' +
      '<div><dt>Historical context</dt><dd>' + escape(report.observation.sampledDeskHours + '/' +
        report.observation.availableDeskHours + ' desk-hours · Existing layout observation') + '</dd></div></dl>';
    result.hidden = false;
  }

  async function review(reseal) {
    const scenario = snapshot().scenario;
    const key = scenarioKey(scenario);
    const attempt = ++generation;
    boundScenario = key;
    report = undefined;
    result.hidden = true;
    status('Reviewing plan evidence.');
    const values = getInput();
    try {
      module ??= await import('./renovation.js');
      const proposal = reseal || !sealed ? await module.createGuidedProposal(scenario) : sealed;
      const next = await module.evaluateRenovation(proposal, scenario, values);
      if (attempt !== generation || key !== scenarioKey(snapshot().scenario)) return;
      sealed = proposal;
      report = next;
      options.hidden = false;
      button.textContent = 'Review with current demand';
      draw();
      status('Plan evidence updated. Handback remains conditional.');
    } catch (error) {
      if (attempt === generation) status(error.message);
    }
  }

  button.onclick = () => review(true);
  for (const id of controls) get(id).onchange = () => review(false);
  get('renovation-timeline').onclick = event => {
    const choice = event.target.closest('[data-task]')?.dataset.task;
    if (choice && report) {
      selectedTask = choice;
      drawSelectedTask();
    }
  };
  get('renovation-open-layout').onclick = () => {
    if (!report || boundScenario !== scenarioKey(snapshot().scenario)) return;
    try {
      openLayout(sealed);
      status('Opened the sealed proposal as a layout draft. Subsequent editor changes are separate from this guided plan.');
    } catch (error) {
      status(error.message);
    }
  };
  get('renovation-download').onclick = () => {
    if (!report || boundScenario !== scenarioKey(snapshot().scenario)) return;
    const blob = new Blob([JSON.stringify(report, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'larkspur-renovation-' + report.revision.slice(0, 12) + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status('Renovation evidence downloaded for the reviewed scope.');
  };

  return {
    demandChanged() {
      if (!boundScenario || boundScenario === scenarioKey(snapshot().scenario)) return;
      generation++;
      sealed = report = boundScenario = undefined;
      options.hidden = result.hidden = true;
      status('Demand changed. Review the guided renovation again to seal a current planning scenario.');
    },
    reset() {
      generation++;
      sealed = report = boundScenario = undefined;
      selectedTask = 'partition';
      ['0', '48', 'admin-engineering'].forEach((value, index) => { get(controls[index]).value = value; });
      button.textContent = 'Review guided renovation';
      options.hidden = result.hidden = true;
      status('');
    }
  };
}
