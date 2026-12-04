/* UI reads the admitted scenario and saves one confirmed transaction at a time. */
(function () {
  'use strict';
  const S = window.AsterHallService;
  const get = id => document.getElementById(id);
  const put = (id, value) => { get(id).textContent = value; };
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const dialog = get('hall-preview');
  const actions = [...document.querySelectorAll('[data-action]')];
  let current, pending;

  function element(tag, value) {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  }

  function render() {
    const state = current.state;
    const purchase = state.purchasing;
    const moneyRows = S.report(state).costRows;
    const total = key => money.format(moneyRows.reduce((sum, row) => sum + row[key], 0) / 100);
    const disposition = state.review ? (state.review.decision === 'release' ? 'Service released' : 'Continue monitoring') : 'Awaiting review';
    get('hall-totals').replaceChildren(...[
      ['Condition disposition', disposition], ['Requisition', purchase.requests[0]?.id ?? 'None'],
      ['Purchase order', purchase.erp.lines[0]?.po ?? 'None'], ['Open commitment', total('openCommitment')],
      ['Posted', total('invoiced')], ['Paid', total('paid')],
    ].flatMap(([label, value]) => [element('dt', label), element('dd', value)]));
    get('hall-trail').replaceChildren(...state.commands.map(cmd =>
      element('li', cmd.id + ' · ' + cmd.action + ' · ' + cmd.actor)));
    const actor = get('hall-role').value;
    for (const button of actions) {
      const action = button.dataset.action;
      const ready = {
        monitor: !state.review, release: !state.review,
        stage: state.review?.decision === 'release' && !purchase.requests.length,
        approve: purchase.requests[0]?.status === 'Coded',
      };
      button.disabled = actor !== S.roles[action] || !ready[action];
    }
  }

  try {
    current = S.load(sessionStorage);
    render();
    put('hall-status', 'Service journal revision ' + current.state.revision + '.');
  } catch {
    put('hall-status', 'The saved service journal is unavailable. This workspace preserves the stored value.');
    return;
  }
  get('hall-role').addEventListener('change', render);
  for (const button of actions) button.addEventListener('click', () => {
    try {
      const action = button.dataset.action;
      pending = S.preview(current.state, action, get('hall-role').value);
      const mapping = pending.mapping.coding;
      put('hall-preview-context', pending.caseId + ' · ' + pending.snapshot + ' · expected journal revision ' + pending.command.expectedRevision);
      put('hall-preview-mapping', action === 'monitor' || action === 'release'
        ? (action === 'monitor' ? 'Record monitoring. Purchasing stays unopened.' : 'Release the reviewed work package. Purchasing requires separate confirmation.')
        : mapping.workOrder + ' · ' + mapping.quantity + ' ' + mapping.unit + ' · ' + mapping.supplier +
          ' · ' + mapping.account + ' · ' + mapping.allocations[0].costCenter + ' · ' + money.format(mapping.netCents / 100));
      put('hall-preview-status', '');
      dialog.showModal();
    } catch (err) { put('hall-status', err.message); }
  });
  get('hall-cancel').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { pending = undefined; });
  get('hall-confirm').addEventListener('click', () => {
    if (!dialog.open || !pending) return;
    try {
      current = S.commit(sessionStorage, current, pending.command);
      dialog.close();
      render();
      put('hall-status', 'Confirmed service journal revision ' + current.state.revision + '.');
    } catch (err) {
      put('hall-preview-status', 'Action held. The last confirmed state is retained. ' + err.message);
    }
  });
})();
