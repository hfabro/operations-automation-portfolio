import { createStockCase, fixture as F, key, roles } from './stock-case.js';

const policy = globalThis.AsterStockPolicy;
const { journal, available, report } = createStockCase(policy, globalThis.Journey, globalThis.BusinessReport);
const get = id => document.getElementById(id);
const put = (id, text) => { get(id).textContent = text; };
const esc = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const stats = rows => rows.map(([label, value]) => '<div><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>').join('');
const labels = { request: 'Record the stock request', stage: 'Stage coded purchase', approve: 'Approve purchase order',
  invoice: 'Stage supplier invoice', receive: 'Accept 2 bundles', post: 'Post invoice', authorize: 'Authorize payment',
  pay: 'Record simulated payment', transfer: 'Confirm stock transfer', discrepancy: 'Record count discrepancy' };
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const money = cents => currency.format(cents / 100);
const bundles = amount => amount + (amount === 1 ? ' bundle' : ' bundles');
const dialog = get('stock-dialog');
const identity = { request: F.request, stockPoint: F.stockPoint, item: F.item };
let current = { raw: null, ...journal.empty() }, invalid = false, pending;
try {
  current.raw = sessionStorage.getItem(key);
  if (current.raw !== null) current = { raw: current.raw, ...journal.restore(current.raw) };
} catch (error) {
  invalid = true;
  put('stock-recovery-status', 'The journal is unreadable. Reload a readable source or explicitly reset only this case. ' + error.message);
}

const actionButton = action => '<div class="stock-command"><button type="button" class="button button-secondary" aria-describedby="stock-owner-' +
  action + '" data-stock-command="' + action + '">' + esc(labels[action]) + '</button><small id="stock-owner-' +
  action + '">' + esc(roles[action]) + '</small></div>';
const history = (rows, render) => rows.length ? rows.map(render).join('') : '<li>None recorded.</li>';
const line = (name, info) => '<li><strong>' + esc(name) + '</strong><small>' + esc(info) + '</small></li>';

function evidence(view) {
  const i = view.inventory;
  return [['Central stock', i.central], ['Point of use', i.point], ['Total bundles', i.total],
    ['Accepted supplier bundles', i.received], ['Request', view.requestStatus], ['Outstanding bundles', i.outstanding]];
}
function draw() {
  if(invalid){
    get('stock-metrics').innerHTML=stats([['Stock measures','Unavailable · saved source preserved']]);
    get('stock-finance').innerHTML=stats([['Financial measures','Unavailable']]);
    put('stock-invoice-reason','Invoice evidence unavailable.');put('stock-count-note','Count evidence unavailable.');
    for(const id of ['stock-orders','stock-operations','stock-count-action'])get(id).replaceChildren();
    for(const id of ['transfer-field','count-fields','stock-role-box'])get(id).hidden=true;
    for(const id of ['stock-receipts','stock-transfers','stock-journal'])get(id).innerHTML='<li>Saved stock evidence unavailable.</li>';
    put('stock-report-evidence','Confirmed stock report unavailable. Saved source preserved.');
    put('stock-status','Reload a readable source or explicitly reset only this case.');return;
  }
  const view = report(current);
  const state = current.state;
  const f = view.finances;
  get('stock-metrics').innerHTML = stats(evidence(view));
  get('stock-finance').innerHTML = stats([['Approved PO', money(f.ordered)], ['Invoice', view.invoice?.status ?? 'Expected'],
    ['Posted', money(f.invoiced)], ['Unpaid', money(f.unpaid)], ['Simulated paid', money(f.paid)]]);
  put('stock-invoice-reason', view.invoice?.reasons.join(' ') || 'Receipts, posting, authorization and payment are separate actions.');
  put('stock-count-note', view.discrepancy ? 'Unresolved count difference. Book ' + view.discrepancy.book + ' and observed ' +
    view.discrepancy.count + ' at ' + view.discrepancy.location + '. Transfers are held.' :
    'A point-of-use request fills only after the full stock transfer.');
  get('stock-orders').innerHTML = invalid ? '' : ['stage', 'approve', 'invoice', 'receive', 'post', 'authorize', 'pay']
    .filter(action => available(state, action)).map(actionButton).join('');
  get('stock-operations').innerHTML = invalid ? '' : ['request', 'transfer']
    .filter(action => available(state, action)).map(actionButton).join('');
  get('transfer-field').hidden = invalid || !available(state, 'transfer');
  get('count-fields').hidden = invalid || !available(state, 'discrepancy');
  get('stock-count-action').innerHTML = get('count-fields').hidden ? '' : actionButton('discrepancy');
  get('stock-role-box').hidden = invalid;
  get('stock-receipts').innerHTML = history(view.receipts, receipt =>
    line(receipt.id, receipt.poLineId + ' · ' + bundles(receipt.quantity) + ' · ' + receipt.reference));
  get('stock-transfers').innerHTML = history(view.transfers, (transfer, index) =>
    line('Transfer ' + (index + 1), transfer.from + ' → ' + transfer.to + ' · ' + bundles(transfer.quantity) + ' · ' + transfer.id));
  get('stock-journal').innerHTML = history(current.commands, item => line(labels[item.action], item.actor + ' · ' + item.id));
  put('stock-report-evidence',JSON.stringify(view,null,2));
}

function review(title, message, rows, nextRaw, kind, focus) {
  pending = { expected: current.raw, nextRaw, kind, focus };
  put('stock-review-title', title);
  put('stock-review-message', message);
  get('stock-preview').innerHTML = stats(rows);
  put('stock-review-error', '');
  dialog.showModal();
}
function handleAction(action, button) {
  const role = get('stock-role').value;
  if (role !== roles[action]) throw Error('Choose the ' + roles[action] + ' role for this action.');
  const input = { ...identity };
  if (action === 'transfer') Object.assign(input, { quantity: get('transfer-count').valueAsNumber, unit: F.unit });
  if (action === 'discrepancy') Object.assign(input, { location: get('count-location').value, count: get('observed-count').valueAsNumber, unit: F.unit });
  const next = journal.preview(current.raw, journal.command(current.commands.length, action, role, input));
  const preview = report(next);
  const fields = [
    ['Acting role', role], ['Expected revision', current.commands.length], ['Request / destination', F.request + ' / ' + F.stockPoint],
    ['Item', F.item], ['Source authority', ['request', 'transfer', 'discrepancy'].includes(action) ? F.source : policy.id],
    ['Central / point-of-use bundles', preview.inventory.central + ' / ' + preview.inventory.point],
    ['Invoice', preview.invoice?.status ?? 'Expected'], ['Simulated paid', money(preview.finances.paid)]];
  if (action === 'transfer') fields.push(['Bundles to transfer', input.quantity]);
  if (action === 'discrepancy') fields.push(['Reported / book count', input.count + ' / ' + preview.discrepancy.book]);
  review(labels[action], 'Review the destination, role and effect before saving a command.', fields, next.raw, 'command', button);
}
get('stock-workspace').addEventListener('click', event => {
  const button = event.target.closest('[data-stock-command]');
  if (!button) return;
  try { handleAction(button.dataset.stockCommand, button); } catch (error) { put('stock-status', error.message); }
});
get('stock-cancel').onclick = () => dialog.close();
dialog.addEventListener('close', () => {
  if (!dialog.open && pending) {
    pending.focus?.focus();
    pending = undefined;
  }
});
get('stock-confirm').onclick = () => {
  if (!pending) return;
  try {
    const { expected, nextRaw, kind } = pending;
    current = journal.recover(sessionStorage, expected, nextRaw);
    invalid = false;
    pending = undefined;
    dialog.close();
    draw();
    if (kind === 'command') {
      put('stock-status', 'Confirmed stock case revision ' + current.commands.length + '.');
      get('stock-role').focus();
    } else {
      put('stock-recovery-status', 'Only this stock case was reset.');
      put('stock-status','');get('stock-reset').focus();
    }
  } catch (error) { put('stock-review-error', error.message + ' No change was confirmed.'); }
};
get('stock-reset').onclick = () => {
  review('Reset this stock case?', 'Restore opening stock and remove this case’s saved commands.',
    [['Source', F.source], ['Current revision', invalid ? 'Unreadable' : current.commands.length]], null, 'reset', get('stock-reset'));
};
for (const role of new Set(Object.values(roles))) get('stock-role').add(new Option(role, role));
draw();
get('stock-app').hidden = false;
get('stock-startup').hidden = true;
