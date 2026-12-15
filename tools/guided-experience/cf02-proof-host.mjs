// CF02-PROOF only. Never mounted by a public route. Native models are the sole decision authority.
import {makeExecutive,sources} from '../../enterprise/executive/evidence.js';
import * as Ladder from '../../enterprise/ladder/ladder-case.js';
import * as Stock from '../../enterprise/replenishment/stock-case.js';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const check=(condition,message)=>{if(!condition)throw Error(message);};
const equal=(a,b,message)=>check(same(a,b),message);
const refuse=(fn,match)=>{try{fn();}catch(e){check(match.test(e.message),'Unexpected rejection: '+e.message);return e.message;}throw Error('Expected rejection: '+match);};
const stamp='2026-12-15T00:00:00.000Z';
export const registry=sources.map(({id,key})=>({id,key}));
export function createHarness(native){
  const {service:S,purchasing:J,maintenance:M,work:W,reporting:R,examples,workScenarios:X}=native;
  const stock=Stock.createStockCase(native.stockPolicy,J,R);
  const apis={purchasing:J,maintenance:M,work:W,ca01:S,ladder:Ladder.journal,stock:stock.journal};
  const keys=Object.fromEntries(registry.map(({id,key})=>[id,key]));
  const ids=new Map(registry.map(({id,key})=>[key,id]));
  check(ids.size===6&&registry.every(({id})=>apis[id]),'Six separate catalog authorities required');
  // This is an instance-local object, not window.Storage, a global shim or persistence.
  const bytes=new Map();
  let captures=0,writes=0;
  const read=key=>{check(ids.has(key),'Unknown source key');return bytes.get(key)??null;};
  const validate=(key,raw)=>{check(ids.has(key),'Unknown source key');if(raw!==null)apis[ids.get(key)].restore(raw);};
  function batch(expected,next){
    for(const key of Object.keys(next)){check(Object.hasOwn(expected,key),'Missing expected source');validate(key,next[key]);}
    for(const [key,raw] of Object.entries(expected))check(read(key)===raw,'Stale memory source: '+ids.get(key));
    for(const [key,raw] of Object.entries(next))if(read(key)!==raw){if(raw===null)bytes.delete(key);else bytes.set(key,raw);writes++;}
  }
  const memory=Object.freeze({getItem:read,setItem:(key,raw)=>batch({[key]:read(key)},{[key]:raw}),removeItem:key=>batch({[key]:read(key)},{[key]:null})});
  const snapshot=()=>Object.fromEntries(registry.map(({id,key})=>[id,read(key)]));
  const restore=id=>read(keys[id])===null?apis[id].create():apis[id].restore(read(keys[id]));
  const reset=id=>{check(Object.hasOwn(keys,id),'Unknown reset scope');batch({[keys[id]]:read(keys[id])},{[keys[id]]:null});};
  const restart=()=>{const before=Object.fromEntries(registry.map(({key})=>[key,read(key)]));batch(before,Object.fromEntries(registry.map(({key})=>[key,null])));};
  const commit=(id,expected,state)=>batch({[keys[id]]:expected},{[keys[id]]:apis[id].serialize(state)});
  const capture=async()=>{captures++;return makeExecutive(native)({read,capturedAt:stamp});};
  function monitor(){
    const base=S.load(memory);check(base.raw===null,'Monitor requires fresh CA01');
    const command=S.preview(base.state,'monitor',S.roles.monitor).command;
    const next=S.commit(memory,base,command);
    equal(next.state,S.dispatch(S.create(),command),'Monitor direct parity');
    check(!S.available(next.state,'stage')&&!next.state.purchasing.requests.length,'Monitoring must not release purchase');
    const before=snapshot();refuse(()=>S.preview(next.state,'stage',S.roles.stage),/release/);equal(snapshot(),before,'Monitor rejection mutated bytes');
    return {raw:next.raw,report:S.evidenceReport(next.state)};
  }
  function released(){
    check(S.load(memory).raw===null,'Release requires fresh CA01');
    let direct=S.create(),loaded=S.load(memory);const trace=[];
    const actions=['release','stage','approve','receive-first','invoice','receive-second','post','authorize','pay','perform','verify'];
    for(const action of actions){
      const observations=action==='verify'?S.workEvidence[0].samples.map(x=>x.id):undefined;
      const old=loaded,cmd=S.preview(old.state,action,S.roles[action],observations).command;
      direct=S.dispatch(direct,S.preview(direct,action,S.roles[action],observations).command);
      loaded=S.commit(memory,old,cmd);equal(loaded.state,direct,'CA01 state parity: '+action);
      equal(loaded.raw,S.serialize(direct),'CA01 exact replay: '+action);
      const before=snapshot(),w=writes;
      equal(S.commit(memory,loaded,cmd),loaded,'CA01 duplicate result');
      refuse(()=>S.commit(memory,old,cmd),/changed/);
      equal(snapshot(),before,'CA01 stale/duplicate altered bytes');check(writes===w,'CA01 duplicate wrote');
      if(action==='invoice')for(const bad of ['post','pay','perform'])refuse(()=>S.preview(loaded.state,bad,S.roles[bad]),/prerequisites/);
      if(action==='perform')refuse(()=>S.preview(loaded.state,'verify',S.roles.perform,observations??[]),/actor/);
      equal(snapshot(),before,'CA01 rejected eligibility altered bytes');
      trace.push({action,raw:loaded.raw,eligible:Object.keys(S.roles).filter(x=>S.available(loaded.state,x)),report:S.evidenceReport(loaded.state)});
    }
    const final=S.evidenceReport(loaded.state),row=final.finances.costRows[0];
    equal([row.ordered,row.openCommitment,row.invoiced,row.unpaid,row.paid,final.latestVerified],[48000,0,48000,0,48000,1],'Independent CA01 cents and verification oracle');
    equal(final.verificationSources.map(x=>x.celsius),[85,86],'CA01 observation oracle');
    return trace;
  }
  function lakeside(){
    check(['purchasing','maintenance','work'].every(id=>read(keys[id])===null),'Lakeside requires fresh sources');
    const seed=X.ready(),example=examples.example(),trace=[];
    const jcommands=JSON.parse(J.serialize(example.purchasing)).commands;
    const mcommand=JSON.parse(M.serialize(seed.maintenance)).commands[0];
    let dm=M.create(),dj=J.create();
    const record=action=>{const m=restore('maintenance'),j=restore('purchasing');
      equal(m,dm,'Maintenance direct parity');equal(j,dj,'Purchasing direct parity');
      trace.push({action,raw:snapshot(),report:R.compile(j),bridge:M.bridge(m,j),readiness:W.readiness(m,j,seed.caseId)});};
    dm=M.dispatch(dm,mcommand);commit('maintenance',null,M.dispatch(restore('maintenance'),mcommand));record('release');
    const h=M.handoff(dm,seed.caseId,dj);dm=h.maintenance;dj=h.journey;
    const candidate=M.handoff(restore('maintenance'),seed.caseId,restore('purchasing'));
    const expected={[keys.maintenance]:read(keys.maintenance),[keys.purchasing]:null};
    const next={[keys.maintenance]:M.serialize(candidate.maintenance),[keys.purchasing]:J.serialize(candidate.journey)};
    batch(expected,next);record('handoff');
    const before=snapshot(),w=writes;
    refuse(()=>batch(expected,next),/Stale memory source/);
    const repeat=M.handoff(restore('maintenance'),seed.caseId,restore('purchasing'));
    batch(next,{[keys.maintenance]:M.serialize(repeat.maintenance),[keys.purchasing]:J.serialize(repeat.journey)});
    equal(snapshot(),before,'Repeated handoff changed journal');check(writes===w,'Repeated handoff wrote');
    for(const command of jcommands.slice(dj.revision)){
      const old=read(keys.purchasing),prior=restore('purchasing');
      dj=J.dispatch(dj,command);commit('purchasing',old,J.dispatch(prior,command));record(command.type);
      const current=read(keys.purchasing),count=writes;
      commit('purchasing',current,J.dispatch(restore('purchasing'),command));
      check(writes===count,'Duplicate purchasing command wrote');
      refuse(()=>commit('purchasing',old,J.dispatch(restore('purchasing'),command)),/Stale memory source/);
      const stale={...command,id:'CF02-STALE-'+dj.revision,expectedRevision:dj.revision-1};
      refuse(()=>J.dispatch(restore('purchasing'),stale),/stale/i);
      check(read(keys.purchasing)===current,'Stale purchasing changed bytes');
      if(dj.revision===seed.journey.revision)equal(dj,seed.journey,'Material-ready fixture parity');
    }
    equal(dm,example.maintenance,'Management fixture maintenance');
    equal(dj,example.purchasing,'Management fixture purchasing');
    check(read(keys.work)===null,'Purchasing must not create work source');
    return trace;
  }
  function complete(){
    const example=examples.example(),seed=X.ready(),m=restore('maintenance'),j=restore('purchasing');
    equal(m,example.maintenance,'Expected maintenance context');equal(j,example.purchasing,'Expected purchasing context');
    const command={...example.work.commands[0],payload:{...example.work.commands[0].payload,maintenanceCheckpoint:JSON.parse(M.serialize(m)),purchasingCheckpoint:JSON.parse(J.serialize(j))}};
    const w0=restore('work');check(read(keys.work)===null,'Work must be absent before execution');
    const first=W.dispatch(w0,command);equal(first,example.work,'Native management work fixture parity');commit('work',null,first);
    const prior=read(keys.work),before=snapshot(),count=writes;
    commit('work',prior,W.dispatch(restore('work'),command));check(writes===count,'Duplicate work wrote');
    const verify={id:'CF02-VERIFY',type:'verify',actor:W.roles.verify,payload:{caseId:seed.caseId,workId:first.work[0].id,decision:'accept',reason:'Independent fictional observation window verified.',sourceSnapshotId:W.policy.sourceSnapshotId}};
    refuse(()=>W.dispatch(first,{...verify,actor:W.roles.execute}),/role/);
    refuse(()=>W.dispatch(first,{...verify,payload:{...verify.payload,sourceSnapshotId:'unadmitted'}}),/snapshot/);
    equal(snapshot(),before,'Rejected work verification altered bytes');
    const done=W.dispatch(first,verify);commit('work',prior,W.dispatch(restore('work'),verify));equal(restore('work'),done,'Verified work direct parity');
    refuse(()=>commit('work',prior,done),/Stale memory source/);
    refuse(()=>W.dispatch(done,{...verify,id:'CF02-VERIFY-AGAIN'}),/already/);
    equal(W.status(done,seed.caseId),'Verified complete in simulation','Native independent verification');
    return {recorded:W.serialize(first),verified:W.serialize(done),status:W.status(done,seed.caseId),sources:snapshot()};
  }
  function distinctCases(){
    const f=Ladder.fixture,l=Ladder.journal,initial=snapshot(),stockJournal=stock.journal,st=Stock.fixture;
    const a=l.command(0,'inspect',Ladder.roles.inspect,{asset:f.asset,occurrence:f.occurrence,identity:'qr',responses:Ladder.guidedResponses,evidence:f.inspectionEvidence});
    const b=stockJournal.command(0,'request',Stock.roles.request,{request:st.request,stockPoint:st.stockPoint,item:st.item});
    const lnext=l.commit(memory,null,a),snext=stockJournal.commit(memory,null,b);
    equal(lnext,l.preview(null,a),'Ladder native replay parity');equal(snext,stockJournal.preview(null,b),'Stock native replay parity');
    const now=snapshot();for(const id of ['purchasing','maintenance','work','ca01'])equal(now[id],initial[id],'Case cross-contamination: '+id);
    refuse(()=>memory.setItem(keys.ca01,lnext.raw),/^Unknown service action\.$/);
    equal(snapshot(),now,'Cross-case rejected write changed sources');
    reset('ladder');check(snapshot().ladder===null&&snapshot().stock===now.stock,'Ladder reset leaked into stock');
    reset('stock');equal(snapshot(),initial,'Scoped reset did not preserve other journals');
    return {ladder:lnext.raw,stock:snext.raw};
  }
  return Object.freeze({snapshot,monitor,released,lakeside,complete,distinctCases,reset,restart,capture,stats:()=>({captures,writes})});
}
export function browserNative(g=globalThis){return {management:g.Management,examples:g.ManagementScenarios,purchasing:g.Journey,maintenance:g.Machines,work:g.WorkExecution,service:g.AsterHallService,stockPolicy:g.AsterStockPolicy,reporting:g.BusinessReport,workScenarios:g.WorkScenarios};}
if(typeof document!=='undefined'){
  const instances={a:createHarness(browserNative()),b:createHarness(browserNative())};
  const results={a:{},b:{}};
  const actions={monitor:h=>h.monitor(),release:h=>h.released(),lakeside:h=>h.lakeside(),complete:h=>h.complete(),distinct:h=>h.distinctCases(),capture:h=>h.capture(),restart:h=>h.restart(),resetCA:h=>h.reset('ca01')};
  for(const [id,h] of Object.entries(instances))for(const [action,fn] of Object.entries(actions)){
    const button=document.getElementById(id+'-'+action);
    button.addEventListener('click',async()=>{button.disabled=true;results[id][action]=null;try{results[id][action]={ok:true,value:await fn(h)};}catch(e){results[id][action]={ok:false,error:e.message};}finally{button.disabled=false;document.getElementById(id+'-status').textContent=action+': '+(results[id][action].ok?'complete':results[id][action].error);}});
  }
  globalThis.cf02Proof=Object.freeze({snapshot:id=>instances[id].snapshot(),stats:id=>instances[id].stats(),result:(id,action)=>results[id][action]??null});
}
