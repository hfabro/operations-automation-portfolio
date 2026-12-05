import { areaFt2, geometry } from './plan-source.js';

const freezeRows = rows => Object.freeze(rows.map(row => Object.freeze(row)));

export const source = Object.freeze({
  id: 'aster-p2-study-r1', effective: '2026-11-20', period: 'p2-representative-week',
  company: 'Aster Works', physicalSite: null, owner: 'Fictional industrial planning team',
  quality: 'Independently authored planning assumptions',
  daysPerWeek: 5, weeksPerYear: 50, units: 'continuous expected final good units per week',
  productionFt2: areaFt2(geometry.zones.find(zone => zone.id === 'production'))
});

export const operations = freezeRows([
  { id: 'O1', name: 'Cutting' }, { id: 'O2', name: 'Forming' },
  { id: 'O3', name: 'Finishing' }, { id: 'O4', name: 'Inspection and packing' }
]);
export const products = freezeRows([
  { id: 'A', demand: 600, contributionCents: 800 },
  { id: 'B', demand: 480, contributionCents: 1000 },
  { id: 'C', demand: 450, contributionCents: 1200 }
]);
const routingRows = [
  ['A', [1.5, 2, 1.2, 1], [.99, .98, .99, .99]],
  ['B', [2, 1.5, 1.8, 1.2], [.98, .97, .98, .99]],
  ['C', [2.5, 2.2, 1.4, 1.5], [.99, .98, .97, .98]]
];
export const routing = freezeRows(routingRows.flatMap(([productId, cycles, yields]) =>
  operations.map(({ id: operationId }, index) => ({
    id: productId + '-' + operationId, productId, operationId, order: index + 1,
    cycleMinutes: cycles[index], yield: yields[index], rateBasis: 'same-on-qualified-alternatives'
  }))));

const machineRows = [['M1', 'WC-A', 180], ['M2', 'WC-A', 200], ['M3', 'WC-A', 190], ['M4', 'WC-B', 220],
  ['M5', 'WC-B', 160], ['M6', 'WC-B', 160], ['M7', 'WC-B', 600]];
export const machines = freezeRows(machineRows.map(([id, group, envelopeFt2]) => ({ id, group, envelopeFt2, hypothetical: id === 'M7' })));
export const calendar = freezeRows(machines.map(({ id: machineId }) => ({ machineId, period: source.period,
  basis: 'scheduled-minus-maintenance', scheduled: 40, maintenance: 4, trialSetup: 0 })));

const qualificationRows = [
  ['A', 'O1', ['M1','M2']], ['A', 'O2', ['M2','M3']], ['A', 'O3', ['M4']], ['A', 'O4', ['M5','M6']],
  ['B', 'O1', ['M1','M2']], ['B', 'O2', ['M2','M3']], ['B', 'O3', ['M4']], ['B', 'O4', ['M5','M6']],
  ['C', 'O1', ['M1','M2']], ['C', 'O2', ['M2','M3']], ['C', 'O3', ['M4']], ['C', 'O4', ['M5','M6']]
];
export const qualifications = freezeRows(qualificationRows.flatMap(([productId, operationId, names]) =>
  names.map(machineId => ({ productId, operationId, machineId, evidence: 'benchmark', snapshot: source.id }))));
export const hypotheticalQualifications = Object.freeze(Object.fromEntries(['M6','M7'].map(machineId => [
  machineId, freezeRows(products.map(({ id: productId }) => ({ productId, operationId: 'O3', machineId,
    evidence: 'scenario-hypothesis', snapshot: source.id })))
])));

const scenarioRows = [
  ['S00','Maintain baseline',0,0,1,0,null],
  ['S01','Finishing rate +10%',25000,3000,1.1,0,null],
  ['S02','M4 +4 net hours',5000,8000,1,4,null],
  ['S03','Hypothetical M6 finishing qualification',18000,1500,1,0,'M6'],
  ['S04','Rearrange staging and aisles',20000,0,1,0,null],
  ['S05','Shared WIP staging',40000,0,1,0,null],
  ['S06','Relocate utility area',30000,1000,1,0,null],
  ['S07','Add hypothetical M7',150000,9000,1,0,'M7'],
  ['S08','Build additional floor area',900000,15000,1,0,null],
  ['S09','Finishing rate and area changes',85000,3000,1.1,0,null]
];
export const scenarios = freezeRows(scenarioRows.map(([id,label,capital,opex,rateFactor,extraM4,trialMachine]) => ({
  id,label,capitalCents: capital*100,opexCents: opex*100,rateFactor,extraM4,trialMachine
})));
export const sensitivities = freezeRows([
  { id: 'low', label: 'Low demand', demandFactor: .9, rateFactor: 1.1, capitalFactor: .9, opexFactor: .9 },
  { id: 'base', label: 'Base demand', demandFactor: 1, rateFactor: 1.1, capitalFactor: 1, opexFactor: 1 },
  { id: 'high', label: 'High demand', demandFactor: 1.1, rateFactor: 1.1, capitalFactor: 1.2, opexFactor: 1.2 },
  { id: 'stress', label: 'Stress case', demandFactor: 1.2, rateFactor: 1.05, capitalFactor: 1.3, opexFactor: 1.4 }
]);
