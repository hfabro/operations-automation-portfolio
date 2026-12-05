import { exactFields, scopedJournal } from '../../scripts/scoped-case-journal.js';

export const fixture = Object.freeze({
  scope: 'aster-hall-stock', source: 'ASTER-HALL-STOCK-202611-R1', effective: '2026-11-16',
  site: 'aster-enterprise:hall', zone: 'aster:logistics', place: 'Materials & staging',
  stockPoint: 'ASTER-SP-01', item: 'ASTER-STOCK-TOWEL-01', request: 'ASTER-STOCK-REQ-01',
  purchaseRequest: 'ASTER-STOCK-P2P-01', document: 'ASTER-STOCK-DOC-01', unit: 'bundle',
  openingCentral: 2, requested: 4, approvedPurchase: 4,
  trigger: 'ASTER-STOCK-TRIGGER-01', requestType: 'replenish'
});
export const key = 'portfolio-aster-stock-v1';
export const roles = Object.freeze({
  request: 'Requester', stage: 'Requester', approve: 'Purchasing approver', invoice: 'AP', receive: 'Receiving',
  post: 'AP', authorize: 'Payment approver', pay: 'Treasury', transfer: 'Restocker', discrepancy: 'Inventory reviewer'
});
const F = fixture;
const sum = (list, field) => list.reduce((amount, row) => amount + row[field], 0);
const noArguments = ['request', 'stage', 'approve', 'invoice', 'receive', 'post', 'authorize', 'pay'];

export function createStockCase(policy, purchasing, reporting) {
  if (policy.id !== 'ASTER-HALL-STOCK-POLICY-1' || policy.stockPoint !== F.stockPoint || policy.unit !== F.unit) {
    throw Error('The admitted stock purchasing profile is required.');
  }
  const native = purchasing.forProfile(policy.id);
  const reports = reporting.forProfile(policy.id);
  const initial = () => ({ request: null, purchase: native.create(), transfers: [], discrepancy: null });

  function stock(state) {
    const received = sum(state.purchase.receipts, 'quantity');
    const transferred = sum(state.transfers, 'quantity');
    return { central: F.openingCentral + received - transferred, point: transferred,
      total: F.openingCentral + received, received, transferred, outstanding: state.request ? F.requested - transferred : 0 };
  }

  function available(state, action) {
    const p = state.purchase;
    const line = p.erp.lines[0], document = p.documents[0], inventory = stock(state);
    return !!({
      request: !state.request, stage: state.request && !p.requests.length,
      approve: p.requests[0]?.status === 'Coded', invoice: line && !document,
      receive: line && document && line.received < F.approvedPurchase,
      post: document?.status === 'Ready', authorize: document?.status === 'Posted', pay: document?.status === 'Authorized',
      transfer: state.request && inventory.outstanding && inventory.central && !state.discrepancy,
      discrepancy: state.request && !state.discrepancy
    })[action];
  }

  function nativeCommand(state, event) {
    const p = state.purchase, line = p.erp.lines[0];
    switch (event.action) {
      case 'stage': return ['stage', { requestId: F.purchaseRequest, itemId: policy.itemId, purposeId: policy.purposeId,
        quantity: F.approvedPurchase }];
      case 'approve': return ['approve', { requestId: F.purchaseRequest, reason: 'Approved scoped replenishment.' }];
      case 'invoice': return ['import', { documentId: F.document, poLineId: line.id, supplierId: line.supplier,
        number: policy.scope + '-BILL-01', quantity: line.quantity, priceCents: line.priceCents, currency: 'USD' }];
      case 'receive': return ['receive', { poLineId: line.id, quantity: 2,
        receiptReference: policy.scope + '-ACCEPT-0' + (p.receipts.length + 1) }];
      default: return [event.action, { documentId: F.document }];
    }
  }

  function reduce(state, event) {
    const { action, payload } = event;
    const extra = action === 'transfer' ? ['quantity', 'unit'] : action === 'discrepancy' ? ['location', 'count', 'unit'] : [];
    exactFields(payload, ['request', 'stockPoint', 'item', ...extra]);
    if (payload.request !== F.request || payload.stockPoint !== F.stockPoint || payload.item !== F.item) {
      throw Error('The requested stock identity or item differs from the admitted source.');
    }
    const nativeInvoiceHold = action === 'post' && state.purchase.documents[0]?.status === 'Held';
    if (!available(state, action) && !nativeInvoiceHold) throw Error('Complete the prerequisites for this action.');
    if (action === 'request') return { ...state, request: { id: F.request, site: F.site, stockPoint: F.stockPoint,
      item: F.item, trigger: F.trigger, type: F.requestType, quantity: F.requested } };

    const before = stock(state);
    if (action === 'transfer') {
      if (payload.unit !== F.unit || !Number.isSafeInteger(payload.quantity) || payload.quantity <= 0 ||
          payload.quantity > Math.min(before.central, before.outstanding)) throw Error('Transfer exceeds available stock or the open request.');
      return { ...state, transfers: [...state.transfers, { id: event.id, ...payload, from: 'Central stock', to: F.stockPoint }] };
    }
    if (action === 'discrepancy') {
      if (payload.unit !== F.unit || !['central', 'point'].includes(payload.location) || !Number.isSafeInteger(payload.count) ||
          payload.count < 0 || payload.count > 10000 || before[payload.location] === payload.count) {
        throw Error('Record a different, nonnegative whole count for an admitted location.');
      }
      return { ...state, discrepancy: { ...payload, book: before[payload.location], status: 'Unresolved' } };
    }
    if (!noArguments.includes(action)) throw Error('Unsupported stock action.');
    const [type, input] = nativeCommand(state, event);
    const purchase = native.dispatch(state.purchase, {
      id: event.id, type, actor: event.actor, payload: input, expectedRevision: state.purchase.revision
    });
    const next = { ...state, purchase };
    const after = stock(next);
    if (after.central < 0 || after.received > F.approvedPurchase || after.transferred > F.requested ||
        after.central + after.point !== F.openingCentral + after.received) throw Error('Stock conservation failed.');
    return next;
  }

  const journal = scopedJournal({ format: 'aster-stock-checkpoint', scope: F.scope, source: F.source, key, roles, initial, reduce });
  function report({ state, commands }) {
    const financial = reports.compile(state.purchase);
    const inventory = stock(state);
    const line = state.purchase.erp.lines[0];
    return { format: 'aster-stock-report', version: 1, scope: F, revision: commands.length,
      request: state.request, requestStatus: state.request ? inventory.outstanding ? 'Open' : 'Filled' : 'Expected',
      inventory, discrepancy: state.discrepancy, transfers: state.transfers,
      receipts: state.purchase.receipts.map(receipt => ({ ...receipt, item: F.item, unit: line.unit })),
      policy: financial.meta.policyVersion, finances: reporting.select(financial).totals,
      invoice: financial.documents[0] ?? null, po: financial.dimensions.poLines[0] ?? null, audit: financial.audit, history: commands,
      boundary: 'Fictional case. No physical stock count, cash movement or actual accounting authorization.' };
  }
  return Object.freeze({ journal, available, stock, report });
}
