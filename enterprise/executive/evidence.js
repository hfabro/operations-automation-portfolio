import * as Ladder from '../ladder/ladder-case.js';
import * as Stock from '../replenishment/stock-case.js';
import { planningEvidence } from './planning.js?v=20261207.p2r2';
import { source as industrialSource } from '../../work/industrial-planning/fixture.js?v=20261207.p2r2';

export const registryRevision = 'aster-executive-r3';
const bi = '../../business-intelligence/';
const hall = 'aster-enterprise:hall';
const lakeside = 'aster-enterprise:lakeside';
const larkspur = 'aster-enterprise:larkspur';
const registry = [
  ['purchasing','Lakeside purchasing','lakeside-workflow',lakeside,'SYN-P2P-JOURNEY','portfolio-phase2-connected-v1',bi+'management-overview.html'],
  ['maintenance','Lakeside maintenance','lakeside-workflow',lakeside,'SYN-MACHINE-JOURNAL','portfolio-phase2-machines-v1',bi+'machine-intelligence.html'],
  ['work','Lakeside work','lakeside-workflow',lakeside,'SYN-WORK-JOURNAL','portfolio-phase2-work-v1',bi+'work-execution.html'],
  ['ca01','CA-01 service','hall-service',hall,'ASTER-HALL-SERVICE', 'portfolio-aster-hall-service-v1',bi+'aster-hall-service.html'],
  ['ladder','Ladder disposition','hall-ladder',hall,'aster-ladder-checkpoint',Ladder.key,'../ladder/'],
  ['stock','Stock replenishment','hall-stock',hall,'aster-stock-checkpoint',Stock.key,'../replenishment/']
].map(([id,label,family,site,schema,key,url])=>Object.freeze({id,label,family,site,schema,key,url}));
export const sources = Object.freeze(registry);
const lanes = [
  ['occupancy','Sampled desk-hours','workplace',larkspur,'observation','larkspur-slots-r1','../../work/workplace-planning/studio.html#workspace'],
  ['workplace','Workplace layout options','workplace',larkspur,'planning','larkspur-2026-04-r1','../../work/workplace-planning/studio.html#workspace'],
  ['renovation','Renovation plan','workplace',larkspur,'planning','larkspur-renovation-planning/1','../../work/workplace-planning/studio.html#renovation'],
  ['industrial','Industrial site study','industrial-planning',null,'planning',industrialSource.id,'../../work/industrial-planning/'],
  ['research','Historical P2P research','p2p-research',null,'external','BPI Challenge 2019',bi+'historical-analysis.html']
].map(([id,label,family,site,mode,schema,url])=>Object.freeze({id,label,family,site,mode,schema,url}));

// Read twice as a bounded consistency check. An unreadable key never becomes an empty journal.
export function captureBytes(read) {
  const scan = () => Object.fromEntries(sources.map(({id,key})=>{
    try {
      const text = read(key);
      if (text === null) return [id,{status:'absent'}];
      if (typeof text !== 'string' || text.length > (id === 'work' ? 2097152 : 1048576)) return [id,{status:'unavailable'}];
      return [id,{status:'available',text}];
    } catch { return [id,{status:'unavailable'}]; }
  }));
  for (let attempt=0; attempt<2; attempt++) {
    const first=scan(), second=scan();
    if (sources.every(({id})=>first[id].status===second[id].status && first[id].text===second[id].text)) return first;
  }
  throw Error('Session sources changed while reading. Capture again to refresh the evidence.');
}

function replay(journal, roles, steps) {
  return steps.reduce((state,[command,payload])=>journal.preview(state.raw,
    journal.command(state.commands.length,command,roles[command],payload)),{raw:null,...journal.empty()});
}

export function makeExecutive({ management, examples, purchasing, maintenance, work, service, stockPolicy, reporting }) {
  const stock = Stock.createStockCase(stockPolicy,purchasing,reporting);
  const adapters = {
    purchasing:{restore:purchasing.restore}, maintenance:{restore:maintenance.restore}, work:{restore:work.restore},
    ca01:{restore:service.restore}, ladder:{restore:Ladder.journal.restore}, stock:{restore:stock.journal.restore}
  };

  function guided() {
    const ca = ['release','stage','approve','receive-first','invoice','receive-second','post','authorize','pay','perform','return','perform','verify']
      .reduce((state,action)=>service.dispatch(state,service.preview(state,action,service.roles[action],
        action==='verify'?service.workEvidence[1].samples.map(sample=>sample.id):undefined).command),service.create());
    const f=Ladder.fixture, asset={asset:f.asset,occurrence:f.occurrence}, caseRef={case:f.corrective};
    const replacement={...caseRef,asset:f.asset,replacement:f.replacement};
    const ladder=replay(Ladder.journal,Ladder.roles,[
      ['inspect',{...asset,identity:'qr',responses:Ladder.guidedResponses,evidence:f.inspectionEvidence}],
      ['disposition',{...caseRef,asset:f.asset,decision:'replace',evidence:f.inspectionEvidence}],
      ['stage',{...caseRef,replacement:f.replacement,evidence:f.replacementEvidence}],
      ['perform',{...replacement,evidence:'ASTER-LAD-WORK-1'}],
      ['return',{...caseRef,work:f.corrective+'-V1',evidence:'ASTER-LAD-RETURN-1'}],
      ['perform',{...replacement,evidence:'ASTER-LAD-WORK-2'}],
      ['verify',{...caseRef,work:f.corrective+'-V2',evidence:'ASTER-LAD-VERIFY-2'}]
    ]);
    const input={request:Stock.fixture.request,stockPoint:Stock.fixture.stockPoint,item:Stock.fixture.item};
    const supplied=replay(stock.journal,Stock.roles,
      [...['request','stage','approve','invoice','receive','receive','post','authorize','pay'].map(action=>[action,input]),
       ['transfer',{...input,quantity:Stock.fixture.requested,unit:Stock.fixture.unit}]]);
    return {...examples.example(),ca01:service.restore(service.serialize(ca)),
      ladder:Ladder.journal.restore(ladder.raw),stock:stock.journal.restore(supplied.raw)};
  }

  let planning;
  return async function executive({ read, capturedAt = null } = {}) {
    const current=typeof read==='function';
    const mode=current?'current':'guided';
    const raw=current?captureBytes(read):null;
    const states=current?{}:guided(), errors={};
    const descriptors=sources.map(source=>{
      let status=raw?.[source.id].status??'available';
      if (current && status==='available') {
        try { states[source.id]=adapters[source.id].restore(raw[source.id].text); }
        catch { status='invalid'; }
      }
      if (status==='invalid'||status==='unavailable') errors[source.id]='Source checkpoint could not be validated.';
      const data=states[source.id];
      const revision=data?.revision??data?.commands?.length??null;
      const url=source.id==='purchasing'&&current?source.url+'?source=current':source.url;
      const {key,...identity}=source;
      return {...identity,mode,status,revision,url,namespace:source.family+'/'+source.id,
        scenario:{purchasing:current?'Lakeside purchasing session':'SYN-MANAGEMENT-1',maintenance:'SYN-MACHINE-1',
          work:'SYN-WORK-1',ca01:service.caseId,ladder:Ladder.fixture.occurrence,stock:Stock.fixture.request}[source.id],
        coverage:status==='available'?'Admitted native checkpoint':'Source coverage missing',
        reason:{available:'Native command replay passed.',absent:'No saved checkpoint in this tab.',
          invalid:'Native checkpoint replay failed.',unavailable:'Source could not be read or exceeded the capture limit.'}[status],
        effective:null,lastEvent:null,timePrecision:'Not supplied by this descriptor'};
    });
    const m=management.compile(states,errors);
    for (const source of descriptors.slice(0,3)) {
      if (source.status==='available' && m.sources[source.id].status!=='available') {
        source.status='invalid'; source.revision=null; source.coverage='Native validation failed'; source.reason=m.sources[source.id].reason;
      }
    }
    const ca=states.ca01?service.evidenceReport(states.ca01):null;
    const lr=states.ladder?Ladder.report(states.ladder):null;
    const sr=states.stock?stock.report(states.stock):null;
    Object.assign(descriptors[0],{lastEvent:m.finance?.lastActionAt??null,timePrecision:'Native fictional UTC action when recorded'});
    const workTimes=(states.work?.work??[]).map(row=>row.performedAt).sort();
    Object.assign(descriptors[2],{lastEvent:workTimes.at(-1)??null,timePrecision:'Latest recorded fictional work time in UTC'});
    Object.assign(descriptors[3],{effective:service.samples[0].date,timePrecision:'Seeded observation date only'});
    Object.assign(descriptors[4],{effective:Ladder.fixture.period,timePrecision:'Fictional inspection period'});
    Object.assign(descriptors[5],{effective:Stock.fixture.effective,timePrecision:'Fictional fixture date'});
    const context=await (planning ??= planningEvidence());
    const evidence=lanes.map(source=>({...source,...context[source.id],namespace:source.family+'/'+source.id,
      scenario:context[source.id].revision,status:'available',coverage:source.id==='research'?'Context only':'Published fixture scope'}));
    const maintenanceHistory=m.maintenance?{
      reviewed:m.maintenance.reviewedCases,handedOff:m.maintenance.handedOffCases,awaitingHandoff:m.maintenance.awaitingHandoff,
      reviews:states.maintenance.reviews.map(({caseId,decision,note,actor,revision})=>({caseId,decision,note,actor,revision})),
      handoffs:m.maintenance.handoffs.map(({caseId,asset,requestId,workOrder,revision})=>({caseId,asset,requestId,workOrder,revision}))
    }:null;
    const workHistory=m.execution?{
      awaiting:m.execution.awaitingCurrentVerification,returned:m.execution.returnedCurrent,context:m.execution.currentContextAvailable,
      verified:m.execution.context.verified,unlinked:m.execution.handoffsWithoutLinkedExecution,
      records:m.execution.context.records.map(record=>{
        const {id,asset,performedAt,reference,requestId,poLineId,workOrder}=states.work.work.find(row=>row.id===record.workId);
        const review=states.work.reviews.find(row=>row.workId===id);
        return {...record,id,asset,performedAt,reference,requestId,poLineId,workOrder,
          review:review?{decision:review.decision,reason:review.reason,revision:review.revision,
            snapshot:review.evidence?.snapshotId??null,actor:review.actor}:null};
      })
    }:null;
    const queue=[];
    const add=(sourceId,id,owner,action,evidenceText,fragment='',state='action')=>{
      const source=[...descriptors,...evidence].find(item=>item.id===sourceId);
      queue.push({id:source.namespace+'/'+id,record:id,source:sourceId,owner,action,evidence:evidenceText,
        url:source.url+fragment,mode:source.mode,state});
    };
    for(const doc of m.finance?.heldDocuments??[]) add('purchasing',doc.id,doc.owner??'AP reviewer',
      'Review held invoice '+doc.id,doc.reasons.join(' '),'#management-invoice-review-heading');
    for(const hold of m.procurement?.codingHolds??[]) add('purchasing',hold.id,hold.owner,
      'Resolve requisition coding '+hold.id,hold.reason,'#management-coding-holds');
    if(maintenanceHistory?.awaitingHandoff) add('maintenance','handoff','Maintenance planner','Stage released maintenance requests',
      maintenanceHistory.awaitingHandoff+' released cases await a native purchasing handoff.','#condition-review');
    for(const row of workHistory?.records??[]) {
      if(!row.isLatest) continue;
      if(row.context!=='current') {
        add('work',row.id,'Reliability lead','Reconcile sources for '+row.id,row.label+'. The original work evidence is retained.',
          '#work-source-context','coverage');
      } else if(row.verificationStatus==='Awaiting independent verification') {
        add('work',row.id,'Independent verifier','Verify '+row.id,'Review latest work for '+row.caseId+'.','#work-review-reason');
      } else if(row.review?.decision==='return') {
        add('work',row.id,'Maintenance technician','Review returned work '+row.id,row.review.reason,'#history-heading');
      }
    }
    for(const source of descriptors.filter(row=>row.status!=='available')) add(source.id,'coverage','Source owner',
      'Check '+source.label+' availability',source.reason,'','coverage');
    if(lr?.measures.openCases) add('ladder',lr.scope.corrective,'Safety reviewer','Review open corrective case',
      'Use the native inspection and disposition record.','#workspace');
    if(sr?.requestStatus==='Open') add('stock',sr.scope.request,'Restocker','Review point-of-use need',
      sr.inventory.outstanding+' bundles remain outstanding.','#stock-workspace');
    for(const item of ca?.finances.documents.filter(doc=>doc.status==='Held')??[]) add('ca01',item.id,item.owner??'AP reviewer',
      'Review service invoice '+item.id,item.reasons.join(' '),'#receipt-heading');
    if(ca?.work.at(-1)?.status==='returned') add('ca01',ca.caseId,'Maintenance technician','Review returned CA-01 work',
      'A new work version needs an independent review.','#work-heading');
    add('renovation','approval','Facilities planner','Confirm swing-space access before closure',
      'Verify temporary capacity, eligible departments and commissioning. The modeled handback remains conditional.','','planning');
    add('industrial','investigation','Manufacturing planner','Review qualified capacity and investment',
      'Inspect the leading investigation and missing installation evidence in the independent site study.','#decision','planning');
    const hallTotals=ca?reporting.select(ca.finances):null;
    return {format:'ASTER-MANAGEMENT-EVIDENCE',version:1,registryRevision,mode,capturedAt:current?capturedAt:null,
      fictional:true,sources:descriptors,evidence,queue,
      lakeside:{finance:m.finance?{totals:m.finance.totals,invoiceCount:m.finance.invoiceCount,heldInvoiceCount:m.finance.heldInvoiceCount,
        readyInvoiceCount:m.finance.readyInvoiceCount,codingCoverage:m.finance.codingCoverage,heldCodingRequests:m.procurement.codingHolds.length}:null,
        maintenance:maintenanceHistory,work:workHistory},
      ca01:ca?{caseId:ca.caseId,asset:ca.asset,financial:hallTotals.totals,document:ca.finances.documents[0]??null,po:ca.finances.dimensions.poLines[0]??null,
        verification:ca.latestVerified,work:ca.work.map(row=>({id:row.id,version:row.version,status:row.status})),observation:ca.condition[0]}:null,
      ladder:lr?{caseId:lr.scope.corrective,occurrence:lr.scope.occurrence,measures:lr.measures,disposition:lr.disposition,work:lr.work.map(row=>({id:row.id,version:row.version,status:row.status}))}:null,
      stock:sr?{requestId:sr.scope.request,stockPoint:sr.scope.stockPoint,item:sr.scope.item,financial:sr.finances,document:sr.invoice,po:sr.po,inventory:sr.inventory,status:sr.requestStatus}:null};
  };
}
