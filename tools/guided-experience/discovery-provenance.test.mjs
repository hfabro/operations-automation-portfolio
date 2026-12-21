import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {revision as hallRevision} from '../../work/industrial-facility/model.js';
import {groups} from '../plant-hub-markup.mjs';
import * as ladder from '../../scripts/ladder-assurance.mjs';
const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('directory illustration preserves native group provenance and editorial links reach the native directory',()=>{
 const svg=read('assets/showcase/decision-directory.svg');
 assert.equal(groups.length,3);
 for(const group of groups)assert.ok(svg.includes(group.title),group.title);
 assert.ok(svg.includes('no shared journal or record creation'));
 for(const [file,prefix] of [['index.html',''],['work/index.html','../']]){
  const html=read(file);
  assert.ok(html.includes('href="'+prefix+'demos/plant-operations-hub/"'),file);
  assert.ok(!html.includes('assets/showcase/decision-directory.svg'),file);
  assert.ok(!html.includes('assets/showcase/facilities.webp'),file);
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
 const home=read('index.html'),work=read('work/index.html');
 assert.match(home,/href="demos\/ladder-inspection\/"/);
 assert.match(work,/href="\.\.\/work\/ladder-inspection\/"/);
 assert.match(work,/href="\.\.\/demos\/ladder-inspection\/"/);
 for(const html of [home,work]){
  assert.ok(!html.includes('assets/showcase/ladder-assurance.svg'));
  assert.ok(!html.includes('assets/showcase/ladder.webp'));
 }
 assert.ok(!home.includes('Implemented workflow recreation'));
 assert.ok(!home.includes('one campus portal'));
});

test('hall hero is the exact native browser capture from the accepted independent hall',()=>{
 assert.equal(hallRevision,'aster-hall-r2');
 const bytes=readFileSync(new URL('../../assets/showcase/aster-hall-r2.jpg',import.meta.url));
 assert.equal(bytes.length,83631);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'b2d8c8f7038ae1f0949a96358d9f6d43596934b23e7a05336f2bf6525e163fd7');
 const home=read('index.html');
 assert.match(home,/href="enterprise\/living-plant\/"/);
 assert.match(home,/data-source="assets\/showcase\/portfolio-film-home\.mp4\?v=3ddfccd4ec15e7a8"/);
 assert.doesNotMatch(home,/assets\/showcase\/(?:aster-hall-r2\.jpg|aster-works\.webp)/);
 for(const [path,prefix] of [['enterprise/index.html','../'],['tools/aster-enterprise/build.mjs','../']]){
  const html=read(path);assert.ok(html.includes('src="'+prefix+'assets/showcase/aster-hall-r2.jpg" width="967" height="553"'),path);assert.ok(!html.includes('assets/showcase/aster-works.webp'),path);
 }
});
