/* UI reads the admitted scenario and saves one confirmed transaction at a time. */
(function () {
  'use strict';
  const S = window.AsterHallService;
  const get = id => document.getElementById(id);
  const put = (id, value) => { get(id).textContent = value; };
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const dialog = get('hall-preview');
  const actions = [...document.querySelectorAll('[data-action]')];
  let current, pending, fileAttempt = 0;

  function element(tag, value) {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  }

  const currentRole = () => get('hall-role').querySelector('input:checked').value;
  function render() {
    const state = current.state;
    if (!state) return;
    const purchase = state.purchasing;
    const moneyRows = S.report(state).costRows;
    const total = key => money.format(moneyRows.reduce((sum, row) => sum + row[key], 0) / 100);
    const disposition = state.review ? (state.review.decision === 'release' ? 'Service released' : 'Continue monitoring') : 'Awaiting review';
    get('hall-totals').replaceChildren(...[
      ['Condition disposition', disposition], ['Requisition', purchase.requests[0]?.id ?? 'None'],
      ['Purchase order', purchase.erp.lines[0]?.po ?? 'None'], ['Accepted material', (purchase.erp.lines[0]?.received ?? 0) + ' EA'],
      ['Invoice status', purchase.documents[0]?.status ?? 'None'], ['Open commitment', total('openCommitment')],
      ['Received, not invoiced', total('receivedUninvoiced')], ['Posted', total('invoiced')], ['Unpaid', total('unpaid')],
      ['Paid', total('paid')], ['Latest work', state.work.at(-1)?.status ?? 'Not recorded'],
      ['Verified work items', Number(state.work.at(-1)?.status === 'verified')],
    ].flatMap(([label, value]) => [element('dt', label), element('dd', value)]));
    get('hall-trail').replaceChildren(...state.commands.map(cmd =>
      element('li', cmd.id + ' · ' + cmd.action + ' · ' + cmd.actor)));
    const invoice = purchase.documents[0], work = state.work.at(-1);
    put('hall-hold', invoice?.status === 'Held' ? invoice.evaluations.at(-1).reasons.join(' ') : '');
    put('hall-lineage', [S.caseId, state.review?.id, purchase.requests[0]?.id, purchase.erp.lines[0]?.id,
      ...purchase.receipts.map(row => row.id), invoice?.id, work?.id, work?.verification?.id].filter(Boolean).join(' → '));
    const observations = work ? S.workEvidence[work.version - 1].samples : [];
    put('hall-observations', observations.length ? observations.map(row =>
      row.id + ' · ' + row.at.slice(0, 16).replace('T', ' ') + ' UTC · ' + row.celsius + ' °C · ' + row.quality + ' · ' + row.operatingState
    ).join(' / ') : 'Post-work observations appear after the technician records a work version.');
    const actor = currentRole();
    put('hall-role-label', actor);
    for (const button of actions) {
      const action = button.dataset.action;
      button.disabled = actor !== S.roles[action] || !S.available(state, action);
    }
    const next = actions.filter(button => S.available(state, button.dataset.action));
    put('hall-next', next.length ? 'Available actions include ' + next.map(button =>
      button.textContent + ' (' + S.roles[button.dataset.action] + ')').join(', ') + '.' :
      'The case has no pending action at this revision.');
    get('hall-download').disabled = get('hall-report').disabled = false;
  }

  try {
    const raw = sessionStorage.getItem(S.storageKey);
    current = { raw, state: null };
    get('hall-file').disabled = get('hall-reset').disabled = false;
    current.state = raw === null ? S.create() : S.restore(raw);
    render();
    put('hall-status', 'Service journal revision ' + current.state.revision + '.');
  } catch {
    put('hall-status', 'The saved service journal is unavailable. This workspace preserves the stored value. Restore an exact checkpoint or reset this case if storage is available.');
  }
  get('hall-role').addEventListener('change', render);
  for (const button of actions) button.addEventListener('click', () => {
    fileAttempt++;
    try {
      const action = button.dataset.action;
      const work = current.state.work.at(-1);
      const observations = work && S.workEvidence[work.version - 1].samples.map(row => row.id);
      const preview = S.preview(current.state, action, currentRole(), observations);
      pending = { command: preview.command };
      const mapping = preview.mapping.coding;
      const facts = {
        monitor: 'Record monitoring. Purchasing stays unopened.',
        release: 'Release the reviewed work package. Purchasing requires separate confirmation.',
        'receive-first': 'Accept one whole unit against the approved purchase order.',
        invoice: 'Capture the fictional USD invoice for two units. The engine checks price, supplier and accepted quantity.',
        'receive-second': 'Accept the remaining unit. The engine rechecks the held invoice.',
        post: 'Post net invoice value against the accepted materials and approved allocation.',
        authorize: 'Authorize the posted invoice for separate simulated settlement.',
        pay: 'Record the simulated settlement against the authorized invoice.',
        perform: 'Record a work version against the reviewed scope and both accepted receipts.',
        verify: 'Accept the latest work version using ' + (observations?.join(' and ') || 'its qualified evidence') + '.',
        return: 'Return the latest work version and retain its review evidence.',
      };
      const purchase = current.state.purchasing;
      const target = action.startsWith('receive') ? purchase.erp.lines[0]?.id :
        ['invoice','post','authorize','pay'].includes(action) ? purchase.documents[0]?.id ?? purchase.erp.lines[0]?.id :
          ['perform','verify','return'].includes(action) ? (action === 'perform' ? mapping.workOrder : work?.id) : null;
      put('hall-preview-context', button.textContent + ' · ' + preview.command.actor + ' · ' + preview.caseId +
        ' · ' + preview.snapshot + ' · expected journal revision ' + preview.command.expectedRevision);
      put('hall-preview-mapping', facts[action] ? facts[action] + (target ? ' Reference: ' + target + '.' : '') :
        mapping.workOrder + ' · ' + mapping.quantity + ' ' + mapping.unit + ' · ' + mapping.supplier + ' · ' +
        mapping.account + ' · ' + mapping.allocations[0].costCenter + ' · ' + money.format(mapping.netCents / 100));
      put('hall-preview-status', '');
      dialog.showModal();
    } catch (err) { put('hall-status', err.message); }
  });
  get('hall-cancel').addEventListener('click', () => dialog.close());
  get('hall-confirm').addEventListener('click', () => {
    if (!dialog.open || !pending) return;
    try {
      current = pending.command ? S.commit(sessionStorage, current, pending.command) :
        S.recover(sessionStorage, pending.expected, pending.raw);
      pending = undefined;
      dialog.close();
      render();
      put('hall-status', 'Confirmed service journal revision ' + current.state.revision + '.');
    } catch (err) {
      put('hall-preview-status', 'Action held. The last confirmed state is retained. ' + err.message);
    }
  });
  function download(name, content) {
    const link = document.createElement('a');
    const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  get('hall-download').onclick = () => download('aster-ca01-checkpoint.json', S.serialize(current.state));
  get('hall-report').onclick = () => download('aster-ca01-evidence.json', JSON.stringify(S.evidenceReport(current.state), null, 2));
  function previewRecovery(raw, detail, expected = current.raw) {
    pending = { raw, expected };
    put('hall-preview-context', 'CA-01 service journal only');
    put('hall-preview-mapping', detail);
    put('hall-preview-status', '');
    dialog.showModal();
  }
  get('hall-reset').onclick = () => {
    fileAttempt++;
    previewRecovery(null, 'Reset the saved CA-01 case in this tab.');
  };
  get('hall-file').onchange = async event => {
    const attempt = ++fileAttempt, file = event.target.files[0], expected = current.raw;
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 32768) throw Error('Checkpoint exceeds 32 KiB.');
      const raw = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      if (attempt !== fileAttempt || dialog.open) return;
      const recovered = S.restore(raw);
      previewRecovery(raw, 'Replace the saved CA-01 case with validated checkpoint revision ' + recovered.revision + '.', expected);
    } catch (err) {
      if (attempt === fileAttempt) put('hall-status', 'Checkpoint held. ' + err.message);
    }
  };
})();
