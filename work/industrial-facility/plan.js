import { assets, aisles, selection, serviceOf, site, tray, zones } from './model.js?v=20261207.hallr2';

const ns = 'http://www.w3.org/2000/svg';
function add(parent, tag, attributes, text) {
  const node = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text) node.textContent = text;
  parent.append(node);
  return node;
}
const labels = {
  'aster:crossing': [-9,16,'end'], 'aster:laser': [9,-8,'start'],
  'aster:switchgear': [9,16,'start'], 'aster:test-cooling': [-8,16,'end']
};
const points = (list, project) => list.map(point => project(point).join(',')).join(' ');

export function paintPlan(svg, { angled, active, layer, result, path }) {
  const p = angled
    ? ([x, y, z]) => [320 + x * 17 - z * 7, 179 + x * 4 + z * 11 - y * 19]
    : ([x, , z]) => [320 + x * 20, 181 + z * 18];
  const rect = ([x, z, x2, z2], y = 0) => [[x,y,z],[x2,y,z],[x2,y,z2],[x,y,z2]];
  const plot = svg.querySelector('g');
  plot.replaceChildren();
  const shell = [-site.width / 2, -site.depth / 2, site.width / 2, site.depth / 2];
  const polygon = (vertices, className) => add(plot, 'polygon', { points: points(vertices,p), class: className });
  const line = (vertices, className) => add(plot, 'polyline', { points: points(vertices,p), class: className });
  polygon(rect(shell), 'plan-floor');
  for (let x = -12; x < 13; x += 2) line([[x,0,-8.45],[x,0,8.45]], 'plan-grid');
  for (let z = -7; z < 8; z += 2) line([[-13.45,0,z],[13.45,0,z]], 'plan-grid');
  for (const aisle of aisles) polygon(rect(aisle), 'plan-aisle');
  for (const zone of zones) {
    polygon(rect(zone.bounds), 'plan-zone');
    const [x,y] = p([zone.bounds[0] + .32, 0, zone.bounds[1] + .55]);
    add(plot, 'text', { x,y, class:'plan-zone-label' }, zone.label.toUpperCase());
  }
  for (const asset of assets.filter(asset => asset.size[0] > 1)) {
    const [x, y, z] = asset.at;
    const [w, h, d] = asset.size;
    const top = rect([x-w/2,z-d/2,x+w/2,z+d/2], y + h);
    if (angled) {
      const bottom = rect([x-w/2,z-d/2,x+w/2,z+d/2], y);
      polygon([top[1],top[2],bottom[2],bottom[1]], 'plan-side');
      polygon([top[2],top[3],bottom[3],bottom[2]], 'plan-side');
    }
    polygon(top, 'plan-machine' + (active === asset.id ? ' plan-picked' : ''));
  }
  if (layer !== 'floor') {
    for (const edge of result.edges) {
      if (angled) line([edge.points[0],...edge.points.slice(1)].map(([x,,z]) => [x,0,z]), 'plan-shadow');
      line(edge.points, 'plan-route' + (path.has(edge.to) ? ' plan-trace' : '') + (edge.supplied ? '' : ' plan-offline'));
    }
    if (layer === 'cooling') line(tray, 'plan-tray');
    if (layer === 'cooling' && angled && active === selection.crossing) {
      const [x,y,z] = assets.find(asset => asset.id === active).at;
      line([[x,y,z],[x,tray[0][1],z]], 'plan-tray plan-offline');
    }
  }
  for (const asset of assets) {
    if (['header','crossing'].includes(asset.shape) && layer !== serviceOf(asset)) continue;
    const [x,y] = p(asset.at.map((value,index) => angled && index === 1 ? value + asset.size[1] : value));
    const group = add(plot,'g',{ class: 'plan-marker' + (asset.id === active ? ' is-picked' : ''), 'data-pick':asset.id });
    const offset = !angled && labels[asset.id] ? labels[asset.id] : [9,-8,'start'];
    add(group,'circle',{ cx:x,cy:y,r:13,class:'plan-touch' });
    add(group,'circle',{ cx:x,cy:y,r:asset.id === active ? 6 : 4 });
    add(group,'text',{ x:x+offset[0],y:y+offset[1], 'text-anchor':offset[2] },asset.tag);
  }
}
