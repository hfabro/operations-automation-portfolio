import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const [stage,rollback]=process.argv.slice(2);
const dir='enterprise/production-pilot/customer-delivery/';
const read=(root,path)=>readFileSync(join(root,path));
const raw=read(rollback,'manifest.json'), before=JSON.parse(raw);
const after=JSON.parse(read(stage,'manifest.json'));
assert.equal(createHash('sha256').update(raw).digest('hex'),'f64a49d14e6be67dfed7c71a865aec6acfe4b907a2913a98d97543fa2a1168c6');
assert.deepEqual([before.fileCount,before.htmlPages,after.fileCount,after.htmlPages],[378,61,381,62]);
assert.deepEqual(after.omittedToolHtml,before.omittedToolHtml);
assert.equal(after.omittedToolHtml.length,20);
assert.ok(after.files.every(x=>!x.path.startsWith('tools/')));
const old=new Map(before.files.map(x=>[x.path,x.sha256])), next=new Map(after.files.map(x=>[x.path,x.sha256]));
const added=[...next.keys()].filter(p=>!old.has(p)), removed=[...old.keys()].filter(p=>!next.has(p));
const changed=[...old.keys()].filter(p=>next.has(p)&&old.get(p)!==next.get(p));
assert.deepEqual(added,['index.html','model.mjs','view.mjs'].map(f=>dir+f));
assert.deepEqual(changed,['enterprise/catalog-v1.json','enterprise/production-pilot/delivery-risk/index.html']);
assert.deepEqual(removed,[]);
for(const name of ['model.mjs','view.mjs'])
 assert.deepEqual(read(stage,'site/'+dir+name),readFileSync(new URL('../../aster-enterprise/production-pilot/customer-delivery/'+name,import.meta.url)));
assert.match(read(stage,'site/'+dir+'index.html').toString(),/<meta name="robots" content="noindex, nofollow">/);
assert.ok(!read(stage,'site/sitemap.xml').includes(dir));
assert.equal((read(stage,'site/enterprise/production-pilot/delivery-risk/index.html').toString().match(/href="\.\.\/customer-delivery\/"/g)??[]).length,1);
console.log(JSON.stringify({revision:after.revision,tree:after.tree,policy:after.allowlistSha256,payload:after.payloadSha256,
 rollback:before.revision,rollbackPayload:before.payloadSha256,added,changed,removed,unchanged:old.size-changed.length},null,2));
