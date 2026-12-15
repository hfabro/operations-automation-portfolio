'use strict';
// Pure decision model. Synthetic trust inputs only. Not a credential or write authority.
const REPO=1443678560,OWNER=127127610;
const GATES=['Links, policies, metadata, and scripts','Responsive behavior and accessibility','Compatibility (firefox)','Compatibility (webkit)','Connected BI contracts and purchasing journey','Workflow state, identity, and record integrity'];
const SHARDS=['firefox','webkit'].flatMap(e=>['shell','enterprise','bi'].map(g=>'Compatibility shard ('+e+' / '+g+') / Browser compatibility shard'));
const EXPECTED=[...GATES,...SHARDS].sort();
const SHA=/^[0-9a-f]{40}$/; const HASH=/^[0-9a-f]{64}$/;
const MAX_AGE=15*60*1000;
const exact=(a,b,keys)=>keys.every(k=>a?.[k]===b?.[k]);
const block=reason=>({state:'BLOCKED',reason,mayMerge:false});
const fields=['repo','pr','head','base','integration','tree','baseTree','scopeHash'];
const positive=n=>Number.isSafeInteger(n)&&n>0;
const valid=m=>m?.repo===REPO&&positive(m.pr)&&['head','base','integration','tree','baseTree'].every(k=>typeof m[k]==='string'&&SHA.test(m[k]))&&typeof m.scopeHash==='string'&&HASH.test(m.scopeHash)&&m.head!==m.base&&m.integration!==m.base&&m.head!==m.integration;
function jobsPassed(run,m){
 if(!run||run.repo!==REPO||run.pr!==m.pr||run.workflow!=='.github/workflows/validate.yml'||run.event!=='pull_request'||run.status!=='completed'||run.conclusion!=='success'||!positive(run.id)||!positive(run.attempt)||run.integration!==m.integration||run.tree!==m.tree||!Array.isArray(run.jobs))return false;
 return JSON.stringify(run.jobs.map(j=>j?.name).sort())===JSON.stringify(EXPECTED)&&run.jobs.every(j=>j?.status==='completed'&&j.conclusion==='success');
}
function decide(x,now){
 const m=x?.manifest,p=x?.production,pr=x?.pr,c=x?.ci,pre=x?.preflight,a=x?.approval,final=x?.finalPreflight;
 if(!valid(m)||!Number.isSafeInteger(now))return block('invalid manifest or evaluation time');
 if(!p||p.repo!==REPO||p.main!==m.base||p.pages!==m.base||p.pagesStatus!=='built'||p.protected!==true||p.requiredContextsMatch!==true)return block('baseline/protection drift');
 if(!exact(pr,m,fields)||pr.state!=='open'||pr.merged!==false||pr.mergeable!==true)return block('PR identity/state drift');
 if(!jobsPassed(c,m))return block('exact integrated CI incomplete');
 if(!exact(pre,m,fields)||pre.passed!==true||pre.rollbackTree!==m.baseTree||pre.ciId!==c.id||pre.ciAttempt!==c.attempt||!positive(pre.runId)||!HASH.test(pre.evidenceHash??''))return block('preflight or rollback mismatch');
 if(x.independentReviewDisposition!=='documented-open-or-accepted'||x.confidentialityDisposition!=='documented')return block('review disposition absent');
 if(!a)return {state:'AWAIT_OWNER',reason:'exact candidate ready for owner decision',mayMerge:false};
 // Hypothetical future authenticated adapter. Never treat a PR comment or AI receipt as owner approval.
 if(!exact(a,m,fields)||a.source!=='owner-dispatch' || a.actorId!==OWNER||a.senderId!==OWNER||a.triggeringActorId!==OWNER||a.event!=='workflow_dispatch'||a.ref!=='refs/heads/main'||a.workflowSha!==m.base||a.attempt!==1||!positive(a.runId)||a.ciId!==c.id||a.ciAttempt!==c.attempt||a.preflightId!==pre.runId||a.preflightHash!==pre.evidenceHash||a.action!=='authorize-normal-merge'||a.independentAcceptanceOpen!==true)return block('authorization invalid');
 if(!Number.isSafeInteger(a.issuedAt)||now<a.issuedAt||now-a.issuedAt>MAX_AGE||x.approvalPreviouslyConsumed!==false)return block('stale/replayed approval');
 if(!final)return {state:'FINAL_PREFLIGHT_REQUIRED',reason:'fresh post-approval checks required',mayMerge:false};
 if(!exact(final,m,fields)||final.passed!==true||final.rollbackTree!==m.baseTree||final.ciId!==c.id||final.ciAttempt!==c.attempt||final.approvalRunId!==a.runId||!positive(final.runId)||final.runId===pre.runId||!HASH.test(final.evidenceHash??'')||!Number.isSafeInteger(final.checkedAt)||final.checkedAt<a.issuedAt||final.checkedAt>now||now-final.checkedAt>MAX_AGE)return block('final preflight missing or stale');
 // No write path: even ideal evidence cannot authorize a merge in this prototype.
 return {state:'SIMULATED_RELEASE_READY',reason:'model checks passed; write authority not implemented',mayMerge:false};
}
module.exports={decide,EXPECTED};
