// Read-only invoice evidence belongs to the current purchasing mount.
export function mountInvoiceTrail(root,{native,ui,storage,entrySearch='',resolveLink=href=>href,openReport}={}){
  const doc=root.ownerDocument,events=new AbortController();let active=true;
  const $=id=>{const item=doc.getElementById(id);return item&&root.contains(item)?item:null;},J=native.Journey,key='portfolio-phase2-connected-v1';
  const node = (tag, text) => {const item = doc.createElement(tag); if (text !== undefined) item.textContent = text; return item;};
  const money = (value, currency = 'USD') => new Intl.NumberFormat('en-US', {style: 'currency', currency, currencyDisplay: 'code'}).format(value / 100);
  let epoch = 0, model = null, entry = new URLSearchParams(entrySearch).get('invoice'), missingEntry = false;
  function link(text,href,report=false){
    const item=node('a',text);item.href=resolveLink(href);
    item.addEventListener('click',event=>{
      const captured=model;
      const verify=()=>{if(!active)throw Error('Invoice trail revoked.');if(!captured||storage.getItem(key)!==captured.savedRaw||J.serialize(ui.getState())!==captured.checkpoint||$('journey-document-select').value!==captured.document.id)throw Error('Purchasing changed. Refresh the trail before following invoice evidence.');};
      try{verify();if(report&&openReport&&!event.defaultPrevented&&event.button===0&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey&&(!item.target||item.target==='_self')&&!item.hasAttribute('download')){event.preventDefault();openReport(href,verify);}}
      catch(failure){event.preventDefault();epoch++;if(active)unavailable(failure.message);}
    },{signal:events.signal});return item;
  }
  function pairs(values) {const list = node('dl'); for (const [label, value] of values) list.append(node('dt', label), node('dd', String(value))); return list;}
  function unavailable(message) {model = null; $('invoice-trail-content').hidden = true; $('invoice-trail-status').textContent = message;}
  async function refresh() {
    if(!active)return;const ticket = ++epoch; unavailable('Validating the selected source invoice…');
    try {
      const raw = storage.getItem(key), selected = $('journey-document-select').value;
      if (raw === null) throw Error('No purchasing activity in this session. Use the document inbox after creating an approved PO.');
      if (J.serialize(ui.getState()) !== J.serialize(J.restore(raw))) throw Error('The displayed workflow and session purchasing differ. Refresh the purchasing context before following invoice evidence.');
      if (entry) {
        const requested = entry; entry = null;
        if (!ui.getState().documents.some(row => row.id === requested)) {missingEntry = true; throw Error('The linked invoice was not found. No substitute is shown in this trail; explicitly choose a document in the existing workflow controls.');}
        $('journey-document-select').value = requested;
        $('journey-document-select').dispatchEvent(new Event('change', {bubbles: true})); return;
      }
      if (missingEntry) throw Error('The linked invoice was not found. Explicitly select a document before following another invoice trail.');
      if (!selected) throw Error('Stage an original invoice in the document inbox, then select it in purchasing to follow its evidence.');
      const result = await native.InvoiceTrail.build(raw, selected);
      if (!active || ticket !== epoch) return;
      if (storage.getItem(key) !== raw || J.serialize(ui.getState()) !== result.checkpoint || $('journey-document-select').value !== selected) throw Error('Purchasing or its selection changed during validation. Refresh the invoice trail.');
      model = result; render();
    } catch (failure) {if (active && ticket === epoch) unavailable(failure.message);}
  }
  function render() {
    const d = model.document, f = model.financial;
    $('invoice-trail-status').textContent = d.supplierId + ' / ' + d.number + ' · ' + d.status + ' · session revision ' + model.revision + '. Read-only invoice evidence.';
    $('invoice-trail-source').replaceChildren(pairs([['Document', d.id], ['Original source SHA-256', model.receipt.sourceSha256], ['Origin checkpoint SHA-256', model.receipt.contextSha256], ['Original / current net', money(model.receipt.originalImport.declaredNetCents, model.receipt.originalImport.currency) + ' / ' + money(d.declaredNetCents, d.currency)], ['Current retained version', d.currentVersion]]));
    $('invoice-trail-coding').replaceChildren(...model.lines.map(line => {
      const item = node('li'); item.append(node('strong', line.poLineId), node('p', line.account ? line.sourceRequestId + ' → ' + line.workOrder + ' → ' + line.account : 'PO coding unresolved. No expense bucket is inferred.'));
      for (const allocation of line.allocations) item.append(node('p', allocation.costCenter ? allocation.costCenter + ' · current invoice-line allocation ' + money(allocation.netCents, allocation.currency) : 'Unmapped invoice line; owned review required.'));
      if (line.policy) item.append(node('small', 'Approved PO snapshot: ' + line.policy.ruleId + ' v' + line.policy.ruleVersion + ' · ' + line.policy.masterVersion));
      return item;
    }));
    $('invoice-trail-action').replaceChildren(node('strong', model.next.owner), node('p', model.next.message));
    if (model.next.target) $('invoice-trail-action').append(link('Inspect the existing purchasing control →', model.next.target));
    $('invoice-trail-financial').replaceChildren(pairs([['Unposted calculated line value', money(f.pending.calculatedNetCents, f.pending.currency)], ['This invoice · posted USD', money(f.postedNetCents)], ['This invoice · unpaid USD', money(f.unpaidNetCents)], ['This invoice · paid USD', money(f.paidNetCents)]]), link('Open this invoice in the BI report →', model.report.href,true), node('p', model.report.scope));
    $('invoice-trail-content').hidden = false;
  }
  $('invoice-trail-refresh').addEventListener('click', refresh,{signal:events.signal});
  const unsubscribe=ui.subscribe(refresh);
  $('journey-document-select').addEventListener('change', () => {if (missingEntry) {missingEntry = false; refresh();}},{signal:events.signal});
  doc.defaultView.addEventListener('focus', refresh,{signal:events.signal});
  refresh();
  return Object.freeze({dispose(){if(!active)return;active=false;epoch++;events.abort();unsubscribe();model=null;}});
}
