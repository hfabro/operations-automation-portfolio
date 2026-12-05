const specs = [
  ['documents','Distinct invoice documents','documents','Native document ID within source namespace','Procurement','purchasing'],
  ['awaiting','Awaiting verification','work cases','Latest source-linked work version in the captured journal','Reliability','work'],
  ['verifiedService','Verified CA-01 work','work cases','Latest independently verified version in one service case','Reliability','ca01'],
  ['inspections','Performed inspections','occurrences','Performed divided by expected for one asset and period','Frontline','ladder'],
  ['critical','Critical inspections','occurrences','Distinct critical occurrences; responses counted separately','Frontline','ladder'],
  ['transferred','Transferred stock','bundles','Accepted point-of-use transfers by stock item and request','Frontline','stock'],
  ['occupancy','Sampled occupancy','desk-hours','Occupied / available in admitted historical slots','Facilities','occupancy'],
  ['budget','Renovation project estimate','USD modeled cents','One proposal and five-day conditional closure scope','Facilities','renovation'],
  ['npv','Industrial investment NPV','USD modeled cents','Incremental discounted cash against the same-demand baseline','Facilities','industrial']
];
export function dictionary(nativeMeasures) {
  const finance=Object.entries(nativeMeasures).map(([id,m])=>[id,m.label,'USD net cents',m.definition,'Procurement','purchasing']);
  return [...finance,...specs].map(([id,label,unit,definition,owner,source])=>({id,version:1,label,unit,definition,
    owner,source,basis:'Source-specific checkpoint or disclosed planning/observation period',
    aggregation:'Within admitted source and grain',unavailable:'Unavailable when required evidence is missing'}));
}

export function selectedSettlement(pack) {
  const ids=['ca01','stock'];
  const components=ids.map(id=>{
    const source=pack.sources.find(row=>row.id===id);
    const caseData=pack[id], invoice=caseData?.document, totals=caseData?.financial;
    const permitted=source?.status==='available' && source.mode===pack.mode && source.site==='aster-enterprise:hall' &&
      Number.isSafeInteger(source.revision) && invoice?.currency==='USD' && invoice.status==='Paid' &&
      typeof caseData.po?.id==='string' && typeof invoice.id==='string' &&
      Number.isSafeInteger(totals?.paid) && totals.paid>0 && totals.invoiced===totals.paid &&
      totals.unpaid===0 && invoice.headerNetCents===totals.paid;
    return {id,revision:source?.revision??null,timeBasis:source?.effective??null,paid:permitted?totals.paid:null,
      invoice:permitted?invoice.id:null,po:permitted?caseData.po.id:null};
  });
  const complete=components.every(row=>row.paid!==null) &&
    new Set(components.map(row=>row.invoice)).size===2 && new Set(components.map(row=>row.po)).size===2;
  return {label:'Selected case settlement total',mode:pack.mode,components,complete,
    coverage:components.filter(row=>row.paid!==null).length,
    paid:complete?components.reduce((sum,row)=>sum+row.paid,0):null,
    basis:'Cumulative simulated settlements from the two selected hall checkpoints. Each case has its own time basis.'};
}
