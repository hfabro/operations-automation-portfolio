import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { catalog } from './catalog.mjs';
import { byId, evaluate as facility, services, site, zones } from '../../work/industrial-facility/model.js';
import { fixture } from '../../work/workplace-planning/fixture.js';
import { evaluate as plan } from '../../work/workplace-planning/model.js';

const root = new URL('../../', import.meta.url);
const file = path => new URL(path, root);
const read = path => readFileSync(file(path), 'utf8');
const ids = rows => new Set(rows.map(record => record.id));
const require = createRequire(import.meta.url);
const machines = require('../bi-prototype/preview/machine-rules.js');
const samples = require('../bi-prototype/preview/machine-samples.js');
const coding = require('../bi-prototype/preview/coding-rules.js');

test('Version 1 reference identifiers, source authority, relationships and journals are scoped', () => {
  assert.deepEqual([catalog.format, catalog.version, catalog.revision], ['aster-enterprise-catalog', 1, 'cf02-runtime-r1']);
  const { company, sites, entities, families, journals, workflow } = catalog;
  assert.deepEqual(journals.find(journal=>journal.id==='theme'),{id:'theme',type:'memory',key:null,owner:'scripts/app.js',writes:'Temporary document appearance override; fresh entry follows system appearance.'});
  assert.ok(journals.every(journal=>journal.type==='memory'),'Catalog declares no browser-persistent journal');
  assert.equal(company.kind, 'fictional-manufacturer');
  assert.equal(company.industry.name, 'Industrial air filtration and dust collection');
  assert.equal(company.industry.products.length, 4);
  assert.equal(new Set(company.industry.products).size, 4);
  assert.match(company.industry.scope, /independent demonstrations retain their declared source scopes/);
  const references = [company, ...sites, ...entities, workflow];
  const familyIds = ids(families);
  const journalIds = ids(journals);
  const siteIds = ids(sites);
  assert.equal(ids(references).size, references.length);
  assert.equal(familyIds.size, families.length);
  assert.equal(journalIds.size, journals.length);
  const parents = new Map(entities.map(record => [record.id, record.parentId]));
  const stored = journals.filter(journal => journal.key !== null);
  assert.equal(new Set(stored.map(journal => journal.key)).size, stored.length);
  for (const journal of journals) assert.ok(existsSync(file(journal.owner)), journal.owner);
  for (const record of [...sites, ...entities]) {
    assert.ok(record.id.startsWith(company.id + ':'));
    assert.equal(record.status, 'confirmed');
    assert.ok(record.sourceRefs.length > 0);
    for (const ref of record.sourceRefs) {
      const family = families.find(entry => entry.id === ref.family);
      assert.ok(family);
      const siteId = record.companyId ? record.id : parents.get(record.parentId) ?? record.parentId;
      assert.equal(family.siteId, siteId);
      assert.ok(ref.localId && ref.snapshot);
      assert.ok(ref.effectiveFrom === null || /^\d{4}-\d{2}-\d{2}$/.test(ref.effectiveFrom));
    }
  }
  for (const reference of sites) {
    assert.equal(reference.companyId, company.id);
    assert.equal(reference.relationship, 'fictional-affiliation');
  }
  const parentKinds = new Map([...sites.map(s => [s.id, 'site']), ...entities.map(e => [e.id, e.kind])]);
  for (const record of entities) {
    assert.equal(record.relationship, 'shared-reference');
    assert.equal(parentKinds.get(record.parentId), record.kind === 'floor' ? 'building' : 'site');
  }
  for (const family of families) {
    assert.ok(family.grain && family.scope && family.authority.length > 0);
    assert.equal(family.mapping === 'confirmed', siteIds.has(family.siteId));
    assert.ok(family.authority.every(path => existsSync(file(path))), family.id);
    assert.ok(family.journals.every(id => journalIds.has(id)), family.id);
    assert.ok(family.dependencies.every(id => familyIds.has(id) && id !== family.id), family.id);
  }
  assert.equal(families.find(family => family.id === 'p2p-research').mapping, 'external-research');
  assert.deepEqual(families.find(family => family.id === 'enterprise').journals, []);
  const annex=families.find(family=>family.id==='hub-services');
  assert.equal(annex.siteId,null);assert.equal(annex.mapping,'unmapped');
  assert.deepEqual(annex.journals,['demo-memory']);
  assert.ok(annex.authority.includes('scripts/annex-workflows.mjs'));
  assert.ok(annex.authority.includes('tools/plant-hub-markup.mjs'));
  assert.ok(!annex.authority.includes('scripts/operations-systems.js'));
  assert.deepEqual(catalog.routes.filter(route=>route.family==='hub-services').map(route=>route.url),['demos/plant-operations-hub/','demos/service-intake/','demos/facility-leaks/']);
  const qa=families.find(family=>family.id==='training-safety');
  assert.equal(qa.siteId,null);assert.equal(qa.mapping,'unmapped');assert.deepEqual(qa.journals,['demo-memory']);
  assert.ok(qa.authority.includes('demos/compliance-workflow/independent-fixture.js'));
  assert.ok(qa.authority.includes('demos/compliance-workflow/model.js'));
  assert.ok(!qa.authority.includes('demos/compliance-workflow/demo-data.js'));
  assert.ok(qa.authority.includes('scripts/environmental-controls.mjs'));
  assert.ok(qa.authority.includes('scripts/learning-assurance.mjs'));
  assert.ok(!qa.authority.includes('scripts/workflow-recreations.js'));
  assert.ok(!qa.authority.includes('scripts/operations-data.js'));
  assert.ok(qa.scenarios.includes('Environmental control occurrences EC-FX-01 through EC-FX-03'));
  assert.equal(workflow.siteId, 'aster-enterprise:lakeside');
  assert.ok(workflow.steps.every(step => Object.hasOwn(catalog.levels, step.level)));
});

const asFile = url => url === '' || url.endsWith('/') ? url + 'index.html' : url;

test('Every existing public HTML route is audited and native launches resolve to exact local targets', () => {
  const otherPages = execFileSync('git', ['ls-files', '-z', '--', '*.html'], { cwd:fileURLToPath(root), encoding:'utf8' })
    .split('\0').filter(path => path && !path.startsWith('tools/') && path !== 'enterprise/index.html');
  const routes = new Set(catalog.routes.map(row => row.url));
  assert.equal(routes.size, catalog.routes.length);
  const audit = catalog.routes.filter(row => row.url !== 'enterprise/').map(row => asFile(row.url)).sort();
  assert.deepEqual(audit, otherPages.sort());
  assert.ok(routes.has('enterprise/'));
  for(const [url,id] of [['demos/contractor-intake/','contractor-intake'],['demos/condition-to-action/','condition-to-action'],['work/facility-utility-tracing/review.html','continuity-review']]) {
    assert.equal(catalog.routes.find(row=>row.url===url)?.family,id);
    const source=catalog.families.find(row=>row.id===id);
    assert.equal(source.mapping,'unmapped'); assert.equal(source.siteId,null);
    assert.deepEqual(source.journals,['demo-memory']); assert.deepEqual(source.dependencies,[]);
  }
  const { sites, workflow, roles } = catalog;
  for (const link of [...sites.map(entry=>entry.link), workflow.start, workflow.review, workflow.methods, ...workflow.steps, ...roles]) {
    assert.ok(/^(?:work|demos|smart-factory|business-intelligence)\//.test(link.url), link.url);
    const [pathAndQuery, fragment] = link.url.split('#');
    const [path] = pathAndQuery.split('?');
    assert.ok(routes.has(path), path);
    if (fragment) assert.ok(read(asFile(path)).includes('id="' + fragment + '"'), link.url);
  }
  assert.equal(workflow.steps[2].url, 'business-intelligence/business-report.html?source=current&measure=paid#financial-heading');
  assert.equal(workflow.steps[4].url, 'business-intelligence/management-overview.html?source=current#work-heading');
});

test('Source oracles retain hall utilities, workplace identity and occupancy, and the governed Lakeside lineage', () => {
  const [hall, workplace, lakeside] = catalog.sites.map(entry => entry.sourceRefs[0]);
  assert.deepEqual([site.id, site.width, site.depth], [hall.localId, 27, 17]);
  assert.equal(hall.snapshot,'aster-hall-r2');
  assert.equal(catalog.routes.find(row=>row.url==='work/facility-utility-tracing/').family,'facility-legacy-trace');
  assert.equal(catalog.families.find(row=>row.id==='facility-legacy-trace').siteId,null);
  assert.deepEqual(['cooling','air','power'].map(kind=>facility(kind, services[kind].scenarios[0][0]).total), [50, 42, 103]);
  assert.deepEqual([workplace.localId, workplace.snapshot, workplace.effectiveFrom],
    [fixture.campus.id, fixture.snapshots[0].id, fixture.referenceDate]);
  assert.deepEqual(catalog.entities.slice(0,2).map(item => item.sourceRefs[0].localId), [fixture.building.id, fixture.floor.id]);
  const evaluation = plan(fixture, fixture.scenario);
  assert.deepEqual(evaluation.options.map(option=>option.total), [120, 136, 144, 160]);
  assert.equal(evaluation.options[0].gross, 1200);
  assert.equal(evaluation.observation.utilization, 275/360);
  const observation = samples.snapshot();
  assert.deepEqual([observation.id, observation.start, observation.end],
    ['SYN-MACHINE-1','2026-11-15T08:00:00.000Z','2026-11-15T08:30:00.000Z']);
  const pump = machines.assets.find(asset=>asset.id === 'PUMP-04');
  const master = coding.master();
  assert.deepEqual([pump.site, pump.workOrder, pump.itemId, pump.purposeId],
    [lakeside.localId,'WO-413','ITEM-PUMP','WORK-REPAIR']);
  assert.deepEqual([master.version, master.evaluationDate], [lakeside.snapshot,lakeside.effectiveFrom]);
  assert.equal(master.assets[pump.id], lakeside.localId);
  assert.deepEqual(catalog.entities.filter(item=>item.parentId===catalog.sites[2].id).map(item=>item.sourceRefs[0].localId), [pump.id,pump.workOrder]);
  const compressor = catalog.entities.find(item => item.id === catalog.hallService.assetId);
  assert.equal(compressor.parentId, catalog.sites[0].id);
  assert.equal(byId[compressor.sourceRefs[0].localId].tag, 'CA-01');
  const ladder = catalog.hallLadder;
  assert.equal(zones.find(zone => zone.id === ladder.zoneRef).label, 'Materials & staging');
  assert.deepEqual(catalog.entities.filter(item => [ladder.assetId, ladder.replacementId].includes(item.id))
    .map(item => [item.parentId, item.sourceRefs[0].localId, item.sourceRefs[0].snapshot]),
  [[ladder.siteId, 'ASTER-LAD-01', ladder.source], [ladder.siteId, 'ASTER-LAD-02', ladder.source]]);
  const standalone=catalog.families.find(item => item.id === 'ladder');assert.equal(standalone.mapping, 'unmapped');assert.ok(standalone.authority.includes('scripts/ladder-assurance.mjs'));assert.deepEqual(standalone.journals,['demo-memory']);assert.ok(!standalone.authority.includes('enterprise/ladder/ladder-case.js'));
  const stock = catalog.hallStock;
  assert.equal(zones.find(zone => zone.id === stock.zoneRef).label, 'Materials & staging');
  assert.equal(catalog.entities.find(item => item.id === stock.stockPointId).sourceRefs[0].localId, 'ASTER-SP-01');
  const fleet=catalog.families.find(item=>item.id==='fleet');assert.equal(fleet.mapping,'unmapped');assert.ok(fleet.authority.includes('scripts/fleet-assurance.mjs'));assert.deepEqual(fleet.journals,['demo-memory']);assert.ok(!fleet.authority.includes('scripts/operations-data.js'));
  const energy=catalog.families.find(item=>item.id==='energy');assert.equal(energy.mapping,'unmapped');assert.ok(energy.authority.includes('scripts/electrical-assurance.mjs'));assert.deepEqual(energy.journals,['demo-memory']);assert.ok(!energy.authority.includes('scripts/operations-data.js'));
  const kanban=catalog.families.find(item => item.id === 'kanban');assert.equal(kanban.mapping,'unmapped');assert.ok(kanban.authority.includes('scripts/kanban-assurance.mjs'));assert.deepEqual(kanban.journals,['demo-memory']);assert.ok(!kanban.authority.includes('enterprise/replenishment/stock-case.js'));
  assert.equal(catalog.industrialStudy.physicalSite,null);
  const planning = catalog.families.find(item => item.id === 'industrial-planning');
  assert.deepEqual([planning.siteId,planning.mapping,planning.dependencies],[null,'unmapped',[]]);
  assert.equal(catalog.journals.find(item => item.id === 'industrial-study-memory').key,null);
});
