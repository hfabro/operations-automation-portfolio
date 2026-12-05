import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fixture } from '../../work/workplace-planning/fixture.js';
import { baselineTopology, stageTopology } from '../../work/workplace-planning/topology.js';
import { referenceDesks } from '../../work/workplace-planning/spatial.js';
import { evaluate, evaluateDraft, brief } from '../../work/workplace-planning/model.js';
import { architectureReport, architectureRows } from '../../work/workplace-planning/architecture-report.js';

// Legacy byte comparison is exercised independently against the exact predecessor; avoid maintaining a duplicate report implementation here.
function reportingTests(api){
  const {fixture,baselineTopology,evaluate,evaluateDraft,brief,legacyBrief,architectureRows,stageTopology,referenceDesks}=api;
  const a=evaluate(fixture,fixture.scenario),base=a.options.find(o=>o.id==="reconfigure");
  const draft=(topology,objects=base.objects)=>evaluateDraft(fixture,a,{id:"report-test",baseId:base.id,label:"Reporting test",history:{present:{topology,objects}}});
  const solid={...baselineTopology,divider:{xMm:23500}},open={...solid,divider:{xMm:23500,opening:{startYMm:22500,widthMm:1000}}};
  const names=[],check=(b,msg="assertion failed")=>{if(!b)throw Error(msg)},test=(n,f)=>{try{f();names.push(n)}catch(e){throw Error(n+": "+e.message)}},row=(rows,label)=>rows.find(r=>r[0]===label);
  test("legacy net area and physical chairs not misrepresented",()=>{const r=architectureRows(base,draft(solid));check(row(r,"Modeled partition footprint")[1]==="Not modeled"&&row(r,"Physical meeting chairs")[1]==="Not modeled"&&row(r,"Physical meeting chairs")[2]==="0"&&row(r,"Inherited meeting-seat reference")[1]==="16")});
  test("opening-only area deltas and exact geometry",()=>{const r=architectureRows(draft(solid),draft(open));check(row(r,"Modeled partition footprint")[2]==="1.56 m² (−0.12 m²)"&&row(r,"Area after modeled partition")[2]==="180.44 m² (+0.12 m²)"&&row(r,"meeting-a area after modeled partition")[2]==="90.22 m² (+0.06 m²)"&&row(r,"Internal opening")[2].includes("22500–23500")&&row(r,"Physical meeting chairs")[2]==="0")});
  test("one-millimetre opening delta not rounded away",()=>{const changed={...open,divider:{...open.divider,opening:{startYMm:22500,widthMm:1001}}};const r=architectureRows(draft(open),draft(changed));check(row(r,"Modeled partition footprint")[2].includes("−0.00012 m²")&&row(r,"Internal opening width")[2]==="1001 mm (+1 mm)")});
  test("spine slot move with unchanged count visible",()=>{const changed={...solid,spineOpenings:solid.spineOpenings.map(d=>d.id==="spine-a"?{...d,startXMm:20600}:d)};const r=architectureRows(draft(solid),draft(changed));check(row(r,"Spine openings")[1]===row(r,"Spine openings")[2]&&row(r,"Opening spine-a")[2].includes("20600–21600"))});
  test("merge reports absent rooms and zero partition",()=>{const merged=draft({...solid,divider:null});const r=architectureRows(draft(open),merged);check(row(r,"Meeting rooms")[2]==="1 (−1)"&&row(r,"Modeled partition footprint")[2]==="0 m² (−1.56 m²)"&&row(r,"Room meeting-a")[2]==="Absent"&&row(r,"s2-meeting-ab gross area")[2]==="182 m²")});
  test("brief includes source, geometry, correct physical seating and specialist boundaries",()=>{const o=draft(open,[...base.objects,{id:"report-chair",catalogId:"meeting-chair",spaceId:"meeting-a",x:21,y:23,rotation:0}]),s=brief(fixture,a,o);check(s.includes("180.44 m²")&&s.includes("22500–23500")&&s.includes("Physical meeting chairs | reference: Not modeled | proposal: 1")&&s.includes("larkspur-2026-04-r1")&&s.includes("privacy and acoustics")&&s.includes("not a sealed portable fingerprint")&&!s.includes("Meeting capacity uses the built-in room evidence.")&&o.financial===null)});
  test("room reassignment appears in merged evidence",()=>{const objects=[...base.objects,{id:"report-chair",catalogId:"meeting-chair",spaceId:"meeting-a",x:21,y:23,rotation:0}];const merged=stageTopology(base,{objects,topology:solid},{...solid,divider:null});const r=architectureRows(draft(solid,objects),draft(merged.present.topology,merged.present.objects));check(row(r,"Physical meeting chairs")[1]===row(r,"Physical meeting chairs")[2]&&row(r,"Room s2-meeting-ab")[2].includes("meeting-a, meeting-b"))});
  test("S4 proposed combined geometry admitted by canonical evaluator",()=>{const objects=[...base.objects,...referenceDesks.map((d,i)=>({...d,id:"s4-desk-"+i}))];for(const [id,cx] of [["meeting-a",20.25],["meeting-b",26.75]]){objects.push({id:id+"-table",spaceId:id,catalogId:"meeting-table",x:cx,y:21.5,rotation:0});const coords=[...[-1,0,1].flatMap(dx=>[20.2,22.8].map(y=>[cx+dx,y])),[cx-1.75,21.5],[cx+1.75,21.5]];coords.forEach(([x,y],i)=>objects.push({id:id+"-chair-"+i,spaceId:id,catalogId:"meeting-chair",x,y,rotation:0}));}const o=draft(open,objects);check(o.total===142&&o.shared===90&&o.architecture.meetingSeats===16&&o.gates.find(g=>g.id==="meeting").status==="PASS"&&o.gates.find(g=>g.id==="structure").status==="UNKNOWN"&&o.financial===null)});
  test("admitted imported lineage is separate from current session revision",()=>{
    const o=draft(open);
    const origin="a".repeat(64),parent="b".repeat(64),retained="c".repeat(64);
    const source={imported:{document:{fingerprint:origin,parentFingerprint:parent},ancestry:"verified"},portable:{fingerprint:retained}};
    const s=brief(fixture,a,o,source);
    check(s.includes("Imported origin | "+origin)&&s.includes("Imported parent | "+parent+" | Verified at import")&&s.includes("Retained portable reference (not asserted current) | "+retained)&&s.includes("not a sealed portable fingerprint"));
    const unknown=brief(fixture,a,o,{imported:{document:{fingerprint:origin,parentFingerprint:parent},ancestry:"unverified"}});
    check(unknown.includes("Unavailable at import"));
  });
  return names;
}

test('Architectural report projection and combined geometry', () => {
  assert.equal(reportingTests({fixture,baselineTopology,evaluate,evaluateDraft,brief,architectureRows,stageTopology,referenceDesks}).length,9);
});

test('The screen summary and grouped report cover every evidence row once', () => {
  const analysis = evaluate(fixture, fixture.scenario);
  const base = analysis.options.find(option => option.id === 'reconfigure');
  const topology = { ...baselineTopology, divider: null, spineOpenings: [baselineTopology.spineOpenings[0]] };
  const proposal = evaluateDraft(fixture, analysis, {
    id: 'merged-review', label: 'Merged review', baseId: base.id,
    history: { present: { objects: base.objects, topology } }
  });
  const report = architectureReport(base, proposal);
  const shown = [...report.summary, ...report.groups.flatMap(([, rows]) => rows)];
  assert.deepEqual(shown.map(row => row.key).sort(), report.rows.map(row => row.key).sort());
  const lookup = new Map(shown.map(row => [row.key, row.proposal]));
  assert.equal(lookup.get('shell'), '1200 m²');
  assert.equal(lookup.get('chairShort'), '16');
  assert.equal(lookup.get('roomShort'), '1');
  assert.equal(lookup.get('opening-spine-a-change'), 'Room assignment changed');
  assert.equal(lookup.get('opening-spine-b-change'), 'Removed opening');
  assert.equal(lookup.get('room-s2-meeting-ab-change'), 'Added logical slot');
  assert.equal(lookup.get('room-meeting-a-change'), 'Removed logical slot');
});
