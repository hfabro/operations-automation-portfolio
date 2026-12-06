/* A state-derived visitor guide over the unchanged CA-01 service engine. */
(function () {
  'use strict';
  const S = window.AsterHallService;
  const get = id => document.getElementById(id);
  const put = (id, value) => { const node = get(id); if (node) node.textContent = value; };
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const dialog = get('hall-preview');
  const actions = [
    ['monitor', 'Continue monitoring'], ['release', 'Release reviewed service scope'],
    ['stage', 'Stage the service request'], ['approve', 'Approve the purchase order'],
    ['receive-first', 'Accept the first unit'], ['invoice', 'Capture the two-unit invoice'],
    ['receive-second', 'Accept the second unit'], ['post', 'Post the invoice'],
    ['authorize', 'Authorize payment'], ['pay', 'Record settlement'],
    ['perform', 'Record performed work'], ['verify', 'Accept independent verification'],
    ['return', 'Return work for rework'],
  ];
  const explanations = {
    monitor: 'Record the reviewer’s monitoring decision. This creates no request, purchase order, spend, or work record.',
    release: 'Release only the reviewed fictional CA-01 service scope. This does not stage a request or create a purchase commitment.',
    stage: 'Stage two fictional service kits at $240 each. Staging creates a requisition, not a purchase order.',
    approve: 'A separate purchasing approver creates a $480 net purchase commitment.',
    'receive-first': 'Accept one unit against the approved purchase order. The invoice remains held until the other unit is received.',
    invoice: 'Capture the fictional two-unit, $480 invoice. The native matching engine should hold it because only one unit is accepted.',
    'receive-second': 'Accept the remaining unit. The engine rechecks the held invoice against both accepted units.',
    post: 'Post the invoice through the native matching and allocation rules. No hand-calculated amount is written to the journal.',
    authorize: 'A separate payment approver authorizes the posted invoice for settlement.',
    pay: 'Treasury records the simulated settlement. Payment does not complete or verify service work.',
    perform: 'Record the next bounded work version against the reviewed scope and accepted material receipts.',
    verify: 'A separate verifier accepts the latest work version after reviewing two qualified post-work observations.',
    return: 'A separate verifier returns this work version. Its history stays visible and a bounded rework version remains available.',
  };
  let current, pending, unavailable = false, confirming = false;

  function node(tag, text) {
    const item = document.createElement(tag);
    if (text !== undefined) item.textContent = text;
    return item;
  }
  function completed(state) {
    const p = state.purchasing, line = p.erp.lines[0], invoice = p.documents[0], work = state.work.at(-1);
    if (state.review?.decision === 'monitor') return { terminal: true, label: 'Monitoring selected', summary: 'No request, purchase order, spend, or work was created.' };
    if (!state.review) return null;
    const posted = invoice?.status === 'Posted' || invoice?.status === 'Authorized' || invoice?.status === 'Paid';
    const paid = invoice?.status === 'Paid';
    const unresolved = state.work.length === 2 && work?.status === 'returned';
    if (paid && (work?.status === 'verified' || unresolved)) return { terminal: true,
      label: unresolved ? 'Work remains unresolved' : 'Service review complete',
      summary: unresolved ? 'The second work version was returned. No further version is permitted, and the case is not verified.' : 'The invoice is settled and the latest work version has separate verification.' };
    if (posted && work?.status === 'verified') return { terminal: false, label: 'Work verified · settlement outstanding', summary: 'The separate financial path remains open.' };
    if (line?.received === 2 && work?.status === 'verified') return { terminal: false, label: 'Work verified · financial path outstanding', summary: 'Accepted work does not imply invoice posting or payment.' };
    return null;
  }
  function nextActions(state) {
    const done = completed(state);
    if (done?.terminal) return [];
    const priority = ['monitor', 'release', 'stage', 'approve', 'receive-first', 'invoice', 'receive-second',
      'post', 'authorize', 'pay', 'perform', 'verify', 'return'];
    return priority.filter(action => S.available(state, action));
  }
  function currentStage(choices) {
    const action = choices[0];
    if (['monitor','release'].includes(action)) return 'condition';
    if (['stage','approve'].includes(action)) return 'purchase';
    if (['receive-first','invoice','receive-second','post'].includes(action)) return 'receipt';
    if (['authorize','pay'].includes(action)) return 'settlement';
    if (['perform','verify','return'].includes(action)) return 'work';
    return 'outcome';
  }
  function renderProgress(state, stage, terminal) {
    const labels = [['condition','Review condition'], ['purchase','Govern the request'], ['receipt','Receive and match'],
      ['settlement','Post and settle'], ['work','Execute and verify'], ['outcome','Review evidence']];
    const line = state.purchasing.erp.lines[0], invoice = state.purchasing.documents[0], work = state.work.at(-1);
    const done = {
      condition: !!state.review,
      purchase: !!line?.po,
      receipt: !!invoice && line?.received === 2 && invoice.status !== 'Held',
      settlement: invoice?.status === 'Paid',
      work: work?.status === 'verified' || state.work.length === 2 && work?.status === 'returned',
      outcome: !!terminal,
    };
    const list = get('hall-progress');
    list.replaceChildren(...labels.map(([id, label]) => {
      const li = node('li', label);
      li.dataset.state = id === stage ? 'current' : done[id] ? 'complete' : 'upcoming';
      if (id === stage) li.setAttribute('aria-current', 'step');
      return li;
    }));
  }
  function renderHistory(state) {
    const sections = [
      ['condition-heading','Condition decision', ['monitor','release']], ['purchase-heading','Request and approval', ['stage','approve']],
      ['receipt-heading','Receipt and invoice', ['receive-first','invoice','receive-second','post','authorize','pay']],
      ['work-heading','Work and verification', ['perform','verify','return']],
    ];
    const history = get('hall-history');
    history.replaceChildren(...sections.filter(([, , names]) => state.commands.some(cmd => names.includes(cmd.action))).map(([id, title, names]) => {
      const details = node('details');
      const summary = node('summary', title + ' · review completed decisions');
      const list = node('ol');
      for (const cmd of state.commands.filter(item => names.includes(item.action))) {
        const label = actions.find(([name]) => name === cmd.action)?.[1] || cmd.action;
        list.append(node('li', `${label} · ${cmd.actor} · ${cmd.id}`));
      }
      details.append(summary, list);
      details.dataset.sourceSection = id;
      return details;
    }));
  }
  function render() {
    const state = current?.state;
    if (!state) return;
    get('hall-outcome-report').closest('.hall-panel').hidden = false;
    const p = state.purchasing, invoice = p.documents[0], line = p.erp.lines[0], work = state.work.at(-1);
    const rows = S.report(state).costRows;
    const amount = key => money.format(rows.reduce((sum, row) => sum + row[key], 0) / 100);
    const decision = state.review?.decision;
    const terminal = completed(state);
    const available = nextActions(state);
    const stage = terminal ? 'outcome' : currentStage(available);
    const choices = available[0] === 'monitor' ? available.slice(0, 2) : available[0] === 'verify' ? available.slice(0, 2) : available.slice(0, 1);
    renderProgress(state, stage, !!terminal?.terminal);
    renderHistory(state);
    const title = terminal ? terminal.label : ({condition:'Choose a disposition',purchase:'Govern the service request',receipt:'Receive and match the invoice',settlement:'Post and settle the invoice',work:'Execute and independently review work',outcome:'Review the scoped evidence'})[stage];
    const copy = terminal ? terminal.summary : ({condition:'A fictional 94 °C observation exceeds the 90 °C watch threshold. A comparable 93 °C follow-up is recorded. Choose monitoring or release a scoped service package.',purchase:'Each decision has a separate simulated owner. Request staging creates no PO. The approver creates the $480 commitment.',receipt:'One accepted unit is not enough to post the two-unit invoice. The held invoice is rechecked after the second receipt.',settlement:'Posting, payment authorization, and settlement are separate confirmed commands. The $480 remains net fictional USD.',work:'The technician records a bounded version. A separate verifier accepts qualified observations or returns the version for rework.',outcome:'Review the native engine’s current report, lineage, and unresolved decisions.'})[stage];
    get('hall-step-heading').textContent = title;
    get('hall-step-copy').textContent = copy;
    get('hall-step-context').textContent = `CA-01 · journal revision ${state.revision}`;
    const actionHost = get('hall-step-actions');
    actionHost.replaceChildren();
    for (const action of choices) {
      const button = node('button', actions.find(([name]) => name === action)[1]);
      button.type = 'button'; button.dataset.action = action;
      button.addEventListener('click', () => begin(action, button));
      actionHost.append(button);
    }
    const outcome = get('hall-outcome');
    outcome.hidden = !terminal;
    if (terminal) outcome.textContent = terminal.summary;
    const disposition = decision === 'release' ? 'Service released' : decision === 'monitor' ? 'Continue monitoring' : 'Awaiting review';
    const values = [
      ['Condition disposition', disposition], ['Requisition', p.requests[0]?.id ?? 'None'], ['Purchase order', line?.po ?? 'None'],
      ['Accepted material', (line?.received ?? 0) + ' EA'], ['Invoice status', invoice?.status ?? 'None'],
      ['Open commitment', amount('openCommitment')], ['Received, not invoiced', amount('receivedUninvoiced')],
      ['Posted', amount('invoiced')], ['Unpaid', amount('unpaid')], ['Paid', amount('paid')],
      ['Latest work', work?.status ?? 'Not recorded'], ['Verified work items', state.work.filter(item => item.status === 'verified').length],
    ];
    get('hall-totals').replaceChildren(...values.flatMap(([label, value]) => [node('dt', label), node('dd', value)]));
    get('hall-hold').textContent = invoice?.status === 'Held' ? 'Invoice hold: ' + invoice.evaluations.at(-1).reasons.join(' ') : invoice?.status === 'Ready' ? 'The held invoice is now ready under the native three-way match.' : invoice ? `Invoice status: ${invoice.status}.` : '';
    get('hall-lineage').textContent = [S.caseId, state.review?.id, p.requests[0]?.id, line?.id,
      ...p.receipts.map(row => row.id), invoice?.id, ...state.work.flatMap(item => [item.id, item.verification?.id])].filter(Boolean).join(' → ') || 'No transaction lineage is recorded yet.';
    const samples = work ? S.workEvidence[work.version - 1].samples : [];
    get('hall-observations').textContent = samples.length ? samples.map(row => `${row.id} · ${row.at.slice(0,16).replace('T',' ')} UTC · ${row.celsius} °C · ${row.quality} · ${row.operatingState}`).join(' / ') : 'Qualified post-work observations appear after work is recorded.';
    get('hall-command-count').textContent = `${state.commands.length} confirmed decisions in this CA-01 journal.`;
    const report = S.evidenceReport(state);
    get('hall-outcome-report').replaceChildren(...[
      ['Paid amount', money.format(report.finances.costRows.reduce((sum,row)=>sum+row.paid,0)/100)],
      ['Open commitment', amount('openCommitment')], ['Invoice posted', amount('invoiced')],
      ['Work versions', String(report.work.length)], ['Latest verified', report.latestVerified ? 'Yes' : 'No'],
      ['Disposition', terminal?.label || (decision === 'release' ? 'Service remains in progress' : 'Awaiting disposition')],
    ].flatMap(([label,value])=>[node('dt',label),node('dd',value)]));
    put('hall-status', `Journal revision ${state.revision}. ${terminal ? terminal.label + '.' : 'Next decision: ' + title + '.'}`);
    get('hall-session-actions').replaceChildren();
    if (state.revision > 0 || unavailable) {
      const restart = node('button', unavailable ? 'Reset this CA-01 journal' : 'Restart this CA-01 case');
      restart.type = 'button'; restart.id = 'hall-reset'; restart.addEventListener('click', beginRestart);
      get('hall-session-actions').append(restart);
    }
  }
  function begin(action, trigger) {
    try {
      const work = current.state.work.at(-1);
      const observations = action === 'verify' && work ? S.workEvidence[work.version - 1].samples.map(row => row.id) : [];
      const preview = S.preview(current.state, action, S.roles[action], observations);
      pending = { kind: 'command', command: preview.command, expected: current.raw, trigger };
      const mapping = preview.mapping.coding;
      const reference = action.startsWith('receive') ? current.state.purchasing.erp.lines[0]?.id :
        ['invoice','post','authorize','pay'].includes(action) ? current.state.purchasing.documents[0]?.id || current.state.purchasing.erp.lines[0]?.id :
          action === 'perform' ? mapping.workOrder : ['verify','return'].includes(action) ? work?.id : null;
      get('hall-preview-heading').textContent = 'Review this decision';
      get('hall-preview-context').textContent = `${actions.find(([name])=>name===action)[1]} · ${preview.command.actor} · ${preview.caseId} · ${preview.snapshot} · expected journal revision ${preview.command.expectedRevision}`;
      get('hall-preview-mapping').textContent = explanations[action] + (reference ? ` Reference: ${reference}.` : action === 'stage' ? ` Mapping: ${mapping.quantity} ${mapping.unit} · ${mapping.supplier} · ${mapping.account} · ${mapping.allocations[0].costCenter} · ${money.format(mapping.netCents / 100)}.` : '');
      get('hall-preview-status').textContent = '';
      get('hall-confirm').textContent = 'Confirm decision';
      get('hall-confirm').disabled = false;
      dialog.showModal();
    } catch (error) { put('hall-status', 'Decision held. ' + error.message); }
  }
  function beginRestart(event) {
    try {
      const expected = sessionStorage.getItem(S.storageKey);
      const restored = unavailable || expected === null ? S.create() : S.restore(expected);
      pending = { kind: 'restart', expected, raw: null, trigger: event.currentTarget };
      get('hall-preview-heading').textContent = unavailable ? 'Confirm scoped recovery' : 'Confirm case restart';
      get('hall-preview-context').textContent = 'This affects only the dedicated CA-01 service journal in this tab.';
      get('hall-preview-mapping').textContent = unavailable ? 'Remove the unreadable CA-01 value only after confirming it has not changed. Other stored journals remain untouched.' : `Replace revision ${restored.revision} with a fresh in-memory CA-01 case. Other tab data and portfolio journals remain unchanged.`;
      get('hall-preview-status').textContent = '';
      get('hall-confirm').textContent = unavailable ? 'Reset this journal' : 'Restart CA-01';
      get('hall-confirm').disabled = false;
      dialog.showModal();
    } catch (error) { put('hall-status','Restart is held. Reload this case before trying again. ' + error.message); }
  }
  function cancelPending() {
    const trigger = pending?.trigger;
    pending = undefined; confirming = false;
    if (trigger?.isConnected) trigger.focus();
    else if (get('hall-step-actions').querySelector('button')) get('hall-step-actions').querySelector('button').focus();
  }
  try {
    current = S.load(sessionStorage);
    render();
  } catch (error) {
    unavailable = true;
    current = null;
    put('hall-status', 'The saved CA-01 journal cannot be read or validated. No stored value was changed. If tab storage is readable, use the scoped reset control to remove only this case after confirmation.');
    get('hall-step-heading').textContent = 'Journal recovery required';
    get('hall-step-copy').textContent = 'This browser could not open the CA-01 journal. Other portfolio data remains untouched.';
    get('hall-progress').hidden = true;
    get('hall-outcome-report').closest('.hall-panel').hidden = true;
    get('hall-step-actions').replaceChildren();
    get('hall-session-actions').replaceChildren();
    const reset = node('button','Reset this CA-01 journal'); reset.type='button'; reset.id='hall-reset'; reset.addEventListener('click',beginRestart); get('hall-session-actions').append(reset);
    put('hall-preview-status', error.message);
  }
  get('hall-cancel').addEventListener('click', () => { dialog.close(); cancelPending(); });
  dialog.addEventListener('cancel', () => { cancelPending(); });
  dialog.addEventListener('close', () => { if (pending && !confirming) cancelPending(); });
  get('hall-confirm').addEventListener('click', () => {
    if (!dialog.open || !pending || confirming) return;
    confirming = true; get('hall-confirm').disabled = true;
    try {
      if (pending.kind === 'restart') current = S.recover(sessionStorage, pending.expected, null);
      else {
        if (sessionStorage.getItem(S.storageKey) !== pending.expected) throw Error('The saved service journal changed. Reload before confirming.');
        current = S.commit(sessionStorage, current, pending.command);
      }
      pending = undefined; unavailable = false; confirming = false; dialog.close(); render();
      get('hall-status').focus?.();
    } catch (error) {
      confirming = false; get('hall-confirm').disabled = false;
      put('hall-preview-status', 'Decision held. The last confirmed state is retained. ' + error.message);
    }
  });
  get('hall-progress').addEventListener('click', event => { const item = event.target.closest('li[aria-current="step"]'); if (item) get('hall-step-heading').focus(); });
})();
