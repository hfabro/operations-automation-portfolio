import assert from 'node:assert/strict';
import {test} from 'node:test';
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
 for(const href of ['?role=bogus','?role=finance&role=all','?role=finance&other=1','#%zz','#%3Cscript%3E',base+'business-intelligence/finance-resolution.html?source=current&request=R',base+'business-intelligence/business-report.html?invoice=R',base+'business-intelligence/connected-journey.html?request=%00',base+'business-intelligence/connected-journey.html?request='+ 'x'.repeat(2049)])assert.equal(resolve(href).kind,'invalid',href);
});
test('external, outside base and non-admitted routes are true exits',()=>{
 for(const href of ['https://other.test/enterprise/','https://example.test/enterprise/',base+'work/industrial-facility/',base+'business-intelligence/policy-review.html',base+'enterprise/executive/extra','javascript:void(0)'])assert.equal(resolve(href).kind,'exit',href);
 assert.throws(()=>routeURL('constructor',base),/Unregistered/);
});
