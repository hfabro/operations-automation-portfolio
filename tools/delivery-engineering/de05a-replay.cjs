'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{evaluate,summary}=require('./validation-checkpoint.cjs');
const repo='hfabro/operations-automation-portfolio',id=1443678560,workflow=405182855,current='0142a09421d64b80cde349078f8946c846e0a644';
async function main(){
 assert.ok(process.env.GH_TOKEN);
 const api=async suffix=>{const r=await fetch('https://api.github.com/repos/'+repo+'/'+suffix,{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(30000)});assert.equal(r.status,200,suffix);return r.json();};
 const before=await api('branches/main');assert.equal(before.commit.sha,current);assert.equal(before.protected,true);
 const cases=[{id:49442951611,state:'CI_CHECKS_COMPLETE',kind:'production'},{id:49437610493,state:'OUT_OF_SCOPE_OR_STALE'},{id:49441285233,state:'OUT_OF_SCOPE_OR_STALE'}],results=[];
 for(const c of cases){const w=await api('actions/runs/'+c.id);assert.equal(w.workflow_id,workflow);const event={action:'completed',repository:{id},workflow_run:{id:w.id,workflow_id:w.workflow_id,run_attempt:w.run_attempt,head_sha:w.head_sha,status:w.status,conclusion:w.conclusion}};
 const result=await evaluate(event,api);assert.equal(result.state,c.state);assert.equal(result.mayMerge,false);assert.equal(result.releaseReady,false);assert.equal(result.technicalClosure,false);if(c.kind)assert.equal(result.target.kind,c.kind);results.push(result);
 if(c.kind){const repeated=await evaluate(event,api);assert.deepEqual(repeated,result);const stale=structuredClone(event);stale.workflow_run.run_attempt++;assert.equal((await evaluate(stale,api)).state,'SUPERSEDED');}
 }
 const after=await api('branches/main');assert.equal(after.commit.sha,current);assert.deepEqual(after.protection,before.protection);
 const report={kind:'historical-metadata-replay-not-real-event',results,passed:true,main:current,limitations:['No real workflow_run event delivered','No notification or merge authority','Deterministic key is not persistent deduplication']};
 const out=process.argv[2];fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,results.map(summary).join('\n'));console.log('PASS three actual source runs, current/stale/closed target filtering, repeat key and superseded attempt');
}
main().catch(e=>{console.error(e);process.exitCode=1});
