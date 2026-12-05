import * as Ladder from '../ladder/ladder-case.js';
import * as Stock from '../replenishment/stock-case.js';
import { fixture as workplace } from '../../work/workplace-planning/fixture.js';
import { evaluate } from '../../work/workplace-planning/model.js';
import { createGuidedProposal, evaluateRenovation } from '../../work/workplace-planning/renovation.js';
import { evaluateStudy } from '../../work/industrial-planning/study.js';

export const registryRevision = 'aster-executive-r1';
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
  ['industrial','Industrial site study','industrial-planning',null,'planning','aster-p2-study-r1','../../work/industrial-planning/'],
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

  const context = async () => {
    const plan=evaluate(workplace,workplace.scenario);
    const proposal=await createGuidedProposal(workplace.scenario);
    const renovation=await evaluateRenovation(proposal,workplace.scenario);
    const industrial=evaluateStudy();
    const leading=industrial.alternatives.find(row=>row.id===industrial.investigation[0])??null;
    return [
      {revision:workplace.observation.snapshot,effective:workplace.observation.date,value:plan.observation},
      {revision:workplace.snapshots[0].id,effective:workplace.referenceDate,value:{demand:plan.demand.total,options:plan.options.map(r=>({id:r.id,label:r.label,total:r.total,status:r.status,dedicatedGap:r.dedicatedGap,sharedGap:r.sharedGap}))}},
      {revision:proposal.fingerprint,effective:workplace.referenceDate,value:{handback:renovation.handback,geometry:renovation.geometry,budget:renovation.budget,readiness:renovation.readiness,
        schedule:{closedFrom:renovation.schedule.closedFrom,plannedReopen:renovation.schedule.plannedReopen,closureDays:renovation.schedule.closureDays},
        phases:renovation.phases.map(({id,start,finish,status,dedicated,shared,dedicatedGap,sharedGap,pools,meetings,supportReadiness})=>({id,start,finish,status,dedicated,shared,dedicatedGap,sharedGap,pools,meetings,supportReadiness}))}},
      {revision:industrial.source.id,effective:industrial.source.effective,value:{physicalSite:industrial.source.physicalSite,capacity:industrial.baseline.totalOutput,demand:industrial.baseline.totalDemand,
        shortfall:industrial.baseline.shortfall,bindingMachines:industrial.baseline.bindingMachines,decision:industrial.investigation,
        alternative:leading?.finances.npvCents??null,leading:leading?{id:leading.id,label:leading.label,decision:leading.decision,gates:leading.gates,
          cashFlows:leading.finances.rows,annualNetCents:leading.finances.annualNetCents,output:leading.capacity.totalOutput}:null,
        alternatives:industrial.alternatives.map(row=>({id:row.id,label:row.label,decision:row.decision,npvCents:row.finances.npvCents,
          gates:row.gates.filter(g=>g.status==='FAIL'||g.status==='UNRESOLVED')}))}},
      {revision:'BPI Challenge 2019',effective:null,value:null}
    ].map((entry,index)=>({...lanes[index],...entry,status:'available',coverage:index===4?'Context only':'Published fixture scope'}));
  };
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
      const url=['purchasing','work'].includes(source.id)&&current?source.url+'?source=current':source.url;
      const {key,...identity}=source;
      return {...identity,mode,status,revision,url,namespace:source.family+'/'+source.id,
        coverage:status==='available'?'Admitted native checkpoint':'Source coverage missing',
        effective:null,lastEvent:null,timePrecision:'Not supplied by this descriptor'};
    });
    const m=management.compile(states,errors);
    for (const source of descriptors.slice(0,3)) {
      if (source.status==='available' && m.sources[source.id].status!=='available') {
        source.status='invalid'; source.revision=null; source.coverage='Native validation failed';
      }
    }
    const ca=states.ca01?service.evidenceReport(states.ca01):null;
    const lr=states.ladder?Ladder.report(states.ladder):null;
    const sr=states.stock?stock.report(states.stock):null;
    Object.assign(descriptors[0],{lastEvent:m.finance?.lastActionAt??null,timePrecision:'Native fictional UTC action when recorded'});
    Object.assign(descriptors[3],{effective:service.samples[0].date,timePrecision:'Seeded observation date only'});
    Object.assign(descriptors[4],{effective:Ladder.fixture.period,timePrecision:'Fictional inspection period'});
    Object.assign(descriptors[5],{effective:Stock.fixture.effective,timePrecision:'Fictional fixture date'});
    const evidence=await (planning ??= context());
    const queue=[];
    const add=(sourceId,id,owner,action,evidenceText)=>{
      const source=[...descriptors,...evidence].find(item=>item.id===sourceId);
      queue.push({id:sourceId+'/'+id,source:sourceId,owner,action,evidence:evidenceText,url:source.url,mode:source.mode});
    };
    for(const doc of m.finance?.heldDocuments??[]) add('purchasing',doc.id,doc.owner??'AP reviewer',('Review held invoice '+doc.id),doc.reasons.join(' '));
    for(const hold of m.procurement?.codingHolds??[]) add('purchasing',hold.id,hold.owner,'Resolve requisition coding',hold.reason);
    if(m.execution?.awaitingCurrentVerification) add('work','verify','Independent verifier','Review latest work evidence',m.execution.awaitingCurrentVerification+' source-linked work items await verification.');
    for(const source of descriptors.filter(row=>row.status!=='available')) add(source.id,'coverage','Source owner',('Check '+source.label+' availability'),source.status);
    if(lr?.measures.openCases) add('ladder','disposition','Safety reviewer','Review open corrective case','Use the native inspection and disposition record.');
    if(sr?.requestStatus==='Open') add('stock','transfer','Restocker','Review point-of-use need',sr.inventory.outstanding+' bundles remain outstanding.');
    if(ca?.finances.exceptions.length) for(const item of ca.finances.documents.filter(d=>d.status==='Held'))
      add('ca01',item.id,item.owner??'AP reviewer','Review service invoice',item.reasons.join(' '));
    add('renovation','approval','Facilities planner','Check proposed handback and swing space','The schedule and budget are modeled and the handback remains conditional.');
    add('industrial','investigation','Manufacturing planning','Review industrial investigation options','Inspect modeled capacity and mandatory constraints in the independent study.');
    const hallTotals=ca?reporting.select(ca.finances):null;
    return {format:'ASTER-MANAGEMENT-EVIDENCE',version:1,registryRevision,mode,capturedAt:current?capturedAt:null,
      fictional:true,sources:descriptors,evidence,queue,
      lakeside:{finance:m.finance?{totals:m.finance.totals,invoiceCount:m.finance.invoiceCount,heldInvoiceCount:m.finance.heldInvoiceCount,
        readyInvoiceCount:m.finance.readyInvoiceCount,codingCoverage:m.finance.codingCoverage,heldCodingRequests:m.procurement.codingHolds.length}:null,
        maintenance:m.maintenance?{reviewed:m.maintenance.reviewedCases,handedOff:m.maintenance.handedOffCases,awaitingHandoff:m.maintenance.awaitingHandoff}:null,
        work:m.execution?{awaiting:m.execution.awaitingCurrentVerification,returned:m.execution.returnedCurrent,context:m.execution.currentContextAvailable,
          verified:m.execution.currentContextAvailable?m.execution.context.verified.current:null,
          history:m.execution.context.records.map(({workId,caseId,isLatest,verificationStatus,context,purchasing,maintenance})=>({workId,caseId,isLatest,verificationStatus,context,
            purchasing:{relation:purchasing.relation,capturedRevision:purchasing.capturedRevision,currentRevision:purchasing.currentRevision},
            maintenance:{relation:maintenance.relation,capturedRevision:maintenance.capturedRevision,currentRevision:maintenance.currentRevision}}))}:null},
      ca01:ca?{financial:hallTotals.totals,document:ca.finances.documents[0]??null,po:ca.finances.dimensions.poLines[0]??null,
        verification:ca.latestVerified,work:ca.work.map(row=>({id:row.id,version:row.version,status:row.status})),observation:ca.condition[0]}:null,
      ladder:lr?{measures:lr.measures,disposition:lr.disposition,work:lr.work.map(row=>({id:row.id,version:row.version,status:row.status}))}:null,
      stock:sr?{financial:sr.finances,document:sr.invoice,po:sr.po,inventory:sr.inventory,status:sr.requestStatus,discrepancy:sr.discrepancy}:null};
  };
}
