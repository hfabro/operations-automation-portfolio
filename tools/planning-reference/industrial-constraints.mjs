// Independent P2b fictional calculation reference. Not application runtime or engineering approval.

function industrialPlan(){
  // Coordinates in tenths of feet; integer area in hundredths of square feet.
  const strips=[["production",0,240],["wip",240,310],["raw",310,380],["finished",380,445],["warehouse",445,520],["utilities",520,565],["office",565,645],["support",645,690],["circulation",690,820],["restricted",820,850],["unallocated",850,1000]];
  const rect=(id,left,right,bottom,top)=>({id,left,right,bottom,top});
  return {shell:rect("shell",0,1000,0,1000),zones:strips.map(([id,b,t])=>rect(id,0,1000,b,t)),envelopes:[["M1",0,90],["M2",100,200],["M3",210,305],["M4",320,430],["M5",440,520],["M6",530,610]].map(([id,l,r])=>rect(id,l,r,0,200)),components:[rect("free-a",0,300,850,1000),rect("free-b",300,650,850,1000),rect("free-c",650,1000,850,1000)]};
}

function reconcilePlan(plan){
  const checkRect=r=>{if(!r||typeof r.id!=="string"||!/^[a-zA-Z0-9_-]{1,60}$/.test(r.id)||![r.left,r.right,r.bottom,r.top].every(v=>Number.isSafeInteger(v)&&Math.abs(v)<=100000)||r.left>=r.right||r.bottom>=r.top)throw Error("Invalid rectangle");};
  const area=r=>(r.right-r.left)*(r.top-r.bottom);
  const contains=(a,b)=>a.left<=b.left&&a.right>=b.right&&a.bottom<=b.bottom&&a.top>=b.top;
  const overlaps=(a,b)=>Math.max(a.left,b.left)<Math.min(a.right,b.right)&&Math.max(a.bottom,b.bottom)<Math.min(a.top,b.top);
  function group(rows,parent,label){
    if(!Array.isArray(rows)||rows.length>500)throw Error("Invalid "+label);
    const ids=new Set();let sum=0;
    for(let i=0;i<rows.length;i++){const r=rows[i];checkRect(r);if(ids.has(r.id))throw Error("Duplicate "+label+" ID");ids.add(r.id);if(!contains(parent,r))throw Error(label+" outside parent");for(let j=0;j<i;j++)if(overlaps(rows[j],r))throw Error("Overlapping "+label);sum+=area(r);}
    return sum;
  }
  if(!plan)throw Error("Missing plan");
  const {shell,zones,envelopes,components}=plan;checkRect(shell);
  const gross=area(shell),zoneArea=group(zones,shell,"zones");
  if(zoneArea!==gross)throw Error("Shell allocation does not reconcile");
  const production=zones.find(z=>z.id==="production"),free=zones.find(z=>z.id==="unallocated");
  if(!production||!free)throw Error("Required zone missing");
  const machineArea=group(envelopes,production,"machine envelopes"),componentArea=group(components,free,"unallocated components");
  if(componentArea!==area(free))throw Error("Free components do not reconcile");
  return {unit:"ft²",gross:gross/100,allocated:(gross-area(free))/100,unallocated:area(free)/100,unexplained:(gross-zoneArea)/100,production:area(production)/100,machineArea:machineArea/100,otherProduction:(area(production)-machineArea)/100,machineCoverage:machineArea/area(production),components:components.map(r=>({id:r.id,widthFt:(r.right-r.left)/10,depthFt:(r.top-r.bottom)/10,areaFt2:area(r)/100})),boundary:"Rectangles reconcile only; transport, actual access and engineering approval unresolved"};
}

function envelopeFit(components,widthFt,depthFt){
  if(!Array.isArray(components)||components.length>500||![widthFt,depthFt].every(n=>Number.isFinite(n)&&n>0&&n<=10000))throw Error("Invalid fit input");
  const candidates=components.flatMap(c=>{if(!c||typeof c.id!=="string"||![c.widthFt,c.depthFt].every(n=>Number.isFinite(n)&&n>0))throw Error("Invalid component");return [[widthFt,depthFt,0],[depthFt,widthFt,90]].filter(([w,d])=>w<=c.widthFt&&d<=c.depthFt).map(([, ,rotation])=>({component:c.id,rotation}));});
  return {requiredFt2:widthFt*depthFt,aggregateFt2:components.reduce((s,c)=>s+c.widthFt*c.depthFt,0),largestFt2:Math.max(0,...components.map(c=>c.widthFt*c.depthFt)),candidates,status:candidates.length?"MODELED_FIT":"FIT_FAIL",boundary:"Orthogonal single-component fit only; no installation approval"};
}

function storageModel(rows){
  if(!Array.isArray(rows)||rows.length>500)throw Error("Invalid storage rows");
  const seen=new Set();
  const safe=v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000;
  const result=rows.map(r=>{if(!r||typeof r.id!=="string"||!r.id||seen.has(r.id)||![r.peak,r.unitsPerBin,r.stack].every(safe)||r.unitsPerBin===0||r.stack===0||!Number.isFinite(r.footprint)||r.footprint<=0||r.footprint>10000||!Number.isFinite(r.handling)||r.handling<1||r.handling>10)throw Error("Missing or invalid storage basis");seen.add(r.id);const bins=Math.ceil(r.peak/r.unitsPerBin),positions=Math.ceil(bins/r.stack);return {id:r.id,peak:r.peak,bins,positions,area:positions*r.footprint*r.handling};});
  return {rows:result,peak:result.reduce((s,r)=>s+r.peak,0),bins:result.reduce((s,r)=>s+r.bins,0),positions:result.reduce((s,r)=>s+r.positions,0),area:result.reduce((s,r)=>s+r.area,0),boundary:"Hypothetical simultaneous peak at one declared storage boundary"};
}

function materialsCase({staggered=true,handlingAddition=15,warehouseIncrement=10}={}){
  if(typeof staggered!=="boolean"||!Number.isFinite(handlingAddition)||handlingAddition<0||!Number.isSafeInteger(warehouseIncrement)||warehouseIncrement<0)throw Error("Invalid materials scenario");
  const source=[["A",120,100,20,2,12],["B",90,75,15,1,10],["C",75,50,25,2,16]];
  const rows=shared=>source.map(([id,peak,alt,unitsPerBin,stack,footprint])=>({id,peak:shared&&staggered?alt:peak,unitsPerBin,stack,footprint,handling:1.5}));
  const dedicated=storageModel(rows(false)),shared=storageModel(rows(true));
  const grossRelease=dedicated.area-shared.area,netRelease=grossRelease-handlingAddition;
  return {meanDemandProxy:1530/5*.5,dedicated,shared,grossRelease,additionalHandling:handlingAddition,netPotentialArea:netRelease,warehouse:{grossArea:750,authorizedStorageArea:500,positions:40,occupied:32,increment:warehouseIncrement,utilization:32/40,shortfall:Math.max(0,32+warehouseIncrement-40),status:32+warehouseIncrement>40?"FAIL":"MODELED_PASS"},boundary:"Staggered peaks are an input, not an effect of sharing. No physical release or cash credit verified."};
}

function materialFlow(rows,speed){
  if(!Array.isArray(rows)||rows.length>500||!Number.isFinite(speed)||speed<=0||speed>1000000)throw Error("Invalid path speed or rows");
  const seen=new Set();
  const details=rows.map(r=>{if(!r||typeof r.id!=="string"||!r.id||seen.has(r.id)||!Number.isSafeInteger(r.trips)||r.trips<0||r.trips>1000000||![r.existing,r.proposed,r.handling].every(n=>typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=1000000))throw Error("Missing or invalid path evidence");seen.add(r.id);return {id:r.id,trips:r.trips,existingFt:r.trips*r.existing,proposedFt:r.trips*r.proposed,handlingMin:r.trips*r.handling};});
  const sum=k=>details.reduce((s,r)=>s+r[k],0);
  const existingFt=sum("existingFt"),proposedFt=sum("proposedFt"),handlingMin=sum("handlingMin"),existingMin=existingFt/speed+handlingMin,proposedMin=proposedFt/speed+handlingMin;
  return {details,existingFt,proposedFt,reductionFt:existingFt-proposedFt,reductionFraction:existingFt===0?null:(existingFt-proposedFt)/existingFt,handlingMin,existingMin,proposedMin,reductionMin:existingMin-proposedMin,boundary:"Declared loaded path distances only; no return trips, congestion or cash benefit"};
}

function flowCase(){
  return materialFlow([["Receiving-Raw",12,80,60,2],["Raw-O1",10,60,45,3],["O1-O2",10,50,35,2],["O2-O3",9,70,50,2],["O3-O4",9,45,40,2],["O4-FG",8,65,50,2],["FG-Shipping",8,90,70,2]].map(([id,trips,existing,proposed,handling])=>({id,trips,existing,proposed,handling})),180);
}

function utilityScreen(row){
  if(!row||typeof row.id!=="string"||!row.id||!["kVA","CFM","tons","gpm"].includes(row.unit))throw Error("Unsupported additive resource");
  const keys=["available","existing","reserve","increment"];
  if(keys.some(k=>!Object.hasOwn(row,k)||row[k]!==null&&(typeof row[k]!=="number"||!Number.isFinite(row[k])||row[k]<0||row[k]>1e9)))throw Error("Invalid or unspecified utility input");
  if(!["UNRESOLVED","APPROVED","FAIL"].includes(row.specialist))throw Error("Missing specialist status");
  const headroom=keys.some(k=>row[k]===null)?null:row.available-row.existing-row.reserve-row.increment;
  const numerical=headroom===null?"UNRESOLVED":headroom<0?"FAIL":"MODELED_PASS";
  const status=numerical==="FAIL"||row.specialist==="FAIL"?"FAIL":numerical==="UNRESOLVED"||row.specialist!=="APPROVED"?"UNRESOLVED":"PASS";
  return {...row,headroom,numerical,status};
}

function infrastructureCase(){
  const utilities=[["main","kVA",550,380,70,50],["panel-P1","kVA",140,105,20,50],["air-generation","CFM",460,330,70,40],["air-branch","CFM",null,null,10,30],["hvac","tons",72,54,10,6],["process-cooling","gpm",90,70,10,15]].map(([id,unit,available,existing,reserve,increment])=>utilityScreen({id,unit,available,existing,reserve,increment,specialist:"UNRESOLVED"}));
  const reviews=[{id:"transport-opening",actualFt:8,requiredFt:9,status:"FAIL"},{id:"crane-rigging",status:"UNRESOLVED"},{id:"foundation",status:"UNRESOLVED"},{id:"fire-EHS",status:"UNRESOLVED"},{id:"qualification",status:"UNRESOLVED"},{id:"staffing",status:"UNRESOLVED"},{id:"continuity",status:"UNRESOLVED"},{id:"economic-source",status:"UNRESOLVED"}];
  return {utilities,reviews,status:[...utilities,...reviews].some(r=>r.status==="FAIL")?"FAIL":"UNRESOLVED",boundary:"Numeric screening is not engineering acceptance; units and resource boundaries remain separate"};
}

function potentialArea({scenario,disjoint=false}={}){
  const scopes={S04:[200,120],S05:[39,15],S06:[120,50],S08:[1000,350]};
  if(scenario==="S09"){return {potentialFt2:disjoint?104:null,status:"CONDITIONAL",verifiedFt2:null,boundary:"Requires disjoint scope and geometry; no cash credit"};}
  if(!Object.hasOwn(scopes,scenario))throw Error("Unknown area scenario");
  const [gross,reused]=scopes[scenario];return {gross,reused,potentialFt2:gross-reused,verifiedFt2:null,status:"CONDITIONAL",boundary:"Area ledger only, not geometric proof"};
}

function runReferenceTests(){
  const tests=[];const check=(x,msg="assertion failed")=>{if(!x)throw Error(msg)},near=(a,b,t=1e-8)=>check(Number.isFinite(a)&&Math.abs(a-b)<=t,`${a} != ${b}`),throws=fn=>{let hit=false;try{fn()}catch{hit=true}check(hit,"expected rejection")},test=(name,fn)=>{fn();tests.push(name)};
  test("gross, allocated, free and equipment subarea reconcile",()=>{const p=reconcilePlan(industrialPlan());check(p.gross===10000&&p.allocated===8500&&p.unallocated===1500&&p.unexplained===0&&p.production===2400&&p.machineArea===1110&&p.otherProduction===1290);near(p.machineCoverage,.4625)});
  test("fragmented area blocks 600 ft² machine",()=>{const p=reconcilePlan(industrialPlan()),x=envelopeFit(p.components,20,30);check(x.aggregateFt2===1500&&x.largestFt2===525&&x.requiredFt2===600&&x.status==="FIT_FAIL")});
  test("rotation fit works",()=>{const x=envelopeFit([{id:"a",widthFt:30,depthFt:20}],20,30);check(x.candidates.length===1&&x.candidates[0].rotation===90)});
  test("area alone does not establish fit",()=>check(envelopeFit([{id:"a",widthFt:100,depthFt:6}],20,30).status==="FIT_FAIL"));
  test("touching zones allowed, positive overlap rejected",()=>{const p=industrialPlan();reconcilePlan(p);p.zones[1].bottom=239;throws(()=>reconcilePlan(p))});
  test("unexplained shell gap rejected",()=>{const p=industrialPlan();p.zones[1].bottom=241;throws(()=>reconcilePlan(p))});
  test("envelope outside parent and duplicate ID rejected",()=>{const p=industrialPlan();p.envelopes[0].top=241;throws(()=>reconcilePlan(p));const q=industrialPlan();q.envelopes[1].id=q.envelopes[0].id;throws(()=>reconcilePlan(q))});
  test("free components cannot overlap or disappear",()=>{const p=industrialPlan();p.components[1].left=299;throws(()=>reconcilePlan(p));const q=industrialPlan();q.components.pop();throws(()=>reconcilePlan(q))});
  test("storage container and stack reconciliation",()=>{const m=materialsCase();check(m.meanDemandProxy===153&&m.dedicated.peak===285&&m.dedicated.bins===15&&m.dedicated.positions===11&&m.dedicated.area===192&&m.shared.bins===12&&m.shared.positions===9&&m.shared.area===153&&m.grossRelease===39&&m.netPotentialArea===24)});
  test("coincident peak cannot produce assumed release",()=>{const m=materialsCase({staggered:false});check(m.shared.area===192&&m.grossRelease===0&&m.netPotentialArea===-15)});
  test("warehouse capacity shortage despite gross space",()=>{const x=materialsCase().warehouse;check(x.shortfall===2&&x.status==="FAIL");near(x.utilization,.8)});
  test("warehouse exact capacity is modeled pass",()=>check(materialsCase({warehouseIncrement:8}).warehouse.status==="MODELED_PASS"));
  test("physical bin and position rounding",()=>{const x=storageModel([{id:"a",peak:21,unitsPerBin:20,stack:2,footprint:12,handling:1.5}]);check(x.bins===2&&x.positions===1&&x.area===18)});
  test("missing peak, zero bin or stack rejected",()=>{const a={id:"a",peak:21,unitsPerBin:20,stack:2,footprint:12,handling:1.5};throws(()=>storageModel([{...a,peak:null}]));throws(()=>storageModel([{...a,stack:0}]));throws(()=>storageModel([{...a,unitsPerBin:0}]))});
  test("loaded trip and handling totals",()=>{const x=flowCase();check(x.existingFt===4335&&x.proposedFt===3290&&x.reductionFt===1045&&x.handlingMin===142);near(x.existingMin,166.08333333333334);near(x.proposedMin,160.27777777777777);near(x.reductionMin,5.80555555555556);near(x.reductionFraction,1045/4335)});
  test("zero distance denominator unavailable",()=>check(materialFlow([],180).reductionFraction===null));
  test("invalid path input and zero speed rejected",()=>{throws(()=>materialFlow([],0));throws(()=>materialFlow([{id:"a",trips:1,existing:null,proposed:1,handling:1}],180))});
  test("M7 generation, local distribution and cooling remain separate",()=>{const x=infrastructureCase(),h=Object.fromEntries(x.utilities.map(r=>[r.id,r.headroom]));check(h.main===50&&h["panel-P1"]===-35&&h["air-generation"]===20&&h["air-branch"]===null&&h.hvac===2&&h["process-cooling"]===-5&&x.status==="FAIL")});
  test("positive numerical headroom does not confer approval",()=>{const x=infrastructureCase().utilities[0];check(x.numerical==="MODELED_PASS"&&x.status==="UNRESOLVED")});
  test("historical separate 30 kVA test remains distinct",()=>{const row=infrastructureCase().utilities[1];check(utilityScreen({...row,increment:30}).headroom===-15)});
  test("missing evidence cannot become zero",()=>{const x=infrastructureCase().utilities[3];check(x.headroom===null&&x.status==="UNRESOLVED");throws(()=>utilityScreen({...x,available:undefined}))});
  test("negative headroom overrides claimed review",()=>{const x=infrastructureCase().utilities[1];check(utilityScreen({...x,specialist:"APPROVED"}).status==="FAIL")});
  test("crane load not admitted as additive resource",()=>throws(()=>utilityScreen({id:"crane",unit:"crane-tons",available:5,existing:0,reserve:0,increment:2,specialist:"APPROVED"})));
  test("conditional area ledger values",()=>{check(potentialArea({scenario:"S04"}).potentialFt2===80&&potentialArea({scenario:"S05"}).potentialFt2===24&&potentialArea({scenario:"S06"}).potentialFt2===70&&potentialArea({scenario:"S08"}).potentialFt2===650&&potentialArea({scenario:"S08"}).verifiedFt2===null)});
  test("combined potential requires disjoint scope",()=>{check(potentialArea({scenario:"S09"}).potentialFt2===null&&potentialArea({scenario:"S09",disjoint:true}).potentialFt2===104&&potentialArea({scenario:"S09",disjoint:true}).verifiedFt2===null)});
  return tests;
}

export {industrialPlan, reconcilePlan, envelopeFit, storageModel, materialsCase, materialFlow, flowCase, utilityScreen, infrastructureCase, potentialArea, runReferenceTests};
