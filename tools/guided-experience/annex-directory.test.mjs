import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as api from '../plant-hub-markup.mjs';

function registerTests(api,test,assert){
 const {groups,planned,renderPlantHub}=api;
 test("three intent groups and twelve preserved task destinations",()=>{assert.deepEqual(groups.map(g=>g.title),["Report an observation","Execute or review owned work","Inspect decision evidence"]);const links=groups.flatMap(g=>g.links.map(l=>l.href));assert.equal(new Set(links).size,12);assert.deepEqual([...links].sort(),["../facility-leaks/","../service-intake/","../facility-leaks/#admin","../ladder-inspection/","../digital-kanban/","../toolbox-talks/","../ehs-control/","#facilities-calendar","../toolbox-talks/#admin","../ehs-control/#report","../electrical-analytics/","../forklift-fleet/"].sort())});
 test("four independent planned obligations have distinct dates and role owners",()=>{assert.equal(planned.length,4);assert.equal(new Set(planned.map(p=>p.date)).size,4);assert.ok(planned.every(p=>/^2027-02-\d{2}$/.test(p.date)&&p.role&&p.label));assert.ok(Object.isFrozen(planned[0]))});
 test("directory static links and no transactional controls",()=>{const html=renderPlantHub();assert.equal((html.match(/class="portal-link"/g)||[]).length,12);assert.ok(html.includes('id="facilities-calendar"'));assert.ok(html.includes('Opening a link does not create a request'));assert.ok(!/<(?:button|input|form|script)\b/.test(html));assert.equal((html.match(/Planned · execution evidence not recorded/g)||[]).length,4)});
 test("existing application provenance remains explicit",()=>{const html=renderPlantHub();assert.ok(html.includes("Existing workflow examples retain their own disclosed provenance"));assert.ok(html.includes("not a mapped Aster facility"));assert.ok(Object.isFrozen(groups[0].links[0]))});
}
registerTests(api,test,assert);
