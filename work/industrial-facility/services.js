// These teaching networks are independently authored for Aster Works.
export const services = {
  cooling: {
    label:'Cooling',unit:'kWth',measure:'Modeled connected thermal load',
    basis:'Assumed equipment-side thermal duties; not chiller input power or available capacity.',
    source:'source',header:'header',elevation:2.8,
    branches:{'fab-cooling':[['laser',21],['seam-weld',13]],'test-cooling':[['thermal-test',16]]},
    scenarios:[['','All branches available'],['fab-cooling','Fabrication branch unavailable'],['test-cooling','Qualification branch unavailable'],['header','Central station unavailable'],['source','Cooling source unavailable']]
  },
  air: {
    label: 'Compressed air', unit: 'Nm³/h', measure: 'Modeled connected air flow',
    basis: 'Dry air at 0 °C and 101.325 kPa.',
    source: 'compressor', elevation: 3.36,
    branches: { 'air-process': [['laser',12],['seam-weld',9]], 'air-pack': [['assembly-bench',15],['thermal-test',6]] },
    scenarios: [
      ['', 'All air branches available'],
      ['air-process', 'Fabrication air branch unavailable'],
      ['air-pack', 'Assembly and test air branch unavailable'],
      ['compressor', 'Air supply unavailable']
    ]
  },
  power: {
    label: 'Electrical', unit: 'kW', measure: 'Modeled connected nameplate power',
    basis: 'Nameplate sum with no diversity or energy conversion.',
    source: 'switchgear', elevation: 4.48,
    branches: { 'power-production': [['laser',36],['seam-weld',22],['assembly-bench',6],['thermal-test',9]], 'power-utilities': [['source',16],['compressor',14]] },
    scenarios: [
      ['', 'All feeders available'],
      ['power-production', 'Production feeder unavailable'],
      ['power-utilities', 'Utility feeder unavailable'],
      ['switchgear', 'Switchboard unavailable']
    ]
  }
};
for (const service of Object.values(services)) {
  for (const connection of Object.values(service.branches)) {
    connection.forEach(Object.freeze);
    Object.freeze(connection);
  }
  service.scenarios.forEach(Object.freeze);
  Object.freeze(service.scenarios);
  Object.freeze(service.branches);
  Object.freeze(service);
}
Object.freeze(services);

export function newUtilityTopology(definition, byId, namespace) {
  const edges = [], endpoints = [];
  const { source, header, branches, elevation } = definition;
  function connect(fromKey, toKey, axis) {
    const from = namespace(fromKey), to = namespace(toKey);
    const [ax, ay, az] = byId[from].at;
    const [bx, by, bz] = byId[to].at;
    const turn = axis === 'north' ? [ax,elevation,bz] : [bx,elevation,az];
    const points = [[ax,ay,az],[ax,elevation,az],turn,[bx,elevation,bz],[bx,by,bz]];
    edges.push({ from, to, points: points.filter((point,index) => index === 0 || point.some((p,i) => p !== points[index-1][i])) });
  }
  if(header) connect(source,header,'east');
  for (const [branch, loads] of Object.entries(branches)) {
    connect(header||source,branch,'north');
    for (const [key,amount] of loads) {
      connect(branch,key,'east');
      endpoints.push({ asset:namespace(key), amount, path:[source,...(header?[header]:[]),branch,key].map(namespace) });
    }
  }
  return { edges, endpoints };
}
