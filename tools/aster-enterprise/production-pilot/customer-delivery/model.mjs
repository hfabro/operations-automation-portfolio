import {order} from '../model.mjs';
import {initialState as productionStart, transition as productionStep, reconcile as productionBalance,
  cutoff, plans} from '../delivery-risk/model.mjs';

const deadline = 'release interrupt report learn wait approve to360 restore resume finish'
  .split(' ').reduce(productionStep, productionStart());
const balance = productionBalance(deadline);
const inAssembly = deadline.operations.filter(r=>r.stage===1 && r.status==='underway').length*order.batch;
if (inAssembly!==balance.awaitingInspection) throw new Error('The deadline handoff is no longer the reviewed wait outcome');
export const source = Object.freeze({
  orderId:order.id, ordered:order.units, minute:cutoff, accepted:balance.accepted,
  inAssembly, qualityHeld:balance.held, scrap:balance.scrap,
  inspections:deadline.inspections, materialIssues:deadline.materialIssues,
  conditionalFinish:plans.wait.finish, partialAllowed:true,
});
export const options=Object.freeze({
  partial:'Send a partial shipment', hold:'Hold for one complete shipment',
});
const empty=Object.freeze([]);
export function initialState() {
  return Object.freeze({proposed:null, confirmed:null, shipments:empty});
}
export function available(s) {
  if (!s.confirmed) return [...(source.partialAllowed?['partial']:[]),'hold',...(s.proposed?['confirm']:[])];
  return s.confirmed==='partial' && s.shipments.length===0 ? ['dispatch'] : [];
}
export function transition(s, action) {
  if (!available(s).includes(action)) throw new RangeError('This action is not available.');
  if (action==='partial'||action==='hold') return Object.freeze({...s,proposed:action});
  if (action==='confirm') return Object.freeze({...s,confirmed:s.proposed});
  const shipment=Object.freeze({id:source.orderId+'-SHIP-01',orderId:source.orderId,
    units:source.accepted, minute:source.minute});
  return Object.freeze({...s,shipments:Object.freeze([shipment])});
}
export function reconcile(s) {
  const shipped=s.shipments.reduce((total,shipment)=>total+shipment.units,0);
  const reserved=s.confirmed==='hold'?source.accepted:0;
  const pendingDispatch=s.confirmed==='partial'?source.accepted-shipped:0;
  const open=source.ordered-shipped;
  return {ordered:source.ordered,accepted:source.accepted,inAssembly:source.inAssembly,
    qualityHeld:source.qualityHeld,scrap:source.scrap,shipped,open,reserved,pendingDispatch,
    availableToShip:source.accepted-shipped-reserved,backordered:s.confirmed==='partial'?source.inAssembly:0};
}
export function customerPreview(s) {
  if (!s.confirmed) return null;
  const b=reconcile(s);
  const update=s.confirmed==='hold'
    ? 'We confirmed one complete shipment. We are reserving '+b.reserved+' accepted units for your order. No units have shipped; all '+b.open+' units remain open.'
    : b.shipped
      ? 'We confirmed a partial shipment and recorded '+b.shipped+' units shipped in this simulation. '+b.open+' units remain backordered.'
      : 'We confirmed a partial shipment of '+b.pendingDispatch+' units. No units have shipped yet; '+b.backordered+' units will remain backordered after dispatch.';
  return update+' '+b.inAssembly+' units are still in assembly. We have not promised a delivery date for the balance. Production could finish at minute '+source.conditionalFinish+' only if staffing continues; staffing is not confirmed.';
}
