import { baselineTopology, structuralProfile } from './topology.js';

const get = id => document.getElementById(id);
const slots = ['a', 'b'];
const formatArea = mm2 => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(mm2 / 1e6) + ' m²';

export function connectArchitecture({ editor, snapshot, draw }) {
  const dialog = get('architecture-dialog');
  const opener = get('architecture-open');
  const merged = get('architecture-merged');
  const divider = get('architecture-divider');
  const internal = get('architecture-internal');
  const internalStart = get('architecture-internal-start');
  const internalWidth = get('architecture-internal-width');
  const review = get('architecture-review');
  const confirm = get('architecture-confirm');
  const status = message => { get('architecture-status').textContent = message; };
  let preview;

  function invalidate() {
    preview = undefined;
    review.hidden = true;
    confirm.disabled = true;
  }

  function syncInputs() {
    divider.disabled = internal.disabled = merged.checked;
    internalStart.disabled = internalWidth.disabled = merged.checked || !internal.checked;
    for (const slot of slots) {
      const enabled = get('architecture-spine-' + slot).checked;
      get('architecture-start-' + slot).disabled = get('architecture-width-' + slot).disabled = !enabled;
    }
  }

  function readTopology() {
    return {
      divider: merged.checked ? null : { xMm: divider.valueAsNumber, ...(internal.checked && {
        opening: { startYMm: internalStart.valueAsNumber, widthMm: internalWidth.valueAsNumber }
      }) },
      spineOpenings: slots.filter(slot => get('architecture-spine-' + slot).checked).map(slot => ({
        id: 'spine-' + slot, startXMm: get('architecture-start-' + slot).valueAsNumber,
        widthMm: get('architecture-width-' + slot).valueAsNumber
      }))
    };
  }

  opener.onclick = () => {
    if (editor.hasPending()) {
      get('edit-status').textContent = 'Apply or cancel your pending furniture edit first.';
      return;
    }
    const { layout } = snapshot();
    const topology = layout.topology ?? baselineTopology;
    merged.checked = !topology.divider;
    divider.value = topology.divider?.xMm ?? baselineTopology.divider.xMm;
    const opening = topology.divider?.opening;
    internal.checked = !!opening;
    internalStart.value = opening?.startYMm ?? 22500;
    internalWidth.value = opening?.widthMm ?? 1000;
    for (const slot of slots) {
      const id = 'spine-' + slot;
      const opening = topology.spineOpenings.find(door => door.id === id);
      const fallback = baselineTopology.spineOpenings.find(door => door.id === id);
      get('architecture-spine-' + slot).checked = !!opening;
      get('architecture-start-' + slot).value = (opening ?? fallback).startXMm;
      get('architecture-width-' + slot).value = (opening ?? fallback).widthMm;
    }
    invalidate();
    syncInputs();
    status('');
    dialog.showModal();
  };

  dialog.addEventListener('input', () => {
    invalidate();
    syncInputs();
    status('');
  });
  const dismiss = () => {
    invalidate();
    dialog.close();
    opener.focus();
  };
  get('architecture-cancel').onclick = dismiss;
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dismiss();
  });
  get('architecture-preview').onclick = () => {
    invalidate();
    try {
      preview = editor.previewPlan(snapshot().analysis.demand, readTopology());
      const { before, after, changed, reassignments } = preview.staged;
      const openingSummary = geometry => geometry.topology.spineOpenings.length + ' spine openings · ' +
        (geometry.internalOpening ? '1 internal opening' : 'no internal opening');
      const prior = before
        ? before.rooms.length + ' rooms · ' + openingSummary(before) + ' · ' + formatArea(before.areaAfterPartitionMm2)
        : 'Built-in reference · 2 rooms · 2 spine openings · 182 m² gross band';
      const summary = get('architecture-difference');
      const lines = [
        prior,
        'Proposed · ' + after.rooms.length + ' rooms · ' + openingSummary(after) +
          ' · ' + formatArea(after.areaAfterPartitionMm2) + ' after modeled partition',
        ...after.rooms.map(room => after.floor.spaces.find(space => space.id === room.id).name + ' · ' +
          formatArea(room.grossMm2) + ' gross · ' + formatArea(room.areaAfterPartitionMm2) + ' after modeled partition'),
        after.meetingSeats + ' physical meeting chairs · inherited planning reference ' + after.inheritedSeats + ' seats'
      ];
      summary.replaceChildren(...lines.map(line => {
        const p = document.createElement('p');
        p.textContent = line;
        return p;
      }));
      const plan = get('architecture-plan');
      const { left, right, top, bottom } = structuralProfile.band;
      draw({ ...after.floor, architecture: after }, plan);
      plan.setAttribute('viewBox', [left / 1000 - 1, top / 1000 - 1,
        (right - left) / 1000 + 2, (bottom - top) / 1000 + 2].join(' '));
      get('architecture-mapping').textContent = reassignments.length ?
        'Room mappings: ' + reassignments.map(({ id, from, to }) => id + ' (' + from + ' → ' + to + ')').join(', ') :
        'No furniture room mapping changes.';
      review.hidden = false;
      confirm.disabled = !changed;
      status(changed ? 'Review the preview before confirming.' : 'The architecture is unchanged.');
    } catch (error) {
      status(error.message);
    }
  };
  confirm.onclick = () => {
    if (!preview) return;
    try {
      const result = editor.confirmPlan(snapshot().analysis.demand, preview);
      dismiss();
      get('edit-status').textContent = result.changed ? 'Architecture updated in the session draft.' : 'The architecture is unchanged.';
    } catch (error) {
      invalidate();
      status(error.message);
    }
  };

  return layout => {
    get('architecture-controls').hidden = (layout.base ?? layout).id !== 'reconfigure';
    opener.textContent = layout.topology ? 'Edit partition and openings' : 'Create architectural alternative';
    if (layout.topology) {
      get('architecture-scope').textContent = 'Edit architecture with numeric preview. Review the same modeled geometry in Plan and 3D. Cost and specialist acceptance remain unresolved.';
    } else {
      get('architecture-scope').textContent = 'Use Plan to edit the Reconfigure meeting divider, internal opening and spine openings. Activation replaces the inherited seat evidence with modeled chairs and leaves costs unresolved.';
    }
  };
}
