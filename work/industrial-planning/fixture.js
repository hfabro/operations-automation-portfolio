import { areaFt2, geometry } from './plan-source.js?v=20261207.p2r2';

const freezeRows = rows => Object.freeze(rows.map(row => Object.freeze(row)));

export const source = Object.freeze({
  id: 'aster-p2-study-r2', effective: '2026-12-07', period: 'p2-representative-week',
  company: 'Aster Works', physicalSite: null, owner: 'Fictional industrial planning team',
  quality: 'Independently authored filtration component planning assumptions; no physical site or measured operating evidence',
  daysPerWeek: 5, weeksPerYear: 50, units: 'continuous expected final good units per week',
  productionFt2: areaFt2(geometry.zones.find(zone => zone.id === 'production'))
});

export const operations = freezeRows([
  { id: 'O1', name: 'Cutting blanks' }, { id: 'O2', name: 'Bending and forming' },
  { id: 'O3', name: 'Edge finishing and deburring' }, { id: 'O4', name: 'Inspection and packing' }
]);
export const products = freezeRows([
  { id: 'A', name: 'Filter-cassette frame rails', demand: 520, contributionCents: 650, blankLengthIn:36, blankWidthIn:4, thicknessIn:.048, containerLengthIn:48, containerWidthIn:24, unitsPerBin:24, stack:2, wipPeak:120, staggeredPeak:96, rawPeak:96, finishedPeak:72 },
  { id: 'B', name: 'Enclosure access panels', demand: 390, contributionCents: 1150, blankLengthIn:24, blankWidthIn:20, thicknessIn:.060, containerLengthIn:36, containerWidthIn:30, unitsPerBin:12, stack:1, wipPeak:60, staggeredPeak:48, rawPeak:48, finishedPeak:36 },
  { id: 'C', name: 'Duct transition panels', demand: 310, contributionCents: 1450, blankLengthIn:30, blankWidthIn:18, thicknessIn:.060, containerLengthIn:48, containerWidthIn:36, unitsPerBin:10, stack:1, wipPeak:50, staggeredPeak:30, rawPeak:40, finishedPeak:30 }
]);
const routingRows = [
  ['A', [1.8, 2.6, 1.5, 1.1], [.995, .985, .99, .995]],
  ['B', [2.5, 2.1, 2, 1.4], [.99, .98, .985, .99]],
  ['C', [3, 2.8, 2.2, 1.6], [.985, .975, .985, .99]]
];
export const routing = freezeRows(routingRows.flatMap(([productId, cycles, yields]) =>
  operations.map(({ id: operationId }, index) => ({
    id: productId + '-' + operationId, productId, operationId, order: index + 1,
    cycleMinutes: cycles[index], yield: yields[index], rateBasis: 'same-on-qualified-alternatives'
  }))));

const machineRows = [['M1', 'WC-A', 'Cutting cell'], ['M2', 'WC-A', 'Flexible cut/form cell'], ['M3', 'WC-A', 'Forming cell'], ['M4', 'WC-B', 'Edge-finishing cell'],
  ['M5', 'WC-B', 'Inspection/pack cell'], ['M6', 'WC-B', 'Inspection/pack cell'], ['M7', 'WC-B', 'Proposed edge-finishing cell']];
export const machines = freezeRows(machineRows.map(([id, group, name]) => ({ id, group, name,
  envelopeFt2: id === 'M7' ? geometry.addition.width * geometry.addition.depth / 100 : areaFt2(geometry.envelopes.find(row=>row.id===id)),
  hypothetical: id === 'M7' })));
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
  ['S01','Finishing rate +10%',18000,2600,1.1,0,null],
  ['S02','M4 +4 net hours',3500,6500,1,4,null],
  ['S03','Hypothetical M6 finishing qualification',13000,2200,1,0,'M6'],
  ['S04','Rearrange staging and aisles',14500,0,1,0,null],
  ['S05','Shared WIP staging',22500,500,1,0,null],
  ['S06','Relocate utility area',24500,900,1,0,null],
  ['S07','Add hypothetical M7',96000,7200,1,0,'M7'],
  ['S08','Build additional floor area',420000,11500,1,0,null],
  ['S09','Finishing rate and area changes',55000,3100,1.1,0,null]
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
