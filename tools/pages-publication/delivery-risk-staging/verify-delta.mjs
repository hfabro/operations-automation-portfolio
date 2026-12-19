import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const disruption='enterprise/production-pilot/disruption/';
export const exercise='enterprise/production-pilot/delivery-risk/';
export const load=dir=>JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
const [stage,rollback]=process.argv.slice(2);
const before=load(rollback),after=load(stage);
assert.equal(before.revision,'ed74b4beaf72b98aaa88894f3804b5e0839d6e26');
assert.equal(before.payloadSha256,'d76f86af918adf4bddb12260d5fc00d4295b115f752fcc55d1d74f28f163d01e');
assert.deepEqual([before.fileCount,before.htmlPages,after.fileCount,after.htmlPages],[375,60,378,61]);
assert.equal(after.omittedToolHtml.length,20);
assert.deepEqual(after.omittedToolHtml,before.omittedToolHtml);
assert.ok(after.files.every(row=>!row.path.startsWith('tools/')));
const old=new Map(before.files.map(row=>[row.path,row]));
const next=new Map(after.files.map(row=>[row.path,row]));
const added=[...next.keys()].filter(path=>!old.has(path));
const removed=[...old.keys()].filter(path=>!next.has(path));
const changed=[...old.keys()].filter(path=>next.has(path)&&next.get(path).sha256!==old.get(path).sha256);
assert.deepEqual(added,['index.html','model.mjs','view.mjs'].map(name=>exercise+name));
assert.deepEqual(changed,['enterprise/catalog-v1.json',disruption+'index.html']);
assert.deepEqual(removed,[]);
const read=path=>readFileSync(join(stage,'site',path),'utf8');
const html=read(exercise+'index.html');
assert.match(html,/<meta name="robots" content="noindex, nofollow">/);
assert.equal(read('sitemap.xml').includes(exercise),false);
assert.match(read('enterprise/catalog-v1.json'),new RegExp(exercise));
assert.equal((read(disruption+'index.html').match(/href="\.\.\/delivery-risk\/"/g)??[]).length,1);
for(const name of ['model.mjs','view.mjs']) {
 const publicBytes=readFileSync(join(stage,'site',exercise,name));
 const authorBytes=readFileSync(new URL('../../aster-enterprise/production-pilot/delivery-risk/'+name,import.meta.url));
 assert.deepEqual(publicBytes,authorBytes);
}
console.log(JSON.stringify({stage:{revision:after.revision,tree:after.tree,payload:after.payloadSha256,policy:after.allowlistSha256},
 rollback:{revision:before.revision,payload:before.payloadSha256,policy:before.allowlistSha256},
 added,changed,removed,unchanged:old.size-changed.length},null,2));
