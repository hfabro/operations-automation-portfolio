import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import factoryBootstrapPath from '../factory-bootstrap-path.cjs';
import {factoryRoutes,resolveFactoryTarget,routeURL} from '../../scripts/factory-routes.js';
const base='https://example.test/operations-automation-portfolio/',from=base+'enterprise/executive/';
const resolve=href=>resolveFactoryTarget(href,from,base);
test('all fifteen closed routes and directory/index aliases map to canonical direct paths',()=>{
 assert.equal(Object.keys(factoryRoutes).length,15);
 for(const [id,route] of Object.entries(factoryRoutes)){
  for(const path of new Set([route.path,route.file])){
   const result=resolve(base+path);assert.equal(result.kind,'route');assert.equal(result.route,id);
   assert.equal(result.historyURL,routeURL(id,base));assert.equal(result.entrySearch,'');
  }
 }
 assert.equal(resolve('../../business-intelligence/connected-journey.html').route,'purchasing');
 assert.equal(resolve('../#sites').fragment,'sites');
});
test('entry identity stays ephemeral; only static section can enter canonical history URL',()=>{
 const invoice=resolve('../../business-intelligence/business-report.html?source=current&invoice=INV%2F1&measure=paid#report-document-detail');
 assert.equal(invoice.kind,'route');assert.equal(invoice.entrySearch,'?source=current&invoice=INV%2F1&measure=paid');
 assert.equal(invoice.historyURL,base+'business-intelligence/business-report.html#report-document-detail');
 const finance=resolve(base+'business-intelligence/finance-resolution.html?source=current&request=REQ-1&checkpoint='+'a'.repeat(64));
 assert.equal(finance.kind,'route');assert.equal(new URL(finance.historyURL).search,'');
 assert.equal(resolve('?role=finance#review-evidence').historyURL,from+'#review-evidence');
});
test('reject unsupported, duplicated, incomplete and malformed parameters before mounting',()=>{
 for(const href of ['?role=bogus','?role=finance&role=all','?role=finance&other=1','#%zz','#%3Cscript%3E',base+'business-intelligence/finance-resolution.html?source=current&request=R',base+'business-intelligence/business-report.html?invoice=R',base+'business-intelligence/connected-journey.html?request=%00',base+'business-intelligence/connected-journey.html?request=R&invoice=I',base+'business-intelligence/connected-journey.html?request='+ 'x'.repeat(2049)])assert.equal(resolve(href).kind,'invalid',href);
});
test('external, outside base and non-admitted routes are true exits',()=>{
 for(const href of ['https://other.test/enterprise/','https://example.test/enterprise/',base+'work/industrial-facility/',base+'business-intelligence/policy-review.html',base+'enterprise/executive/extra','javascript:void(0)'])assert.equal(resolve(href).kind,'exit',href);
 assert.throws(()=>routeURL('constructor',base),/Unregistered/);
});

test('canonical direct entries initialize both policy profiles before capturing purchasing dependencies',()=>{
 for(const path of ['tools/bi-prototype/preview/connected-journey.html','business-intelligence/connected-journey.html','enterprise/executive/index.html']){
  const head=readFileSync(new URL('../../'+path,import.meta.url),'utf8').split('</head>')[0];
  const scripts=[...head.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m=>m[1].split('/').at(-1));
  for(const policy of ['aster-hall-policy.js','aster-stock-policy.js'])for(const dependent of ['document-rules.js','journey-rules.js']){
   assert.ok(scripts.includes(policy)&&scripts.includes(dependent)&&scripts.indexOf(policy)<scripts.indexOf(dependent),path+': '+policy+' must precede '+dependent);
  }
 }
});

import {remainingFactoryRoutes,factoryResetContract,prepareFactoryMount} from '../../scripts/factory-mounted-routes.js';
test('remaining controller adapters cover exactly the twelve admitted routes with scoped reset contracts',async()=>{
 assert.deepEqual([...remainingFactoryRoutes].sort(),Object.keys(factoryRoutes).filter(id=>!['overview','executive','purchasing'].includes(id)).sort());
 for(const id of remainingFactoryRoutes){const contract=factoryResetContract(id);if(['ladder','stock','hall'].includes(id)){assert.equal(typeof contract.key,'string');assert.ok(contract.focus.startsWith('#'));}else assert.equal(contract,null);}
 await assert.rejects(prepareFactoryMount('constructor'),/Unregistered/);
 await assert.rejects(prepareFactoryMount('overview'),/Unregistered/);
 for(const id of remainingFactoryRoutes)assert.equal(typeof await prepareFactoryMount(id),'function');
});

// No retired public entry may provide an alternative persistent journal transport.
const bootstrapURL=new URL(factoryBootstrapPath,base).href;
const entryURL=(path,ref)=>new URL(ref,new URL(path,base)).href;
function requireBootstrap(path,refs){
 assert.equal(refs.length,1,path+' must have exactly one bootstrap entry');
 assert.equal(entryURL(path,refs[0]),bootstrapURL,path+' must resolve to the single exact module identity');
}
test('all former public direct-entry modules delegate to the shared bootstrap',()=>{
 const entries=["business-intelligence/aster-hall-workspace.js","business-intelligence/machine-intelligence.js","business-intelligence/business-report.js","business-intelligence/work-execution.js","business-intelligence/document-inbox.js","business-intelligence/invoice-batch.js","business-intelligence/management-overview.js","business-intelligence/finance-resolution.js","business-intelligence/data-and-methods.js","business-intelligence/showcase.js","business-intelligence/connected-journey.js","enterprise/ladder/ladder.js","enterprise/replenishment/stock.js","enterprise/executive/executive.js"];
 assert.equal(entries.length,14);
 for(const path of entries){
  const source=readFileSync(new URL('../../'+path,import.meta.url),'utf8');
  const match=source.match(/^\/\/ [^\n]+\nimport '(\.{2}\/+(?:\.\.\/)?scripts\/factory-bootstrap\.js[^']*)';\n$/);
  assert.ok(match,path);requireBootstrap(path,[match[1]]);
  assert.doesNotMatch(source,/sessionStorage|localStorage|mount[A-Z]|window\./);
 }
 assert.equal(Object.values(factoryRoutes).length,15);
 for(const route of Object.values(factoryRoutes)){
  const html=readFileSync(new URL('../../'+route.file,import.meta.url),'utf8');
  const refs=[...html.matchAll(/<script type="module" src="([^"]*factory-bootstrap\.js[^"]*)"><\/script>/g)].map(m=>m[1]);
  requireBootstrap(route.file,refs);
 }
});
test('bootstrap identity rejects missing, incorrect, and duplicate versions',()=>{
 const path='enterprise/executive/index.html',good='../../'+factoryBootstrapPath;
 assert.doesNotThrow(()=>requireBootstrap(path,[good]));
 assert.throws(()=>requireBootstrap(path,[good.split('?')[0]]),/single exact module identity/);
 assert.throws(()=>requireBootstrap(path,[good.replace(/v=.*/,'v=wrong')]),/single exact module identity/);
 assert.throws(()=>requireBootstrap(path,[good,good]),/exactly one/);
});
