import { makeExecutive } from './evidence.js?v=20261207.p2r2';
import { dictionary, metricEvidence, selectedSettlement } from './semantics.js';
import { esc, industry, link, metricCards, n, reliability, renovation, frontline, table, usd } from './view.js';
import { digest } from '../../work/workplace-planning/exchange.js';

const G=globalThis;
const model=makeExecutive({management:G.Management,examples:G.ManagementScenarios,purchasing:G.Journey,maintenance:G.Machines,
  work:G.WorkExecution,service:G.AsterHallService,stockPolicy:G.AsterStockPolicy,reporting:G.BusinessReport});
const get=id=>document.getElementById(id);
const put=(id,text)=>{get(id).textContent=text;};
const render=(id,html)=>{get(id).innerHTML=html;};
const roles={
  all:{scope:[],task:'Review held decisions, evidence gaps and the next accountable role.'},
  finance:{scope:['purchasing','ca01','stock'],task:'Resolve invoice and coding holds in the native purchasing scope.'},
  reliability:{scope:['maintenance','work','ca01'],task:'Check that the latest work version has independent verification and valid source ancestry.'},
  frontline:{scope:['ladder','stock'],task:'Review corrective action, asset disposition and point-of-use replenishment.'},
  facilities:{scope:['workplace','renovation'],task:'Verify eligible swing-space supply and specialist evidence before handback.'},
  manufacturing:{scope:['industrial'],task:'Compare qualified capacity, installation gates and same-demand economics.'}
};
const roleLinks={
  finance:[['purchasing','#management-invoice-review-heading','Invoice evidence']],
  reliability:[['work','#history-heading','Work history'],['maintenance','#condition-review','Condition review']],
  frontline:[['ladder','#evidence','Ladder disposition'],['stock','#stock-evidence','Stock receipts and transfers']],
  facilities:[['renovation','','Renovation plan'],['workplace','','Workplace Studio']],
  manufacturing:[['industrial','#decision','Industrial investment case']]
};
const sourceMode={guided:'Guided',current:'Captured',observation:'Observation',planning:'Planning',external:'External'};
const queueState={action:'Action needed',coverage:'Evidence gap',planning:'Planning decision'};
let pack, sources, definitions, metrics, fingerprint;

const roleUrl=new URL(location.href);
const requestedRole=roleUrl.searchParams.get('role');
if(Object.hasOwn(roles,requestedRole)) get('role').value=requestedRole;

function drawQueue() {
  const role=roles[get('role').value];
  const queue=pack.queue.filter(row=>!role.scope.length||role.scope.includes(row.source));
  put('role-task',role.task);
  const destinations=roleLinks[get('role').value]??[];
  render('role-links',destinations.map(([id,anchor,label])=>link(sources[id].url+anchor,label)).join(''));
  get('role-links').hidden=!destinations.length;
  put('queue-count',queue.length+' '+(queue.length===1?'decision':'decisions')+' in this view');
  render('queue',queue.length?queue.map(row=>'<li><span class="exec-status">'+esc(queueState[row.state]+' · '+sourceMode[row.mode])+
    '</span><strong>'+esc(row.action)+'</strong><span>'+esc(row.owner)+'</span><p>'+esc(row.evidence)+'</p>'+
    link(row.url,'Open '+sources[row.source].label)+'</li>').join(''):'<li>No open decisions in the admitted evidence for this responsibility.</li>');
}

function drawBasket() {
  const visible=get('select-cases').checked;
  get('basket').hidden=!visible;
  if(!visible)return;
  const basket=selectedSettlement(pack);
  render('basket','<h3>'+esc(basket.label)+'</h3><p><strong>'+usd(basket.paid)+'</strong> · '+basket.coverage+' of 2 eligible cases</p>'+
    table('Selected settlement sources',['Case','Revision','Source time reference','Simulated paid'],
      basket.components.map(row=>[sources[row.id].label,row.revision,row.timeBasis===null?'Unavailable':row.timeBasis+' · '+row.timePrecision,usd(row.paid)]))+'<p>'+esc(basket.basis)+'</p>');
}

function drawFinance() {
  const f=pack.lakeside.finance;
  const facts=Object.entries(G.BusinessReport.measures).map(([id,m])=>[m.label,usd(f?.totals[id]),m.definition]);
  facts.push(['Distinct invoice documents',n(f?.invoiceCount),'One native document ID in this journal'],
    ['Held invoice documents',n(f?.heldInvoiceCount),'Current held status'],
    ['Ready invoice documents',n(f?.readyInvoiceCount),'Current ready status'],
    ['Held requisitions',n(f?.heldCodingRequests),'Separate from invoice holds'],
    ['Approved-line coding coverage',f?.codingCoverage?.poLines?n(f.codingCoverage.codedLines)+' / '+n(f.codingCoverage.poLines):
      f?.codingCoverage?.poLines===0?'Not applicable · 0 approved lines':'Unavailable','Distinct approved PO lines']);
  render('financial',table('Lakeside financial control',['Measure','Amount or count','Basis'],facts)+
    '<p>Posted equals paid plus unpaid. Received-uninvoiced is within open commitment. '+
    link(sources.purchasing.url+'#management-financial-evidence','Open native financial allocations')+'</p>');
}

function drawContext() {
  const {occupancy,workplace,research}=sources;
  render('context',table('Observed desk-hours',['Scope','Occupied / available','Sample date'],[
    ['Existing layout',occupancy.value.occupiedHours+' / '+occupancy.value.availableHours,occupancy.effective]
  ])+table('Native workplace planning options · '+n(workplace.value.demand)+' desks required',
    ['Option','Dedicated desks','Shared desks','Total desks','Planning status'],workplace.value.options.map(row=>
      [row.label,n(row.dedicated),n(row.shared),n(row.total),row.status]))+
    '<p>'+link(workplace.url,'Open the Workplace Planning Studio')+' · '+link(research.url,'Open independent historical P2P research')+'</p>');
}

function options(id, rows, initial) {
  const element=get(id);
  const selected=element.value||initial;
  element.replaceChildren(...rows.map(([value,label])=>new Option(label,value)));
  element.value=rows.some(([value])=>value===selected)?selected:rows[0][0];
}
function drawRenovation() {
  const source=sources.renovation;
  render('renovation-evidence',renovation(source.value.variants.find(row=>row.id===get('renovation-case').value),source));
}
function drawIndustry() {
  const source=sources.industrial;
  render('industrial-evidence',industry(source.value,source.value.alternatives.find(row=>row.id===get('industrial-case').value),source));
}
function drawDictionary() {
  if(get('dictionary-panel').open) render('definitions',metricCards(definitions,metrics,get('metric-source').value));
}

function draw() {
  sources=Object.fromEntries([...pack.sources,...pack.evidence].map(row=>[row.id,row]));
  definitions=dictionary(G.BusinessReport.measures,Object.values(sources));
  metrics=metricEvidence(pack,G.BusinessReport.measures);
  put('mode-label',pack.mode==='guided'?'Guided evidence':'Captured session evidence');
  put('coverage',pack.sources.filter(row=>row.status==='available').length+' / '+pack.sources.length+' journal sources admitted');
  put('capture-time',pack.capturedAt?'Captured '+pack.capturedAt+' · Source dates are listed separately.':'Fictional records replayed from native scenarios.');
  get('capture').textContent=pack.mode==='current'?'Refresh session capture':'Capture this session';
  drawQueue();
  render('sources',Object.values(sources).map(row=>'<li><strong>'+link(row.url,row.label)+'</strong><span>'+
    esc(sourceMode[row.mode]+' · '+row.status)+' · '+esc(row.site??'Physical site unassigned')+'</span><small>'+
    esc(row.schema+' · Revision '+(row.revision??'unavailable'))+'</small><small>'+
    esc(row.lastEvent||row.effective||'Source time unavailable')+' · '+esc(row.timePrecision??'Published source basis')+'</small><small>'+
    esc(row.reason??row.coverage)+'</small></li>').join(''));
  drawFinance();
  render('operations',frontline(pack,sources));
  render('reliability',reliability(pack,sources));
  drawContext();
  options('renovation-case',sources.renovation.value.variants.map(row=>[row.id,row.label]),'on-time');
  options('industrial-case',sources.industrial.value.alternatives.map(row=>[row.id,row.id+' · '+row.label]),
    sources.industrial.value.decision[0]??'S00');
  options('metric-source',[...new Set(definitions.map(row=>row.source))].map(id=>[id,sources[id].label]),'purchasing');
  drawRenovation();
  drawIndustry();
  drawDictionary();
  drawBasket();
  drawPack();
}

async function open(current) {
  for(const id of ['capture','guided']) get(id).disabled=true;
  get('exec-app').setAttribute('aria-busy','true');
  try {
    const next=current?await model({read:key=>sessionStorage.getItem(key),capturedAt:new Date().toISOString()}):await model();
    const {capturedAt,...evidence}=next;
    fingerprint=await digest(evidence);
    pack=next;
    draw();
    get('exec-app').hidden=false;
    get('startup').hidden=true;
    put('status','');
  } catch(error) {
    put('status',error.message+(pack?' Previous evidence capture retained; refresh to retry.':''));
  } finally {
    get('exec-app').removeAttribute('aria-busy');
    for(const id of ['capture','guided']) get(id).disabled=false;
  }
}
get('capture').onclick=()=>open(true);
get('guided').onclick=()=>open(false);
get('role').onchange=()=>{
  roleUrl.searchParams.set('role',get('role').value);
  history.replaceState(history.state,'',roleUrl);
  drawQueue();drawPack();
};
get('select-cases').onchange=()=>{drawBasket();drawPack();};
get('renovation-case').onchange=()=>{drawRenovation();drawPack();};
get('industrial-case').onchange=()=>{drawIndustry();drawPack();};
get('metric-source').onchange=drawDictionary;
get('dictionary-panel').addEventListener('toggle',drawDictionary);
function drawPack(){
  if(!pack||!get('evidence-pack').open)return;
  const data={...pack,reportBase:document.querySelector('link[rel=canonical]').href,dictionary:definitions,metrics,evidenceFingerprint:{algorithm:'SHA-256',value:fingerprint,
    scope:'Canonical evidence projection excluding capture time, definitions, derived metric display and UI selections.'},
    reviewSelection:{role:get('role').value,renovation:get('renovation-case').value,industrial:get('industrial-case').value},
    settlement:get('select-cases').checked?selectedSettlement(pack):null};
  put('evidence-pack-json',JSON.stringify(data,null,2)+'\n');
}
get('evidence-pack').addEventListener('toggle',()=>{if(get('evidence-pack').open)drawPack();else put('evidence-pack-json','');});
open(false);
