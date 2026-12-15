// ED-01 isolated study only: never run against the production checkout.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const root=resolve(process.argv[2]??'');
const head=execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(head!=='091f88a94b12cc3e88344c84dc727f84c546dfce')throw Error('Expected exact baseline checkout, got '+head);
const path=resolve(root,'tools/immersive/scene.js');
let source=readFileSync(path,'utf8');
const blob=execFileSync('git',['-C',root,'hash-object',path],{encoding:'utf8'}).trim();
if(blob!=='4b2c0d677a57bda9b7c87583c9d213a7b2089fd2')throw Error('Baseline scene source mismatch');
const edits=[
  [
    "  HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,",
    "  HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,\n  DataTexture, EquirectangularReflectionMapping, LinearFilter, SRGBColorSpace,"
  ],
  [
    "const palette = {",
    "// ED-01 study: deterministic material finishes and analytical studio reflection field.\nconst palette = {"
  ],
  [
    "  const paint = Object.fromEntries(Object.entries(palette).map(([key, color]) => [\n    key, new MeshStandardMaterial({ color, roughness: key === 'screen' ? .32 : .76,\n      metalness: ['steel','iron','vents','frame'].includes(key) ? .32 : .04 })\n  ]));",
    "  const finishes = {\n    slab:[.86,0], concrete:[.92,0], seam:[.94,0], epoxy:[.48,.02],\n    blueFloor:[.48,.02], aisle:[.63,0], yellow:[.46,.04], white:[.57,.02],\n    panel:[.36,.05], steel:[.32,.67], iron:[.52,.35], rubber:[.91,0],\n    orange:[.39,.04], teal:[.35,.05], glass:[.19,.22], screen:[.24,.08],\n    green:[.39,.02], vents:[.43,.56], red:[.42,.04], parcel:[.88,0],\n    frame:[.39,.49], wall:[.84,0], sky:[.28,.07], door:[.48,.23]\n  };\n  const paint = Object.fromEntries(Object.entries(palette).map(([key, color]) => {\n    const [roughness,metalness] = finishes[key] ?? [.76,.04];\n    return [key,new MeshStandardMaterial({ color,roughness,metalness })];\n  }));"
  ],
  [
    "export const sceneRevision = 'aster-hall-r2';",
    "// Reproducible bounded, non-photographic reflection field; no remote image or geometry.\nfunction studioReflection() {\n  const width=256,height=128,bytes=new Uint8Array(width*height*4);\n  const panels=[\n    {az:-1.12,el:.69,w:.38,h:.24,strength:.67},\n    {az:1.75,el:.50,w:.58,h:.32,strength:.46},\n    {az:0.18,el:1.18,w:.76,h:.20,strength:.36}\n  ];\n  for(let y=0;y<height;y++) for(let x=0;x<width;x++){\n    const az=(x+.5)/width*2*Math.PI-Math.PI;\n    const el=((y+.5)/height-.5)*Math.PI;\n    const sky=Math.max(0,Math.sin(el));\n    let light=.24+.26*sky;\n    for(const p of panels){\n      const da=Math.atan2(Math.sin(az-p.az),Math.cos(az-p.az));\n      light+=p.strength*Math.exp(-.5*((da/p.w)**2+((el-p.el)/p.h)**2));\n    }\n    const i=4*(y*width+x);\n    bytes[i]=Math.round(255*Math.min(1,light*.96));\n    bytes[i+1]=Math.round(255*Math.min(1,light));\n    bytes[i+2]=Math.round(255*Math.min(1,light*1.04));\n    bytes[i+3]=255;\n  }\n  const texture=new DataTexture(bytes,width,height);\n  texture.mapping=EquirectangularReflectionMapping;\n  texture.colorSpace=SRGBColorSpace;\n  texture.minFilter=texture.magFilter=LinearFilter;\n  texture.needsUpdate=true;\n  return texture;\n}\n\nexport const sceneRevision = 'aster-hall-r2';"
  ],
  [
    "  let renderer;\n  let observer;",
    "  let renderer;\n  let environment;\n  let observer;"
  ],
  [
    "    renderer?.dispose();",
    "    scene.environment=null;\n    environment?.dispose();\n    renderer?.dispose();"
  ],
  [
    "    renderer.toneMappingExposure = 1.29;",
    "    renderer.toneMappingExposure = 1.20;\n    environment=studioReflection();\n    scene.environment=environment;\n    scene.environmentIntensity=.58;"
  ],
  [
    "    const sunlight = new DirectionalLight(0xffead5,2.6);",
    "    const sunlight = new DirectionalLight(0xfff1e4,2.85);"
  ],
  [
    "    const rim = new DirectionalLight(0xa5dfff,1.35);",
    "    const rim = new DirectionalLight(0xc5e3ff,1.12);"
  ],
  [
    "    scene.add(new HemisphereLight(0xdff4ff,0x73716e,1.8),sunlight,rim);",
    "    scene.add(new HemisphereLight(0xe6f3ff,0x8d8277,1.25),sunlight,rim);"
  ]
];
for(const [from,to] of edits){if(source.split(from).length!==2)throw Error('Missing/ambiguous recipe anchor');source=source.replace(from,to)}
writeFileSync(path,source);
console.log('Applied ED-01 material and analytical reflection recipe to isolated checkout');
