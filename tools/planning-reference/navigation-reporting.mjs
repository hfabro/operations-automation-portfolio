// Independently fictional reference; not integrated runtime, not native journal replay.
// Run: node --input-type=module -e "import {runReferenceTests} from './tools/planning-reference/navigation-reporting.mjs'; console.log(runReferenceTests())"

function sweepPoint(start,end,rectangles,half=260){
  const finite=x=>typeof x==="number"&&Number.isFinite(x)&&Math.abs(x)<=1e7;
  const point=p=>p&&finite(p.x)&&finite(p.y);
  if(!point(start)||!point(end)||!finite(half)||half<0||half>10000||!Array.isArray(rectangles)||rectangles.length>1000)throw Error("Invalid bounded navigation input");
  const ids=new Set();
  const boxes=rectangles.map(r=>{if(!r||typeof r.id!=="string"||!r.id||ids.has(r.id)||![r.left,r.right,r.top,r.bottom].every(finite)||r.left>=r.right||r.top>=r.bottom)throw Error("Invalid obstacle");ids.add(r.id);return {id:r.id,left:r.left-half,right:r.right+half,top:r.top-half,bottom:r.bottom+half}}).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const inside=(p,b)=>p.x>b.left&&p.x<b.right&&p.y>b.top&&p.y<b.bottom;
  if(boxes.some(b=>inside(start,b)))throw Error("Initial pose intersects obstacle");
  const dx=end.x-start.x,dy=end.y-start.y,length=Math.hypot(dx,dy);
  if(!length)return {position:{...start},blocked:false,obstacle:null};
  let first=1,hit=null;
  for(const b of boxes){
    let lo=-Infinity,hi=Infinity,possible=true;
    for(const [p,d,a,z] of [[start.x,dx,b.left,b.right],[start.y,dy,b.top,b.bottom]]){
      if(d===0){if(p<=a||p>=z){possible=false;break}}
      else{const t1=(a-p)/d,t2=(z-p)/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2))}
    }
    if(!possible)continue;
    const entry=Math.max(0,lo),exit=Math.min(1,hi);
    if(exit>entry&&entry<first){first=entry;hit=b.id}
  }
  const f=hit===null?1:Math.max(0,first-1e-7/length);
  const position={x:start.x+f*dx,y:start.y+f*dy};
  if(boxes.some(b=>inside(position,b)))throw Error("Numerical endpoint reconciliation failed");
  return {position,blocked:hit!==null,obstacle:hit};
}

function meetingNavigationFixture({divider=23500,opening={start:22500,width:1000},spine=[{id:"spine-a",start:20500,width:1000},{id:"spine-b",start:26500,width:1000}],furniture=[]}={}){
  // Independent teaching fixture only. Actual S3 must consume accepted topology and renderer wall descriptions.
  const rect=(id,left,right,top,bottom)=>({id,left,right,top,bottom});
  if(divider!==null&&(!Number.isInteger(divider)||divider<20000||divider>27000))throw Error("Invalid divider");
  if(divider===null&&opening!==null)throw Error("Opening requires divider");
  if(!Array.isArray(spine)||spine.length<1||spine.length>2||!Array.isArray(furniture)||furniture.length>500)throw Error("Invalid fixture scope");
  const doors=spine.slice().sort((a,b)=>a.start-b.start),roomCounts=[0,0],seen=new Set();
  const boxes=[
    rect("scope-north",-1000000,1000000,-1000000,14000),
    rect("scope-south",-1000000,1000000,29925,1000000),
    rect("shell-west",-1000000,75,14000,30000),
    rect("shell-east",39925,1000000,14000,30000),
    rect("scope-west",-1000000,17060,15940,30000),
    rect("scope-east",29940,1000000,15940,30000)
  ];
  let cursor=17060;
  for(const d of doors){
    if(!d||!["spine-a","spine-b"].includes(d.id)||seen.has(d.id)||!Number.isInteger(d.start)||!Number.isInteger(d.width)||d.width<900||d.width>1200)throw Error("Invalid spine opening");
    seen.add(d.id);
    const end=d.start+d.width;
    const left=divider===null||end<=divider-60-200;
    const right=divider!==null&&d.start>=divider+60+200;
    if(d.start<17260||end>29740||d.start<cursor||(!left&&!right))throw Error("Spine opening crosses boundary or overlaps");
    roomCounts[right?1:0]++;
    if(d.start>cursor)boxes.push(rect("spine-wall-"+d.id,cursor,d.start,15940,16060));cursor=end;
  }
  if(divider!==null&&(!roomCounts[0]||!roomCounts[1]))throw Error("Each room needs a spine opening");
  if(cursor<29940)boxes.push(rect("spine-wall-end",cursor,29940,15940,16060));
  if(divider!==null){
    if(opening===null)boxes.push(rect("divider",divider-60,divider+60,16000,30000));
    else{
      if(!opening||!Number.isInteger(opening.start)||!Number.isInteger(opening.width)||opening.width<900||opening.width>1200||opening.start<16200||opening.start+opening.width>29800)throw Error("Invalid internal opening");
      boxes.push(rect("divider-north",divider-60,divider+60,16000,opening.start),rect("divider-south",divider-60,divider+60,opening.start+opening.width,30000));
    }
  }
  return [...boxes,...furniture.map(r=>({...r,id:"furniture-"+r.id}))];
}

function reconcileCostRows(rows){
  // Reference consumes already admitted native projection rows, never validates a source journal.
  const fields=["ordered","openCommitment","receivedUninvoiced","invoiced","unpaid","paid"];
  if(!Array.isArray(rows)||rows.length>10000)throw Error("Invalid row collection");
  const total=Object.fromEntries(fields.map(k=>[k,0])),seen=new Set();
  const str=x=>typeof x==="string"&&x.length>0&&x.length<=200;
  for(const r of rows){
    if(!r||![r.namespace,r.poLineId,r.costCenter].every(str)||r.currency!=="USD"||r.basis!=="net-cents")throw Error("Unsupported financial scope or basis");
    const k=JSON.stringify([r.namespace,r.poLineId,r.costCenter]);
    if(seen.has(k))throw Error("Duplicate financial grain");seen.add(k);
    if(fields.some(f=>!Number.isSafeInteger(r[f])||r[f]<0)||!Number.isSafeInteger(r.unpaid+r.paid)||r.invoiced!==r.unpaid+r.paid||r.receivedUninvoiced>r.openCommitment)throw Error("Invalid financial reconciliation");
    for(const f of fields){total[f]+=r[f];if(!Number.isSafeInteger(total[f]))throw Error("Financial total overflow")}
  }
  return total;
}

function distinctDocuments(rows){
  if(!Array.isArray(rows)||rows.length>10000)throw Error("Invalid documents");
  const map=new Map();
  for(const r of rows){if(!r||typeof r.namespace!=="string"||!r.namespace||typeof r.documentId!=="string"||!r.documentId||!["Held","Ready","Posted","Authorized","Paid","Withdrawn"].includes(r.status))throw Error("Invalid document");const k=JSON.stringify([r.namespace,r.documentId]);if(map.has(k)&&map.get(k)!==r.status)throw Error("Conflicting document status");map.set(k,r.status)}
  return {documents:map.size,held:[...map.values()].filter(s=>s==="Held").length};
}

function selectedCaseSettlement(sources){
  // Deliberately restricted reference basket. Call only with projections from accepted native replay.
  const allowed=["hall-ca01","hall-stock"];
  if(!Array.isArray(sources)||sources.length!==2||new Set(sources.map(s=>s?.caseId)).size!==2||sources.some(s=>!allowed.includes(s?.caseId)))throw Error("Select the two admitted distinct cases");
  const known=["available","absent","unavailable","unimplemented"];
  if(sources.some(s=>!known.includes(s.status)||!["guided","current"].includes(s.mode))||new Set(sources.map(s=>s.mode)).size!==1)throw Error("Invalid or mixed source modes");
  const available=sources.filter(s=>s.status==="available");
  const allRows=[];
  for(const s of available){
    if(s.site!=="aster-enterprise:hall"||typeof s.revision!=="string"||!s.revision||s.currency!=="USD"||s.basis!=="net-cents"||!Array.isArray(s.rows)||s.rows.some(r=>r.namespace!==s.caseId))throw Error("Ineligible source projection");
    reconcileCostRows(s.rows);allRows.push(...s.rows);
  }
  const totals=reconcileCostRows(allRows);
  return {label:"Selected case settlement total",coverage:{available:available.length,selected:2},complete:available.length===2,paidCents:available.length===2?totals.paid:null,availableComponentCents:available.length?totals.paid:null,mode:sources[0].mode,boundary:"cumulative selected fictional case checkpoints; not period or enterprise spend"};
}

function runReferenceTests(){
  const results=[];function test(name,fn){fn();results.push(name)}const check=(x,msg="assertion failed")=>{if(!x)throw Error(msg)},near=(a,b,t=1e-5)=>check(Number.isFinite(a)&&Math.abs(a-b)<=t,`${a} != ${b}`),throws=fn=>{let failed=false;try{fn()}catch{failed=true}check(failed,"expected rejection")};
  const p=(x,y)=>({x,y}),walk=(a,b,options)=>sweepPoint(p(...a),p(...b),meetingNavigationFixture(options));
  test("spine door traversable",()=>{const r=walk([21000,15000],[21000,17500]);check(!r.blocked);near(r.position.y,17500)});
  test("spine wall stops avatar",()=>{const r=walk([22000,15000],[22000,17500]);check(r.blocked);near(r.position.y,15680)});
  test("internal opening traversable",()=>{const r=walk([22000,23000],[25000,23000]);check(!r.blocked);near(r.position.x,25000)});
  test("wall segment blocks motion",()=>{const r=walk([22000,22000],[25000,22000]);check(r.blocked);near(r.position.x,23180)});
  test("solid divider blocks",()=>{const r=walk([22000,23000],[25000,23000],{opening:null});check(r.blocked);near(r.position.x,23180)});
  test("merged room permits movement",()=>check(!walk([22000,23000],[25000,23000],{divider:null,opening:null}).blocked));
  test("jamb rejects too-narrow clearance",()=>check(walk([22000,22750],[25000,22750]).blocked));
  test("exact tangency allowed",()=>check(!walk([22000,22760],[25000,22760]).blocked));
  test("scope blocks north room",()=>{const r=walk([21000,15000],[21000,13000]);check(r.blocked);near(r.position.y,14260)});
  test("long movement cannot tunnel",()=>{const r=walk([22000,22000],[29000,22000]);check(r.blocked);near(r.position.x,23180)});
  test("chair envelope blocks",()=>{const r=walk([22000,18500],[22000,21500],{furniture:[{id:"chair",left:21625,right:22375,top:20100,bottom:20900}]});check(r.blocked);near(r.position.y,19840)});
  test("rotated chair envelope blocks",()=>{const r=walk([22000,18500],[22000,21500],{furniture:[{id:"chair",left:21600,right:22400,top:20125,bottom:20875}]});check(r.blocked);near(r.position.y,19865)});
  test("boundary moving away and inward",()=>{const solid=meetingNavigationFixture({opening:null});check(!sweepPoint(p(23180,22000),p(22000,22000),solid).blocked);const r=sweepPoint(p(23180,22000),p(24000,22000),solid);check(r.blocked);near(r.position.x,23180)});
  test("narrow and wide opening",()=>{check(walk([22000,22700],[25000,22700],{opening:{start:22500,width:900}}).blocked);check(!walk([22000,23400],[25000,23400],{opening:{start:22500,width:1200}}).blocked)});
  test("invalid pose and topology rejected",()=>{throws(()=>walk([NaN,15000],[21000,17500]));throws(()=>walk([23500,22000],[22000,22000]));throws(()=>meetingNavigationFixture({divider:null}));throws(()=>meetingNavigationFixture({opening:{start:22500,width:500}}))});
  test("corner tie, overlap and zero command",()=>{const boxes=[{id:"b",left:1000,right:1500,top:1000,bottom:1500},{id:"a",left:1000,right:1600,top:1000,bottom:1600}];const r=sweepPoint(p(0,0),p(2000,2000),boxes);check(r.obstacle==="a");near(r.position.x,740);check(!sweepPoint(p(0,0),p(0,0),boxes).blocked)});
  const row=(id,ordered,open,recv,invoiced,paid,namespace="lakeside",costCenter="FAC")=>({namespace,poLineId:id,costCenter,currency:"USD",basis:"net-cents",ordered,openCommitment:open,receivedUninvoiced:recv,invoiced,unpaid:invoiced-paid,paid});
  const lakeside=[row("pump",125000,0,0,125000,125000),row("capital",175000,175000,87500,0,0),row("capital",75000,75000,37500,0,0,"lakeside","PROD"),row("filters",20000,15000,15000,5000,0),row("controls",200000,200000,0,0,0)];
  test("guided Lakeside scoped financial oracle",()=>{const x=reconcileCostRows(lakeside);check(JSON.stringify(x)===JSON.stringify({ordered:595000,openCommitment:465000,receivedUninvoiced:140000,invoiced:130000,unpaid:5000,paid:125000}))});
  test("reject duplicate financial grain",()=>throws(()=>reconcileCostRows([...lakeside,lakeside[0]])));
  test("reject invalid balances and receipt subset",()=>{throws(()=>reconcileCostRows([{...lakeside[0],unpaid:1}]));throws(()=>reconcileCostRows([{...lakeside[0],receivedUninvoiced:1}]))});
  test("reject unsupported currency and basis",()=>{throws(()=>reconcileCostRows([{...lakeside[0],currency:"EUR"}]));throws(()=>reconcileCostRows([{...lakeside[0],basis:"gross"}]))});
  test("different namespace keeps same bare ID distinct",()=>near(reconcileCostRows([lakeside[0],{...lakeside[0],namespace:"another"}]).paid,250000));
  test("document count deduplicates split allocations",()=>{const x=distinctDocuments([{namespace:"L",documentId:"D",status:"Held"},{namespace:"L",documentId:"D",status:"Held"},{namespace:"H",documentId:"D",status:"Paid"}]);check(x.documents===2&&x.held===1)});
  test("conflicting document status rejected",()=>throws(()=>distinctDocuments([{namespace:"L",documentId:"D",status:"Held"},{namespace:"L",documentId:"D",status:"Paid"}])));
  const source=(caseId,paid)=>({caseId,status:"available",mode:"guided",site:"aster-enterprise:hall",revision:"fictional-test-r1",currency:"USD",basis:"net-cents",rows:[row("PO-1",paid,0,0,paid,paid,caseId)]});
  const a=source("hall-ca01",48000),b=source("hall-stock",4800);
  test("explicit selected-case total",()=>{const x=selectedCaseSettlement([a,b]);check(x.complete&&x.paidCents===52800&&x.coverage.available===2)});
  test("unavailable differs from zero",()=>{const x=selectedCaseSettlement([a,{...b,status:"unimplemented"}]);check(!x.complete&&x.paidCents===null&&x.availableComponentCents===48000);const y=selectedCaseSettlement([a,source("hall-stock",0)]);check(y.complete&&y.paidCents===48000)});
  test("both missing cannot imply zero",()=>{const x=selectedCaseSettlement([{...a,status:"absent"},{...b,status:"unavailable"}]);check(x.paidCents===null&&x.availableComponentCents===null)});
  test("mixed guided and current rejected",()=>throws(()=>selectedCaseSettlement([a,{...b,mode:"current"}])));
  test("wrong scope and duplicate case rejected",()=>{throws(()=>selectedCaseSettlement([a,{...b,site:"lakeside"}]));throws(()=>selectedCaseSettlement([a,a]));throws(()=>selectedCaseSettlement([a,{...b,rows:[{...b.rows[0],namespace:"hall-ca01"}]}]))});
  return results;
}

export {sweepPoint,meetingNavigationFixture,reconcileCostRows,distinctDocuments,selectedCaseSettlement,runReferenceTests};
