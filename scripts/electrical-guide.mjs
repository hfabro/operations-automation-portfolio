// Independent read-only analytical guide. All metrics come from the native interval projection.
import * as model from "./electrical-assurance.mjs?v=20261208.ea1";
const escape=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const fmt=(n,d=1)=>n===null?"Not available":n.toLocaleString("en-US",{maximumFractionDigits:d,minimumFractionDigits:0});
const unit=(n,u,d=1)=>n===null?"Not available":fmt(n,d)+" "+u;
const money=n=>n===null?"Not available":n.toLocaleString("en-US",{style:"currency",currency:"USD"});
const pct=n=>n===null?"Not available":fmt(n*100,2)+"%";
const time=s=>String(Math.floor(s/2)).padStart(2,"0")+":"+(s%2?"30":"00");
const shortDate=d=>d.slice(5);
const days=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
export const views=Object.freeze([{id:"overview",label:"Energy overview"},{id:"demand",label:"Demand patterns"},{id:"evidence",label:"Evidence quality"},{id:"weather",label:"Weather & comparison"},{id:"decision",label:"Opportunity & cost"}].map(Object.freeze));
const validView=v=>views.some(x=>x.id===v);
const filterKeys=Object.keys(model.defaultFilters);
export function createGuide({initial="overview",source=model.fixture}={}){
 // Native source validation precedes copying, so malformed fixtures cannot enter state.
 const check=model.validateSource(source);if(!check.ok)throw Error("Invalid electrical fixture: "+check.code);
 const records=Object.freeze(source.map(r=>Object.freeze({...r})));
 let filters={...model.defaultFilters},draft={...filters},projection=model.project(filters,records),view=validView(initial)?initial:"overview",notice="",error="",evidenceDate=projection.daily[0]?.date||null,showJSON=false;
 function snapshot(){return Object.freeze({view,filters:Object.freeze({...filters}),draft:Object.freeze({...draft}),projection,notice,error,evidenceDate,showJSON,dirty:filterKeys.some(k=>draft[k]!==filters[k])})}
 function update(key,value){
  if(!filterKeys.includes(key))return false;
  if(key==="reduction"){if(typeof value!=="number"||!model.assumptions.reductionPercent.includes(value))return false}
  else if(typeof value!=="string"||value.length>30)return false;
  draft={...draft,[key]:value};
  const next=model.project(draft,records);
  if(!next.ok){error="Invalid selection. Choose an ordered date range within February 2027 and supported filters. The report and export still use the last valid selection.";notice="";return false}
  projection=next;filters={...draft};error="";notice="Selection applied. "+next.observed+" of "+next.expected+" expected intervals observed.";
  if(!next.daily.some(d=>d.date===evidenceDate))evidenceDate=next.daily[0]?.date||null;
  showJSON=false;return true;
 }
 function reset(){filters={...model.defaultFilters};draft={...filters};projection=model.project(filters,records);evidenceDate=projection.daily[0]?.date||null;showJSON=false;error="";notice="All analytical filters and the hypothetical reduction reset. Source evidence unchanged.";return true}
 function selectView(v){if(!validView(v))return false;view=v;return true}
 function selectDate(d){if(!projection.daily.some(x=>x.date===d))return false;evidenceDate=d;return true}
 function inspectJSON(){showJSON=!showJSON;return showJSON}
 function exportEvidence(){return model.exportEvidence(filters,records)}
 return Object.freeze({snapshot,update,reset,selectView,selectDate,inspectJSON,exportEvidence});
}
const esc=escape;
function option(value,label,selected){return '<option value="'+esc(value)+'"'+(String(value)===String(selected)?' selected':'')+'>'+esc(label)+'</option>'}
function select(id,label,options,value){return '<label for="'+id+'">'+esc(label)+'<select id="'+id+'" data-ea-filter="'+id.slice(7)+'">'+options.map(([v,t])=>option(v,t,value)).join("")+'</select></label>'}
export function renderFilters(s){
 const f=s.draft;
 return '<div class="ops-filters ea-filters">'+
 ["start","end"].map(k=>'<label for="energy-'+k+'">'+(k==="start"?"From (UTC)":"Through (UTC)")+'<input type="date" id="energy-'+k+'" data-ea-filter="'+k+'" min="'+model.dates[0]+'" max="'+model.dates.at(-1)+'" value="'+esc(f[k])+'"></label>').join("")+
 select("energy-meter","Measurement boundary",[["combined","Combined · coincident"],...model.meters.map(m=>[m.id,m.name])],f.meter)+
 select("energy-type","Day type",[["All","All days"],["Weekday","Weekday"],["Weekend","Weekend"]],f.type)+
 select("energy-temp","Temperature band",[["All","All temperatures"],["Cool","Below 45°F"],["Warm","45°F or above"]],f.temp)+
 select("energy-dow","Weekday",[["All","All weekdays"],...days.map((d,i)=>[String(i),d])],f.dow)+
 '<button type="button" data-ea-reset>Reset filters</button></div>';
}
const kpis=entries=>'<div class="ops-kpis">'+entries.map(([label,value,key])=>'<div class="ops-kpi"'+(key?' data-ea-kpi="'+key+'"':'')+'><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>').join("")+'</div>';
const table=(caption,heads,rows)=>'<div class="ops-table-wrap" tabindex="0" role="region" aria-label="'+esc(caption)+'"><table><caption>'+esc(caption)+'</caption><thead><tr>'+heads.map(h=>'<th scope="col">'+esc(h)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>i===0?'<th scope="row">'+esc(v)+'</th>':'<td>'+esc(v)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
function chart(title,rows,field,yUnit,label){
 // Separate observations into runs; missing points are not drawn or bridged.
 const numbers=rows.map(r=>r[field]).filter(x=>x!==null),max=Math.max(1,...numbers)*1.08;
 const x=i=>48+i*624/Math.max(1,rows.length-1),y=v=>208-170*v/max;
 const runs=[];let run=[];
 rows.forEach((r,i)=>{if(r[field]===null){if(run.length)runs.push(run);run=[]}else run.push({x:x(i),y:y(r[field]),label:label(r),partial:r.observed<r.expected})});if(run.length)runs.push(run);
 const marks=runs.map(points=>'<polyline class="ea-series" points="'+points.map(p=>p.x.toFixed(2)+","+p.y.toFixed(2)).join(" ")+'"/>'+points.map(p=>'<circle class="'+(p.partial?'ea-partial':'ea-dot')+'" cx="'+p.x.toFixed(2)+'" cy="'+p.y.toFixed(2)+'" r="3"><title>'+esc(p.label+(p.partial?" · partial coverage":""))+'</title></circle>').join("")).join("");
 const grid=[0,.5,1].map(f=>'<line class="gridline" x1="48" x2="672" y1="'+y(max*f)+'" y2="'+y(max*f)+'"/><text x="42" y="'+(y(max*f)+4)+'" text-anchor="end">'+esc(fmt(max*f,0))+'</text>').join("");
 const first=rows[0],last=rows.at(-1),axis=r=>r?.date?shortDate(r.date):r?time(r.slot):"—";
 return '<article class="ops-card ea-chart-card"><h3>'+esc(title)+'</h3>'+(numbers.length?'<svg class="ops-chart ea-chart" viewBox="0 0 710 245" role="img" aria-label="'+esc(title+" ("+yUnit+"). Exact values and coverage in the table below.")+'">'+grid+marks+'<text x="48" y="233">'+esc(axis(first))+'</text><text x="672" y="233" text-anchor="end">'+esc(axis(last))+'</text></svg>':'<p class="ops-notice">No observed values to plot.</p>')+'<p class="ops-caption">'+esc(yUnit)+' · Open marker = partial coverage. Gaps are not interpolated.</p></article>';
}
function bars(title,entries){const max=Math.max(1,...entries.filter(x=>x[1]!==null).map(x=>x[1]));return '<article class="ops-card"><h3>'+esc(title)+'</h3>'+entries.map(([label,n,observed,expected])=>'<div class="ops-bar-row"><span>'+esc(label)+'</span><div class="ops-bar-track">'+(n===null?"":'<div class="ops-bar-fill" style="width:'+(100*n/max)+'%"></div>')+'</div><strong>'+esc(n===null?"No data":unit(n,"kW"))+'</strong><small>'+observed+' / '+expected+' intervals</small></div>').join("")+'</article>'}
function daily(p){return table("Daily interval evidence",["UTC date","Observed / expected","Energy kWh","Peak kW","Min kW","Temp °F"],p.daily.map(d=>[d.date,d.observed+" / "+d.expected,fmt(d.energyKWh,3),fmt(d.peakKW,3),fmt(d.minKW,3),d.temperature]))}
function matrix(p){const m=p.matrix;return '<div class="ops-heat-legend" id="ops-matrix-explainer"><span>Average demand (kW)</span><span aria-hidden="true" class="ops-heat-scale">'+[0,1,2,3,4].map(i=>'<span class="ops-heat-swatch ops-heat-'+i+'"></span>').join("")+'</span><span>'+esc(m.min===null?"No observations":fmt(m.min,1)+"–"+fmt(m.max,1)+" kW")+' · darker is higher within selected filters · — no matching observation · counts show observed/expected · UTC</span></div><div class="ops-table-wrap ops-heat-wrap" tabindex="0" role="region" aria-label="Half-hour demand matrix" aria-describedby="ops-matrix-explainer"><table class="ops-heat-matrix"><caption>Half-hour demand matrix · average kW</caption><thead><tr><th scope="col">UTC</th>'+days.map(d=>'<th scope="col">'+d+'</th>').join("")+'</tr></thead><tbody>'+m.cells.map((row,slot)=>'<tr><th scope="row">'+time(slot)+'</th>'+row.map(c=>'<td class="'+(c.meanKW===null?"ops-heat-missing":"ops-heat-"+c.shade)+'"><span data-ea-mean>'+esc(c.meanKW===null?"—":fmt(c.meanKW,1))+'</span><small>'+c.observed+'/'+c.expected+'</small></td>').join("")+'</tr>').join("")+'</tbody></table></div>'}
function overview(p){return kpis([["Observed energy",unit(p.energyKWh,"kWh",3),"energy"],["Observed 30-minute peak",unit(p.peakKW,"kW",3),"peak"],["Non-operating energy share",pct(p.nonOperatingShare),"off"],["Estimated CO₂",unit(p.estimatedCO2T,"t",3),"co2"]])+chart("Daily observed electricity use",p.daily,"energyKWh","kWh",d=>d.date+" · "+unit(d.energyKWh,"kWh",3))+bars("Mean load by schedule",[["Operating · weekdays 08–16 UTC",p.operatingMeanKW,p.rows.filter(r=>r.working&&r.watts!==null).length,p.rows.filter(r=>r.working).length],["Non-operating",p.nonOperatingMeanKW,p.rows.filter(r=>!r.working&&r.watts!==null).length,p.rows.filter(r=>!r.working).length]])+'<p class="ops-caption">Energy sums complete observed half-hours only. Estimated emissions use the illustrative 0.31 kg/kWh factor; not a verified emissions inventory.</p>'+daily(p)}
function demand(p){return kpis([["Mean observed load",unit(p.averageKW,"kW",3),"mean"],["95th percentile · nearest rank",unit(p.p95KW,"kW",3),"p95"],["Minimum observed load",unit(p.minKW,"kW",3),"min"],["Peak / average",unit(p.peakAverage,"×",2),"ratio"]])+chart("Typical half-hour profile",p.profile,"meanKW","kW",r=>time(r.slot)+" · "+unit(r.meanKW,"kW",3))+'<details class="annex-details"><summary>Exact profile values and coverage</summary>'+table("Half-hour profile",["UTC time","Observed / expected","Mean kW"],p.profile.map(r=>[time(r.slot),r.observed+" / "+r.expected,fmt(r.meanKW,3)]))+'</details>'+matrix(p)+'<details class="annex-details"><summary>Peak interval evidence ('+p.peakIntervals.length+')</summary>'+(p.peakIntervals.length?'<ul>'+p.peakIntervals.map(id=>'<li>'+esc(id+" · "+unit(p.peakKW,"kW",3))+'</li>').join("")+'</ul>':'<p>No observed peak.</p>')+'</details>'}
function evidence(s){const p=s.projection,rows=p.rows.filter(r=>r.date===s.evidenceDate);
 return kpis([["Expected intervals",fmt(p.expected,0),"expected"],["Observed intervals",fmt(p.observed,0),"observed"],["Missing intervals",fmt(p.missing,0),"missing"],["Complete days",fmt(p.completeDays,0),"days"]])+ '<p>Source: '+p.source.observed+' of '+p.source.expected+' meter rows. '+(p.filters.meter==="combined"?"A combined interval requires both meter readings.":"Selected meter requires its own reading.")+' Missing records are not zero or estimated. No cross-system join.</p>'+daily(p)+(p.daily.length?'<label class="annex-field" for="ea-evidence-date">Inspect interval date<select id="ea-evidence-date">'+p.daily.map(d=>option(d.date,d.date,s.evidenceDate)).join("")+'</select></label>'+table("Selected date interval evidence",["UTC time",...p.selectedMeters,"Observed kW","Energy kWh","Quality"],rows.map(r=>[time(r.slot),...r.parts.map(x=>x.watts===null?"Missing":fmt(x.watts/1000,3)),r.watts===null?"—":fmt(r.watts/1000,3),r.wh===null?"—":fmt(r.wh/1000,3),r.watts===null?"Missing constituent":"Observed"])):'<p>No date matches the selected filters.</p>')+'<div class="annex-actions"><button type="button" data-ea-export class="annex-primary">Download selected evidence JSON</button><button type="button" data-ea-inspect aria-expanded="'+s.showJSON+'">'+(s.showJSON?"Hide JSON evidence":"Inspect JSON evidence")+'</button></div><p class="ops-caption">Export includes exact selected intervals, coverage, matched pairs, scenario and assumptions. It is synthetic evidence, not a utility invoice or meter export.</p>'+(s.showJSON?'<pre class="ea-json" data-ea-json tabindex="0" aria-label="Selected evidence JSON"></pre>':'')}
function weather(p){const c=p.comparison;return kpis([["Mean selected daily temperature",unit(p.meanDailyTemperature,"°F"),"temp"],["Eligible current intervals",fmt(c.eligible,0),"eligible"],["Matched intervals",fmt(c.matched,0),"matched"],["Paired energy difference",unit(c.deltaKWh,"kWh",3),"delta"]])+bars("Mean demand by temperature band",p.weather.map(r=>[r.band==="Cool"?"Below 45°F":"45°F or above",r.meanKW,r.observed,r.expected]))+table("Matched evidence coverage",["Comparison","Result"],[["Matched",c.matched],["Rejected · context mismatch",c.unmatchedWeather],["Rejected · missing reading",c.unmatchedMissing],["Current matched energy",unit(c.currentKWh,"kWh",3)],["Reference matched energy",unit(c.referenceKWh,"kWh",3)],["Difference (current − reference)",unit(c.deltaKWh,"kWh",3)]])+'<p class="ops-notice">Compare selected second-half intervals with the same weekday and UTC slot 14 days earlier, matching operating status and temperature band. Reference dates may be outside the selected date window. Not weather normalization, a prior-year baseline, or evidence of realized savings. Temperature is context, not causation.</p>'}
function decision(p,draftReduction=p.scenario.percent){const s=p.scenario;return '<label class="annex-field" for="energy-reduction">Hypothetical non-operating load reduction<select id="energy-reduction" data-ea-filter="reduction">'+model.assumptions.reductionPercent.map(v=>option(v,v+"%",draftReduction)).join("")+'</select></label>'+kpis([["Observed energy",unit(p.energyKWh,"kWh",3),"baseline"],["Modeled avoided energy",unit(s.avoidedKWh,"kWh",3),"avoided"],["Modeled remaining energy",unit(s.modeledKWh,"kWh",3),"modeled"],["Modeled delivery-only reduction",money(s.deliveryOnlyAvoidedUSD),"avoid-cost"]])+table("Decision and billing boundaries",["Metric","Value"],[["Observed peak",unit(p.peakKW,"kW",3)],["Modeled peak",unit(s.modeledPeakKW,"kW",3)],["Modeled peak difference",unit(s.peakDifferenceKW,"kW",3)],["Eligible observed non-operating intervals",s.eligibleObserved],["Illustrative delivery rate","4.2¢/kWh"],["Observed-window delivery estimate",money(p.deliveryUSD)],["Supply / demand charges / tax / adjustments","Unavailable"],["Demand-charge reduction","Not supported"],["Full electricity bill","Unavailable"]])+'<p class="ops-notice">Hypothetical reduction applies only to observed non-operating intervals. It does not modify source evidence or issue a control command. Review equipment criticality and required base load before any real trial. No missing-value imputation, annualization, actual tariff or achieved savings claim.</p>'}
export function renderGuide(s){
 const p=s.projection,view=views.find(v=>v.id===s.view),boundary=p.expected===0?"No intervals match these filters. Adjust the date range or slicers.":p.observed===0?"No observed intervals. Missing readings are not zero.":p.complete?"Complete coverage of the selected interval window.":"Partial coverage: observed subtotal only; not full selected-period consumption or billing demand.";
 return '<section class="ops-pad ea-report"><h2 id="ea-stage" tabindex="-1">'+esc(view.label)+'</h2><p class="ea-boundary" data-ea-coverage>'+esc(p.filters.start+" to "+p.filters.end+" UTC · "+p.observed+" / "+p.expected+" intervals · "+pct(p.coverage))+'</p><p class="ops-notice">'+esc(boundary)+'</p>'+({overview:()=>overview(p),demand:()=>demand(p),evidence:()=>evidence(s),weather:()=>weather(p),decision:()=>decision(p,s.draft.reduction)}[s.view]())+'</section>';
}
export function mountGuide(root,{win=window,source=model.fixture}={}){
 if(root.dataset.eaMounted==="true")throw Error("Already mounted");
 const doc=root.ownerDocument,nav=root.querySelector("[data-ea-nav]"),filters=root.querySelector("[data-ea-filters]"),stage=root.querySelector("[data-ea-stage]"),live=root.querySelector("[data-ea-live]"),error=root.querySelector("[data-ea-error]"),buttons=nav&&[...nav.querySelectorAll("[data-ea-view]")];
 if(!filters||!stage||!live||!error||!buttons||buttons.length!==views.length||views.some(v=>!buttons.some(b=>b.dataset.eaView===v.id)))throw Error("Electrical guide markup incompatible; reload.");
 const hashView=()=>validView(win.location.hash.slice(1))?win.location.hash.slice(1):"overview";
 const guide=createGuide({initial:hashView(),source});root.classList.add("annex-guide","electrical-assurance");let frame=0;
 const selector=v=>'[data-ea-view="'+v+'"]';
 function focus(sel,contextual=false){const n=root.querySelector(sel);if(!n)return;n.focus({preventScroll:true});(contextual?nav:n).scrollIntoView({block:contextual?"start":"nearest",behavior:"instant"})}
 function schedule(){if(frame)win.cancelAnimationFrame(frame);frame=win.requestAnimationFrame(()=>{frame=0;const v=hashView(),target=root.querySelector(selector(v)),active=doc.activeElement;if(win.location.hash&&win.location.hash!=="#system"&&v===guide.snapshot().view&&target&&!target.disabled&&(active===target||active===doc.body||active===doc.documentElement))focus(selector(v),true)})}
 function paint(focusSelector){const s=guide.snapshot();for(const b of buttons){b.disabled=false;b.hidden=false;b.textContent=views.find(v=>v.id===b.dataset.eaView).label;b.setAttribute("aria-pressed",String(b.dataset.eaView===s.view))}
  stage.innerHTML=renderGuide(s);const pre=stage.querySelector("[data-ea-json]");if(pre)pre.textContent=guide.exportEvidence();
  error.hidden=!s.error;error.textContent=s.error;live.textContent=s.error||s.notice;
  for(const el of filters.querySelectorAll("[data-ea-filter]"))el.setAttribute("aria-invalid",String(!!s.error&&["start","end"].includes(el.dataset.eaFilter)));
  if(focusSelector)focus(focusSelector);
 }
 function navigate(v,push){if(!validView(v))return;if(push){const u=new URL(win.location.href);u.hash=v==="overview"?"system":v;if(u.href!==win.location.href)win.history.pushState(null,"",u)}guide.selectView(v);paint(selector(v));if(v!=="overview")schedule()}
 function historyChanged(){const v=hashView();if(v!==guide.snapshot().view)navigate(v,false);else if(v!=="overview")schedule()}
 function change(e){const x=e.target;if(!root.contains(x))return;
  if(x.hasAttribute("data-ea-filter")){const key=x.dataset.eaFilter,value=key==="reduction"?Number(x.value):x.value;const ok=guide.update(key,value);paint(key==="reduction"?"#energy-reduction":null);if(!ok&&key==="reduction")focus("#energy-reduction");return}
  if(x.id==="ea-evidence-date"&&guide.selectDate(x.value))paint("#ea-evidence-date");
 }
 function click(e){const b=e.target.closest("button");if(!b||!root.contains(b)||b.disabled)return;
  if(b.hasAttribute("data-ea-view"))return navigate(b.dataset.eaView,true);
  if(b.hasAttribute("data-ea-reset")){guide.reset();filters.innerHTML=renderFilters(guide.snapshot());paint("[data-ea-reset]");return}
  if(b.hasAttribute("data-ea-inspect")){guide.inspectJSON();paint("[data-ea-inspect]");return}
  if(b.hasAttribute("data-ea-export")){try{const url=win.URL.createObjectURL(new win.Blob([guide.exportEvidence()],{type:"application/json"})),a=doc.createElement("a");a.href=url;a.download="fictional-electrical-assurance.json";doc.body.append(a);a.click();a.remove();win.setTimeout(()=>win.URL.revokeObjectURL(url),1000);live.textContent="Selected fictional evidence download requested."}catch{live.textContent="Download unavailable. Use Inspect JSON evidence instead."}}
 }
 filters.innerHTML=renderFilters(guide.snapshot());root.addEventListener("click",click);root.addEventListener("change",change);win.addEventListener("popstate",historyChanged);win.addEventListener("hashchange",historyChanged);
 const initial=hashView();paint(initial==="overview"?null:selector(initial));if(initial!=="overview"){if(doc.readyState!=="complete")doc.addEventListener("DOMContentLoaded",schedule,{once:true});schedule()}root.dataset.eaMounted="true";
 return Object.freeze({getSnapshot:guide.snapshot,dispose(){if(frame)win.cancelAnimationFrame(frame);doc.removeEventListener("DOMContentLoaded",schedule);root.removeEventListener("click",click);root.removeEventListener("change",change);win.removeEventListener("popstate",historyChanged);win.removeEventListener("hashchange",historyChanged);root.removeAttribute("data-ea-mounted")}});
}
