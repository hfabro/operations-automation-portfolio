import { fixture } from './fixture.js';
import { structuralProfile } from './topology.js';

// Presentation-only projection of evaluated layouts. No second geometry model or portable state.
function architectureEvidence(layout, structuralProfile, fixture){
  const a=layout.architecture,base=layout.base??layout;
  const source=fixture.layouts.find(l=>l.id===base.id&&l.revision===base.revision);
  if(!source||source.id!=="reconfigure")throw Error("Architecture evidence requires admitted Reconfigure source");
  const legacy=base.spaces.filter(s=>s.kind==="meeting");
  const legacyArea=legacy.reduce((sum,s)=>sum+Math.round(s.w*1000)*Math.round(s.h*1000),0);
  const inherited=legacy.reduce((sum,s)=>sum+s.capacity,0);
  const unavailable="Not modeled";
  const rows=[];
  const add=(key,label,value,unit=null,basis=null)=>rows.push({key,label,value,unit,basis});
  add("source","Built-in source",source.id+" · "+source.revision+" · "+source.snapshot);
  add("scope","Proposal basis",a?"Editable architectural proposal":"Inherited planning reference");
  const area=(key,label,value,basis)=>add(key,label,value,"mm²",basis);
  area("shell","Floor shell (gross)",a?.shellMm2??Math.round(base.gross*1e6),"gross-area");
  area("band","Editable meeting band (gross)",a?.bandMm2??legacyArea,"gross-area");
  area("other","Other zones (gross)",(a?.shellMm2??Math.round(base.gross*1e6))-(a?.bandMm2??legacyArea),"gross-area");
  add("rooms","Meeting rooms",a?.rooms.length??legacy.length,"count","room-count");
  add("spineCount","Spine openings",a?.topology.spineOpenings.length??legacy.filter(s=>s.door).length,"count","spine-count");
  const divider=a?.topology.divider;
  add("divider","Divider state",a?(divider?(divider.opening?"With internal opening":"Solid"):"Merged"):"Built-in boundary");
  add("dividerX","Divider X",a?(divider?.xMm??"Absent"):Math.round(legacy[1].x*1000), "mm",a&&divider?"divider-position":null);
  add("dividerSize","Divider dimensions",a?(divider?structuralProfile.wallThicknessMm+" mm thick · "+structuralProfile.wallHeightMm+" mm nominal height":"Absent"):unavailable);
  area("partition","Modeled partition footprint",a?.partitionMm2??null,"partition-area");
  area("after","Area after modeled partition",a?.areaAfterPartitionMm2??null,"partition-adjusted-area");
  const inner=a?.internalOpening;
  add("internal","Internal opening",a?(inner?`${inner.top}–${inner.bottom} mm Y · ${inner.bottom-inner.top} mm wide`:"Absent"):unavailable);
  add("internalWidth","Internal opening width",a?(inner?inner.bottom-inner.top:"Absent"):unavailable,"mm","internal-width");
  add("internalLinks","Internal room connection",a?(inner?a.edges.filter(e=>e.openingId===inner.id).map(e=>e.from+" ↔ "+e.to).join(", "):"Absent"):unavailable);
  add("approaches","Internal opening approach reserves",a?(inner?a.partitionApproaches.map(p=>`${p.right-p.left} × ${p.bottom-p.top} mm`).join(" / "):"Absent"):unavailable);
  add("inherited","Inherited meeting-seat reference",a?.inheritedSeats??inherited,"count","inherited-seat-reference");
  add("chairs","Physical meeting chairs",a?.meetingSeats??null,"count","physical-chair-count");
  add("chairTarget","Concept chair minimum",fixture.criteria.meetingSeats,"count");
  add("roomTarget","Concept room minimum",fixture.criteria.meetingRooms,"count");
  add("chairShort","Chairs short of concept minimum",a?Math.max(0,fixture.criteria.meetingSeats-a.meetingSeats):null,"count","chair-shortfall");
  add("roomShort","Rooms short of concept minimum",a?Math.max(0,fixture.criteria.meetingRooms-a.rooms.length):null,"count","room-shortfall");
  for(const slot of structuralProfile.spineOpeningSlots){
    const d=a?a.topology.spineOpenings.find(o=>o.id===slot):structuralProfile.baseline.spineOpenings.find(o=>o.id===slot);
    const room=a?a.rooms.find(r=>r.openings.some(o=>o.id===slot))?.id:legacy[structuralProfile.spineOpeningSlots.indexOf(slot)]?.id;
    add("opening-"+slot,"Opening "+slot,d?`${d.startXMm}–${d.startXMm+d.widthMm} mm X · ${d.widthMm} mm wide · ${room}${a?"":" (built-in)"}`:"Absent");
    rows.at(-1).opening = d ? { ...d, room } : null;
  }
  const roomIds=[...new Set([...legacy.map(s=>s.id),...(a?.rooms.map(r=>r.id)??[])])].sort();
  for(const id of roomIds){
    const room=a?.rooms.find(r=>r.id===id),s=layout.spaces.find(s=>s.id===id&&s.kind==="meeting");
    const present=a?!!room:!!s;
    add("room-"+id,"Room "+id,present?(room?`Logical origins: ${room.origins.join(", ")} · ${room.left}, ${room.top} mm`:`Built-in · ${Math.round(s.x*1000)}, ${Math.round(s.y*1000)} mm`):"Absent");
    rows.at(-1).room = present ? { bounds: room ? [room.left, room.top, room.right, room.bottom] : [s.x*1000,s.y*1000,(s.x+s.w)*1000,(s.y+s.h)*1000],
      chairs: room ? s.capacity : null, clear: room?.areaAfterPartitionMm2 } : null;
    area("gross-"+id,id+" gross area",present?(room?.grossMm2??Math.round(s.area*1e6)):"Absent","gross-area");
    area("partition-"+id,id+" modeled partition allocation",room?.partitionMm2??(present?null:"Absent"),"partition-area");
    area("clear-"+id,id+" area after modeled partition",room?.areaAfterPartitionMm2??(present?null:"Absent"),"partition-adjusted-area");
    add("chairs-"+id,id+" physical chairs",room?s.capacity:present?null:"Absent","count","physical-chair-count");
    add("access-"+id,id+" eligible departments",present?(room?.access??s.access).join(", "):"Absent");
  }
  return rows;
}

function formatEvidence(row){
  if(!row||row.value===null)return "Not modeled";
  if(typeof row.value!=="number")return row.value;
  if(row.unit==="mm²")return (row.value/1e6).toFixed(6).replace(/(\.\d*?[1-9])0+$/,"$1").replace(/\.0+$/,"")+" m²";
  return String(row.value)+(row.unit==="mm"?" mm":"");
}

function compareSlot(before, after, type) {
  if (!before && !after) return '';
  if (!before) return type === 'opening' ? 'Added opening' : 'Added logical slot';
  if (!after) return type === 'opening' ? 'Removed opening' : 'Removed logical slot';
  if (type === 'opening') {
    const changes = [
      before.startXMm !== after.startXMm && 'Moved',
      before.widthMm !== after.widthMm && 'Resized',
      before.room !== after.room && 'Room assignment changed'
    ].filter(Boolean);
    return changes.join(' · ') || 'Unchanged';
  }
  const changes = [
    before.bounds.some((value, index) => value !== after.bounds[index]) && 'Room bounds changed',
    before.clear !== undefined && after.clear !== undefined && before.clear !== after.clear && 'Modeled clear area changed',
    before.chairs !== null && after.chairs !== null && before.chairs !== after.chairs && 'Physical chair count changed'
  ].filter(Boolean);
  return changes.join(' · ') || 'No comparable change';
}

function compareEvidence(reference,proposed,structuralProfile,fixture){
  if(!reference.architecture&&!proposed.architecture)return [];
  const prior=architectureEvidence(reference,structuralProfile,fixture),next=architectureEvidence(proposed,structuralProfile,fixture);
  const keys=[...new Set([...prior.map(r=>r.key),...next.map(r=>r.key)])];
  return keys.flatMap(key=>{
    const a=prior.find(r=>r.key===key),b=next.find(r=>r.key===key);
    const valueA=a?formatEvidence(a):"Absent",valueB=b?formatEvidence(b):"Absent";
    let difference="";
    if(a&&b&&a.basis&&a.basis===b.basis&&a.unit===b.unit&&typeof a.value==="number"&&typeof b.value==="number"&&a.value!==b.value){
      const d=b.value-a.value;difference=` (${d>0?"+":"−"}${formatEvidence({...b,value:Math.abs(d)})})`;
    }
    const evidence = [{ key, label: (b??a).label, reference: valueA, proposal: valueB+difference }];
    for (const type of ['opening', 'room']) {
      if (!(a && Object.hasOwn(a, type)) && !(b && Object.hasOwn(b, type))) continue;
      const status = compareSlot(a?.[type], b?.[type], type);
      if (status) evidence.push({ key: key + '-change', label: (b??a).label + ' change', reference: '—', proposal: status });
    }
    return evidence;
  });
}

function proposalBriefLines(layout, draft) {
  if(!layout.architecture)return [];
  const report = architectureReport(layout.base, layout);
  const line = ({ label, reference, proposal }) => label + ' | reference: ' + reference + ' | proposal: ' + proposal;
  const old=new Map(layout.base.objects.map(o=>[o.id,o]));
  const reassignments=layout.objects.filter(o=>old.has(o.id)&&old.get(o.id).spaceId!==o.spaceId);
  const lineage = [];
  // These records come from the native editor's admitted import/export path.
  // Neither a previously imported fingerprint nor an earlier export is asserted to identify current edits.
  const origin = draft?.imported;
  if (origin) {
    lineage.push("Imported origin | " + origin.document.fingerprint);
    lineage.push("Imported parent | " + (origin.document.parentFingerprint ?? "None") + " | " +
      ({ base: "No parent supplied", verified: "Verified at import", unverified: "Unavailable at import" }[origin.ancestry] ?? "Unverified"));
  }
  if (draft?.portable) lineage.push("Retained portable reference (not asserted current) | " + draft.portable.fingerprint);
  return ["","ARCHITECTURAL PROPOSAL | session revision (not a sealed portable fingerprint)",
    ...lineage,
    ...report.summary.map(line),
    ...report.groups.flatMap(([title, rows]) => rows.length ? ['', title.toUpperCase(), ...rows.map(line)] : []),
    ...reassignments.map(o=>o.id+" | Room reassignment: "+old.get(o.id).spaceId+" → "+o.spaceId),
    "Area after modeled partition is not full net usable area. The opening represents a conceptual gap, not an approved door assembly.",
    "Physical chair counts are a planning screen, not approved occupancy. Conceptual connectivity does not establish accessible or safe egress.",
    "Proposal follow-up | Facilities engineering: structure, utilities, accessibility, egress and fire review; workplace planner: room use, seating, privacy and acoustics.",
    "Unpriced architectural proposal. No investment or project authorization.",""];
}

export function architectureReport(reference, proposed) {
  const rows = compareEvidence(reference, proposed, structuralProfile, fixture);
  const byKey = new Map(rows.map(row => [row.key, row]));
  const summary = ['divider', 'internal', 'after', 'chairs'].flatMap(key => byKey.has(key) ? [byKey.get(key)] : []);
  for (const slot of structuralProfile.spineOpeningSlots) {
    const change = byKey.get('opening-' + slot + '-change');
    if (change && change.proposal !== 'Unchanged') summary.push(byKey.get('opening-' + slot), change);
  }
  const headline = new Set(summary.map(row => row.key));
  const groups = [
    ['Floor and planning basis', /^(?:source|scope|shell|band|other|rooms|inherited|chairTarget|roomTarget|chairShort|roomShort)$/],
    ['Partition and openings', /^(?:(?:spineCount|dividerX|dividerSize|partition|internalWidth|internalLinks|approaches)$|opening-)/],
    ['Meeting room evidence', /^(?:room-|gross-|partition-|clear-|chairs-|access-)/]
  ].map(([title, keys]) => [title, rows.filter(row => !headline.has(row.key) && keys.test(row.key))]);
  return { rows, summary, groups };
}

export const evidenceColumns = ({ label, reference, proposal }) => [label, reference, proposal];
export const architectureRows = (reference, proposed) => architectureReport(reference, proposed).rows.map(evidenceColumns);
export const formatArchitectureArea = mm2 => formatEvidence({ value: mm2, unit: 'mm²' });
export const architectureBriefLines = (layout, draft) => proposalBriefLines(layout, draft);
