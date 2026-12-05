// Independent fictional recurring requirement and due-cohort oracle. No actual compliance authority.

function recurringFixture(){
  return {scope:"ASTER-RECURRING-STUDY-R1",site:"ASTER-STUDY-SITE-01",window:{from:"2026-11-01",to:"2027-01-31"},requirements:[
    {id:"REQ-PM-01",asset:"STUDY-FAN-01",kind:"PM",anchor:"2026-10-31",months:1,revisions:[{version:1,from:"2026-10-01",owner:"Maintenance",evidence:"PM-R1"},{version:2,from:"2026-12-01",owner:"Facilities",evidence:"PM-R2"}]},
    {id:"REQ-CTRL-01",asset:"STUDY-DOOR-01",kind:"Control review",anchor:"2026-11-15",months:1,revisions:[{version:1,from:"2026-11-01",owner:"Facilities",evidence:"CTRL-R1"}]},
    {id:"REQ-PM-02",asset:"STUDY-EXTRACT-01",kind:"PM",anchor:"2026-10-31",months:3,revisions:[{version:1,from:"2026-10-01",owner:"Maintenance",evidence:"PM-Q1"}]}
  ],boundary:"fictional scheduled requirements; no statutory frequency, actual maintenance or compliance certification"};
}

function calendarDate(v){
  if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v+"T00:00:00Z"))||new Date(v+"T00:00:00Z").toISOString().slice(0,10)!==v||v<"2000-01-01"||v>"2099-12-31")throw Error("Invalid business date");return v;
}

function occurrences(f){
  const from=calendarDate(f.window.from),to=calendarDate(f.window.to);
  if(from>to||!Array.isArray(f.requirements)||f.requirements.length>100||typeof f.scope!=="string"||typeof f.site!=="string")throw Error("Invalid scope/window");
  const validId=x=>typeof x==="string"&&/^[A-Z0-9-]{1,60}$/.test(x),seen=new Set(),rows=[];
  for(const r of f.requirements){
    if(!validId(r.id)||seen.has(r.id)||!validId(r.asset)||!["PM","Control review"].includes(r.kind)||![1,3,12].includes(r.months)||!Array.isArray(r.revisions)||r.revisions.length===0||r.revisions.length>20)throw Error("Invalid requirement");
    seen.add(r.id);calendarDate(r.anchor);
    let prev="",version=0;
    for(const v of r.revisions){calendarDate(v.from);if(v.from<=prev||v.version!==++version||typeof v.owner!=="string"||!v.owner||!validId(v.evidence))throw Error("Invalid revision history");prev=v.from}
    const [year,month,day]=r.anchor.split("-").map(Number);
    for(let i=0;i<1200;i++){
      const target=month-1+i*r.months,y=year+Math.floor(target/12),m=target%12;
      if(y>2099)break;
      const last=new Date(Date.UTC(y,m+1,0)).getUTCDate(),due=new Date(Date.UTC(y,m,Math.min(day,last))).toISOString().slice(0,10);
      if(due>to)break;if(due<from)continue;
      const revision=r.revisions.filter(v=>v.from<=due).at(-1);
      if(!revision)throw Error("No effective revision for due occurrence");
      rows.push({id:r.id+"@"+due,scope:f.scope,site:f.site,requirement:r.id,asset:r.asset,kind:r.kind,due,version:revision.version,owner:revision.owner,evidence:revision.evidence});
    }
  }
  return rows.sort((a,b)=>a.due<b.due?-1:a.due>b.due?1:a.id<b.id?-1:1);
}

function recurringEvents(){
  const events=[];
  function add(occurrence,action,date,version,evidence,actor){
    events.push({id:"EV-"+String(events.length+1).padStart(2,"0"),scope:"ASTER-RECURRING-STUDY-R1",occurrence,action,date,version,evidence,actor});
  }
  add("REQ-CTRL-01@2026-11-15","perform","2026-11-13",1,"CTRL-R1","Executor");
  add("REQ-CTRL-01@2026-11-15","verify","2026-11-14",1,"VERIFY-1","Verifier");
  add("REQ-PM-01@2026-11-30","perform","2026-11-30",1,"PM-R1","Executor");
  add("REQ-PM-01@2026-11-30","verify","2026-12-01",1,"VERIFY-1","Verifier");
  add("REQ-CTRL-01@2026-12-15","perform","2026-12-14",1,"CTRL-R1","Executor");
  add("REQ-CTRL-01@2026-12-15","return","2026-12-16",1,"RETURN-1","Verifier");
  add("REQ-CTRL-01@2026-12-15","perform","2026-12-18",2,"CTRL-R1","Executor");
  add("REQ-CTRL-01@2026-12-15","verify","2026-12-19",2,"VERIFY-2","Verifier");
  return events;
}

function recurringReport(f,events,asOf){
  calendarDate(asOf);if(asOf<f.window.from||asOf>f.window.to||!Array.isArray(events)||events.length>10000)throw Error("Invalid reporting cutoff or event input");
  const expected=occurrences(f),rows=new Map(expected.map(o=>[o.id,{...o,work:[]}]));
  const seen=new Set();let priorDate="";
  for(const e of events){
    if(!e||Object.keys(e).length!==8||!["id","scope","occurrence","action","date","version","evidence","actor"].every(k=>Object.hasOwn(e,k))||typeof e.id!=="string"||!e.id||seen.has(e.id)||e.scope!==f.scope||!rows.has(e.occurrence))throw Error("Invalid or duplicate event identity");
    seen.add(e.id);calendarDate(e.date);if(e.date<priorDate||e.date<f.window.from||e.date>f.window.to)throw Error("Invalid event order/window");priorDate=e.date;
    const o=rows.get(e.occurrence),last=o.work.at(-1);
    // The reference uses admitted deterministic evidence labels, not actual inspection documents.
    if(e.action==="perform"){
      if(e.actor!=="Executor"||e.version!==o.work.length+1||e.version>2||last&&last.status!=="returned"||e.evidence!==o.evidence)throw Error("Invalid execution or evidence version");
      o.work.push({version:e.version,status:"recorded",performed:e.date,sourceEvent:e.id,evidence:e.evidence});
    }else if(e.action==="verify"||e.action==="return"){
      if(e.actor!=="Verifier"||!last||last.status!=="recorded"||last.version!==e.version||e.evidence!==(e.action==="verify"?"VERIFY-":"RETURN-")+e.version||e.date<last.performed)throw Error("Independent current work review required");
      last.status=e.action==="verify"?"verified":"returned";last.reviewDate=e.date;last.reviewEvent=e.id;
    }else throw Error("Unsupported event");
  }
  // Validate all supplied events above, then project as-of without leaking later disposition.
  const facts=expected.map(o=>{
    const source=rows.get(o.id),work=source.work.filter(w=>w.performed<=asOf).map(w=>{
      if(w.reviewDate&&w.reviewDate>asOf){const {reviewDate,reviewEvent,...rest}=w;return {...rest,status:"recorded"}}return {...w};
    });
    const last=work.at(-1),accepted=last?.status==="verified",due=o.due<=asOf;
    const status=accepted?(last.reviewDate<=o.due?"Accepted on time":"Accepted late"):last?.status==="returned"?"Returned":last?.status==="recorded"?"Awaiting verification":o.due<asOf?"Overdue":o.due===asOf?"Due today":"Upcoming";
    return {...o,work,status,due,accepted,overdue:!accepted&&o.due<asOf};
  });
  const due=facts.filter(o=>o.due===true),accepted=due.filter(o=>o.accepted),onTime=accepted.filter(o=>o.status==="Accepted on time"),late=accepted.filter(o=>o.status==="Accepted late");
  const count=xs=>xs.length;
  return {scope:f.scope,site:f.site,asOf,facts,dueCount:count(due),performedDue:count(due.filter(o=>o.work.length)),acceptedDue:count(accepted),onTime:count(onTime),late:count(late),overdue:count(due.filter(o=>o.overdue)),returned:count(due.filter(o=>o.status==="Returned")),dueToday:count(due.filter(o=>o.status==="Due today")),completionRate:due.length?accepted.length/due.length:null,onTimeRate:due.length?onTime.length/due.length:null,boundary:"Acceptance date controls completion. Due cohort only; no statutory compliance or actual certification."};
}

function runReferenceTests(){
  const results=[],check=(x,m="assertion failed")=>{if(!x)throw Error(m)},throws=fn=>{let hit=false;try{fn()}catch{hit=true}check(hit,"expected rejection")},test=(n,fn)=>{fn();results.push(n)};
  const f=recurringFixture(),e=recurringEvents(),report=(date,events=e)=>recurringReport(f,events,date);
  test("seven stable expected occurrences",()=>{const r=occurrences(f);check(r.length===7&&new Set(r.map(x=>x.id)).size===7)});
  test("month-end anchored clamping without drift",()=>{const r=occurrences(f).filter(x=>x.requirement==="REQ-PM-01");check(r.map(x=>x.due).join(",")==="2026-11-30,2026-12-31,2027-01-31")});
  test("quarterly anchor",()=>check(occurrences(f).filter(x=>x.requirement==="REQ-PM-02").map(x=>x.due).join(",")==="2027-01-31"));
  test("effective revision and owner retained per due date",()=>{const r=occurrences(f).filter(x=>x.requirement==="REQ-PM-01");check(r[0].version===1&&r[0].owner==="Maintenance"&&r[1].version===2&&r[1].owner==="Facilities")});
  test("no denominator before first due date",()=>{const r=report("2026-11-01");check(r.dueCount===0&&r.completionRate===null&&r.onTimeRate===null)});
  test("early accepted future occurrence excluded from due denominator",()=>{const r=report("2026-11-14");check(r.dueCount===0&&r.facts.find(x=>x.id==="REQ-CTRL-01@2026-11-15").accepted)});
  test("performing is not accepted completion",()=>{const r=report("2026-11-30");check(r.dueCount===2&&r.acceptedDue===1&&r.performedDue===2&&r.facts.find(x=>x.id==="REQ-PM-01@2026-11-30").status==="Awaiting verification")});
  test("returned work is unresolved at cutoff",()=>{const r=report("2026-12-16");check(r.dueCount===3&&r.acceptedDue===2&&r.returned===1&&r.overdue===1)});
  test("independent acceptance late and returned version retained",()=>{const r=report("2026-12-31"),o=r.facts.find(x=>x.id==="REQ-CTRL-01@2026-12-15");check(r.dueCount===4&&r.acceptedDue===3&&r.onTime===1&&r.late===2&&r.dueToday===1&&r.overdue===0&&r.completionRate===.75&&r.onTimeRate===.25&&o.work.length===2&&o.work[0].status==="returned")});
  test("next-day overdue without changing due date",()=>{const r=report("2027-01-01");check(r.overdue===1&&r.dueCount===4)});
  test("January denominator includes quarterly due",()=>{const r=report("2027-01-31");check(r.dueCount===7&&r.acceptedDue===3&&r.overdue===2&&r.dueToday===2)});
  test("duplicate occurrence generator source rejected",()=>throws(()=>occurrences({...f,requirements:[...f.requirements,f.requirements[0]]})));
  test("invalid date and out-of-window cutoff rejected",()=>{throws(()=>report("2026-11-31"));throws(()=>report("2027-02-01"))});
  test("duplicate event and cross-scope event rejected",()=>{throws(()=>report("2026-12-31",[e[0],e[0]]));throws(()=>report("2026-12-31",[{...e[0],scope:"OTHER"}]))});
  test("wrong revision evidence and self verification rejected",()=>{throws(()=>report("2026-12-31",[{...e[0],evidence:"PM-R2"}]));throws(()=>report("2026-12-31",[e[0],{...e[1],actor:"Executor"}]))});
  test("cannot verify before execution or stale work",()=>{throws(()=>report("2026-12-31",[e[1]]));throws(()=>report("2026-12-31",[...e.slice(0,-1),{...e.at(-1),version:1}]))});
  test("event chronology and unknown occurrence rejected",()=>{throws(()=>report("2026-12-31",[e[1],e[0]]));throws(()=>report("2026-12-31",[{...e[0],occurrence:"UNKNOWN"}]))});
  test("leap February clamps and March restores anchor",()=>{const r=occurrences({...f,window:{from:"2028-02-01",to:"2028-03-31"},requirements:[{...f.requirements[0],anchor:"2028-01-31",revisions:[{version:1,from:"2028-01-01",owner:"Maintenance",evidence:"PM-R1"}]}]});check(r.map(x=>x.due).join(",")==="2028-02-29,2028-03-31")});
  return results;
}

export {recurringFixture, calendarDate, occurrences, recurringEvents, recurringReport, runReferenceTests};
