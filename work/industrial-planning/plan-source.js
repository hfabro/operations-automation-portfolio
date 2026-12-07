// Independent conceptual area partition. Fixed-point coordinates in tenths of feet; y increases north.
const rectangle = (id, label, left, right, bottom, top) => Object.freeze({ id, label, left, right, bottom, top });
const rects = rows => Object.freeze(rows.map(row=>rectangle(...row)));
export const geometry = Object.freeze({
  coordinateUnit: 'tenth-foot',
  shell: rectangle('shell','Conceptual study boundary',0,1200,0,900),
  zones: rects([
    ['production','Production',0,840,0,360], ['wip','WIP staging',240,460,480,900],
    ['raw','Raw materials',0,240,480,900], ['finished','Finished goods',460,660,480,900],
    ['warehouse','Shared warehouse',660,960,480,900], ['utilities','Utilities',840,1200,0,120],
    ['office','Office',960,1200,480,720], ['support','Employee support',960,1200,720,900],
    ['circulation','Circulation',0,1200,360,480], ['restricted','Restricted',840,1200,120,180],
    ['unallocated','Unallocated',840,1200,180,360]
  ]),
  envelopes: rects([
    ['M1','M1 cutting cell',20,200,0,140], ['M2','M2 flexible cut/form',250,450,0,140],
    ['M3','M3 forming cell',510,690,0,140], ['M4','M4 edge finishing',20,180,220,350],
    ['M5','M5 inspection/pack',250,390,220,340], ['M6','M6 inspection/pack',510,650,220,340]
  ]),
  components: rects([
    ['free-a','West component',840,1020,180,360], ['free-b','East component',1020,1200,180,360]
  ]),
  addition: Object.freeze({ id: 'M7', width: 200, depth: 220, transportWidthFt: 8.5, openingWidthFt: 8 })
});
export const areaHundredths = ({ left, right, bottom, top }) => (right - left) * (top - bottom);
export const areaFt2 = rectangle => areaHundredths(rectangle) / 100;
