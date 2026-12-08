import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {groups} from '../plant-hub-markup.mjs';
import * as ladder from '../../scripts/ladder-assurance.mjs';
const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('directory preview matches the native decision groups and its read-only boundary',()=>{
 const svg=read('assets/showcase/decision-directory.svg');
 assert.equal(groups.length,3);
 for(const group of groups)assert.ok(svg.includes(group.title),group.title);
 assert.ok(svg.includes('no shared journal or record creation'));
 for(const file of ['index.html','work/index.html']){
  const html=read(file);assert.ok(html.includes('assets/showcase/decision-directory.svg'));
  assert.ok(!html.includes('assets/showcase/facilities.webp'));
 }
});

test('ladder preview illustrates a confirmed native critical inspection with unresolved review',()=>{
 const asset=ladder.assets.find(x=>x.id==='LAQ-FX-21'),period=ladder.periods[0];
 const responses=Object.fromEntries(ladder.checklist.map(x=>[x.id,x.options[0]]));
 responses.frame='defect';
 const outcome=ladder.evaluate(responses);
 const p=ladder.prepare(ladder.createSession(),{action:'inspect',assetId:asset.id,period,identity:'qr',tag:asset.tag,responses,evidence:ladder.evidenceFor(asset.id,period,outcome),acknowledged:true});
 assert.equal(p.ok,true);
 const result=ladder.confirm(p.session,p.preview);assert.equal(result.ok,true);
 const record=ladder.recordFor(result.session,asset.id,period);
 assert.equal(ladder.assetState(result.session,asset.id),'Held');
 assert.equal(record.status,'Inspected');
 assert.ok(record.correctiveId&&record.noticeId);
 assert.equal(record.review,null);
 assert.deepEqual(ladder.eligible(result.session,asset.id,period),['review']);
 const svg=read('assets/showcase/ladder-assurance.svg');
 for(const token of [asset.id,period,'Held','Independent review pending','Corrective record generated','Simulated notice generated'])assert.ok(svg.includes(token),token);
 const home=read('index.html');assert.ok(home.includes('assets/showcase/ladder-assurance.svg'));assert.ok(!home.includes('assets/showcase/ladder.webp'));assert.ok(!home.includes('Implemented workflow recreation'));assert.ok(!home.includes('one campus portal'));
});
