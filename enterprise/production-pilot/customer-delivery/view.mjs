import {source, options, initialState, available, transition, reconcile, customerPreview} from './model.mjs';
const get=id=>document.getElementById(id);
const buttons=[...document.querySelectorAll('[data-action]')];
const row=text=>Object.assign(document.createElement('li'),{textContent:text});
let state=initialState();
get('order').textContent='Order '+source.orderId+' · Minute '+source.minute+' · Partial shipments allowed.';
get('issue').textContent=source.materialIssues.map(r=>'Minute '+r.minute+': issued '+r.housings+
  ' housings and '+r.elements+' filter elements for '+r.units+' units.').join(' ');
get('inspections').append(...source.inspections.map(r=>row('Batch '+r.batch+' · minute '+r.minute+' · '+r.accepted+' accepted')));
function draw() {
  const b=reconcile(state), allowed=available(state), preview=customerPreview(state);
  for (const button of buttons) {
    const key=button.dataset.action;
    button.hidden=!allowed.includes(key);
    if (Object.hasOwn(options,key)) button.setAttribute('aria-pressed',String(state.proposed===key));
  }
  get('status').textContent=state.shipments.length?b.shipped+' shipped · '+b.backordered+' backordered. Simulated dispatch recorded.'
    :state.confirmed==='partial'?b.pendingDispatch+' ready to dispatch · '+b.shipped+' shipped. Partial shipment plan confirmed.'
    :state.confirmed?b.shipped+' shipped · '+b.reserved+' reserved. Complete shipment plan confirmed.'
    :state.proposed?'Proposed, not confirmed: '+options[state.proposed]+'. No units have shipped.'
    :'Choose what to do with the '+b.accepted+' accepted units. '+b.inAssembly+' remain in assembly.';
  get('balance').replaceChildren(...[
    ...(state.shipments.length?[b.shipped+' shipped · '+b.backordered+' backordered']
      :state.confirmed==='partial'?[b.pendingDispatch+' ready to dispatch · '+b.shipped+' shipped']
      :state.confirmed==='hold'?[b.shipped+' shipped · '+b.reserved+' reserved for this order']:[]),
    b.ordered+' ordered · '+b.accepted+' accepted · '+b.inAssembly+' still in assembly',
    b.availableToShip+' available to ship · '+b.shipped+' shipped · '+b.open+' open to fulfill',
    b.reserved+' reserved for this order · '+b.qualityHeld+' on quality hold · '+b.scrap+' scrap',
    ...(state.confirmed==='partial'?[b.pendingDispatch+' awaiting dispatch · '+b.backordered+' backordered']:[]),
  ].map(row));
  get('shipment').textContent=state.shipments.length?'Shipment '+state.shipments[0].id+' · '+b.shipped+' units at minute '+state.shipments[0].minute+'.':'No shipment recorded.';
  get('customer').hidden=preview===null;
  get('preview').textContent=preview??'';
}
for(const button of buttons) button.addEventListener('click',()=>{
  const action=button.dataset.action;
  state=transition(state,action);
  draw();
  if(action==='confirm') get('step-title').focus();
  if(action==='dispatch') get('balance-title').focus();
});
get('reset').addEventListener('click',()=>{
  state=initialState();
  draw();
  get('step-title').focus();
});
draw();
get('session').hidden=false;
