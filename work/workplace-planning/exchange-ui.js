import { architecturalVersion, assistantInstructions, createArchitecturalLayoutDocument, createLayoutDocument, expandedInstructions, expandedVersion, fileLimit, layoutVersion,
  readStudioLayoutDocument, serializeLayout } from './exchange.js';

const get = id => document.getElementById(id);
const registryLimit = 128;

export const lineageLabel = {
  base: 'Built-in source verified · no parent supplied',
  verified: 'Built-in source and session parent verified',
  unverified: 'Built-in source verified · parent unavailable in this session'
};

export function connectExchange({ editor, snapshot, preview, accept, onExport = () => {} }) {
  const dialog = get('import-dialog');
  const opener = get('import-layout');
  const download = get('export-layout');
  const field = get('import-file');
  const fieldLabel = get('import-file-label');
  const confirm = get('confirm-import');
  const applyPlanning = get('import-planning');
  const review = get('import-review');
  const registry = new Map();
  let generation = 0;
  let staged;

  const status = message => { get('exchange-status').textContent = message; };
  const importStatus = message => { get('import-status').textContent = message; };
  const pendingEditMessage = 'Apply or cancel the current furniture edit before using layout exchange.';

  function remember(document) {
    registry.delete(document.fingerprint);
    registry.set(document.fingerprint, document);
    if (registry.size > registryLimit) registry.delete(registry.keys().next().value);
  }

  function draftMessage() {
    return editor.canImport(staged.document) ? 'Ready to confirm.' :
      'All 12 draft slots are occupied. Cancel, then export and explicitly discard a draft to make room.';
  }

  function invalidate() {
    generation++;
    staged = undefined;
    review.hidden = true;
    confirm.disabled = true;
    applyPlanning.checked = false;
    fieldLabel.textContent = 'Layout JSON file';
  }

  function dismiss(focus = opener) {
    invalidate();
    field.value = '';
    importStatus('');
    dialog.close();
    if (focus) focus.focus();
  }

  opener.onclick = () => {
    if (editor.hasPending()) {
      status(pendingEditMessage);
      return;
    }
    invalidate();
    importStatus('');
    status('');
    dialog.showModal();
    field.focus();
  };

  async function stage(file) {
    invalidate();
    const attempt = generation;
    if (!file) return importStatus('Choose a Larkspur layout JSON file.');
    if (file.size > fileLimit) return importStatus('File exceeds 256 KiB.');
    const context = snapshot();
    importStatus('Reading and validating the local file.');
    try {
      let bytes;
      try { bytes = await file.arrayBuffer(); }
      catch { throw new Error('The browser could not read the local file. Choose it again or try another file.'); }
      if (attempt !== generation || !dialog.open) return;
      let source;
      try { source = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
      catch { throw new Error('File must use valid UTF-8 encoding.'); }
      const candidate = await readStudioLayoutDocument(source, id => registry.get(id));
      if (attempt !== generation || !dialog.open) return;
      staged = { ...candidate, context };
      preview(staged, false);
      review.hidden = false;
      confirm.disabled = !editor.canImport(staged.document);
      const filename = file.name.replace(/[\p{Cc}\p{Cf}]/gu, '').slice(0, 120);
      fieldLabel.textContent = 'Replace the reviewed layout file';
      importStatus('Validated ' + (filename ? '“' + filename + '”' : 'the local file') + '. ' + draftMessage());
      get('import-review-title').focus();
    } catch (error) {
      if (attempt === generation && dialog.open) {
        invalidate();
        importStatus(error.message);
      }
    }
  }

  field.onchange = () => {
    const file = field.files[0];
    field.value = '';
    stage(file);
  };
  applyPlanning.onchange = () => {
    if (staged) preview(staged, applyPlanning.checked);
  };
  get('cancel-import').onclick = () => {
    dismiss();
    status('Import canceled. Your layout and demand inputs are unchanged.');
  };
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    get('cancel-import').click();
  });
  window.addEventListener('pagehide', () => {
    if (dialog.open) dismiss(null);
  });
  confirm.onclick = () => {
    if (!dialog.open || !staged || confirm.disabled) return;
    if (editor.hasPending() || snapshot().analysis !== staged.context.analysis ||
        snapshot().layout !== staged.context.layout) {
      invalidate();
      importStatus('The workspace changed. Choose the file again to review it against the current layout and demand.');
      field.focus();
      return;
    }
    try {
      const item = staged;
      const result = accept(item, applyPlanning.checked);
      remember(item.document);
      dismiss(get('layout'));
      status(result.reused ? 'Opened the existing session copy of this portable revision.' :
        'Imported as a separate draft. Download its JSON to keep a recoverable copy.');
    } catch (error) {
      importStatus(error.message);
    }
  };

  download.onclick = async () => {
    if (editor.hasPending()) {
      status(pendingEditMessage);
      return;
    }
    const { layout, analysis } = snapshot();
    const draft = editor.find(layout.id);
    const base = layout.base ?? layout;
    const previous = draft?.portable;
    download.disabled = true;
    try {
      const title = previous?.proposal ?? { title: base.label + ' layout' };
      const portable = layout.topology ? await createArchitecturalLayoutDocument(base.id, layout.objects, analysis.scenario, title, layout.topology, previous) :
        await createLayoutDocument(base.id, layout.objects, analysis.scenario, title, previous);
      const current = snapshot();
      if (current.layout !== layout || current.analysis !== analysis || editor.hasPending()) {
        status('The layout or demand changed during export. Download the current design again.');
        return;
      }

      const blob = new Blob([serializeLayout(portable)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'larkspur-' + base.id + '-' + portable.fingerprint.slice(0, 12) + '.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      remember(portable);
      if (draft && editor.find(draft.id) === draft) {
        draft.portable = portable;
        editor.refreshUndo();
      }
      onExport();
      status('Downloaded ' + link.download + '. Reopen this file after reload to restore the committed layout.');
    } catch (error) {
      status('Layout download could not be prepared. ' + error.message);
    } finally {
      download.disabled = false;
    }
  };

  const instructions = get('assistant-instructions');
  function refreshInstructions() {
    const { layout } = snapshot();
    const revision = layout.topology ? architecturalVersion : layoutVersion(layout.objects, editor.find(layout.id)?.portable);
        instructions.value = revision === architecturalVersion
      ? 'Edit the fictional Reconfigure v3 JSON locally. Keep its locked context, base and catalog. Set the divider x in whole mm or null for a merge. Keep at least one admitted spine opening per room. Keep furniture envelopes clear and update spaceId only for objects wholly contained in a resulting compatible room. Preserve object IDs and catalog identities. Set parentFingerprint to the original fingerprint and omit fingerprint on edits. Include no derived results.'
      : revision === expandedVersion ? expandedInstructions : assistantInstructions;
    get('exchange-format').textContent = 'Selected layout exports as ' + revision + '.';
  }
  get('copy-assistant-instructions').onclick = async () => {
    try {
      await navigator.clipboard.writeText(instructions.value);
      status('Assistant instructions copied.');
    } catch {
      get('assistant-guide').open = true;
      instructions.focus();
      instructions.select();
      status('The instructions are selected. Use your device’s Copy command.');
    }
  };
  return refreshInstructions;
}
