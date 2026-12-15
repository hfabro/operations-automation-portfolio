'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const REPO='hfabro/operations-automation-portfolio',ID=1443678560,WORKFLOW=405182855,PATH='.github/workflows/validate.yml',SHA=/^[0-9a-f]{40}$/;
const gates=['Links, policies, metadata, and scripts','Responsive behavior and accessibility','Compatibility (firefox)','Compatibility (webkit)','Connected BI contracts and purchasing journey','Workflow state, identity, and record integrity'];
const groups={shell:['Verify route layouts and representative workflows','Verify workplace planning studio','Verify professional positioning and direct audience paths','Verify contextual workflow landings and Aster Works entry','Verify Smart Factory evidence','Verify Decision case discovery and model boundaries','Verify Aster Works progressive enhancement','Screen demo entry and expanded-help states'],enterprise:['Verify enterprise navigation and accessibility'],bi:['Verify integrated BI journeys under the project path','Verify pure business-time model parity','Verify business trends, source evidence and accessible date controls','Verify invoice source extraction, revisions and accessible inbox evidence','Verify independent Finance mapping decisions and original evidence']};
const names=[...gates,...['firefox','webkit'].flatMap(e=>Object.keys(groups).map(g=>'Compatibility shard ('+e+' / '+g+') / Browser compatibility shard'))].sort();
const positive=n=>Number.isSafeInteger(n)&&n>0;
const same=(a,b)=>JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
function ingress(event){
 const w=event?.workflow_run;
 assert.equal(event?.action,'completed');assert.equal(event?.repository?.id,ID);assert.equal(w?.workflow_id,WORKFLOW);
 assert.ok(positive(w?.id)&&positive(w?.run_attempt));assert.ok(SHA.test(w?.head_sha??''));assert.equal(w.status,'completed');
 assert.ok(['success','failure','cancelled','skipped','neutral','timed_out','action_required','stale','startup_failure'].includes(w.conclusion));
 return {id:w.id,attempt:w.run_attempt,head:w.head_sha,conclusion:w.conclusion};
}
function identity(i,w){
 assert.equal(w.id,i.id);assert.equal(w.repository?.id,ID);assert.equal(w.workflow_id,WORKFLOW);assert.equal(w.path?.split('@')[0],PATH);
 // Superseded attempts must not generate current actionable results.
 if(w.run_attempt!==i.attempt||w.head_sha!==i.head||w.status!=='completed'||w.conclusion!==i.conclusion)return false;
 return true;
}
function target(w,main,pr){
 if(w.head_repository?.id!==ID||!SHA.test(main?.commit?.sha??'')||main.protected!==true)return null;
 if(w.event==='push')return w.head_branch==='main'&&w.head_sha===main.commit.sha?{kind:'production',sha:w.head_sha}:null;
 if(w.event!=='pull_request'||w.pull_requests?.length!==1||!pr)return null;
 const p=w.pull_requests[0];
 if(!positive(p.number)||p.base?.repo?.id!==ID||p.head?.repo?.id!==ID||p.base.ref!=='main'||pr.number!==p.number||pr.state!=='open'||pr.merged!==false||pr.base?.ref!=='main'||pr.base?.repo?.id!==ID||pr.head?.repo?.id!==ID||pr.head.sha!==p.head.sha||pr.base.sha!==main.commit.sha||!SHA.test(pr.head.sha??''))return null;
 if(![pr.head.sha,pr.merge_commit_sha].includes(w.head_sha))return null;
 return {kind:'candidate',pr:pr.number,sha:pr.head.sha,base:main.commit.sha};
}
function successfulJobs(j){
 if(j?.total_count!==12||!Array.isArray(j.jobs)||j.jobs.length!==12||!same(j.jobs.map(x=>x.name),names)||!j.jobs.every(x=>x.status==='completed'&&x.conclusion==='success'))return false;
 for(const e of ['firefox','webkit'])for(const g of Object.keys(groups)){
  const x=j.jobs.find(y=>y.name==='Compatibility shard ('+e+' / '+g+') / Browser compatibility shard');
  for(const [k,ss] of Object.entries(groups))for(const n of ss){const s=(x.steps??[]).filter(z=>z.name===n);if(s.length!==1||s[0].conclusion!==(k===g?'success':'skipped'))return false;}
 }
 return true;
}
function classify(i,w,main,pr,j){
 const common={version:1,repository:ID,run:i.id,attempt:i.attempt,head:i.head,conclusion:i.conclusion,mayMerge:false,releaseReady:false,technicalClosure:false};
 if(!identity(i,w))return {...common,state:'SUPERSEDED',action:'none'};
 const t=target(w,main,pr);if(!t)return {...common,state:'OUT_OF_SCOPE_OR_STALE',action:'none'};
 const key=[ID,t.kind,t.pr??0,t.sha,i.id,i.attempt,i.conclusion].join(':');
 if(i.conclusion==='success'){
  if(!successfulJobs(j))return {...common,target:t,key,state:'INCOMPLETE_EVIDENCE',action:'investigate'};
  return {...common,target:t,key,state:'CI_CHECKS_COMPLETE',action:'review remaining release evidence',jobs:12};
 }
 if(['failure','timed_out','startup_failure','action_required'].includes(i.conclusion))return {...common,target:t,key,state:'CI_ACTION_REQUIRED',action:'troubleshoot'};
 return {...common,target:t,key,state:'CI_NOT_SUCCESSFUL',action:'review cancellation or non-success'};
}
async function evaluate(event,api){
 const i=ingress(event),w=await api('actions/runs/'+i.id);
 if(!identity(i,w))return classify(i,w,null,null,null);
 const readTarget=async()=>{const main=await api('branches/main');let pr=null;if(w.event==='pull_request'&&w.pull_requests?.length===1&&positive(w.pull_requests[0].number))pr=await api('pulls/'+w.pull_requests[0].number);return {main,pr};};
 const before=await readTarget();const jobs=i.conclusion==='success'&&target(w,before.main,before.pr)?await api('actions/runs/'+i.id+'/attempts/'+i.attempt+'/jobs?per_page=100'):null;
 const after=await readTarget(),fresh=await api('actions/runs/'+i.id);
 const result=classify(i,fresh,after.main,after.pr,jobs);
 if(JSON.stringify(target(w,before.main,before.pr))!==JSON.stringify(target(fresh,after.main,after.pr)))return {...result,state:'SUPERSEDED',action:'none'};
 return result;
}
function summary(r){
 const lines=['## Validation checkpoint','','- State: '+r.state,'- Source: https://github.com/'+REPO+'/actions/runs/'+r.run+'/attempts/'+r.attempt,'- Source revision: '+r.head,'- Next action: '+r.action];
 if(r.target?.pr)lines.push('- Pull request: https://github.com/'+REPO+'/pull/'+r.target.pr);
 if(r.target)lines.push('- Current target revision: '+r.target.sha);
 if(r.key)lines.push('- Receipt key: '+r.key);
 lines.push('','CI evidence only. Not release readiness, owner authorization, deployed acceptance or technical closure. No repository mutation.');
 return lines.join('\n')+'\n';
}
async function main(){
 assert.equal(process.env.GITHUB_EVENT_NAME,'workflow_run');assert.equal(process.env.GITHUB_REF,'refs/heads/main');assert.equal(process.env.GITHUB_REPOSITORY_ID,String(ID));assert.equal(process.env.GITHUB_REPOSITORY,REPO);assert.ok(process.env.GH_TOKEN);
 const event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
 const api=async suffix=>{const res=await fetch('https://api.github.com/repos/'+REPO+'/'+suffix,{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(30000)});assert.equal(res.status,200,'GitHub read failed: '+suffix);return res.json();};
 const result=await evaluate(event,api);fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary(result));console.log(JSON.stringify(result));
}
module.exports={ingress,identity,target,successfulJobs,classify,evaluate,summary,names,groups};
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});
