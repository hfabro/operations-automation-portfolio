// Independently fictional E3 transition and conservation oracle; no native purchasing or actual safety authority.
// Receipt IDs are fixed hypothetical admitted projections, NOT real purchasing or source replay evidence.

function caseRules(scope){
  if(!["ladder","stock"].includes(scope))throw Error("Unknown reference scope");
  const ladder=scope==="ladder";
  const roles=ladder?{inspect:"Inspector","not-found":"Inspector",disposition:"Safety reviewer",stage:"Facilities planner",perform:"Technician",return:"Independent verifier",verify:"Independent verifier"}:{receipt:"Receiving",transfer:"Restocker",discrepancy:"Inventory reviewer"};
  const schema=ladder?"ASTER-LADDER-REFERENCE":"ASTER-STOCK-REFERENCE";
  const source=ladder?"ASTER-LAD-01-202611-R1":"ASTER-STOCK-202611-R1";
  const key="planning-reference-"+scope+"-v1";
  const clone=x=>JSON.parse(JSON.stringify(x));
  const canonical=x=>JSON.stringify(sort(x));
  function sort(x){
    if(Array.isArray(x))return x.map(sort);
    if(x&&typeof x==="object")return Object.fromEntries(Object.keys(x).sort().map(k=>[k,sort(x[k])]));
    return x;
  }
  const exact=(x,y)=>canonical(x)===canonical(y);
  function fields(x,keys){
    if(!x||typeof x!=="object"||Array.isArray(x)||Object.keys(x).length!==keys.length||keys.some(k=>!Object.hasOwn(x,k)))throw Error("Unexpected or missing fields");
  }
  const ids=ladder?{asset:"ASTER-LAD-01",occurrence:source,case:"ASTER-LAD-01-CA-01",replacement:"ASTER-LAD-02"}:{stockPoint:"ASTER-SP-01",item:"ASTER-STOCK-TOWEL-01",unit:"bundle",request:"ASTER-STOCK-REQ-01",poLine:"ASTER-STOCK-PO-01/001"};
  // These are fixed stand-ins for receipt facts from an admitted native purchasing replay.
  // No financial transaction is simulated by this reference module.
  const acceptedReceipts=Object.freeze(["ASTER-STOCK-RCPT-01","ASTER-STOCK-RCPT-02"].map(id=>Object.freeze({id,poLine:ids.poLine,item:ids.item,quantity:2,unit:"bundle"})));
  function initial(){
    return ladder?{occurrence:null,original:"active",candidate:"not-admitted",corrective:null,decision:null,staged:false,work:[]}:{central:2,point:0,received:[],transferred:0,request:"Open",discrepancy:null};
  }
  function summary(state){
    if(ladder){
      const o=state.occurrence,w=state.work.at(-1),performed=o?.status==="performed";
      return {expected:1,performed:Number(performed),passed:Number(performed&&!o.exception),criticalOccurrences:Number(!!o?.critical),criticalResponses:o?.criticalResponses??0,notFound:Number(o?.status==="not-found"),correctiveCases:Number(!!state.corrective),openCases:Number(!!state.corrective&&w?.status!=="verified"),verifiedCases:Number(w?.status==="verified"),originalAvailable:state.original==="active"?1:["out-of-service","retired"].includes(state.original)?0:null,originalRetired:Number(state.original==="retired"),replacementAvailable:Number(state.candidate==="ready"),financialAmount:null};
    }
    return {central:state.central,point:state.point,total:state.central+state.point,accepted:state.received.reduce((s,r)=>s+r.quantity,0),transferred:state.transferred,openRequests:Number(state.request==="Open"),completedRequests:Number(state.request==="Complete"),unresolvedDiscrepancy:state.discrepancy!==null,financialAmount:null};
  }
  function apply(state,action,payload){
    const n=clone(state);
    if(ladder){
      if(action==="inspect"){
        fields(payload,["asset","occurrence","identity","responses","note","evidence"]);
        if(n.occurrence||payload.asset!==ids.asset||payload.occurrence!==ids.occurrence||!["qr","manual"].includes(payload.identity))throw Error("Invalid or duplicate occurrence");
        const options={sideRails:["Pass","Fail"],steps:["Pass","Fail"],feet:["Pass","Fail"],labels:["Pass","Review","Fail"],hardware:["Pass","Fail"],removeFromService:["No","Yes"]};
        fields(payload.responses,Object.keys(options));
        if(Object.keys(options).some(k=>!options[k].includes(payload.responses[k])))throw Error("Invalid checklist");
        const r=payload.responses;
        const criticalResponses=["sideRails","steps","feet","hardware"].filter(k=>r[k]==="Fail").length+Number(r.removeFromService==="Yes");
        const critical=criticalResponses>0,exception=critical||r.labels!=="Pass";
        if(typeof payload.note!=="string"||payload.note.length>160||typeof payload.evidence!=="string"||payload.evidence.length>80||exception&&(payload.note!=="Fictional checklist exception"||payload.evidence!=="LAD-REFERENCE-EVIDENCE-01")||!exception&&(payload.note!==""||payload.evidence!==""))throw Error("Missing admitted inspection evidence");
        n.occurrence={status:"performed",...clone(payload),criticalResponses,critical,exception};
        n.original=critical?"out-of-service":exception?"review-required":"active";
        if(critical||r.labels==="Fail")n.corrective=ids.case;
      }else if(action==="not-found"){
        fields(payload,["asset","occurrence"]);
        if(n.occurrence||payload.asset!==ids.asset||payload.occurrence!==ids.occurrence)throw Error("Invalid or duplicate occurrence");
        n.occurrence={status:"not-found",...clone(payload)};n.original="unresolved";
      }else if(action==="disposition"){
        fields(payload,["case","decision"]);
        if(payload.case!==ids.case||!n.occurrence?.critical||n.corrective!==ids.case||n.decision||!["replace","hold"].includes(payload.decision))throw Error("Reviewed critical case required");
        n.decision=payload.decision;if(n.decision==="replace")n.candidate="pending";
      }else if(action==="stage"){
        fields(payload,["case","replacement"]);
        if(payload.case!==ids.case||payload.replacement!==ids.replacement||n.decision!=="replace"||n.staged)throw Error("Reviewed replacement required");
        n.staged=true;
      }else if(action==="perform"){
        fields(payload,["case","replacement","evidence"]);
        const version=n.work.length+1,last=n.work.at(-1);
        if(payload.case!==ids.case||payload.replacement!==ids.replacement||!n.staged||version>2||last&&last.status!=="returned"||payload.evidence!=="LAD-WORK-"+version+"-EVIDENCE")throw Error("Staged replacement or returned work required");
        n.work.push({id:ids.case+"-V"+version,version,status:"recorded",replacement:ids.replacement,evidence:payload.evidence});
      }else if(action==="return"||action==="verify"){
        fields(payload,["case","work","evidence"]);
        const last=n.work.at(-1);
        if(payload.case!==ids.case||!last||last.status!=="recorded"||payload.work!==last.id)throw Error("Latest recorded work required");
        if(payload.evidence!==(action==="verify"?"LAD-VERIFY-"+last.version:"LAD-RETURN-"+last.version))throw Error("Matching independent evidence required");
        last.status=action==="verify"?"verified":"returned";
        last.reviewEvidence=payload.evidence;
        if(action==="verify"){n.original="retired";n.candidate="ready";}
      }else throw Error("Unknown ladder action");
    }else{
      if(action==="receipt"){
        fields(payload,["id","poLine","item","quantity","unit"]);
        if(!acceptedReceipts.some(r=>exact(r,payload))||n.received.some(r=>r.id===payload.id))throw Error("Unadmitted or duplicate receipt");
        n.received.push(clone(payload));n.central+=payload.quantity;
      }else if(action==="transfer"){
        fields(payload,["request","stockPoint","item","quantity","unit"]);
        if(payload.request!==ids.request||payload.stockPoint!==ids.stockPoint||payload.item!==ids.item||payload.unit!==ids.unit||n.request!=="Open"||n.discrepancy!==null||!Number.isSafeInteger(payload.quantity)||payload.quantity<=0||payload.quantity>n.central||n.transferred+payload.quantity>4)throw Error("Transfer does not satisfy open request or available stock");
        n.central-=payload.quantity;n.point+=payload.quantity;n.transferred+=payload.quantity;
        if(n.transferred===4)n.request="Complete";
      }else if(action==="discrepancy"){
        fields(payload,["location","count","unit"]);
        if(!["central","point"].includes(payload.location)||payload.unit!==ids.unit||!Number.isSafeInteger(payload.count)||payload.count<0||payload.count>10000||payload.count===n[payload.location]||n.discrepancy!==null)throw Error("Unresolved count exception requires different admitted count");
        n.discrepancy={...clone(payload),book:n[payload.location],status:"Unresolved"};
      }else throw Error("Unknown stock action");
      const accepted=n.received.reduce((s,r)=>s+r.quantity,0);
      if(n.central<0||n.point<0||n.central+n.point!==2+accepted||n.point!==n.transferred||n.transferred>4||accepted>4)throw Error("Stock conservation failed");
    }
    return n;
  }
  function command(revision,action,payload,actor=roles[action]){
    if(!Number.isSafeInteger(revision)||revision<0||revision>=64||!Object.hasOwn(roles,action)||actor!==roles[action])throw Error("Invalid revision, action or role");
    return {id:scope+"-"+(revision+1),scope,source,expectedRevision:revision,action,actor,payload:clone(payload)};
  }
  function empty(){
    return {format:schema,version:1,source,commands:[],state:initial()};
  }
  function append(checkpoint,cmd){
    fields(cmd,["id","scope","source","expectedRevision","action","actor","payload"]);
    const expected=command(cmd.expectedRevision,cmd.action,cmd.payload,cmd.actor);
    if(!exact(cmd,expected))throw Error("Wrong source, identity or scope");
    const prior=checkpoint.commands.find(c=>c.id===cmd.id);
    if(prior){if(!exact(prior,cmd))throw Error("Conflicting command ID");return checkpoint;}
    if(cmd.expectedRevision!==checkpoint.commands.length)throw Error("Stale revision");
    if(checkpoint.commands.length>=64)throw Error("Command limit");
    const state=apply(checkpoint.state,cmd.action,cmd.payload);
    return {...checkpoint,commands:[...checkpoint.commands,clone(cmd)],state};
  }
  function serialize(checkpoint){
    return canonical({format:schema,version:1,source,commands:checkpoint.commands});
  }
  function restore(raw){
    if(typeof raw!=="string"||raw.length>32768)throw Error("Invalid checkpoint size");
    const p=JSON.parse(raw);fields(p,["format","version","source","commands"]);
    if(p.format!==schema||p.version!==1||p.source!==source||!Array.isArray(p.commands)||p.commands.length>64)throw Error("Invalid checkpoint envelope");
    let cp=empty();for(const c of p.commands)cp=append(cp,c);
    if(serialize(cp)!==raw)throw Error("Not exact canonical replay");
    return cp;
  }
  function dispatch(checkpoint,cmd){
    // Derive state from replay rather than trust mutable projected fields supplied by a caller.
    const verified=restore(serialize(checkpoint));
    if(!exact(verified,checkpoint))throw Error("Derived state differs from replay");
    return append(verified,cmd);
  }
  function load(storage){
    const raw=storage.getItem(key);
    return {raw,checkpoint:raw===null?empty():restore(raw)};
  }
  function commit(storage,previous,cmd){
    if(storage.getItem(key)!==previous.raw)throw Error("Saved state changed");
    const verified=previous.raw===null?empty():restore(previous.raw);
    if(!exact(verified,previous.checkpoint))throw Error("Previous projection differs from saved replay");
    const next=dispatch(verified,cmd),raw=serialize(next);
    if(raw===previous.raw)return previous;
    restore(raw);
    storage.setItem(key,raw);
    return {raw,checkpoint:next};
  }
  function recover(storage,previousRaw,raw){
    if(storage.getItem(key)!==previousRaw)throw Error("Saved state changed");
    const cp=raw===null?empty():restore(raw);
    if(raw===null)storage.removeItem(key);else storage.setItem(key,raw);
    return {raw,checkpoint:cp};
  }
  return {ids:clone(ids),roles:clone(roles),key,empty,command,dispatch,serialize,restore,load,commit,recover,summary,acceptedReceipts:clone(acceptedReceipts)};
}

function runReferenceTests(){
  const results=[];const check=(x,msg="assertion failed")=>{if(!x)throw Error(msg)},throws=fn=>{let hit=false;try{fn()}catch{hit=true}check(hit,"expected rejection")},test=(name,fn)=>{fn();results.push(name)};
  const L=caseRules("ladder"),S=caseRules("stock");
  const step=(api,cp,action,payload)=>api.dispatch(cp,api.command(cp.commands.length,action,payload));
  const base={asset:L.ids.asset,occurrence:L.ids.occurrence,identity:"qr",responses:{sideRails:"Fail",steps:"Pass",feet:"Pass",labels:"Pass",hardware:"Pass",removeFromService:"Yes"},note:"Fictional checklist exception",evidence:"LAD-REFERENCE-EVIDENCE-01"};
  const inspect=()=>step(L,L.empty(),"inspect",base);
  const released=()=>step(L,inspect(),"disposition",{case:L.ids.case,decision:"replace"});
  const staged=()=>step(L,released(),"stage",{case:L.ids.case,replacement:L.ids.replacement});
  const perform=(cp,v)=>step(L,cp,"perform",{case:L.ids.case,replacement:L.ids.replacement,evidence:"LAD-WORK-"+v+"-EVIDENCE"});
  const review=(cp,action,v)=>step(L,cp,action,{case:L.ids.case,work:L.ids.case+"-V"+v,evidence:"LAD-"+(action==="return"?"RETURN":"VERIFY")+"-"+v});
  const transfer=(cp,quantity)=>step(S,cp,"transfer",{request:S.ids.request,stockPoint:S.ids.stockPoint,item:S.ids.item,quantity,unit:"bundle"});
  const receipt=(cp,i)=>step(S,cp,"receipt",S.acceptedReceipts[i]);
  const memory=()=>{const m=new Map([["unrelated","preserved"]]);return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
  test("initial ladder expected but not performed",()=>{const x=L.summary(L.empty().state);check(x.expected===1&&x.performed===0&&x.originalAvailable===1&&x.verifiedCases===0)});
  test("critical responses create one corrective case",()=>{const x=L.summary(inspect().state);check(x.expected===1&&x.performed===1&&x.passed===0&&x.criticalOccurrences===1&&x.criticalResponses===2&&x.correctiveCases===1&&x.originalAvailable===0&&x.openCases===1)});
  test("not found is not performed or passed",()=>{const cp=step(L,L.empty(),"not-found",{asset:L.ids.asset,occurrence:L.ids.occurrence}),x=L.summary(cp.state);check(x.notFound===1&&x.performed===0&&x.passed===0&&x.originalAvailable===null);throws(()=>step(L,cp,"disposition",{case:L.ids.case,decision:"replace"}))});
  test("pass cannot release replacement",()=>{const cp=step(L,L.empty(),"inspect",{...base,responses:{...base.responses,sideRails:"Pass",removeFromService:"No"},note:"",evidence:""});check(L.summary(cp.state).passed===1);throws(()=>step(L,cp,"disposition",{case:L.ids.case,decision:"replace"}))});
  test("label review is not critical or replacement authorization",()=>{const cp=step(L,L.empty(),"inspect",{...base,responses:{...base.responses,sideRails:"Pass",labels:"Review",removeFromService:"No"}}),x=L.summary(cp.state);check(x.criticalOccurrences===0&&x.passed===0&&x.correctiveCases===0&&x.originalAvailable===null);throws(()=>step(L,cp,"disposition",{case:L.ids.case,decision:"replace"}))});
  test("missing evidence, wrong asset and incomplete checklist rejected",()=>{throws(()=>step(L,L.empty(),"inspect",{...base,evidence:""}));throws(()=>step(L,L.empty(),"inspect",{...base,asset:"wrong"}));const r={...base.responses};delete r.feet;throws(()=>step(L,L.empty(),"inspect",{...base,responses:r}))});
  test("duplicate occurrence cannot create another case",()=>throws(()=>step(L,inspect(),"inspect",base)));
  test("hold decision cannot stage replacement",()=>{const cp=step(L,inspect(),"disposition",{case:L.ids.case,decision:"hold"});throws(()=>step(L,cp,"stage",{case:L.ids.case,replacement:L.ids.replacement}))});
  test("replacement remains unavailable before independent verification",()=>{const cp=perform(staged(),1),x=L.summary(cp.state);check(x.replacementAvailable===0&&x.verifiedCases===0&&x.openCases===1&&x.financialAmount===null)});
  test("returned work retained and latest verified once",()=>{let cp=review(perform(staged(),1),"return",1);check(L.summary(cp.state).openCases===1&&cp.state.work[0].status==="returned");cp=review(perform(cp,2),"verify",2);const x=L.summary(cp.state);check(cp.state.work.length===2&&cp.state.work[0].status==="returned"&&x.verifiedCases===1&&x.openCases===0&&x.originalRetired===1&&x.replacementAvailable===1&&x.passed===0&&x.financialAmount===null)});
  test("cannot verify early or with stale evidence",()=>{throws(()=>review(staged(),"verify",1));const cp=perform(staged(),1);throws(()=>review(cp,"verify",2));throws(()=>step(L,cp,"verify",{case:L.ids.case,work:L.ids.case+"-V1",evidence:"invented"}))});
  test("technician cannot act as independent verifier",()=>throws(()=>L.command(4,"verify",{},"Technician")));
  test("stock opening balance and receipt conservation",()=>{let cp=receipt(S.empty(),0),x=S.summary(cp.state);check(x.central===4&&x.point===0&&x.accepted===2&&x.openRequests===1);cp=receipt(cp,1);x=S.summary(cp.state);check(x.central===6&&x.total===6&&x.accepted===4&&x.openRequests===1&&x.financialAmount===null)});
  test("full receipt followed by separate refill",()=>{const cp=transfer(receipt(receipt(S.empty(),0),1),4),x=S.summary(cp.state);check(x.central===2&&x.point===4&&x.total===6&&x.completedRequests===1&&x.openRequests===0)});
  test("partial transfers retain open request",()=>{let cp=transfer(S.empty(),1);check(S.summary(cp.state).openRequests===1);cp=transfer(receipt(cp,0),3);check(S.summary(cp.state).completedRequests===1&&S.summary(cp.state).accepted===2);cp=receipt(cp,1);check(S.summary(cp.state).total===6&&S.summary(cp.state).central===2)});
  test("duplicate and unadmitted supplier receipt rejected",()=>{throws(()=>receipt(receipt(S.empty(),0),0));throws(()=>step(S,S.empty(),"receipt",{...S.acceptedReceipts[0],quantity:3}));throws(()=>step(S,S.empty(),"receipt",{...S.acceptedReceipts[0],unit:"EA"}))});
  test("overdraw, overfill and closed-request transfer rejected",()=>{throws(()=>transfer(S.empty(),3));const cp=receipt(receipt(S.empty(),0),1);throws(()=>transfer(cp,5));throws(()=>transfer(transfer(cp,4),1))});
  test("wrong stock point or item rejected",()=>throws(()=>step(S,S.empty(),"transfer",{request:S.ids.request,stockPoint:"wrong",item:S.ids.item,quantity:1,unit:"bundle"})));
  test("count discrepancy does not adjust stock silently",()=>{const cp=step(S,S.empty(),"discrepancy",{location:"central",count:1,unit:"bundle"}),x=S.summary(cp.state);check(x.central===2&&x.unresolvedDiscrepancy&&x.completedRequests===0);throws(()=>transfer(cp,1))});
  test("payment cannot complete refill in stock reference",()=>{throws(()=>S.command(0,"pay",{},"Treasury"));check(S.summary(receipt(receipt(S.empty(),0),1).state).completedRequests===0)});
  test("identical command replay idempotent, conflicting payload rejected",()=>{const cmd=S.command(0,"receipt",S.acceptedReceipts[0]),cp=S.dispatch(S.empty(),cmd),again=S.dispatch(cp,cmd);check(S.serialize(cp)===S.serialize(again));throws(()=>S.dispatch(cp,S.command(0,"receipt",S.acceptedReceipts[1])))});
  test("stale future revision and cross-scope commands rejected",()=>{throws(()=>S.dispatch(S.empty(),S.command(2,"receipt",S.acceptedReceipts[0])));throws(()=>S.dispatch(S.empty(),L.command(0,"inspect",base)))});
  test("canonical restore retains rework and exact bytes",()=>{const cp=review(perform(review(perform(staged(),1),"return",1),2),"verify",2),raw=L.serialize(cp),again=L.restore(raw);check(L.serialize(again)===raw&&L.summary(again.state).verifiedCases===1&&again.state.work[0].status==="returned")});
  test("checkpoint rejects wrong schema, invalid action and derived state",()=>{const raw=S.serialize(receipt(S.empty(),0)),p=JSON.parse(raw);throws(()=>L.restore(raw));throws(()=>S.restore(raw+" "));throws(()=>S.restore(JSON.stringify({...p,state:{central:100}})));p.commands[0].payload.quantity=99;throws(()=>S.restore(JSON.stringify(p)))});
  test("caller cannot mutate derived stock projection",()=>{const cp=receipt(S.empty(),0);cp.state.central=99;throws(()=>transfer(cp,4))});
  test("preview does not write, confirmed commit and scoped reset",()=>{const store=memory(),prior=S.load(store),cmd=S.command(0,"receipt",S.acceptedReceipts[0]);S.dispatch(prior.checkpoint,cmd);check(store.getItem(S.key)===null);const next=S.commit(store,prior,cmd);check(S.load(store).raw===next.raw&&store.getItem("unrelated")==="preserved");L.commit(store,L.load(store),L.command(0,"inspect",base));const ladderRaw=store.getItem(L.key);S.recover(store,next.raw,null);check(store.getItem(S.key)===null&&store.getItem(L.key)===ladderRaw&&store.getItem("unrelated")==="preserved")});
  test("stale commit and failed write preserve last saved checkpoint",()=>{const store=memory(),prior=S.load(store),next=S.commit(store,prior,S.command(0,"receipt",S.acceptedReceipts[0]));throws(()=>S.commit(store,prior,S.command(0,"receipt",S.acceptedReceipts[1])));const failing={getItem:store.getItem,setItem:()=>{throw Error("simulated write failure")}};throws(()=>S.commit(failing,next,S.command(1,"receipt",S.acceptedReceipts[1])));check(store.getItem(S.key)===next.raw)});
  test("invalid recovery leaves previous scope unchanged",()=>{const store=memory(),prior=S.commit(store,S.load(store),S.command(0,"receipt",S.acceptedReceipts[0]));throws(()=>S.recover(store,prior.raw,"{}"));check(store.getItem(S.key)===prior.raw)});
  return results;
}

export {caseRules,runReferenceTests};
