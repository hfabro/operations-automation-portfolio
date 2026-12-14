import { fixture } from './fixture.js';
import { structuralProfile } from './topology.js';
import { connectArchitecture } from './architecture-ui.js';
import { architectureReport, evidenceColumns, formatArchitectureArea } from './architecture-report.js';
import { brief, evaluate, evaluateDraft, money } from './model.js';
import { catalog, changesFrom, isWorkstation, stripDepth, stripY } from './spatial.js';
import { createEditor } from './editor.js?v=20261214.3dfirst';
import { connectExchange, lineageLabel } from './exchange-ui.js';
import { connectRenovation } from './renovation-ui.js';

const get = id => document.getElementById(id);
const form = get('scenario-form');
const map = get('floor-plan');
const layoutControl = get('layout');
const zoneControl = get('zone');
const labels = { dedicated: 'Dedicated', shared: 'Shared', meeting: 'Meeting', support: 'Support',
  circulation: 'Circulation', core: 'Building core' };
const statuses = { PASS: 'Pass', FAIL: 'Blocked', UNKNOWN: 'Review needed', NA: 'Not applicable' };
const short = { admin: 'Admin', engineering: 'Engineering', studio: 'Project studio', commons: 'Shared commons',
  'meeting-a': 'Meet A', 'meeting-b': 'Meet B', support: 'Support', core: 'Core', spine: 'Circulation' };
const n = value => new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(value);
const esc = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const put = (id, value) => { get(id).textContent = value; };
const html = (id, value) => { get(id).innerHTML = value; };
const tag = state => '<span class="plan-state state-' + state.toLowerCase() + '">' + statuses[state] + '</span>';
const options = items => items.map(({ id, label }) => '<option value="' + esc(id) + '">' + esc(label) + '</option>').join('');
const table = (caption, heading, rows) => '<table><caption>' + esc(caption) + '</caption><thead><tr>' +
  heading.map(h => '<th scope="col">' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
  rows.map(row => '<tr><th scope="row">' + esc(row[0]) + '</th>' +
    row.slice(1).map((cell, i) => '<td>' + (heading[i + 1] === 'Status' ? tag(cell) : esc(cell)) + '</td>').join('') +
    '</tr>').join('') + '</tbody></table>';
const labelFor = id => fixture.departments.find(d => d.id === id).label;
const access = zone => zone.access.length === fixture.departments.length ? 'All departments' :
  zone.access.map(labelFor).join(', ') || 'Service access only';
const dims = zone => n(zone.w) + ' × ' + n(zone.h) + ' m';
const schedule = hour => String(hour).padStart(2, '0') + ':00';
const span = (name, value) => '<div><dt>' + esc(name) + '</dt><dd>' + esc(value) + '</dd></div>';

let analysis;
let selected;
let zoneId = 'commons';
const editor = createEditor({ onLayout: showLayout, onZone: showZone, getFocus: () => zoneId, access });

function statement() {
  if (!analysis.next) return { action: 'Revise the brief', reason: 'Every option fails at least one mandatory gate.' };
  const next = analysis.next;
  return { action: next.status === 'UNKNOWN' ? 'Investigate: ' + next.label : 'Review: ' + next.label,
    reason: next.status === 'UNKNOWN'
      ? 'This option clears the modeled failures. Resolve the outstanding specialist reviews before any project approval.'
      : 'This option clears the recorded model gates. Project approval still requires the responsible authority.' };
}

function showZone(value, refreshScene = true) {
  const architecture = selected.architecture;
  const feature = value === 'divider' && architecture?.topology.divider
    ? ['Editable divider', span('Position', architecture.topology.divider.xMm + ' mm X') +
        span('Dimensions', structuralProfile.wallThicknessMm + ' mm thick · ' + structuralProfile.wallHeightMm + ' mm nominal height')]
    : value === 'divider-opening' && architecture?.internalOpening
      ? ['Internal divider opening', span('Position', architecture.internalOpening.top + ' mm Y') +
          span('Width', architecture.topology.divider.opening.widthMm + ' mm')] : null;
  if (feature) {
    zoneId = zoneControl.value = value;
    highlightPlanFocus();
    html('zone-detail', span('Feature', feature[0]) + feature[1]);
    if (refreshScene) editor.paintScene();
    return;
  }
  const zone = selected.spaces.find(s => s.id === value) ?? selected.spaces.find(s => s.id === 'commons');
  zoneId = zone.id;
  zoneControl.value = zone.id;
  highlightPlanFocus();
  const architecturalRoom = architecture?.rooms.find(room => room.id === zone.id);
  html('zone-detail', architecturalRoom ? [
    span('Logical room', architecturalRoom.id),
    span('Dimensions', (architecturalRoom.right - architecturalRoom.left) + ' × ' +
      (architecturalRoom.bottom - architecturalRoom.top) + ' mm'),
    span('Gross area', formatArchitectureArea(architecturalRoom.grossMm2)),
    span('Area after modeled partition', formatArchitectureArea(architecturalRoom.areaAfterPartitionMm2)),
    span('Physical meeting chairs', zone.capacity),
    span('Access', access(zone)),
    span('Spine openings', architecturalRoom.openings.map(opening =>
      opening.id + ' · ' + opening.startXMm + '–' + (opening.startXMm + opening.widthMm) + ' mm X').join(' / '))
  ].join('') : [
    span('Use', labels[zone.kind]), span('Dimensions', dims(zone)), span('Area', n(zone.area) + ' m²'),
    span('Seats', zone.capacity ? zone.capacity + (zone.kind === 'meeting' ? ' meeting' : ' desks') : 'None'),
    span('Access', access(zone)),
    span('Concept entry', zone.door ? (zone.doorEdge === 'north' ? 'North' : 'South') + ' · ' + n(zone.door.width) + ' m' : 'No modeled door')
  ].join(''));
  if (refreshScene) editor.paintScene();
}

function highlightPlanFocus() {
  for (const group of map.querySelectorAll('[data-zone], [data-architecture-focus]')) {
    group.classList.toggle('selected-zone', (group.dataset.architectureFocus ?? group.dataset.zone) === zoneId);
  }
}

function draw(layout, target = map, highlighted = new Set()) {
  const { width, depth } = layout;
  target.setAttribute('viewBox', '-3 -3 ' + (width + 6) + ' ' + (depth + 7));
  const zoneShapes = layout.spaces.map(s => {
    const cy = s.y + s.h / 2;
    const yDoor = s.doorEdge === 'north' ? s.y : s.y + s.h;
    const seats = layout.objects.filter(p => p.spaceId === s.id).map(p => {
      const { width, depth, clearanceWidth, clearanceDepth } = catalog[p.catalogId];
      const desk = isWorkstation(p);
      return '<g class="floor-object ' + (desk ? 'workstation' : 'catalog-object') +
        (highlighted.has(p.id) ? ' changed-desk' : '') + '" data-object="' + esc(p.id) + '" data-catalog="' +
        esc(p.catalogId) + '"' + (desk ? ' data-desk="' + esc(p.id) + '"' : '') + ' data-x="' + p.x + '" data-y="' + p.y +
        '" data-rotation="' + p.rotation + '" transform="translate(' + p.x + ' ' + p.y + ') rotate(' + p.rotation + ')">' +
        '<rect class="desk-envelope" x="' + -clearanceWidth / 2 + '" y="' + -clearanceDepth / 2 +
        '" width="' + clearanceWidth + '" height="' + clearanceDepth + '"/><rect class="desk-hit" x="' + -clearanceWidth / 2 +
        '" y="' + -(desk ? .69 : clearanceDepth / 2) + '" width="' + clearanceWidth +
        '" height="' + (desk ? 1.38 : clearanceDepth) + '"/>' +
        '<rect class="desk-top" x="' + -width / 2 + '" y="' + -depth / 2 +
        '" width="' + width + '" height="' + depth + '" rx=".055"/>' +
        (desk ? '<path class="desk-chair" d="M-.19 .4h.38v.18h-.38z"/>' : '') + '</g>';
    }).join('');
    const strip = s.door ? '<rect class="desk-strip" x="' + s.x + '" y="' + stripY(s) +
      '" width="' + s.w + '" height="' + stripDepth + '"/>' : '';
    const text = s.id === 'meeting-b' && s.kind === 'support' ? 'Files' : (short[s.id] ?? 'Combined meeting');
    const labelY = seats ? s.y + 1.35 : cy;
    const divider = layout.architecture?.topology.divider;
    const meeting = divider && layout.architecture.rooms.find(room => room.id === s.id);
    const adjoining = meeting?.right === divider?.xMm ? s.x + s.w : s.x;
    const outer = adjoining === s.x ? s.x + s.w : s.x;
    const zoneFloor = meeting
      ? '<path class="zone-floor" d="M' + adjoining + ' ' + s.y + 'H' + outer +
        'V' + (s.y + s.h) + 'H' + adjoining + '"/>'
      : '<rect x="' + s.x + '" y="' + s.y + '" width="' + s.w + '" height="' + s.h + '" class="zone-floor"/>';
    return '<g data-zone="' + esc(s.id) + '" class="map-zone map-' + esc(s.kind) + '"><title>' +
      esc(s.name + ' · ' + dims(s)) + '</title>' + zoneFloor + strip + seats +
      (s.door && !layout.architecture?.rooms.some(room => room.id === s.id) ? '<line class="zone-door" x1="' + (s.x + s.door.offset - s.door.width / 2) +
        '" y1="' + yDoor + '" x2="' + (s.x + s.door.offset + s.door.width / 2) + '" y2="' + yDoor + '"/>' : '') +
      '<text x="' + (s.x + s.w / 2) + '" y="' + labelY + '">' + esc(text) + '</text></g>';
  }).join('');
  const left = 'M-2 0H-1 M-1.5 0V' + depth + ' M-2 ' + depth + 'H-1';
  const bottom = 'M0 ' + (depth + 1.2) + 'v1 M0 ' + (depth + 1.7) + 'H' + width +
    ' M' + width + ' ' + (depth + 1.2) + 'v1';
  const solids = layout.architecture?.partitionSolids.map(solid =>
    '<rect class="architecture-divider" data-architecture-focus="divider" x="' + solid.left / 1000 + '" y="' + solid.top / 1000 +
    '" width="' + (solid.right - solid.left) / 1000 + '" height="' + (solid.bottom - solid.top) / 1000 + '"/>').join('') ?? '';
  const openings = layout.architecture?.topology.spineOpenings.map(door =>
    '<line class="zone-door architecture-opening" x1="' + door.startXMm / 1000 + '" y1="16" x2="' +
    (door.startXMm + door.widthMm) / 1000 + '" y2="16"/>').join('') ?? '';
  const internal = layout.architecture?.internalOpening;
  const gap = internal ? '<line class="zone-door architecture-opening" data-opening="' + internal.id +
    '" data-architecture-focus="divider-opening" x1="' + (internal.left + internal.right) / 2000 + '" x2="' + (internal.left + internal.right) / 2000 +
    '" y1="' + internal.top / 1000 + '" y2="' + internal.bottom / 1000 + '"><title>Internal divider opening</title></line>' : '';
  target.innerHTML = zoneShapes + solids + openings + gap + '<path class="map-dimension" d="' + left + ' ' + bottom +
    '"/><text class="map-measure" transform="translate(-1.7 ' + depth / 2 +
    ') rotate(-90)">' + depth + ' m</text><text class="map-measure" x="' + width / 2 +
    '" y="' + (depth + 3.1) + '">' + width + ' m</text>' + (target === map ? '<g id="plan-ghost"></g>' : '');
}

function showLayout(id) {
  const draft = editor.find(id);
  selected = draft ? evaluateDraft(fixture, analysis, draft) : analysis.options.find(l => l.id === id);
  editor.layouts(fixture.layouts);
  layoutControl.value = id;
  draw(selected);
  put('floor-caption', selected.label + ' · ' + selected.revision + ' · ' + n(selected.gross) +
    ' m² gross · Select an object here or in the Furniture editor.');
  put('scene-caption', selected.architecture ? 'Reconfigure architecture · Conceptual wall heights and unpriced openings.' : selected.base ? 'Draft geometry · editable meeting and support furniture. Walls are illustrative.' :
    'Architectural concept · wall heights and room furnishings are illustrative.');
  put('layout-note', selected.note);
  const focusChoices = selected.spaces.map(s => ({ id: s.id, label: s.name }));
  if (selected.topology?.divider) focusChoices.push({ id: 'divider', label: 'Editable divider' });
  if (selected.architecture?.internalOpening) focusChoices.push({ id: 'divider-opening', label: 'Internal divider opening' });
  zoneControl.innerHTML = options(focusChoices);
  showZone(zoneId, false);
  html('zone-table', table('Zone dimensions and access', ['Zone', 'Dimensions', 'Area', 'Access'],
    selected.spaces.map(s => [s.name, dims(s), n(s.area) + ' m²', access(s)])));
  put('gate-scope', selected.label + ' · ' + selected.revision + ' · Planning criteria ' + fixture.criteria.revision);
  html('gate-table', table('Mandatory gates for the selected layout', ['Gate', 'Status', 'Evidence'],
    selected.gates.map(g => [g.label, g.status, g.evidence])));
  const c = selected.financial;
  const a = fixture.assumptions;
  get('draft-cost-scope').hidden = !selected.edited;
  html('cash-flow', selected.edited ? '<p>Draft cost is unresolved. Built-in present cost for reference: ' +
    money(selected.base.financial.pv) + '.</p>' : '<p>Year 0: ' + money(c.build) + ' build, ' + money(c.move) + ' move, ' +
    money(c.contingency) + ' contingency. At ' + n(a.low * 100) + '% / ' + n(a.high * 100) +
    '% discount, present cost is ' + money(c.low) + ' / ' + money(c.high) + '.</p>' +
    table('Undiscounted cash flows in USD', ['Year', 'Cost'],
      c.flow.map(f => [String(f.year), money(f.amount)])));
  showDraftComparison();
  editor.present(selected);
  refreshExchange();
  refreshArchitecture(selected);
  renovation.demandChanged();
  const origin = draft?.imported;
  get('exchange-revision').hidden = !origin;
  put('exchange-revision', origin ? lineageLabel[origin.ancestry] + ' · Imported ' + origin.document.fingerprint.slice(0, 12) : '');
  refreshBrief();
  put('export-status', '');
  for (const card of document.querySelectorAll('[data-option]')) {
    card.classList.toggle('inspected', card.dataset.option === id);
    const button = card.querySelector('button');
    button.textContent = card.dataset.option === id ? 'Showing this layout' : 'Show in floor plan';
    button.setAttribute('aria-label', button.textContent + ': ' + card.querySelector('h3').textContent);
  }
}

function drawArchitectureReport(id, reference, proposal, proposalLabel) {
  const target = get(id);
  const open = new Set([...target.querySelectorAll('details[open]')].map(item => item.dataset.reportGroup));
  const report = architectureReport(reference, proposal);
  target.hidden = !report.rows.length;
  if (target.hidden) {
    target.replaceChildren();
    return;
  }
  const columns = ['Measure', 'Reference', proposalLabel];
  target.innerHTML = table('Architectural changes', columns, report.summary.map(evidenceColumns)) +
    '<p class="layout-note">Area accounts for the editable partition only. Chair supply is a concept check.</p>' +
    report.groups.filter(([, rows]) => rows.length).map(([label, rows], index) =>
      '<details data-report-group="' + index + '"' + (open.has(String(index)) ? ' open' : '') + '><summary>' + esc(label) +
      '</summary>' + table(label, columns, rows.map(evidenceColumns)) + '</details>').join('');
}
function showDraftComparison() {
  get('draft-comparison').hidden = !selected.base;
  if (!selected.base) return;
  const { base, changes } = selected;
  const delta = (before, after) => before + ' → ' + after;
  const metrics = [
    ['Total desks', delta(base.total, selected.total)],
    ['Dedicated desks', delta(base.dedicated, selected.dedicated)],
    ['Shared desks', delta(base.shared, selected.shared)],
    ['Shared short at target', delta(base.sharedGap, selected.sharedGap)],
    ['Dedicated short', delta(base.dedicatedGap, selected.dedicatedGap)],
    ['Gross area', n(base.gross) + ' m² unchanged']
  ];
  if (selected.objects.length > selected.total) metrics.push(['Other furniture', selected.objects.length - selected.total]);
  html('draft-metrics', metrics.map(([label, value]) => '<div><span>' + esc(label) + '</span><strong>' +
    esc(value) + '</strong></div>').join(''));
  const rows = objectChanges(base.objects, changes);
  drawArchitectureReport('draft-architecture', base, selected, 'Draft');
  html('draft-diff', rows.length ? table('Changes from ' + base.revision, ['Object', 'Edit', 'Before', 'Draft'], rows)
    : '<p>' + (selected.architecture ? 'No object changes from the built-in layout.' : 'Furniture matches the built-in layout.') + '</p>');
}

function objectChanges(before, changes) {
  const point = o => (isWorkstation(o) ? '' : catalog[o.catalogId].label + ' · ') + o.spaceId +
    ' · ' + Math.round(o.x * 1000) + ' / ' + Math.round(o.y * 1000) + ' mm · ' + o.rotation + '°';
  const prior = new Map(before.map(object => [object.id, object]));
  return [
    ...changes.added.map(o => [o.id, 'Added', '—', point(o)]),
    ...changes.removed.map(o => [o.id, 'Removed', point(o), '—']),
    ...changes.moved.map(o => { const old = prior.get(o.id); return [o.id,
      old.spaceId !== o.spaceId ? (old.x === o.x && old.y === o.y ? 'Room reassignment' : 'Moved and reassigned') : 'Moved', point(old), point(o)]; }),
    ...changes.rotated.map(o => [o.id, 'Rotated', point(prior.get(o.id)), point(o)])
  ];
}

function previewImport({ document, parent, ancestry, context }, adopt) {
  const active = context.analysis.scenario;
  const result = adopt ? evaluate(fixture, document.planning) : context.analysis;
  const base = result.options.find(option => option.id === document.baseLayoutId);
  const overlay = (data, id) => evaluateDraft(fixture, result, {
    id, label: data.proposal.title, baseId: data.baseLayoutId, history: { present: { objects: data.objects, topology: data.topology } }
  });
  const proposed = overlay(document, 'import-preview');
  const reference = parent ? overlay(parent, 'import-parent') : base;
  const changes = changesFrom(reference.objects, proposed.objects);
  const demand = result.demand;
  const assumed = [
    ['Growth department', labelFor(active.department), labelFor(document.planning.department)],
    ['Additional staff', active.growth, document.planning.growth],
    ['Peak attendance', active.attendance + '%', document.planning.attendance + '%'],
    ['Shared loading target', active.loading + '%', document.planning.loading + '%']
  ];
  const changedPlanning = Object.keys(active).some(key => active[key] !== document.planning[key]);
  get('import-planning-choice').hidden = !changedPlanning;
  put('import-review-title', document.proposal.title);
  put('import-lineage', lineageLabel[ancestry] + ' · ' + document.schemaVersion + ' · Revision ' + document.fingerprint.slice(0, 12));
  get('import-notes').hidden = !document.proposal.notes;
  put('import-notes', document.proposal.notes ?? '');
  const beforeName = parent ? 'Session parent · ' + parent.fingerprint.slice(0, 12) : 'Built-in ' + base.label + ' · ' + base.revision;
  const moved = [...changes.moved, ...changes.rotated];
  const previous = new Set([...changes.removed, ...moved].map(item => item.id));
  const next = new Set([...changes.added, ...moved].map(item => item.id));
  put('import-before-caption', beforeName + (previous.size ? ' · Removed or changed objects highlighted' : ''));
  put('import-after-caption', 'Proposed layout' + (next.size ? ' · Added or changed objects highlighted' : ''));
  draw(reference, get('import-before'), previous);
  draw(proposed, get('import-after'), next);
  html('import-assumptions', table('Demand assumptions', ['Input', 'Active workspace', 'JSON file'], assumed));
  drawArchitectureReport('import-architecture', reference, proposed, 'Proposed');
  html('import-metrics', table('Comparison with ' + (adopt ? 'file' : 'active') + ' demand assumptions',
    ['Measure', 'Reference', 'Proposed'], [
      ['Workstations', reference.total, proposed.total],
      ['Dedicated supply', reference.dedicated, proposed.dedicated],
      ['Shared supply', reference.shared, proposed.shared],
      ...(reference.objects.length > reference.total || proposed.objects.length > proposed.total ? [
        ['Other furniture', reference.objects.length - reference.total, proposed.objects.length - proposed.total]
      ] : []),
      ['Dedicated short (target ' + demand.dedicated + ')', reference.dedicatedGap, proposed.dedicatedGap],
      ['Shared short (target ' + demand.requiredShared + ')', reference.sharedGap, proposed.sharedGap],
      ['Gross area', n(reference.gross) + ' m²', n(proposed.gross) + ' m²'],
      ['Mandatory gates', statuses[reference.status], statuses[proposed.status]]
    ]));
  put('import-cost', proposed.edited ? 'Draft cost, local electrical load and affected specialist approvals are unresolved. The built-in present cost is ' +
    money(base.financial.pv) + ' for reference.' : 'Furniture matches the built-in option. Cost and feasibility evidence come from the local fixture.');
  put('import-changes-summary', 'Object changes · ' + Object.entries(changes).map(([label, items]) => items.length + ' ' + label).join(' · '));
  const rows = objectChanges(reference.objects, changes);
  html('import-diff', rows.length ? table('Object changes', ['Object', 'Edit', 'Before', 'Proposal'], rows)
    : '<p>Object geometry matches the comparison layout.</p>');
  const gateRows = proposed.gates.flatMap((gate, i) =>
    gate.status !== reference.gates[i].status || gate.evidence !== reference.gates[i].evidence
      ? [[gate.label, statuses[reference.gates[i].status], gate.status, gate.evidence]] : []);
  html('import-gates', gateRows.length ? table('Changed feasibility evidence', ['Gate', 'Reference', 'Status', 'Proposal evidence'], gateRows)
    : '<p>Gate status and evidence match the comparison layout at these demand assumptions.</p>');
}

function acceptImport(staged, adopt) {
  const result = editor.importDraft(staged);
  if (adopt) {
    for (const [name, value] of Object.entries(staged.document.planning)) form.elements[name].value = value;
    update(result.id);
  } else showLayout(result.id);
  return result;
}

function update(id = layoutControl.value || 'existing') {
  for (const control of form.querySelectorAll('input')) control.removeAttribute('aria-invalid');
  try {
    const invalid = [...form.querySelectorAll('input')].find(control => !control.validity.valid);
    if (invalid) {
      invalid.setAttribute('aria-invalid', 'true');
      throw new Error(invalid.labels[0].textContent + ' requires a whole number from ' + invalid.min + ' to ' + invalid.max + '.');
    }
    analysis = evaluate(fixture, {
      growth: get('growth').valueAsNumber, attendance: get('attendance').valueAsNumber,
      loading: get('loading').valueAsNumber, department: get('department').value
    });
    const d = analysis.demand;
    const o = analysis.observation;
    const a = fixture.assumptions;
    const recommendation = statement();
    const handoff = analysis.handoff;
    put('next-handoff', 'Next handoff · ' + handoff.owner + ': ' + handoff.action + '. Required evidence: ' + handoff.evidence + '.');
    html('demand-strip', [
      ['Forecast staff', d.headcount, 'Across three departments'],
      ['Reserved desks', d.dedicated, 'Dedicated requirements'],
      ['Concurrent shared peak', d.peak, 'Simultaneous forecast'],
      ['Total desks required', d.total, d.requiredShared + ' shared at ' + d.loading + '% loading']
    ].map(([label, amount, caption]) => '<div class="plan-stat"><span>' + esc(label) +
      '</span><strong>' + amount + '</strong><small>' + esc(caption) + '</small></div>').join(''));
    html('recommendation', '<div><p class="plan-kicker">Recommendation for built-in options</p><h3>' + esc(recommendation.action) +
      '</h3><p>' + esc(recommendation.reason) + '</p></div><a href="#handoff">Review the handoff <span aria-hidden="true">↓</span></a>');
    html('option-cards', analysis.options.map(l => '<article class="plan-surface plan-option" data-option="' + l.id +
      '"><div>' + tag(l.status) + '<h3>' + esc(l.label) + '</h3></div><p><strong>' + l.total +
      '</strong> desks <small>' + l.dedicated + ' dedicated · ' + l.shared + ' shared</small></p><p>' +
      esc(deskResult(l, d)) + '</p>' + l.gates.filter(g => g.status === 'FAIL' && g.id !== 'dedicated' && g.id !== 'shared')
        .map(g => '<p><b>' + esc(g.label) + '</b> · ' + esc(g.evidence) + '</p>').join('') +
      '<button type="button" class="plan-secondary" data-layout="' + l.id +
      '">Show in floor plan</button></article>').join(''));
    put('finance-assumptions', a.years + '-year present cost in USD, discounted at ' + n(a.rate * 100) +
      '%. ' + a.boundary);
    html('finance-table', table('Cost comparison in USD', ['Option', 'Capital', 'Present cost', 'Δ existing'],
      analysis.options.map(l => [l.label, money(l.financial.capital), money(l.financial.pv), money(l.financial.delta)])));
    html('demand-table', table('Forecast at current scenario', ['Department', 'Staff', 'Reserved', 'Shared eligible', 'Peak'],
      d.departments.map(dept => [dept.label, dept.headcount, dept.dedicated, dept.eligible, dept.peak])));
    put('observed-summary', o.date + ' · ' + o.occupiedHours + ' occupied of ' + o.availableHours +
      ' available desk-hours (' + n(o.utilization * 100) + '%). Peak ' + o.peak + ', average ' + n(o.average) +
      ', ' + o.vacancyAtPeak + ' vacant at peak. Separate fictional sample; unsampled hours are excluded.');
    html('observation-table', table('Existing configuration, sampled hours', ['Interval', 'Occupied', 'Shared'],
      o.slots.map(s => [schedule(s.hour) + '–' + schedule(s.hour + s.duration), s.total, s.shared])));
    showLayout(id);
    get('scenario-error').hidden = true;
    get('studio-results').hidden = false;
    put('scenario-status', d.total + ' desks required. ' + recommendation.action + '.');
  } catch (error) {
    put('scenario-error', error.message);
    get('scenario-error').hidden = false;
    get('studio-results').hidden = true;
  }
}

function deskResult(l, d) {
  if (l.dedicatedGap || l.sharedGap) {
    const gaps = [];
    if (l.dedicatedGap) gaps.push(l.dedicatedGap + ' dedicated short');
    if (l.sharedGap) gaps.push(l.sharedGap + ' shared short at target');
    return gaps.join('; ') + '.';
  }
  return '+' + (l.dedicated - d.dedicated) + ' dedicated, +' + (l.shared - d.requiredShared) + ' shared at target.';
}

function reset() {
  renovation.reset();
  for (const [name, value] of Object.entries(fixture.scenario)) form.elements[name].value = value;
  editor.layouts(fixture.layouts);
  layoutControl.value = 'existing';
  zoneId = 'commons';
  update();
}

get('department').innerHTML = options(fixture.departments);
const request = fixture.request;
put('handoff-scope', request.id + ' · ' + request.scope + ' ' + request.decision.status + '.');
html('milestones', '<ol class="plan-milestones">' + request.milestones.map(m =>
  '<li><strong>' + esc(m.label) + '</strong><p>' + esc(m.owner) + '</p><details><summary>Required handoff evidence</summary><p>' +
  esc(m.evidence) + '</p></details></li>').join('') + '</ol>');
html('sources', '<dl>' + fixture.snapshots.map(source => '<div><dt>' + esc(source.id) + '</dt><dd>' +
  esc(source.revision + ' · ' + source.effective + ' · ' + source.status + '. ' + source.grain) + '</dd></div>').join('') +
  '</dl><p>Reference date ' + esc(fixture.referenceDate) + '. Missing, invalid, duplicate or older-than-' +
  fixture.criteria.maxSnapshotDays + '-day snapshots invalidate the calculation.</p>');

form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('input', () => update());
form.addEventListener('reset', event => { event.preventDefault(); if (editor.reset()) { reset(); editor.startDefaultView(); } });
layoutControl.addEventListener('change', () => showLayout(layoutControl.value));
zoneControl.addEventListener('change', () => showZone(zoneControl.value));
get('option-cards').addEventListener('click', event => {
  const button = event.target.closest('[data-layout]');
  if (!button) return;
  showLayout(button.dataset.layout);
  layoutControl.focus();
});
function refreshBrief() {
  const text = brief(fixture, analysis, selected, editor.find(selected.id));
  put('brief-preview', text);
  return text;
}
get('download-brief').addEventListener('click', () => {
  const blob = new Blob([refreshBrief()], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'larkspur-decision-' + selected.revision + '.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  put('export-status', 'Decision brief prepared: ' + selected.label + '.');
});
const refreshArchitecture = connectArchitecture({ editor, snapshot: () => ({ analysis, layout: selected }), draw });
const refreshExchange = connectExchange({ editor, snapshot: () => ({ analysis, layout: selected }), preview: previewImport, accept: acceptImport, onExport: refreshBrief });
const renovation = connectRenovation({
  snapshot: () => analysis, table, escape: esc,
  openLayout(document) {
    if (editor.hasPending()) throw Error('Apply or cancel the current layout edit first.');
    acceptImport({ document, ancestry: 'base' }, false);
    layoutControl.focus();
  }
});
get('jump-exchange').onclick = () => { get('layout-exchange').open = true; };
reset();
if (location.hash === '#layout-exchange') get('layout-exchange').open = true;
get('studio-app').hidden = false;
get('studio-startup').hidden = true;
editor.startDefaultView();
