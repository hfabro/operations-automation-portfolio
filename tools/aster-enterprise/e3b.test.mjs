import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import { createStockCase, fixture as F, key, roles } from '../../enterprise/replenishment/stock-case.js';
import { canonical } from '../../scripts/scoped-case-journal.js';
const require = createRequire(import.meta.url);
const native = name => require('../bi-prototype/preview/' + name + '.js');
const policy = native('aster-stock-policy');
const purchasing = native('journey-rules');
const reporting = native('report-model');
const { journal, report } = createStockCase(policy, purchasing, reporting);
const scope = { request: F.request, stockPoint: F.stockPoint, item: F.item };
const empty = () => ({ raw: null, ...journal.empty() });
const command = (current, action, input = {}) => journal.command(current.commands.length, action, roles[action], { ...scope, ...input });
const step = (current, action, input) => journal.preview(current.raw, command(current, action, input));
const through = (...actions) => actions.reduce((current, action) => step(current, action), empty());
const base = () => through('request', 'stage', 'approve', 'invoice');

test('Native PO, hold, receipts, posting and settlement reconcile without filling the stock request', () => {
  let current = base();
  let result = report(current);
  assert.equal(result.finances.ordered, 4800);
  assert.equal(result.invoice.status, 'Held');
  assert.equal(result.inventory.central, 2);
  assert.throws(() => step(current, 'post'), /held/i);
  current = step(current, 'receive');
  result = report(current);
  assert.deepEqual([result.inventory.central, result.inventory.point, result.inventory.received, result.invoice.status], [4, 0, 2, 'Held']);
  current = step(current, 'receive');
  result = report(current);
  assert.deepEqual([result.inventory.central, result.inventory.total, result.invoice.status], [6, 6, 'Ready']);
  assert.equal(new Set(result.receipts.map(receipt => receipt.id)).size, 2);
  assert.ok(result.receipts.every(receipt => receipt.poLineId === 'ASTER-STOCK-PO-0001/001' &&
    receipt.quantity === 2 && receipt.unit === 'bundle'));
  current = step(current, 'post');
  assert.deepEqual([report(current).finances.invoiced, report(current).finances.unpaid, report(current).finances.paid], [4800, 4800, 0]);
  assert.throws(() => step(current, 'pay'), /prerequisites/);
  current = step(step(current, 'authorize'), 'pay');
  result = report(current);
  assert.deepEqual([result.finances.invoiced, result.finances.paid, result.finances.unpaid, result.inventory.point,
    result.requestStatus], [4800, 4800, 0, 0, 'Open']);
  current = step(current, 'transfer', { quantity: 4, unit: F.unit });
  result = report(current);
  assert.deepEqual(result.inventory, { central: 2, point: 4, total: 6, received: 4, transferred: 4, outstanding: 0 });
  assert.equal(result.requestStatus, 'Filled');
  assert.equal(result.finances.paid, 4800);
  assert.throws(() => step(current, 'transfer', { quantity: 1, unit: F.unit }), /prerequisites/);
});

test('Early and partial transfers conserve stock while receipt and financial state remain independent', () => {
  let current = step(base(), 'receive');
  current = step(current, 'transfer', { quantity: 1, unit: F.unit });
  assert.deepEqual([report(current).inventory.central, report(current).inventory.point, report(current).requestStatus], [3, 1, 'Open']);
  current = step(current, 'transfer', { quantity: 3, unit: F.unit });
  assert.deepEqual([report(current).inventory.total, report(current).inventory.point, report(current).requestStatus,
    report(current).invoice.status, report(current).finances.paid], [4, 4, 'Filled', 'Held', 0]);
  current = step(current, 'receive');
  assert.deepEqual([report(current).inventory.central, report(current).inventory.point, report(current).invoice.status], [2, 4, 'Ready']);
  assert.throws(() => step(current, 'receive'), /prerequisites/);
});

test('Wrong identities, quantities, unit, role and caller-supplied receipt/currency are rejected', () => {
  const current = base();
  assert.throws(() => step(current, 'request'), /prerequisites/);
  assert.throws(() => step(current, 'receive', { quantity: 200 }), /fields/);
  assert.throws(() => step(current, 'transfer', { quantity: 3, unit: F.unit }), /exceeds/);
  assert.throws(() => step(current, 'transfer', { item: 'LAD-104', quantity: 1, unit: F.unit }), /identity or item/);
  assert.throws(() => step(current, 'transfer', { quantity: 1, unit: 'EA' }), /exceeds/);
  assert.throws(() => step(through('request', 'stage', 'approve'), 'invoice', { currency: 'EUR' }), /fields/);
  assert.throws(() => journal.command(current.commands.length, 'receive', 'Treasury', scope), /role/);
  assert.throws(() => purchasing.forProfile({ id: policy.id }), /Unsupported/);
});

test('A count discrepancy records an exception and does not edit physical or financial balances', () => {
  const current = step(base(), 'receive');
  const reviewed = step(current, 'discrepancy', { location: 'central', count: 1, unit: F.unit });
  assert.deepEqual(report(reviewed).inventory, report(current).inventory);
  assert.deepEqual(report(reviewed).finances, report(current).finances);
  assert.deepEqual([report(reviewed).discrepancy.book, report(reviewed).discrepancy.status], [4, 'Unresolved']);
  assert.throws(() => step(reviewed, 'transfer', { quantity: 1, unit: F.unit }), /prerequisites/);
});

test('Canonical replay and atomic confirm keep exactly one receipt and isolate unrelated journals', () => {
  const current = base(), event = command(current, 'receive');
  const received = journal.preview(current.raw, event);
  assert.equal(journal.preview(received.raw, event).raw, received.raw);
  assert.throws(() => journal.preview(received.raw, { ...event, payload: { ...scope, item: 'wrong' } }), /Conflicting/);
  assert.deepEqual(journal.restore(received.raw).state, received.state);
  const corrupted = JSON.parse(received.raw);
  corrupted.commands.at(-1).payload.quantity = 3;
  assert.throws(() => journal.restore(canonical(corrupted)), /fields/);
  const storage = new Map([[key, current.raw], ['portfolio-aster-ladder-v1', 'preserved']]);
  const safe = { getItem: name => storage.get(name) ?? null, setItem: (name, value) => storage.set(name, value),
    removeItem: name => storage.delete(name) };
  const failed = { ...safe, setItem() { throw Error('failed write'); } };
  assert.throws(() => journal.commit(failed, current.raw, event), /failed write/);
  assert.equal(storage.get(key), current.raw);
  assert.equal(journal.commit(safe, current.raw, event).raw, received.raw);
  assert.throws(() => journal.commit(safe, current.raw, event), /saved case changed/);
  journal.recover(safe, received.raw, null);
  assert.equal(storage.get('portfolio-aster-ladder-v1'), 'preserved');
});
