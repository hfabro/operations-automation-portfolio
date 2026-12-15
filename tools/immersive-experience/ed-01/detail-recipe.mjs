// ED-01B isolated surface-detail study; never use on production checkout.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const root=resolve(process.argv[2]??'');
const head=execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(head!=='091f88a94b12cc3e88344c84dc727f84c546dfce')throw Error('Wrong baseline');
const path=resolve(root,'tools/immersive/scene.js');
let source=readFileSync(path,'utf8');
if(execFileSync('git',['-C',root,'hash-object',path],{encoding:'utf8'}).trim()!=='4b2c0d677a57bda9b7c87583c9d213a7b2089fd2')throw Error('Source mismatch');
const edits=[
  [
    "    const base = () => B('iron',0,.065,0,.96,.13,.96);",
    "    // Illustrative equipment surface details only, bounded by the admitted envelope.\n    const detail = (m,x,y,z,sx,sy,sz) => {\n      if(Math.abs(x)+sx/2>.500001 || Math.abs(z)+sz/2>.500001 || y-sy/2<-.000001 || y+sy/2>1.000001) throw Error('Illustrative detail outside asset envelope');\n      B(m,x,y,z,sx,sy,sz);\n    };\n    const base = () => B('iron',0,.065,0,.96,.13,.96);"
  ],
  [
    "        D('green',.39,.948,-.27,.045,.08);\n        break;",
    "        D('green',.39,.948,-.27,.045,.08);\n        // Layered panel seams, trim, handles and nonfunctional hardware marks.\n        for(const z of [-.225,.205]){\n          detail('seam',-.477,.48,z,.008,.60,.35);\n          detail('panel',-.482,.48,z,.009,.574,.325);\n          detail('frame',-.489,.52,z+.119,.014,.105,.014);\n          for(const yy of [.215,.745])for(const zz of [-.145,.145])\n            detail('steel',-.490,yy,z+zz,.008,.012,.012);\n        }\n        for(const x of [-.435,.435])detail('steel',x,.898,0,.025,.009,.89);\n        detail('frame',0,.898,-.438,.88,.009,.021);\n        detail('steel',-.13,.187,.456,.62,.018,.010);\n        detail('iron',-.432,.48,.465,.018,.24,.018);\n        detail('steel',-.432,.48,.480,.015,.15,.018);\n        detail('white',.345,.765,.487,.106,.025,.008);\n        for(const yy of [.24,.72])detail('steel',.444,yy,.489,.012,.012,.009);\n        break;"
  ],
  [
    "        control(.17,.38,.60);\n        break;",
    "        control(.17,.38,.60);\n        for(const z of [-.24,.17]){\n          detail('frame',-.463,.432,z,.009,.57,.32);\n          detail('teal',-.469,.432,z,.008,.544,.296);\n          detail('iron',-.476,.50,z+.107,.012,.095,.018);\n          for(const yy of [.19,.67])for(const zz of [-.13,.13])\n            detail('steel',-.476,yy,z+zz,.009,.015,.013);\n        }\n        for(const x of [-.405,.105])detail('frame',x,.463,.379,.023,.515,.015);\n        for(const yy of [.205,.721])detail('steel',-.15,yy,.379,.51,.022,.013);\n        detail('frame',-.15,.463,.381,.018,.49,.014);\n        detail('white',-.28,.745,.365,.14,.025,.01);\n        detail('iron',.335,.11,-.10,.22,.11,.31);\n        D('iron',.335,.26,-.10,.30,.026);\n        D('iron',.335,.76,-.10,.30,.026);\n        break;"
  ]
];
for(const [from,to] of edits){if(source.split(from).length!==2)throw Error('Recipe anchor');source=source.replace(from,to)}
writeFileSync(path,source);
console.log('Applied ED-01B bounded equipment surface-detail recipe');
