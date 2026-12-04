/* Fixed, independently fictional procurement policy for one hall service package. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AsterHallPolicy = api;
})(globalThis, function () {
  'use strict';
  const id = 'ASTER-HALL-CA01-POLICY-1';
  const scope = 'ASTER-CA01';
  const site = 'Aster manufacturing hall';
  const asset = 'aster:compressor';
  const workOrder = 'ASTER-WO-CA01-01';
  const itemId = 'ASTER-ITEM-SERVICE-KIT';
  const purposeId = 'ASTER-WORK-CA01-01';
  const supplier = 'ASTER-SUP-01';
  const owner = 'Finance policy owner';
  const account = '6105 · Equipment repairs';
  function master() {
    return {
      version: id, evaluationDate: '2026-11-16', owner, sites: [site], assets: { [asset]: site },
      accounts: [account], centers: { 'ASTER-FAC-100': 'Facilities' }, projects: {}, suppliers: { [supplier]: 'Approved' },
      items: [{ id: itemId, name: 'Illustrative service kit', category: 'MRO consumables', supplier, priceCents: 24000, unit: 'EA' }],
      purposes: [{ id: purposeId, name: 'Reviewed compressor inspection and service', site, asset, workOrder, project: '' }],
      rules: [{
        id: 'ASTER-CODE-CA01-01', version: 1, itemId, purposeId, account, owner, status: 'Approved',
        effectiveFrom: '2026-11-15', effectiveToExclusive: '2027-01-01', treatment: 'Fictional operating expense',
        allocations: [{ costCenter: 'ASTER-FAC-100', department: 'Facilities', basisPoints: 10000 }],
      }],
    };
  }
  return Object.freeze({ id, scope, site, asset, workOrder, itemId, purposeId, supplier, master });
});
