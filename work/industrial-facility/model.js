import { network, crossing, routeFor, simulate } from '../facility-utility-tracing/facility-model.js';

import { services as addedServices, newUtilityTopology } from './services.js';

export const site = Object.freeze({ id: 'aster:works', name: 'Aster Works', width: 27, depth: 17, eave: 5.6 });
const point = ([x, y, elevation]) => [(x - 305) / 25, elevation / 25, (y - 150) / 25];
const id = key => 'aster:' + key;

export const zones = [
  { id: id('utilities'), label: 'Utility plant', bounds: [-12.7, -6.8, -3.6, 2.5] },
  { id: id('process'), label: 'Machining & wash', bounds: [1, -7.1, 12.6, .55] },
  { id: id('assembly'), label: 'Packaging', bounds: [1, 1.8, 12.6, 6.7] },
  { id: id('logistics'), label: 'Materials & staging', bounds: [-12.7, 3.5, -2, 7.5] }
];
export const aisles = [[-13.1, .75, 13.1, 1.68], [-1.8, -7.7, -.35, 7.65]];
const specs = {
  source: ['CH-01', 'Air-cooled chiller', 'utilities', 'chiller', [2.8, 1.45, 1.85]],
  header: ['CL-H', 'Central cooling station', 'utilities', 'header', [.64, .5, .66]],
  machining: ['CL-M', 'Machining branch', 'process', 'header', [.64, .5, .66]],
  packaging: ['CL-P', 'Packaging branch', 'assembly', 'header', [.64, .5, .66]],
  cell: ['MC-A', 'Cell A · machining', 'process', 'cnc', [3.25, 2.25, 2.05]],
  wash: ['WS-01', 'Wash skid', 'process', 'wash', [2.65, 1.9, 1.55]],
  line: ['PK-B', 'Line B · packaging', 'assembly', 'line', [6.2, 2.65, 2.5]]
};
const equipment = (key, spec, at) => {
  const [tag, label, zone, shape, size] = spec;
  return { id: id(key), tag, label, zone: id(zone), shape, size, at };
};
export const assets = [
  ...network.map(node => ({ ...equipment(node.id, specs[node.id], point(node.at)), sourceRef: node.id })),
  equipment('crossing', ['X-A', 'Crossing A', 'process', 'crossing', [0, 0, 0]], point([433, 36, 66])),
  equipment('stores', ['ST-01', 'Parts staging', 'logistics', 'rack', [5.1, 2.35, 1.65]], [-8.9, 0, 5.65]),
  equipment('compressor', ['CA-01', 'Air compressor & receiver', 'utilities', 'compressor', [2.35, 2, 1.57]], [-10.3,0,-3.05]),
  equipment('air-process', ['CA-M', 'Process air manifold', 'process', 'header', [.64,.5,.66]], [2.3,3.36,-2.45]),
  equipment('air-pack', ['CA-P', 'Packaging air manifold', 'assembly', 'header', [.64,.5,.66]], [3.6,3.36,4.56]),
  equipment('switchgear', ['EL-01', 'Main switchboard', 'utilities', 'switchgear', [2.35,2.15,1.08]], [-10.1,0,-5.58]),
  equipment('power-production', ['EL-P', 'Production feeder node', 'process', 'header', [.64,.5,.66]], [1.02,4.48,-4.88]),
  equipment('power-utilities', ['EL-U', 'Utility feeder node', 'utilities', 'header', [.64,.5,.66]], [-12,4.48,-2.55])
];
export const byId = Object.freeze(Object.fromEntries(assets.map(asset => [asset.id, asset])));
export const selection = { crossing: id('crossing'), cell: id('cell') };
export const tray = crossing.tray.map(point);
export const crossingElevation = { tray: tray[0][1], cooling: byId[selection.crossing].at[1] };
const cooling = {
  label: 'Cooling', unit: 'kWth', measure: 'Modeled connected thermal load',
  basis: 'Connected thermal duty of the three process loads.',
  scenarios: [
    ['', 'All branches available'],
    ['machining', 'Machining branch unavailable'],
    ['packaging', 'Packaging branch unavailable'],
    ['header', 'Central station unavailable']
  ]
};

cooling.scenarios.forEach(Object.freeze);
Object.freeze(cooling.scenarios);
export const services = Object.freeze({ cooling: Object.freeze(cooling), ...addedServices });
const topologies = Object.fromEntries(Object.entries(addedServices).map(([key, value]) =>
  [key, newUtilityTopology(value, byId, id)]
));
export function serviceOf(asset) {
  if (asset.sourceRef || asset.shape === 'crossing') return 'cooling';
  if (['aster:compressor','aster:air-process','aster:air-pack'].includes(asset.id)) return 'air';
  if (['aster:switchgear','aster:power-production','aster:power-utilities'].includes(asset.id)) return 'power';
  return null;
}

export function evaluate(service, outage) {
  if (!Object.hasOwn(services, service) || !services[service].scenarios.some(([key]) => key === outage))
    throw new RangeError('Unknown service or outage.');
  if (service !== 'cooling') {
    const { endpoints, edges } = topologies[service];
    const reached = new Set([id(services[service].source)]);
    if (outage === services[service].source) reached.clear();
    for (const edge of edges) {
      if (reached.has(edge.from) && edge.to !== id(outage)) reached.add(edge.to);
    }
    return summarize(service, endpoints.map(load => ({ ...load, supplied: reached.has(load.asset) })),
      edges.map(edge => ({ ...edge, supplied: reached.has(edge.to) })));
  }
  const model = simulate(outage);
  return summarize(service,
    model.filter(node => node.demand).map(node => ({
      asset: id(node.id), amount: node.demand, supplied: node.supplied,
      path: node.path.map(part => id(part.id))
    })),
    model.filter(node => node.upstream).map(node => ({
      from: id(node.upstream), to: id(node.id), points: routeFor(node).map(point), supplied: node.supplied
    }))
  );
}

function summarize(service, loads, edges) {
  return {
    service, loads, edges: edges.map(edge => ({ ...edge, id: 'aster:' + service + '/' + edge.from + '/' + edge.to })),
    affected: loads.filter(load => !load.supplied).reduce((sum, load) => sum + load.amount, 0),
    total: loads.reduce((sum, load) => sum + load.amount, 0)
  };
}

export function trace(result, active) {
  const target = result.service === 'cooling' && active === selection.crossing ? id(crossing.asset) : active;
  const path = new Set([target]);
  for (const edge of [...result.edges].reverse()) {
    if (path.has(edge.to)) path.add(edge.from);
  }
  return path;
}

for (const { edges, endpoints } of Object.values(topologies)) {
  for (const edge of edges) {
    edge.points.forEach(Object.freeze);
    Object.freeze(edge.points);
    Object.freeze(edge);
  }
  for (const load of endpoints) {
    Object.freeze(load.path);
    Object.freeze(load);
  }
}
for (const collection of [zones, aisles, assets, tray]) {
  for (const item of collection) {
    for (const value of Object.values(item)) if (Array.isArray(value)) Object.freeze(value);
    Object.freeze(item);
  }
  Object.freeze(collection);
}
