import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { pilotProfile, select, verifyManifest } from '../manual-gate.mjs';

export const pilot = 'enterprise/production-pilot/';
export const exercise = pilot+'disruption/';
export const rollbackSource = 'e0b24eb5ea7538263a11a30d35787b94c0b8d46c';
export const rollbackPayload = '94d939346e97a1148779b5b794b3ff6f2dec167f2e0139b5adc175e5839f5e43';
const newPaths = ['index.html','model.mjs','preview.css','view.mjs'].map(p=>exercise+p);
const changedPaths = ['enterprise/catalog-v1.json',pilot+'index.html'];
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

export function load(root) {
 const m = JSON.parse(readFileSync(join(root,'manifest.json'),'utf8'));
 assert.equal(m.payloadSha256,sha(JSON.stringify(m.files)));
 assert.equal(m.files.length,m.fileCount);
 for(const row of m.files) {
   const bytes=readFileSync(join(root,'site',row.path));
   assert.equal(bytes.length,row.bytes,row.path);
   assert.equal(sha(bytes),row.sha256,row.path);
 }
 return m;
}

export function compare(stageRoot, rollbackRoot) {
 const stage=load(stageRoot), rollback=load(rollbackRoot);
 verifyManifest(pilotProfile,rollbackSource,rollbackPayload,rollback);
 assert.deepEqual([stage.fileCount,stage.htmlPages],[375,60]);
 assert.deepEqual(stage.omittedToolHtml,rollback.omittedToolHtml);
 assert.equal(stage.omittedToolHtml.length,20);
 assert.notEqual(stage.allowlistSha256,rollback.allowlistSha256);
 assert.throws(()=>select('--pilot-disruption-staging',stage.revision,stage.payloadSha256),/Unreviewed release profile/);
 assert.throws(()=>select(pilotProfile,stage.revision,stage.payloadSha256),/Source commit/);
 const before=new Map(rollback.files.map(x=>[x.path,x])), after=new Map(stage.files.map(x=>[x.path,x]));
 const added=stage.files.filter(x=>!before.has(x.path));
 const removed=rollback.files.filter(x=>!after.has(x.path));
 const changed=stage.files.filter(x=>before.has(x.path)&&before.get(x.path).sha256!==x.sha256);
 assert.deepEqual(added.map(x=>x.path),newPaths);
 assert.deepEqual(removed,[]);
 assert.deepEqual(changed.map(x=>x.path),changedPaths);
 for(const path of newPaths.slice(1)) {
   const source=new URL('../../aster-enterprise/production-pilot/disruption/'+path.split('/').at(-1),import.meta.url);
   assert.deepEqual(readFileSync(join(stageRoot,'site',path)),readFileSync(source),path);
 }
 const file=(root,path)=>readFileSync(join(root,'site',path),'utf8');
 const original=file(rollbackRoot,pilot+'index.html');
 const staged=file(stageRoot,pilot+'index.html');
 const line='    <p><a href="disruption/">Try a disruption after batch release</a></p>\n';
 assert.equal(staged.split(line).length,2);
 assert.equal(staged.replace(line,''),original);
 const html=file(stageRoot,exercise+'index.html');
 assert.match(html,/<meta name="robots" content="noindex, nofollow">/);
 assert.match(html,/<a href="\.\.\/">Back to the Aster Works production pilot<\/a>/);
 assert.doesNotMatch(file(stageRoot,'sitemap.xml'),/production-pilot\/disruption/);
 const readCatalog=root=>JSON.parse(file(root,'enterprise/catalog-v1.json'));
 const oldCatalog=readCatalog(rollbackRoot), nextCatalog=readCatalog(stageRoot);
 const expectedRoute={family:'enterprise',url:exercise};
 assert.deepEqual(nextCatalog.routes.filter(r=>r.url===exercise),[expectedRoute]);
 nextCatalog.routes=nextCatalog.routes.filter(r=>r.url!==exercise);
 assert.deepEqual(nextCatalog,oldCatalog);
 return {
   stage:{revision:stage.revision,tree:stage.tree,policy:stage.allowlistSha256,payload:stage.payloadSha256,
     files:stage.fileCount,pages:stage.htmlPages},
   rollback:{revision:rollback.revision,tree:rollback.tree,policy:rollback.allowlistSha256,payload:rollback.payloadSha256,
     files:rollback.fileCount,pages:rollback.htmlPages},
   added, changed:changed.map(after=>({before:before.get(after.path),after})), removed,
   unchanged:rollback.fileCount-changed.length, toolHtmlExclusions:stage.omittedToolHtml.length,
   reviewedExerciseAssetsByteIdentical:true, stageReleaseEligibility:false,
 };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
 const [stage,rollback,...extra]=process.argv.slice(2);
 assert.ok(stage&&rollback&&!extra.length,'Usage: node verify-delta.mjs STAGE_DIR ROLLBACK_DIR');
 console.log(JSON.stringify(compare(stage,rollback),null,2));
}
