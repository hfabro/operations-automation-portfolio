import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const root=new URL('../../',import.meta.url);
export const recoveryPaths=[
  "scripts/operations-data.js",
  "scripts/workflow-contracts.js",
  "scripts/workflow-recreations.js",
  "scripts/operations-systems.js",
  "demos/ladder-inspection/demo-data.js",
  "demos/ladder-inspection/demo.js",
  "demos/digital-kanban/demo-data.js",
  "demos/digital-kanban/demo.js"
];
const bytes=readFileSync(new URL('./legacy-recovery.js',import.meta.url));
const args=process.argv.slice(2);
assert.ok(args.length===0||(args.length===1&&args[0]==='--check'),'Usage: node tools/guided-experience/build-legacy-recovery.mjs [--check]');
for(const path of recoveryPaths){
 const target=new URL(path,root);
 if(args[0]==='--check')assert.deepEqual(readFileSync(target),bytes,path+' differs from canonical recovery source');
 else writeFileSync(target,bytes);
}
console.log('Legacy recovery projections: '+recoveryPaths.length+' exact same-path scripts.');
