/* Immutable native purchasing profile for one fictional replenishment case. */
(function (root, factory) {
  const profile = factory();
  if (typeof module === 'object' && module.exports) module.exports = profile;
  else root.AsterStockPolicy = profile;
})(globalThis, function () {
  'use strict';
  const id = 'ASTER-HALL-STOCK-POLICY-1';
  const scope = 'ASTER-STOCK';
  const site = 'Aster manufacturing hall';
  const stockPoint = 'ASTER-SP-01';
  const itemId = 'ASTER-ITEM-TOWEL-BUNDLE';
  const purposeId = 'ASTER-WORK-STOCK-01';
  const supplier = 'ASTER-SUP-STOCK-01';
  const unit = 'bundle';
  const priceCents = 1200;
  const account = '6110 · Facilities consumables';
  const owner = 'Finance policy owner';
  function master() {
    return {
      version: id, evaluationDate: '2026-11-16', owner, sites: [site], assets: { [stockPoint]: site },
      accounts: [account], centers: { 'ASTER-FAC-100': 'Facilities' }, projects: {},
      suppliers: { [supplier]: 'Approved' },
      items: [{ id: itemId, name: 'Fictional shop towel bundle', category: 'Facilities consumables', supplier, priceCents, unit }],
      purposes: [{ id: purposeId, name: 'Reviewed point-of-use replenishment', site, asset: stockPoint, workOrder: purposeId, project: '' }],
      rules: [{ id: 'ASTER-CODE-STOCK-01', version: 1, itemId, purposeId, account, owner, status: 'Approved',
        effectiveFrom: '2026-11-15', effectiveToExclusive: '2027-01-01', treatment: 'Fictional operating expense',
        allocations: [{ costCenter: 'ASTER-FAC-100', department: 'Facilities', basisPoints: 10000 }] }]
    };
  }
  return Object.freeze({ id, scope, site, stockPoint, itemId, purposeId, supplier, unit, priceCents, master });
});
