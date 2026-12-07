import { source, machines, products, operations, routing } from './fixture.js?v=20261207.p2r2';
import { buildWorkload } from './capacity.js?v=20261207.p2r2';
import { areaFt2, areaHundredths as rawArea, geometry } from './plan-source.js?v=20261207.p2r2';

const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
const size = ({ left, right, bottom, top }) => [right - left, top - bottom];
const contains = (outer, inner) => outer.left <= inner.left && outer.right >= inner.right &&
  outer.bottom <= inner.bottom && outer.top >= inner.top;
const overlaps = (a, b) => Math.max(a.left, b.left) < Math.min(a.right, b.right) &&
  Math.max(a.bottom, b.bottom) < Math.min(a.top, b.top);

function validateRect(rect) {
  if (!rect || typeof rect.id !== 'string' || !/^[a-zA-Z0-9_-]{1,60}$/.test(rect.id) ||
      ![rect.left, rect.right, rect.bottom, rect.top].every(value => Number.isSafeInteger(value) && Math.abs(value) <= 100000) ||
      size(rect).some(dimension => dimension <= 0)) throw Error('Invalid fixed-point rectangle.');
}

function childArea(rows, parent, label) {
  if (!Array.isArray(rows) || rows.length > 500) throw Error('Invalid ' + label + '.');
  const ids = new Set();
  return rows.reduce((area, row, index) => {
    validateRect(row);
    if (ids.has(row.id) || !contains(parent, row) || rows.slice(0, index).some(other => overlaps(row, other))) {
      throw Error('Duplicate, out-of-bounds or overlapping ' + label + '.');
    }
    ids.add(row.id);
    return area + rawArea(row);
  }, 0);
}

export function reconcilePlan({ shell, zones, envelopes, components }) {
  validateRect(shell);
  const gross = rawArea(shell), allocated = childArea(zones, shell, 'zones');
  if (allocated !== gross) throw Error('Shell allocation does not reconcile.');
  const production = zones.find(row => row.id === 'production'), open = zones.find(row => row.id === 'unallocated');
  if (!production || !open) throw Error('Missing production or unallocated area.');
  const equipment = childArea(envelopes, production, 'equipment envelopes');
  const free = childArea(components, open, 'unallocated components');
  if (free !== rawArea(open)) throw Error('Unallocated components do not reconcile.');
  return { grossFt2: gross / 100, allocatedFt2: (allocated - free) / 100, unallocatedFt2: free / 100,
    unexplainedFt2: (gross - allocated) / 100, productionFt2: areaFt2(production), envelopeFt2: equipment / 100,
    otherProductionFt2: (rawArea(production) - equipment) / 100, envelopeCoverage: equipment / rawArea(production),
    zones: zones.map(row => ({ id: row.id, label: row.label, areaFt2: areaFt2(row) })),
    components: components.map(row => ({ id: row.id, label: row.label, widthFt: size(row)[0] / 10,
      depthFt: size(row)[1] / 10, areaFt2: areaFt2(row) })) };
}

export function fitEnvelope(components, width, depth) {
  if (!Array.isArray(components) || components.length > 500 ||
      ![width, depth].every(value => Number.isSafeInteger(value) && value > 0 && value <= 100000)) throw Error('Invalid equipment fit input.');
  const fits = [];
  for (const component of components) {
    validateRect(component);
    const [maxWidth, maxDepth] = size(component);
    for (const [w, d, rotation] of [[width, depth, 0], [depth, width, 90]]) {
      if (w <= maxWidth && d <= maxDepth) fits.push({ component: component.id, rotation });
    }
  }
  const capacities = components.map(areaFt2);
  return { requiredFt2: width * depth / 100, aggregateFt2: capacities.reduce((a,b) => a+b, 0),
    largestFt2: Math.max(0, ...capacities), fits, status: fits.length ? 'MODELED_FIT' : 'FIT_FAIL' };
}

// Container dimensions and peaks are owned by the product fixture. Rack levels are illustrative, not stacking approval.
const containerFootprint = p => p.containerLengthIn * p.containerWidthIn / 144;
const storageCase = field => storageLoad(products.map(p=>({id:p.id,peak:p[field],unitsPerBin:p.unitsPerBin,
  stack:p.stack,footprint:containerFootprint(p),handling:1.5})));
const validInteger = value => Number.isSafeInteger(value) && value >= 0 && value <= 1e6;
const validMeasure = value => Number.isFinite(value) && value >= 0 && value <= 1e6;

export function storageLoad(rows) {
  if (!Array.isArray(rows) || rows.length > 500 || new Set(rows.map(row => row?.id)).size !== rows.length) throw Error('Invalid storage rows.');
  const details = rows.map(row => {
    if (!row?.id || ![row.peak, row.unitsPerBin, row.stack].every(validInteger) || !row.unitsPerBin || !row.stack ||
        !validMeasure(row.footprint) || !row.footprint || !validMeasure(row.handling) || row.handling < 1 || row.handling > 10) {
      throw Error('Invalid peak, bin, stack or handling basis.');
    }
    const bins = Math.ceil(row.peak / row.unitsPerBin);
    const positions = Math.ceil(bins / row.stack);
    return { ...row, bins, positions, areaFt2: positions * row.footprint * row.handling };
  });
  return { rows: details, peak: sum(details,'peak'), bins: sum(details,'bins'), positions: sum(details,'positions'), areaFt2: sum(details,'areaFt2') };
}

export function materialStorage({ demand = sum(products, 'demand'), staggered = true, warehouseIncrement = 10 } = {}) {
  if (!validMeasure(demand) || typeof staggered !== 'boolean' || !validInteger(warehouseIncrement) || warehouseIncrement > 40) {
    throw Error('Unsupported storage assumption.');
  }
  const dedicated = storageCase('wipPeak'), shared = storageCase(staggered ? 'staggeredPeak' : 'wipPeak'), additionalHandlingFt2 = 24;
  const raw = storageCase('rawPeak'), finished = storageCase('finishedPeak');
  const grossPotentialFt2 = dedicated.areaFt2 - shared.areaFt2;
  const positions = 30, occupied = 22, proposed = occupied + warehouseIncrement;
  return { meanDemandProxy: demand / source.daysPerWeek * .5, dedicated, shared, raw, finished, staggered, grossPotentialFt2, additionalHandlingFt2,
    peakBasis:'Independent fixed container peaks, not scaled by capacity sensitivity; rack levels are hypotheses.',
    netPotentialFt2: grossPotentialFt2 - additionalHandlingFt2,
    warehouse: { grossFt2: areaFt2(geometry.zones.find(zone => zone.id === 'warehouse')), storageFt2: positions*16*1.5, positions, occupied, proposed, increment: warehouseIncrement,
      shortfall: Math.max(0, proposed - positions), status: proposed > positions ? 'FAIL' : 'MODELED_PASS' } };
}

// Fixed full-base-forecast logistics comparison, not a feasible shipment schedule.
// One loaded movement per container; ceil separately per product on each edge. Distances are independent hypotheses.
const baseWork = buildWorkload({products,operations,routing},1,1);
const tripsFor = operation => products.reduce((total,p)=>total+Math.ceil(
  (operation ? baseWork.find(t=>t.productId===p.id&&t.operation===operation).requiredUnits : p.demand)/p.unitsPerBin),0);
const paths = Object.freeze([
  ['Receiving → Raw','O1',65,50,3], ['Raw → Cutting','O1',90,70,2], ['Cutting → Forming','O2',48,36,2],
  ['Forming → Finishing','O3',56,44,2], ['Finishing → Inspection','O4',40,32,2], ['Inspection → Finished goods',null,82,64,2],
  ['Finished goods → Shipping',null,70,56,3]
].map(([id,operation,existing,proposed,handling]) => Object.freeze({ id,trips:tripsFor(operation),existing,proposed,handling })));

export function materialFlow(rows = paths, speedFtMin = 120) {
  if (!Array.isArray(rows) || rows.length > 500 || !validMeasure(speedFtMin) || !speedFtMin ||
      new Set(rows.map(row => row?.id)).size !== rows.length) throw Error('Invalid flow source or speed.');
  const details = rows.map(row => {
    if (!row?.id || !validInteger(row.trips) || ![row.existing, row.proposed, row.handling].every(validMeasure)) {
      throw Error('Invalid declared trip or path measure.');
    }
    return { ...row, existingFt: row.trips * row.existing, proposedFt: row.trips * row.proposed, handlingMin: row.trips * row.handling };
  });
  const existingFt = sum(details,'existingFt'), proposedFt = sum(details,'proposedFt'), handlingMin = sum(details,'handlingMin');
  return { details, speedFtMin, existingFt, proposedFt, reductionFt: existingFt - proposedFt, handlingMin,
    existingMin: existingFt / speedFtMin + handlingMin, proposedMin: proposedFt / speedFtMin + handlingMin,
    reductionMin: (existingFt - proposedFt) / speedFtMin, reductionFraction: existingFt ? (existingFt - proposedFt) / existingFt : null };
}

export function utilityScreen({ id, label, unit, available, existing, reserve, increment }) {
  const values = [available, existing, reserve, increment];
  if (!id || !['kVA','CFM','tons','gpm'].includes(unit) || !values.every(value => value === null || validMeasure(value))) {
    throw Error('Unsupported or missing infrastructure basis.');
  }
  const remaining = values.includes(null) ? null : available - existing - reserve - increment;
  return { id,label,unit,available,existing,reserve,increment,remaining,
    numerical: remaining === null ? 'UNRESOLVED' : remaining < 0 ? 'FAIL' : 'MODELED_PASS', specialist: 'UNRESOLVED' };
}

export function infrastructure(panelIncrement = 35) {
  if (![20,35].includes(panelIncrement)) throw Error('Unknown P1 sensitivity.');
  const rows = [
    ['main','Main electricity','kVA',225,142,30,35], ['panel','Local panel P1','kVA',90,62,12,panelIncrement],
    ['air-generation','Compressed air generation','CFM',160,105,25,18], ['air-branch','Local air branch','CFM',null,null,6,14],
    ['hvac','HVAC','tons',24,16,4,2.5], ['dust','Dust extraction airflow','CFM',3000,1900,400,1000]
  ];
  const utilities = rows.map(([id,label,unit,available,existing,reserve,increment]) =>
    utilityScreen({ id,label,unit,available,existing,reserve,increment }));
  const { openingWidthFt, transportWidthFt } = geometry.addition;
  const reviews = [
    { id:'access', label:'Transport opening', status: openingWidthFt < transportWidthFt ? 'FAIL' : 'MODELED_PASS',
      evidence: openingWidthFt + ' ft opening versus ' + transportWidthFt + ' ft required in the simplified screen.' },
    { id:'crane', label:'Crane and rigging', status:'UNRESOLVED', evidence:'3-ton nominal lifting equipment and 1.6-ton proposed lift require independent rigging and structural review.' },
    { id:'foundation', label:'Foundation', status:'UNRESOLVED', evidence:'2,400 lb assumed maximum support reaction; foundation and load distribution remain unverified.' },
    { id:'fire', label:'Fire and EHS', status:'UNRESOLVED', evidence:'Dry metal finishing requires dust characterization, collection compatibility, fire protection and EHS review; no fire-water demand inferred.' },
    { id:'air', label:'Branch pressure and quality', status:'UNRESOLVED', evidence:'Local distribution, pressure and air quality evidence remain open. Dust airflow arithmetic does not establish capture or protection.' }
  ];
  return { utilities, reviews, panelIncrement, panelBasis: panelIncrement === 35 ? 'M7 conservative increment' : 'Separate local panel sensitivity',
    failed: [...utilities.map(row => ({ status: row.numerical })), ...reviews].some(row => row.status === 'FAIL') };
}

export function areaOpportunity(id, materials, disjoint = false) {
  const projects = { S04:[160,90], S05:[materials.grossPotentialFt2,materials.additionalHandlingFt2],
    S06:[96,56], S08:[1200,440] };
  if (id === 'S09') {
    const potentialFt2 = disjoint ? projects.S04[0] - projects.S04[1] + materials.netPotentialFt2 : null;
    return { potentialFt2, verifiedFt2: null, evidence: 'Separate geometry and disjoint scope evidence required.' };
  }
  if (!Object.hasOwn(projects, id)) return null;
  const [grossFt2, reusedFt2] = projects[id];
  return { grossFt2, reusedFt2, potentialFt2: grossFt2 - reusedFt2, verifiedFt2: null,
    evidence: 'Conceptual area ledger; no admitted revised footprint.' };
}

export function studyConstraints(settings = {}) {
  const plan = reconcilePlan(geometry);
  for (const envelope of geometry.envelopes) {
    if (machines.find(machine => machine.id === envelope.id)?.envelopeFt2 !== areaFt2(envelope)) throw Error('Machine envelope does not match the admitted inventory.');
  }
  const placement = fitEnvelope(geometry.components, geometry.addition.width, geometry.addition.depth);
  if (machines.find(machine => machine.id === 'M7')?.envelopeFt2 !== placement.requiredFt2) throw Error('Proposed machine envelope differs from inventory.');
  return { plan, placement, geometry, materials: materialStorage(settings), flow: materialFlow(), infrastructure: infrastructure(settings.panelIncrement) };
}
