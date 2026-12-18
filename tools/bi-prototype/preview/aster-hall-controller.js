/* A state-derived visitor guide over the unchanged CA-01 service engine. */
export function mountHall(root, { service: S, storage, resetCase } = {}) {
  if (!root || !S || !storage || typeof storage.getItem !== 'function') throw Error('Hall root, native service and journal access required.');
  const doc = root.ownerDocument, win = doc.defaultView;
  const events = new AbortController();
  let active = true, frame = null;
  const get = id => { const item = doc.getElementById(id); return item && root.contains(item) ? item : null; };
  const on = (element, type, handler) => element.addEventListener(type, event => {
    if (active) handler(event);
  }, { signal: events.signal });
  const put = (id, value) => { const item = get(id); if (item) { item.textContent = value; if (id === 'hall-status') item.classList.toggle('visually-hidden', value.startsWith('Journal revision ')); } };
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const dialog = get('hall-preview');
  const actions = [
    ['monitor', 'Continue monitoring'], ['release', 'Release service scope'],
    ['stage', 'Stage the service request'], ['approve', 'Approve the purchase order'],
    ['receive-first', 'Accept the first unit'], ['invoice', 'Capture the two-unit invoice'],
    ['receive-second', 'Accept the second unit'], ['post', 'Post the invoice'],
    ['authorize', 'Authorize payment'], ['pay', 'Record settlement'],
    ['perform', 'Record performed work'], ['verify', 'Accept verification'],
    ['return', 'Return for rework'],
  ];
  const explanations = {
    monitor: 'Record the reviewer’s monitoring decision. This creates no request, purchase order, spend, or work record.',
    release: 'Release only the reviewed fictional CA-01 scope. This does not stage a request or create a purchase commitment.',
    stage: 'Stage two fictional service kits. Staging creates a requisition, not a purchase order or commitment.',
    approve: 'A separate purchasing approver creates the purchase order and its open commitment.',
    'receive-first': 'Accept one unit against the approved purchase order. Receipt quantities remain separate from invoice posting.',
    invoice: 'Capture the fictional two-unit, $480 invoice. The native matching rules determine whether it can be posted.',
    'receive-second': 'Accept the remaining unit. The native engine rechecks any held invoice against both accepted units.',
    post: 'Post the invoice through the native matching and allocation rules. No hand-calculated amount is written to the journal.',
    authorize: 'A separate payment approver authorizes the posted invoice for settlement.',
    pay: 'Treasury records the simulated settlement. Payment does not complete or verify service work.',
    perform: 'Record the next bounded work version against the reviewed scope and accepted material receipts.',
    verify: 'A separate verifier reviews the two qualified, later observations against this work version.',
    return: 'A separate verifier returns this work version. Returning a first version permits one bounded second work version. Returning the second work version leaves work unresolved; no third work version is available.',
  };
  const stageForAction = {
    monitor: 'condition', release: 'condition', stage: 'purchase', approve: 'purchase',
    'receive-first': 'receipt', invoice: 'receipt', 'receive-second': 'receipt', post: 'receipt',
    authorize: 'settlement', pay: 'settlement', perform: 'work', verify: 'work', return: 'work',
  };
  const stageLabels = [
    ['condition', 'Review condition'], ['purchase', 'Govern request'], ['receipt', 'Receive and match'],
    ['settlement', 'Post and settle'], ['work', 'Execute and verify'], ['outcome', 'Review outcome'],
  ];
  const stageNumber = Object.fromEntries(stageLabels.map(([id], index) => [id, index + 1]));
  let current, pending, unavailable = false, confirming = false, recoveryExpected;

  function node(tag, text) {
    const item = doc.createElement(tag);
    if (text !== undefined) item.textContent = text;
    return item;
  }
  function terminalOutcome(state) {
    const invoice = state.purchasing.documents[0];
    const work = state.work.at(-1);
    if (state.review?.decision === 'monitor') return {
      terminal: true, kind: 'monitor', label: 'Monitoring selected',
      summary: 'No service request, purchase order, spend, or work record was created. The watch observation remains a condition to monitor, not a diagnosis.',
    };
    if (invoice?.status !== 'Paid') return null;
    if (work?.status === 'verified') return {
      terminal: true, kind: 'verified', label: 'Service review complete',
      summary: 'The $480 invoice is settled and the latest work version has separate independent verification. The readings document this scenario; they do not establish causation or a reliability outcome.',
    };
    if (state.work.length === 2 && work?.status === 'returned') return {
      terminal: true, kind: 'unresolved', label: 'Work remains unresolved',
      summary: 'The second work version was returned. The $480 invoice is settled, but no work version is verified and the bounded case permits no third version.',
    };
    return null;
  }
  function nextActions(state) {
    if (terminalOutcome(state)?.terminal) return [];
    const priority = ['monitor', 'release', 'stage', 'approve', 'receive-first', 'invoice', 'receive-second',
      'post', 'authorize', 'pay', 'perform', 'verify', 'return'];
    return priority.filter(action => S.available(state, action));
  }
  function financial(state) {
    const rows = S.report(state).costRows;
    const sum = key => rows.reduce((total, row) => total + row[key], 0);
    return { ordered: sum('ordered'), open: sum('openCommitment'), received: sum('receivedUninvoiced'), posted: sum('invoiced'), unpaid: sum('unpaid'), paid: sum('paid') };
  }
  function dollars(cents) { return money.format(cents / 100); }
  function samplesFor(work) { return work ? S.workEvidence[work.version - 1]?.samples || [] : []; }
  function evidenceRows(state, action, terminal) {
    const p = state.purchasing, line = p.erp.lines[0], invoice = p.documents[0], work = state.work.at(-1);
    const totals = financial(state), rows = [];
    const add = (label, value) => rows.push([label, String(value)]);
    if (terminal?.kind === 'monitor' || action === 'monitor' || action === 'release') {
      add('Watch · CA01-WATCH-01 · 14 Oct 2026', `${S.samples[0].celsius} °C`);
      add('Follow-up · CA01-WATCH-02 · 16 Nov 2026', `${S.samples[1].celsius} °C · reference duty`);
      add('Threshold', '90 °C · watch cue only');
      if (terminal?.kind === 'monitor') add('Disposition', 'No purchasing or work activity');
      return rows;
    }
    if (terminal?.kind === 'verified' || terminal?.kind === 'unresolved') {
      add('Invoice status', invoice?.status || 'Not settled');
      add('Scoped amount paid', dollars(totals.paid));
      add('Work disposition', work?.status === 'verified' ? 'Independently verified' : 'Unresolved · not verified');
      add('Work versions', state.work.length);
      if (work?.status === 'verified') for (const sample of samplesFor(work)) {
        add(sample.id, `${sample.celsius} °C · ${sample.quality} · ${sample.operatingState} · ${sample.at.slice(0, 16).replace('T', ' ')} UTC`);
      }
      return rows;
    }
    const stage = stageForAction[action];
    if (stage === 'purchase') {
      add('Request status', p.requests[0]?.status || 'Not staged');
      add('Purchase order', line?.po || 'Not approved');
      add('Approved scope', `${line?.quantity ?? 2} kits · ${dollars(line?.priceCents ?? 24000)} each`);
      add('Open commitment', dollars(totals.open));
      return rows;
    }
    if (stage === 'receipt') {
      add('Accepted material', `${line?.received ?? 0} of ${line?.quantity ?? 2} EA`);
      add('Invoice status', invoice?.status || 'Not captured');
      add('Invoice amount', invoice ? dollars(invoice.header.netCents) : dollars((line?.quantity ?? 2) * (line?.priceCents ?? 24000)));
      add('Received, not invoiced', dollars(totals.received));
      if (work?.status === 'verified') add('Work context', 'Independently verified · financial posting remains pending');
      const reason = invoice?.status === 'Held' ? invoice.evaluations.at(-1)?.reasons[0] : '';
      if (reason) add('Native hold reason', reason);
      return rows;
    }
    if (stage === 'settlement') {
      add('Posted', dollars(totals.posted));
      add('Unpaid', dollars(totals.unpaid));
      add('Paid', dollars(totals.paid));
      add('Work status', work?.status === 'verified' ? 'Verified separately' : work?.status || 'Not recorded');
      return rows;
    }
    add('Material and invoice', `${line?.received ?? 0} of ${line?.quantity ?? 2} EA · ${invoice?.status === 'Paid' ? dollars(totals.paid) + ' paid' : invoice?.status || 'not settled'}`);
    add('Work performed', work ? `${work.version} · ${work.performedAt.slice(0, 16).replace('T', ' ')} UTC` : 'Not recorded');
    if (work && ['verify', 'return'].includes(action)) {
      for (const sample of samplesFor(work)) add(sample.id,
        `${sample.celsius} °C · ${sample.quality} · ${sample.operatingState} · ${sample.at.slice(0, 16).replace('T', ' ')} UTC`);
    }
    return rows;
  }
  function significanceFor(state, action, terminal) {
    if (terminal?.kind === 'monitor') return terminal.summary;
    if (terminal?.kind === 'verified') return terminal.summary;
    if (terminal?.kind === 'unresolved') return terminal.summary;
    if (['monitor', 'release'].includes(action)) return 'Above the 90 °C watch threshold. Review cue only; not a diagnosis.';
    if (['stage', 'approve'].includes(action)) return action === 'stage'
      ? 'Staging creates a request only. Commitment remains $0 until a separate approver creates the purchase order.'
      : 'Approval creates the $480 open commitment. Receiving, invoice posting, payment and work verification remain separate controls.';
    if (['receive-first', 'invoice', 'receive-second', 'post'].includes(action)) {
      const invoice = state.purchasing.documents[0];
      return invoice?.status === 'Held'
        ? 'Posting remains held until accepted receipts cover the two invoiced units.'
        : invoice?.status === 'Ready' ? 'Both units are accepted; the native three-way match has marked the invoice ready to post.'
          : 'The native receipt and invoice match determines whether this transaction can advance.';
    }
    if (['authorize', 'pay'].includes(action)) return 'Posting, payment authorization and settlement are distinct. Paid amount does not mark service work complete.';
    if (action === 'perform') return 'A work record is not verification. The next review uses a separate simulated owner and qualified later observations.';
    if (action === 'verify') return 'Two later, good quality readings at reference duty inform this review; they do not prove cause or compliance.';
    if (action === 'return') return state.work.length === 2
      ? 'This is the second bounded work version. A return leaves the case unresolved; no third work version is available.'
      : 'A return retains this work version and permits one bounded rework version for independent review.';
    return 'No further native action is currently eligible. The case is not represented as complete.';
  }
  function renderEvidence(host, rows) {
    host.replaceChildren(...rows.flatMap(([label, value]) => {
      const wrapper = node('div'); if (/reason|OBS-|disposition/i.test(label)) wrapper.className = 'hall-evidence-wide'; const observation = /OBS-(\d+)$/.exec(label);
      const displayLabel = observation ? 'Observation ' + observation[1] : label;
      const term = node('dt', displayLabel); if (observation) term.title = label;
      wrapper.append(term, node('dd', value)); return [wrapper];
    }));
  }
  function renderProgress(state, stage, terminal) {
    const line = state.purchasing.erp.lines[0], invoice = state.purchasing.documents[0], work = state.work.at(-1);
    const monitoring = state.review?.decision === 'monitor';
    const done = {
      condition: !!state.review, purchase: !!line?.po,
      receipt: !!invoice && line?.received === 2 && invoice.status !== 'Held',
      settlement: invoice?.status === 'Paid',
      work: work?.status === 'verified' || state.work.length === 2 && work?.status === 'returned',
      outcome: !!terminal,
    };
    const list = get('hall-progress'); list.hidden = false;
    list.replaceChildren(...stageLabels.map(([id, label]) => {
      const item = node('li', label);
      if (monitoring && !['condition', 'outcome'].includes(id)) item.dataset.state = 'not-applicable';
      else item.dataset.state = id === stage ? 'current' : done[id] ? 'complete' : 'upcoming';
      item.append(node('span', ' · ' + (id === 'work' && terminalOutcome(state)?.kind === 'unresolved' ? 'Unresolved' : ({current:'Current',complete:'Complete',upcoming:'Upcoming','not-applicable':'Not applicable'})[item.dataset.state])));
      if (id === stage) item.setAttribute('aria-current', 'step');
      return item;
    }));
  }
  function renderHistory(state) {
    const grouped = [
      ['condition-heading', 'Condition decision', ['monitor', 'release']],
      ['purchase-heading', 'Request and approval', ['stage', 'approve']],
      ['receipt-heading', 'Receipt and invoice', ['receive-first', 'invoice', 'receive-second', 'post', 'authorize', 'pay']],
      ['work-heading', 'Work and verification', ['perform', 'verify', 'return']],
    ];
    const history = get('hall-history');
    history.replaceChildren(...grouped.filter(([, , names]) => state.commands.some(command => names.includes(command.action))).map(([id, title, names]) => {
      const details = node('details'); details.dataset.sourceSection = id;
      const summary = node('summary', title + ' · ' + state.commands.filter(command => names.includes(command.action)).length + ' decision(s)');
      const list = node('ol');
      for (const command of state.commands.filter(item => names.includes(item.action))) {
        const label = actions.find(([name]) => name === command.action)?.[1] || command.action;
        list.append(node('li', `${label} · ${command.actor} · ${command.id}`));
      }
      details.append(summary, list); return details;
    }));
  }
  function decisionTitle(action, terminal) {
    if (terminal?.kind === 'monitor') return 'Monitoring selected';
    if (terminal?.kind === 'verified') return 'Service review complete';
    if (terminal?.kind === 'unresolved') return 'Work remains unresolved';
    return {
      monitor: 'Monitor or release the reviewed scope', release: 'Monitor or release the reviewed scope',
      stage: 'Stage the reviewed service request', approve: 'Approve the purchase order',
      'receive-first': 'Accept the first unit', invoice: 'Capture the supplier invoice',
      'receive-second': 'Resolve the invoice hold with the second receipt', post: 'Post the matched invoice',
      authorize: 'Authorize settlement', pay: 'Record payment', perform: 'Record the bounded service work',
      verify: 'Independently verify the work', return: 'Review or return the work version',
    }[action] || 'Further action unavailable';
  }
  function decisionCopy(action, terminal) {
    if (terminal) return 'This case has reached its native terminal disposition. Inspect the outcome and continue to another portfolio view or restart this scoped example.';
    return {
      monitor: 'Review the two readings before choosing a response.',
      release: 'Review the two readings before choosing a response.',
      stage: 'Create the fictional request for two kits. No purchase order exists until a separate approver confirms it.',
      approve: 'Review the two-kit request and its mapped cost before creating the purchase order.',
      'receive-first': 'Record one unit against the approved order. Receipt is separate from invoice acceptance and payment.',
      invoice: 'Capture a two-unit invoice against one accepted unit. The native match will decide whether it is held.',
      'receive-second': 'Receive the remaining unit; the native match then rechecks the invoice.',
      post: 'Both units are accepted and the invoice is ready. Posting records a payable; it does not authorize payment.',
      authorize: 'Review the posted payable and authorize it separately for Treasury settlement.',
      pay: 'The posted amount remains unpaid until Treasury records settlement. Work is tracked separately.',
      perform: 'The work record follows the approved scope and accepted material. It remains unverified until a separate review.',
      verify: 'Accept or return this work.',
      return: 'Review the work version against its evidence. A first return permits one second version; returning that second version ends the bounded case unresolved.',
    }[action] || 'The saved native case has no currently eligible command.';
  }
  function renderDecisionCoach(stage, action, terminal, owner) {
    const panel = get("hall-decision-coach");
    if (!panel) return;
    panel.hidden = false;
    const hints = {
      condition: 'As the maintenance reviewer, choose whether to keep monitoring or release the reviewed work. Both temperature readings are above the watch level. We do not know how hard the equipment was working during the first reading. The second was taken under the standard operating conditions for this case. The readings do not tell us what caused the high temperature.',
      purchase: 'Check the purchase request number and how many kits it lists. The request does not place an order. The purchasing approver must approve the request to create the supplier purchase order.',
      receipt: 'Compare how many kits Receiving accepted with how many the supplier billed for. In the case record, check why the invoice is on hold or ready to post.',
      settlement: 'Check how much was recorded as owed, how much is still unpaid, and how much was paid. A payment approver must approve payment before Treasury records it. Paying the invoice does not prove the work was verified.',
      work: 'Check which version of the work was recorded and compare the later temperature readings taken under the same operating conditions. A separate maintenance reviewer accepts the work or sends it back. The evidence stays in the case record if the work is sent back.',
      outcome: 'Open the case record for the optional challenge debrief. Use the confirmed records to explain what happened.',
    };
    const objectives = {"condition":"Decide whether to continue monitoring or initiate the reviewed service scope; neither diagnoses the cause.","purchase":"Keep the request and purchasing approval separate.","receipt":"Reconcile received quantities with the invoice before posting.","settlement":"Separate payment authorization from recording settlement.","work":"Keep performed work distinct from independent verification.","outcome":"Explain what the recorded disposition establishes and what remains open."};
    const conditionChoices = "Monitor records your decision without starting a purchase or repair. Release records your maintenance decision and lets you request the parts needed for the job. Purchasing approves that request separately. The maintenance team records the work, and a separate reviewer checks it.";
    const mode = "C";
    let copy;
    if (mode === "A") copy = stage === "condition" ? conditionChoices : hints[stage];
    if (mode === "B") copy = owner + " — " + objectives[stage];
    if (mode === "C") copy = hints[stage] + (stage === "condition" ? " " + conditionChoices : "");
    get("hall-decision-coach-copy").textContent = copy || "";
  }
  function renderChallengeDebrief(terminal, report, invoice, totals) {
    const host = get('hall-challenge-debrief');
    if (!host) return;
    const evidence = get('hall-debrief-evidence');
    const summary = get('hall-case-record')?.querySelector(':scope > summary');
    const label = terminal ? 'Challenge debrief, case sources and reconciliation' : 'Case sources, completed decisions and full reconciliation';
    if (summary && summary.textContent !== label) summary.textContent = label;
    host.hidden = !terminal;
    if (!terminal) {
      evidence.replaceChildren();
      return;
    }
    const work = report.work.at(-1), review = report.disposition;
    const readings = report.condition.filter(sample => review.evidence.includes(sample.id));
    const selection = terminal.kind === 'monitor'
      ? 'You chose to monitor. No request, purchase order, payment, or work was recorded.'
      : terminal.kind === 'verified'
        ? 'You released the reviewed scope. The latest work version was independently verified.'
        : 'You released the reviewed scope, but both work versions were returned. No work version was verified.';
    const settlement = `Invoice ${invoice?.id} was paid (${dollars(totals.paid)}). Payment is not service verification.`;
    const sources = terminal.kind === 'monitor'
      ? `Review ${review.id} records monitoring and cites ${readings.map(sample => `${sample.id} (${sample.celsius} °C, ${sample.operatingState?.toLowerCase() || 'duty not declared'})`).join(' and ')}.`
      : terminal.kind === 'verified'
        ? `${settlement} Separately, ${work.verification.actor} accepted work version ${work.version} using ${report.verificationSources.filter(sample => work.verification.evidence.includes(sample.id)).map(sample => `${sample.id} (${sample.celsius} °C)`).join(' and ')}.`
        : `${settlement} The case record retains both returns: ${report.work.map(row => row.verification.id).join(' and ')}.`;
    const open = terminal.kind === 'monitor'
      ? 'The watch condition still needs monitoring. The readings do not diagnose the cause.'
      : terminal.kind === 'verified'
        ? 'The observations support this work version only. They do not establish root cause or long-term reliability.'
        : 'The service remains unresolved. This case allows no third work version; settlement does not close the work.';
    evidence.replaceChildren(...[
      ['What changed', selection], ['What proves it', sources], ['What remains open', open],
    ].flatMap(([term, value]) => [node('dt', term), node('dd', value)]));
  }
  function render() {
    const state = current?.state;
    if (!state) return;
    get('hall-case-record').hidden = false;
    const terminal = terminalOutcome(state), available = nextActions(state);
    const choices = terminal ? [] : available[0] === 'monitor' ? available.slice(0, 2) : available[0] === 'verify' ? available.slice(0, 2) : available.slice(0, 1);
    const action = choices[0], stage = terminal ? 'outcome' : stageForAction[action] || 'outcome';
    const work = state.work.at(-1), invoice = state.purchasing.documents[0], totals = financial(state);
    renderProgress(state, stage, terminal?.terminal);
    renderHistory(state);
    const heading = get('hall-step-heading'); heading.textContent = decisionTitle(action, terminal);
    const stepCopy = get('hall-step-copy'); stepCopy.hidden = Boolean(terminal); stepCopy.textContent = decisionCopy(action, terminal);
    const owner = action ? S.roles[action] : state.commands.at(-1)?.actor || 'Case outcome';
    get('hall-step-context').textContent = `${terminal ? 'Outcome' : `Stage ${stageNumber[stage]} of 6`} · Simulated owner: ${owner}`;
    const stepEvidence = get('hall-step-evidence'); stepEvidence.dataset.stage = stage;
    renderEvidence(stepEvidence, evidenceRows(state, action, terminal));
    renderDecisionCoach(stage, action, terminal, owner);
    const significance = get('hall-step-significance'); significance.hidden = Boolean(terminal); significance.textContent = significanceFor(state, action, terminal);
    const actionHost = get('hall-step-actions'); actionHost.replaceChildren();
    actionHost.classList.toggle('hall-actions-choice', choices.length > 1);
    for (const name of choices) {
      const button = node('button', actions.find(([id]) => id === name)[1]);
      button.type = 'button'; button.dataset.action = name;
      on(button, 'click', () => begin(name, button)); actionHost.append(button);
    }
    const outcome = get('hall-outcome'); outcome.hidden = !terminal; outcome.textContent = terminal?.summary || '';
    get('hall-next-links').hidden = !terminal;
    const guideSession = get('hall-session-actions'), recordSession = get('hall-session-controls');
    guideSession.replaceChildren(); recordSession.replaceChildren(); recordSession.hidden = true;
    if (terminal || unavailable) {
      const restart = node('button', unavailable ? 'Reset this CA-01 journal' : 'Restart this CA-01 case');
      restart.type = 'button'; restart.id = 'hall-reset'; on(restart, 'click', beginRestart);
      guideSession.append(restart);
    } else if (state.revision > 0) {
      const restart = node('button', 'Restart this CA-01 case');
      restart.type = 'button'; restart.id = 'hall-reset'; on(restart, 'click', beginRestart);
      recordSession.hidden = false; recordSession.append(restart);
    }
    put('hall-status', `Journal revision ${state.revision}. ${terminal ? terminal.label + '.' : 'Next action: ' + decisionTitle(action, null) + '.'}`);

    const p = state.purchasing, line = p.erp.lines[0];
    const report = S.evidenceReport(state);
    renderChallengeDebrief(terminal, report, invoice, totals);
    renderEvidence(get('hall-outcome-report'), [
      ['Condition disposition', state.review?.decision === 'monitor' ? 'Monitoring selected' : state.review?.decision === 'release' ? 'Service released' : 'Awaiting review'],
      ['Request', p.requests[0]?.id || 'None'], ['Purchase order', line?.po || 'None'],
      ['Accepted material', `${line?.received ?? 0} of ${line?.quantity ?? 2} EA`], ['Invoice status', invoice?.status || 'None'],
      ['Open commitment', dollars(totals.open)], ['Received, not invoiced', dollars(totals.received)],
      ['Posted', dollars(totals.posted)], ['Unpaid', dollars(totals.unpaid)], ['Paid', dollars(totals.paid)],
      ['Work versions', report.work.length], ['Latest verified', report.latestVerified ? 'Yes' : 'No'],
      ['Disposition', terminal?.label || (state.review?.decision === 'release' ? 'Service remains in progress' : 'Awaiting disposition')],
    ]);
    renderEvidence(get('hall-totals'), [
      ['Ordered', dollars(totals.ordered)], ['Open commitment', dollars(totals.open)],
      ['Received, not invoiced', dollars(totals.received)], ['Posted', dollars(totals.posted)],
      ['Unpaid', dollars(totals.unpaid)], ['Paid', dollars(totals.paid)],
      ['Posting reconciliation', `${dollars(totals.posted)} = ${dollars(totals.paid)} paid + ${dollars(totals.unpaid)} unpaid`],
    ]);
    const reasons = invoice?.status === 'Held' ? invoice.evaluations.at(-1)?.reasons.join(' ') : '';
    get('hall-hold').textContent = invoice?.status === 'Held' ? `Invoice status: Held. Native match reason: ${reasons}` : invoice?.status === 'Ready' ? 'Invoice status: Ready after both units were accepted under the native three-way match.' : invoice ? `Invoice status: ${invoice.status}.` : 'No invoice has been captured.';
    get('hall-lineage').textContent = [S.caseId, state.review?.id, p.requests[0]?.id, line?.id,
      ...p.receipts.map(row => row.id), invoice?.id, ...state.work.flatMap(item => [item.id, item.verification?.id])].filter(Boolean).join(' → ') || 'No transaction lineage is recorded yet.';
    get('hall-observations').textContent = work ? samplesFor(work).map(row =>
      `${row.id} · ${row.celsius} °C · ${row.quality} quality · ${row.operatingState} · ${row.at.slice(0, 16).replace('T', ' ')} UTC`).join(' / ')
      : 'Qualified post-work observations are available for inspection after a work version is recorded.';
    get('hall-command-count').textContent = `${state.commands.length} confirmed decisions in this CA-01 journal.`;
  }
  function projectedRows(state, next, action) {
    const rows = [], add = (label, value) => rows.push([label, String(value)]);
    const totals = financial(next), invoice = next.purchasing.documents[0], line = next.purchasing.erp.lines[0], work = next.work.at(-1);
    if (action === 'invoice') {
      add('Native invoice status', invoice?.status || 'Not captured');
      if (invoice) add('Invoice amount', dollars(invoice.header.netCents));
      if (invoice?.status === 'Held') add('Native hold reason', invoice.evaluations.at(-1)?.reasons.join(' '));
    } else if (action === 'receive-second') {
      const before = state.purchasing.erp.lines[0];
      add('Accepted material', `${before?.received ?? 0} of ${before?.quantity ?? 2} EA → ${line?.received ?? 0} of ${line?.quantity ?? 2} EA`);
      add('Invoice match result', `${state.purchasing.documents[0]?.status || 'None'} → ${invoice?.status || 'None'}`);
      if (invoice?.status === 'Ready') add('Posting gate', 'Ready · payment and work remain separate decisions');
    } else if (action === 'approve') {
      add('Purchase order', line?.po || 'Not created'); add('Open commitment', dollars(totals.open));
    } else if (action === 'stage') {
      add('Request state', next.purchasing.requests[0]?.status || 'Not staged'); add('Open commitment', dollars(totals.open));
      add('Purchase order', line?.po || 'Not created by staging');
    } else if (action === 'post') {
      add('Posted', dollars(totals.posted)); add('Unpaid', dollars(totals.unpaid)); add('Paid', dollars(totals.paid));
    } else if (action === 'authorize') {
      add('Payment status', invoice?.status || 'Not authorized'); add('Paid', dollars(totals.paid)); add('Unpaid', dollars(totals.unpaid));
    } else if (action === 'pay') {
      add('Posted', dollars(totals.posted)); add('Paid after settlement', dollars(totals.paid)); add('Work status', work?.status || 'Not recorded');
    } else if (action === 'perform') {
      add('Next work version', work ? `${work.version} · ${work.status}` : 'Not recorded'); add('Independent verification', 'Still required');
      add('Invoice payment', invoice?.status === 'Paid' ? dollars(totals.paid) + ' paid' : invoice?.status || 'Not settled');
    } else if (action === 'verify') {
      add('Work result', work?.status || 'Not recorded'); add('Verified work items', next.work.filter(item => item.status === 'verified').length);
      add('Financial status', invoice?.status || 'None');
      for (const sample of samplesFor(work)) add(sample.id, `${sample.celsius} °C · ${sample.quality} · ${sample.operatingState} · ${sample.at.slice(0, 16).replace('T', ' ')} UTC`);
    } else if (action === 'return') {
      add('Work result', work?.status || 'Not recorded'); add('Work versions', next.work.length);
      add('Next permitted version', next.work.length === 1 ? 'One bounded rework version' : 'None · unresolved terminal case');
    } else if (action === 'receive-first') {
      add('Accepted material', `${line?.received ?? 0} of ${line?.quantity ?? 2} EA`); add('Received, not invoiced', dollars(totals.received));
    } else if (action === 'monitor') {
      add('Disposition', 'No request, purchase order, spend, or work');
    } else if (action === 'release') {
      add('Reviewed scope', next.review?.workOrder || 'Not released'); add('Purchase order', 'None');
    }
    return rows;
  }
  function begin(action, trigger) {
    try {
      const work = current.state.work.at(-1);
      const observations = action === 'verify' && work ? samplesFor(work).map(row => row.id) : [];
      const preview = S.preview(current.state, action, S.roles[action], observations);
      const projected = S.dispatch(current.state, preview.command);
      pending = { kind: 'command', command: preview.command, expected: current.raw, trigger };
      const mapping = preview.mapping.coding;
      const reference = action.startsWith('receive') ? current.state.purchasing.erp.lines[0]?.id :
        ['invoice', 'post', 'authorize', 'pay'].includes(action) ? current.state.purchasing.documents[0]?.id || current.state.purchasing.erp.lines[0]?.id :
          action === 'perform' ? mapping.workOrder : ['verify', 'return'].includes(action) ? work?.id : null;
      get('hall-preview-heading').textContent = 'Confirm this action?';
      get('hall-preview-context').textContent = `${actions.find(([name]) => name === action)[1]} · simulated owner ${preview.command.actor} · ${preview.caseId} · expected journal revision ${preview.command.expectedRevision}`;
      get('hall-preview-mapping').textContent = explanations[action] + (reference ? ` Reference: ${reference}.` : action === 'stage' ? ` Mapping: ${mapping.quantity} ${mapping.unit} · ${mapping.supplier} · ${mapping.account} · ${mapping.allocations[0].costCenter} · ${money.format(mapping.netCents / 100)}.` : '');
      get('hall-preview-significance').textContent = significanceFor(projected, action, terminalOutcome(projected));
      renderEvidence(get('hall-preview-evidence'), projectedRows(current.state, projected, action));
      get('hall-preview-status').textContent = '';
      get('hall-confirm').textContent = 'Confirm decision'; get('hall-confirm').disabled = false;
      dialog.showModal();
    } catch (error) { put('hall-status', 'Decision held. ' + error.message); }
  }
  function revalidateChangedRecovery(raw) {
    try {
      current = { raw, state: raw === null ? S.create() : S.restore(raw) };
      unavailable = false; recoveryExpected = undefined; render();
      put('hall-status', 'The saved CA-01 value changed. Its latest version was reloaded and validated; nothing was changed.');
    } catch (error) {
      recoveryExpected = raw;
      put('hall-status', 'The saved CA-01 value changed and remains invalid. Nothing was cleared. Review the scoped reset again to act on this exact current value.');
    }
  }
  function beginRestart(event) {
    try {
      const expected = storage.getItem(S.storageKey);
      if (unavailable && expected !== recoveryExpected) { revalidateChangedRecovery(expected); return; }
      if (unavailable && recoveryExpected === undefined) throw Error('This browser has not allowed the CA-01 journal to be read. No data was changed. Reload after storage access is restored.');
      const restored = unavailable ? { revision: 'unreadable' } : expected === null ? S.create() : S.restore(expected);
      pending = { kind: 'restart', expected, raw: null, trigger: event.currentTarget };
      get('hall-preview-heading').textContent = unavailable ? 'Confirm scoped recovery' : 'Confirm case restart';
      get('hall-preview-context').textContent = 'This affects only the dedicated CA-01 service journal in this tab.';
      get('hall-preview-mapping').textContent = unavailable
        ? 'Remove only the exact invalid CA-01 value that was read when recovery was offered. If it has changed, the newest value will be revalidated first. Other stored journals remain untouched.'
        : `Replace revision ${restored.revision} with a fresh in-memory CA-01 case. Other tab data and portfolio journals remain unchanged.`;
      get('hall-preview-significance').textContent = unavailable ? 'No other storage key is read or modified by this recovery.' : 'Restart clears only this scenario after your confirmation.';
      renderEvidence(get('hall-preview-evidence'), [['Scoped storage key', S.storageKey], ['Current revision', unavailable ? 'Unreadable · scoped reset only' : restored.revision], ['Other journals', 'Preserved']]);
      get('hall-preview-status').textContent = '';
      get('hall-confirm').textContent = unavailable ? 'Reset this journal' : 'Restart CA-01'; get('hall-confirm').disabled = false;
      dialog.showModal();
    } catch (error) { put('hall-status', 'Restart is held. ' + error.message); }
  }
  function cancelPending() {
    const trigger = pending?.trigger;
    pending = undefined; confirming = false;
    if (trigger?.isConnected) trigger.focus();
  }
  function revealFragment() {
    if (!win.location.hash) return;
    let id;
    try { id = decodeURIComponent(win.location.hash.slice(1)); } catch { return; }
    const target = get(id);
    if (!target) return;
    for (let parent = target.parentElement; parent && parent !== root; parent = parent.parentElement) {
      if (parent instanceof win.HTMLDetailsElement) parent.open = true;
    }
    if (typeof target.focus === 'function') target.focus({ preventScroll: true });
    if (frame !== null) win.cancelAnimationFrame(frame);
    frame = win.requestAnimationFrame(() => { frame = null; if (active && root.contains(target)) target.scrollIntoView({ block: 'start' }); });
  }
  let raw;
  try {
    raw = storage.getItem(S.storageKey);
    current = { raw, state: raw === null ? S.create() : S.restore(raw) };
    render();
  } catch (error) {
    unavailable = true; current = null;
    recoveryExpected = typeof raw === 'string' ? raw : undefined;
    put('hall-status', 'The saved CA-01 journal cannot be read or validated. No stored value was changed. If tab storage is readable, use the scoped reset after confirmation.');
    get('hall-step-heading').textContent = 'Journal recovery required';
    get('hall-step-copy').textContent = 'The guided decisions are paused because this tab cannot validate its dedicated CA-01 journal.';
    renderEvidence(get('hall-step-evidence'), []);
    get('hall-step-significance').textContent = 'Other portfolio journals are kept separate. A scoped reset is available only when the exact current value can be read and compared.';
    get('hall-progress').hidden = true;
    get('hall-case-record').hidden = true;
    get('hall-step-actions').replaceChildren();
    get('hall-session-actions').replaceChildren();
    const reset = node('button', 'Reset this CA-01 journal'); reset.type = 'button'; reset.id = 'hall-reset'; on(reset, 'click', beginRestart);
    get('hall-session-actions').append(reset);
    put('hall-preview-status', error.message);
  }
  on(get('hall-cancel'), 'click', () => { dialog.close(); cancelPending(); });
  on(dialog, 'cancel', () => { cancelPending(); });
  on(dialog, 'close', () => { if (!dialog.open && pending && !confirming) cancelPending(); });
  on(get('hall-confirm'), 'click', () => {
    if (!dialog.open || !pending || confirming) return;
    confirming = true; get('hall-confirm').disabled = true;
    try {
      if (pending.kind === 'restart') {
        if (resetCase) {
          resetCase(pending.expected);
          return; // Host remounted; never access replacement view through this controller.
        }
        current = S.recover(storage, pending.expected, null);
        unavailable = false; recoveryExpected = undefined;
      } else {
        if (storage.getItem(S.storageKey) !== pending.expected) throw Error('The saved service journal changed. Reload before confirming.');
        current = S.commit(storage, current, pending.command);
      }
      pending = undefined; confirming = false; dialog.close(); render();
      get('hall-step-heading').scrollIntoView({ block: 'nearest' }); get('hall-step-heading').focus({ preventScroll: true });
    } catch (error) {
      confirming = false; get('hall-confirm').disabled = false;
      put('hall-preview-status', 'Decision held. The last confirmed state is retained. ' + error.message);
    }
  });
  on(get('hall-progress'), 'click', event => {
    const item = event.target.closest('li[aria-current="step"]');
    if (item) get('hall-step-heading').focus();
  });
  on(win, 'hashchange', revealFragment);
  on(win, 'popstate', revealFragment);
  if (win.location.hash) frame = win.requestAnimationFrame(() => { frame = null; if (active) revealFragment(); });
  return Object.freeze({ dispose() {
    if (!active) return;
    active = false; pending = undefined; confirming = false; events.abort();
    if (frame !== null) win.cancelAnimationFrame(frame);
    if (dialog.open) dialog.close();
  } });
}
