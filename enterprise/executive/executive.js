import { makeExecutive } from './evidence.js';
import { dictionary, selectedSettlement } from './semantics.js';
const G=globalThis;
const model=makeExecutive({management:G.Management,examples:G.ManagementScenarios,purchasing:G.Journey,maintenance:G.Machines,
  work:G.WorkExecution,service:G.AsterHallService,stockPolicy:G.AsterStockPolicy,reporting:G.BusinessReport});
let definitions=[];
const get=id=>document.getElementById(id);
const esc=value=>String(value??'Unavailable').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const put=(id,text)=>{get(id).textContent=text;};
const render=(id,html)=>{get(id).innerHTML=html;};
const usd=value=>value==null?'Unavailable':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(value/100);
const n=value=>value==null?'Unavailable':new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(value);
const link=(url,text)=>'<a href="'+esc(url)+'">'+esc(text)+'</a>';
const roles={all:[],finance:['purchasing','ca01','stock'],reliability:['maintenance','work','ca01'],frontline:['ladder','stock'],facilities:['occupancy','workplace','renovation'],manufacturing:['industrial']};
const table=(title,labels,rows)=>'<div class="exec-table" role="region" aria-label="'+esc(title)+'" tabindex="0"><table><caption>'+
  esc(title)+'</caption><thead><tr>'+labels.map(label=>'<th scope="col">'+esc(label)+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(([head,...values])=>'<tr><th scope="row">'+esc(head)+'</th>'+values.map(value=>'<td>'+esc(value)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
let pack;
function drawQueue(){
  const lane=roles[get('role').value], queue=pack.queue.filter(row=>!lane.length||lane.includes(row.source));
  render('queue',queue.length?queue.map(row=>'<li><strong>'+esc(row.action)+'</strong><span>'+esc(row.owner+' · '+row.mode)+
    '</span><p>'+esc(row.evidence)+'</p>'+link(row.url,'Open native evidence')+'</li>').join(''):'<li>No admitted exceptions for this role in this capture. Review source coverage before drawing conclusions.</li>');
  const destinations=[...pack.sources,...pack.evidence].filter(row=>!lane.length||lane.includes(row.id));
  render('role-sources',destinations.map(row=>'<li>'+link(row.url,row.label)+' · '+esc(row.mode+' · '+row.status)+'</li>').join(''));
}
function drawBasket(){
  const visible=get('select-cases').checked;
  get('basket').hidden=!visible;
  if(!visible)return;
  const basket=selectedSettlement(pack);
  render('basket','<h3>'+esc(basket.label)+'</h3><p><strong>'+usd(basket.paid)+'</strong> · '+basket.coverage+' of 2 eligible cases</p>'+
    table('Selected settlement sources',['Case','Revision','Effective basis','Simulated paid'],
     basket.components.map(row=>[row.id,row.revision,row.timeBasis,usd(row.paid)]))+'<p>'+esc(basket.basis)+'</p>');
}
function draw(){
  definitions=dictionary(G.BusinessReport.measures,pack);
  put('mode-label',pack.mode==='guided'?'Guided evidence':'Captured session evidence');
  put('coverage',pack.sources.filter(row=>row.status==='available').length+' / '+pack.sources.length+' journal sources admitted');
  put('capture-time',pack.capturedAt?'Captured '+pack.capturedAt+' UTC. Source dates are listed separately.':'Deterministic fictional examples.');
  drawQueue();
  render('sources', [...pack.sources,...pack.evidence].map(row=>'<li><strong>'+link(row.url,row.label)+'</strong><span>'+
    esc(row.mode+' · '+row.status)+' · '+esc(row.site??'Physical site unassigned')+'</span><small>'+
    esc(row.schema+' · Revision '+(row.revision??'unavailable')+' · '+row.coverage)+'</small><small>'+
    esc(row.lastEvent||row.effective||'Source time unavailable')+' · '+esc(row.timePrecision??'Published source basis')+'</small></li>').join(''));
  const f=pack.lakeside.finance, facts=Object.entries(G.BusinessReport.measures).map(([id,m])=>[m.label,usd(f?.totals[id]),m.definition]);
  facts.push(['Distinct invoice documents',n(f?.invoiceCount),'One native document ID in this journal'],
    ['Held invoice documents',n(f?.heldInvoiceCount),'Current held status'],
    ['Ready invoice documents',n(f?.readyInvoiceCount),'Current Ready status'],
    ['Held requisitions',n(f?.heldCodingRequests),'Separate from invoice holds'],
    ['Approved PO coding coverage',f?.codingCoverage?(n(f.codingCoverage.codedLines)+' / '+n(f.codingCoverage.poLines)+' coded lines'+(f.codingCoverage.poLines===0?' · rate not applicable':'')):'Unavailable','Distinct approved PO lines only; excludes held or unapproved requisitions']);
  render('financial',table('Lakeside financial control',['Measure','Amount or count','Basis'],facts)+
    '<p>Posted equals paid plus unpaid. Received-uninvoiced is within open commitment.</p>');
  const c=pack.ca01,l=pack.ladder,s=pack.stock,work=pack.lakeside.work;
  render('operations',table('Separate operational evidence',['Source','Measure','Value'],[
    ['Lakeside work','Awaiting source-linked verification',n(work?.awaiting)],['Lakeside work','Returned / independently verified latest',n(work?.returned)+' / '+n(work?.verified)],
    ['Lakeside maintenance','Reviewed cases',n(pack.lakeside.maintenance?.reviewed)],['Lakeside maintenance','Handoffs / released awaiting handoff',n(pack.lakeside.maintenance?.handedOff)+' / '+n(pack.lakeside.maintenance?.awaitingHandoff)],
    ['CA-01','Simulated paid / latest verified',usd(c?.financial.paid)+' / '+n(c?.verification)],
    ['Ladder','Performed / expected',n(l?.measures.performed)+' / '+n(l?.measures.expected)],
    ['Ladder','Critical occurrences / passed',n(l?.measures.criticalOccurrences)+' / '+n(l?.measures.passed)],
    ['Ladder','Critical responses',n(l?.measures.criticalResponses)],['Ladder','Corrective / verified cases',n(l?.measures.correctiveCases)+' / '+n(l?.measures.verifiedCases)],
    ['Ladder','Original / replacement',l?l.disposition.original+' / '+l.disposition.replacement:'Unavailable'],
    ['Stock','Simulated paid / request',usd(s?.financial.paid)+' / '+(s?.status??'Unavailable')],
    ['Stock','Central / point-of-use bundles',n(s?.inventory.central)+' / '+n(s?.inventory.point)],
    ['Stock','Transferred bundles',n(s?.inventory.transferred)],['Stock','Received / total / outstanding bundles',n(s?.inventory.received)+' / '+n(s?.inventory.total)+' / '+n(s?.inventory.outstanding)]
  ])+table('Work version history (not additional case counts)',['Case or work ID','Version role','Review status','Source context'],[
    ...(work?.history??[]).map(r=>[r.caseId+' · '+r.workId,r.isLatest?'Latest':'Historical',r.verificationStatus,r.context]),
    ...(c?.work??[]).map((r,i)=>['CA-01 · '+r.id,'Version '+r.version+(i===c.work.length-1?' · latest':''),r.status,'Native service checkpoint']),
    ...(l?.work??[]).map((r,i)=>['Ladder · '+r.id,'Version '+r.version+(i===l.work.length-1?' · latest':''),r.status,'Native ladder checkpoint'])
  ]));
  const [observation,workplace,renovation,industrial]=pack.evidence.map(row=>row.value);
  render('context',table('Observation and planning context',['Scope','Mode','Evidence'],[
    ['Workplace sampled occupancy','Observation',observation.occupiedHours+' / '+observation.availableHours+' desk-hours'],
    ['Workplace demand','Planning',workplace.demand+' desks required'],
    ['Renovation','Planning',usd(renovation.budget.totalCents)+' estimate · D'+renovation.handback.plannedDay+' conditional'],
    ['Renovation','Planning',n(renovation.geometry.workstations)+' desks · '+n(renovation.geometry.physicalChairs)+' physical chairs · '+n(renovation.geometry.partitionAdjustedBandMm2/1e6)+' m² after modeled partition'],
    ['Industrial site study','Planning',n(industrial.capacity)+' / '+n(industrial.demand)+' modeled good units/week · physical site unassigned'],
    ['Industrial baseline','Planning',n(industrial.shortfall)+' short · '+industrial.bindingMachines.join(', ')+' binding'],
    ['Industrial investigation','Planning',industrial.leading?industrial.leading.id+' · '+usd(industrial.alternative)+' modeled NPV':'No admitted investigation shortlist'],
    ['Historical P2P research','External','Independent attributed analysis']
  ])+table('Renovation continuity by phase',['Phase','Shared desk supply','Shortfall','Status'],renovation.phases.map(r=>[r.id,n(r.shared),n(r.sharedGap),r.status]))+
    table('Renovation readiness',['Review','Status'],renovation.readiness.map(r=>[r.label,r.status]))+
    table('Industrial scenario decision evidence',['Scenario','Decision','Modeled NPV','Open or failed gates'],industrial.alternatives.map(r=>[r.id,r.decision,usd(r.npvCents),r.gates.map(g=>g.label+': '+g.status).join('; ')])));
  const field=(name,value)=>'<dt>'+esc(name)+'</dt><dd>'+esc(value)+'</dd>';
  render('definitions',definitions.map(row=>'<details class="exec-metric"><summary>'+esc(row.label+' · '+row.unit)+'</summary><dl>'+
    field('Business question',row.question)+field('Grain',row.grain)+field('Calculation',row.definition)+field('Filters',row.filters)+
    field('Numerator / denominator',row.numerator?row.numerator+' / '+row.denominator:'Not a ratio')+
    field('Cutoff and time basis',row.cutoff.map(c=>c.source+': '+(c.lastEvent??c.effective??'source time unavailable')).join('; '))+
    field('Required source coverage',row.coverage.admitted+' / '+row.coverage.required+' admitted · '+row.coverage.rule)+
    field('Comparability and aggregation',row.comparability+' · '+row.aggregation)+field('Unavailable behavior',row.unavailable)+field('Owner',row.owner)+
    '<dt>Native drillthrough</dt><dd>'+row.drillthrough.map(d=>d.url?link(d.url,d.label):esc(d.label)).join(' · ')+'</dd></dl></details>').join(''));
  drawBasket();
}
async function open(current){
  for(const id of ['capture','guided']) get(id).disabled=true;
  try{
    if(current){const storage=sessionStorage;pack=await model({read:key=>storage.getItem(key),capturedAt:new Date().toISOString()});}else pack=await model();
    draw();get('exec-app').hidden=false;get('startup').hidden=true;put('status','');
  }catch(error){put('status',error.message);}
  finally{for(const id of ['capture','guided']) get(id).disabled=false;}
}
get('capture').onclick=()=>open(true);
get('guided').onclick=()=>open(false);
get('role').onchange=drawQueue;
get('select-cases').onchange=drawBasket;
get('download').onclick=()=>{
  const data={...pack,dictionary:definitions,settlement:get('select-cases').checked?selectedSettlement(pack):null};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='aster-executive-'+pack.mode+'.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
open(false);
