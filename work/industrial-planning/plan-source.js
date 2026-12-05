// Fixed-point coordinates in tenths of feet, with y increasing north.
const rectangle = (id, label, left, right, bottom, top) => Object.freeze({ id, label, left, right, bottom, top });
const row = ([id, label, bottom, top]) => rectangle(id, label, 0, 1000, bottom, top);
const strips = [
  ['production','Production',0,240], ['wip','WIP staging',240,310], ['raw','Raw materials',310,380],
  ['finished','Finished goods',380,445], ['warehouse','Shared warehouse',445,520], ['utilities','Utilities',520,565],
  ['office','Office',565,645], ['support','Employee support',645,690], ['circulation','Circulation',690,820],
  ['restricted','Restricted',820,850], ['unallocated','Unallocated',850,1000]
];
export const geometry = Object.freeze({
  coordinateUnit: 'tenth-foot',
  shell: rectangle('shell','Conceptual study boundary',0,1000,0,1000),
  zones: Object.freeze(strips.map(row)),
  envelopes: Object.freeze([['M1',0,90],['M2',100,200],['M3',210,305],['M4',320,430],['M5',440,520],['M6',530,610]]
    .map(([id,left,right]) => rectangle(id,id,left,right,0,200))),
  components: Object.freeze([
    rectangle('free-a','West component',0,300,850,1000), rectangle('free-b','Central component',300,650,850,1000),
    rectangle('free-c','East component',650,1000,850,1000)
  ]),
  addition: Object.freeze({ id: 'M7', width: 200, depth: 300, transportWidthFt: 9, openingWidthFt: 8 })
});
export const areaHundredths = ({ left, right, bottom, top }) => (right - left) * (top - bottom);
export const areaFt2 = rectangle => areaHundredths(rectangle) / 100;
