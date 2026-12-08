import { services, newUtilityTopology } from './services.js?v=20261207.hallr2';
export { services };
export const revision = 'aster-hall-r2';
export const site = Object.freeze({id:'aster:works',name:'Aster Works',width:27,depth:17,eave:5.6});
const id = key => 'aster:' + key;
export const zones = [
  {id:id('utilities'),label:'Utility plant',bounds:[-12.5,-7.5,-3,.2]},
  {id:id('process'),label:'Fabrication',bounds:[1,-7.1,12.5,.2]},
  {id:id('assembly'),label:'Assembly & test',bounds:[1,2,12.5,7.5]},
  {id:id('logistics'),label:'Materials & staging',bounds:[-12.5,2,-2,7.5]}
];
export const aisles = [[-13.1,.75,13.1,1.68],[-1.8,-7.7,-.35,7.65]];
// Independent hall, not the legacy trace or the unmapped P2 component study.
const rows = [
  ['source','CH-01','Air-cooled chiller','utilities','chiller',[2.8,1.65,1.85],[-5.1,0,-4.9]],
  ['compressor','CA-01','Air compressor & receiver','utilities','compressor',[2.35,2,1.57],[-10.3,0,-3.05]],
  ['switchgear','EL-01','Main switchboard','utilities','switchgear',[2.35,2.15,1.08],[-10.1,0,-5.58]],
  ['stores','ST-01','Parts staging','logistics','rack',[5.1,2.35,1.65],[-8.9,0,5.65]],
  ['laser','LC-01','Enclosed laser blank cutting','process','laser',[4.4,2.2,2.5],[4,0,-4.9]],
  ['seam-weld','SW-01','Resistance seam welding','process','seam-weld',[3.2,2,2.1],[9.4,0,-3.7]],
  ['assembly-bench','AS-01','Housing and media-kit assembly','assembly','assembly-bench',[3.6,1.7,2.1],[4,0,4.7]],
  ['thermal-test','QT-01','Housing thermal-cycle bench','assembly','thermal-test',[3.4,2.3,2.5],[9.6,0,4.5]],
  ['header','CL-H','Central cooling station','utilities','header',[.64,.5,.66],[-3.4,2.8,-2.8]],
  ['fab-cooling','CL-F','Fabrication cooling branch','process','header',[.64,.5,.66],[1.3,2.8,-4.9]],
  ['test-cooling','CL-T','Qualification cooling branch','assembly','header',[.64,.5,.66],[2.4,2.8,4.5]],
  ['air-process','CA-M','Fabrication air manifold','process','header',[.64,.5,.66],[2.3,3.36,-2.45]],
  ['air-pack','CA-P','Assembly and test air manifold','assembly','header',[.64,.5,.66],[3.6,3.36,4.56]],
  ['power-production','EL-P','Production feeder node','process','header',[.64,.5,.66],[1.02,4.48,-4.88]],
  ['power-utilities','EL-U','Utility feeder node','utilities','header',[.64,.5,.66],[-12,4.48,-2.55]],
  ['crossing','X-A','Crossing A','process','crossing',[0,0,0],[2.3,2.8,-4.9]]
];
export const assets = rows.map(([key,tag,label,zone,shape,size,at])=>({id:id(key),tag,label,zone:id(zone),shape,size,at}));
export const byId = Object.freeze(Object.fromEntries(assets.map(asset=>[asset.id,asset])));
export const selection = Object.freeze({crossing:id('crossing'),cell:id('laser')});
export const tray = [[2.3,4.1,-6.6],[2.3,4.1,-3.5]];
export const crossingElevation = Object.freeze({tray:tray[0][1],cooling:byId[selection.crossing].at[1]});
// Navigation aliases, not equipment history or record identity mappings.
export const assetAliases = Object.freeze({'aster:cell':id('laser'),'aster:wash':id('seam-weld'),'aster:line':id('thermal-test'),'aster:machining':id('fab-cooling'),'aster:packaging':id('test-cooling')});
export const tagAliases = Object.freeze({'mc-a':id('laser'),'ws-01':id('seam-weld'),'pk-b':id('thermal-test'),'cl-m':id('fab-cooling'),'cl-p':id('test-cooling')});
export const outageAliases = Object.freeze({machining:'fab-cooling',packaging:'test-cooling'});
export const resolveAsset = key => Object.hasOwn(byId,key) ? key : Object.hasOwn(assetAliases,key) ? assetAliases[key] : null;
export const resolveOutage = (service,key) => service==='cooling' && Object.hasOwn(outageAliases,key) ? outageAliases[key] : key;
const topologies = Object.fromEntries(Object.entries(services).map(([key,value])=>[key,newUtilityTopology(value,byId,id)]));
export function serviceOf(asset) {
  if(asset.shape==='crossing') return 'cooling';
  for(const [key,value] of Object.entries(services)) if([value.source,value.header,...Object.keys(value.branches)].filter(Boolean).some(part=>id(part)===asset.id)) return key;
  return null;
}
export function evaluate(service,outage) {
  if(!Object.hasOwn(services,service)||!services[service].scenarios.some(([key])=>key===outage)) throw new RangeError('Unknown service or outage.');
  const {endpoints,edges}=topologies[service];
  const reached=new Set(outage===services[service].source?[]:[id(services[service].source)]);
  for(const edge of edges) if(reached.has(edge.from)&&edge.to!==id(outage)) reached.add(edge.to);
  const loads=endpoints.map(load=>({...load,supplied:reached.has(load.asset)}));
  return {service,loads,edges:edges.map(edge=>({...edge,id:'aster:'+service+'/'+edge.from+'/'+edge.to,supplied:reached.has(edge.to)})),
    affected:loads.filter(load=>!load.supplied).reduce((sum,load)=>sum+load.amount,0),total:loads.reduce((sum,load)=>sum+load.amount,0)};
}
export function trace(result,active) {
  const target=result.service==='cooling'&&active===selection.crossing?selection.cell:active;
  const path=new Set([target]);
  for(const edge of [...result.edges].reverse()) if(path.has(edge.to)) path.add(edge.from);
  return path;
}
for(const {edges,endpoints} of Object.values(topologies)) {
  for(const edge of edges){edge.points.forEach(Object.freeze);Object.freeze(edge.points);Object.freeze(edge);}
  for(const load of endpoints){Object.freeze(load.path);Object.freeze(load);}
}
for(const collection of [zones,aisles,assets,tray]){
  for(const item of collection){for(const value of Object.values(item))if(Array.isArray(value))Object.freeze(value);Object.freeze(item);}
  Object.freeze(collection);
}
