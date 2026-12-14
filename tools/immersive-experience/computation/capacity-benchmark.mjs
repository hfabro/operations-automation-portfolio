// C5 study only. Import the authoritative capacity engine unchanged.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { availableParallelism, cpus, platform, arch } from 'node:os';
import { spawnSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { capacityStudy } from '../../../work/industrial-planning/capacity.js';
import { reconciliationTolerance } from '../../../work/industrial-planning/allocation.js';
import { scenarios } from '../../../work/industrial-planning/fixture.js?v=20261207.p2r2';
const sourcePaths=['capacity.js','allocation.js','fixture.js'].map(n=>'work/industrial-planning/'+n);
const root=fileURLToPath(new URL('../../../',import.meta.url));
const hash=x=>createHash('sha256').update(x).digest('hex');
const near=(a,b)=>assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=reconciliationTolerance,JSON.stringify({a,b}));
const sum=(rows,key)=>rows.reduce((a,b)=>a+b[key],0);
const inputs=scenarios.flatMap(({id})=>[0,.5,1,1.5,2].flatMap(demandFactor=>[.5,1,2].flatMap(rateFactor=>[0,6,12].map(setupM4=>({id,overlay:{demandFactor,rateFactor,setupM4}})))));
function verify(result){
 assert.ok(result.fraction>=0&&result.fraction<=1);
 for(const task of result.tasks){
  const rows=result.allocations.filter(a=>a.task===task.id);
  near(sum(rows,'hours'),task.hours*result.fraction);
  assert.ok(rows.every(a=>task.qualified.includes(a.machine)));
 }
 for(const row of result.loads){
  near(row.allocated,sum(result.allocations.filter(a=>a.machine===row.id),'hours'));
  assert.ok(row.allocated<=row.available+reconciliationTolerance);
 }
 for(const limit of result.limits)assert.ok(sum(result.allocations.filter(a=>a.machine===limit.machine&&a.operation===limit.operation),'hours')<=limit.hours+reconciliationTolerance);
 near(sum(result.productOutput,'output'),result.totalOutput);near(result.totalOutput+result.shortfall,result.totalDemand);
 near(result.totalOutput,result.totalDemand*result.fraction);
 if(result.totalDemand===0)assert.equal(result.status,'NO_DEMAND');
}
function percentile(values,q){const a=values.slice().sort((x,y)=>x-y);return a[Math.min(a.length-1,Math.ceil(q*a.length)-1)]}
function batch(cases){
 const latencies=[],results=[],start=performance.now();
 for(const {id,overlay} of cases){
  const t=performance.now(),r=capacityStudy(id,overlay);latencies.push(performance.now()-t);
  verify(r);results.push(r);
 }
 const wallMs=performance.now()-start;
 return {count:cases.length,wallMs,solveMs:{p50:percentile(latencies,.5),p95:percentile(latencies,.95),max:Math.max(...latencies)},digest:hash(JSON.stringify(results)),uniqueResults:new Set(results.map(r=>JSON.stringify(r))).size,heapUsedBytes:process.memoryUsage().heapUsed};
}
if(!isMainThread){
 parentPort.postMessage({kind:'ready'});
 parentPort.on('message',cases=>{
  try{parentPort.postMessage({kind:'result',value:batch(cases)})}
  catch(e){parentPort.postMessage({kind:'error',message:String(e),stack:e.stack})}
 });
}else{
 assert.ok(inputs.length>0);
 for(const x of inputs.slice(0,30))capacityStudy(x.id,x.overlay);
 const serial=[batch(inputs),batch(inputs),batch(inputs)];
 assert.ok(serial.every(x=>x.digest===serial[0].digest));
 const launch=performance.now(),worker=new Worker(new URL(import.meta.url),{workerData:{study:true}});
 let readyMs,workerWallMs,workerResult;
 try{
  await new Promise((done,fail)=>{worker.once('error',fail);worker.once('message',m=>{if(m.kind!=='ready')fail(Error('Invalid worker readiness'));else done()})});
  readyMs=performance.now()-launch;
  const start=performance.now();
  workerResult=await new Promise((done,fail)=>{worker.once('error',fail);worker.once('message',m=>m.kind==='result'?done(m.value):fail(Error(m.stack||m.message)));worker.postMessage(inputs)});
  workerWallMs=performance.now()-start;
  assert.equal(workerResult.digest,serial[0].digest);
 }finally{await worker.terminate()}
 const modelUrl=new URL('../../../work/industrial-planning/capacity.js',import.meta.url).href;
 const cold=[];
 for(let i=0;i<5;i++){
  const t=performance.now(),p=spawnSync(process.execPath,['--input-type=module','-e','import {capacityStudy} from '+JSON.stringify(modelUrl)+';if(!Number.isFinite(capacityStudy().totalOutput))process.exit(1)'],{encoding:'utf8',timeout:30000});
  assert.equal(p.status,0,p.stderr);cold.push(performance.now()-t);
 }
 const sources=sourcePaths.map(path=>{const b=readFileSync(resolve(root,path));return {path,bytes:b.length,gzipBytes:gzipSync(b,{level:9}).length,sha256:hash(b)}});
 const output={revision:process.env.GITHUB_SHA||null,engine:'unchanged canonical JavaScript capacity model',scope:'Node-host lab; no browser, field, or WASM speed claims',units:{capacity:'hours',demand:'good units',time:'milliseconds',memory:'bytes except maxRSS KiB on Linux'},precision:{reconciliationTolerance},scenarioCount:scenarios.length,grid:{demandFactor:[0,.5,1,1.5,2],rateFactor:[.5,1,2],setupM4:[0,6,12],note:'rate overlay intentionally ignored by canonical scenarios that do not change finishing rate; input cases need not imply unique decisions'},cases:inputs.length,serial,worker:{readyMs,roundTripBatchMs:workerWallMs,result:workerResult},coldProcessImportAndFirstSolveMs:cold,processMaxRSSKiB:process.resourceUsage().maxRSS,sourcePayload:sources,environment:{node:process.version,platform:platform(),arch:arch(),cpu:cpus()[0]?.model,parallelism:availableParallelism()},checks:{perCaseReconciliation:true,deterministicDigest:true,workerDigestMatches:true},decisionRules:{singleSolveP95Ms:16,batchReviewMs:250,note:'Study heuristics, not INP targets. Evaluate browser responsiveness and same-engine worker before considering alternate kernel. Do not adopt alternate runtime without measured net benefit and full parity.'}};
 const dir=resolve(process.env.C5_OUTPUT||'tmp/c5-capacity-benchmark');mkdirSync(dir,{recursive:true});writeFileSync(resolve(dir,'report.json'),JSON.stringify(output,null,2)+'\n');
 console.log(JSON.stringify({cases:output.cases,serial:serial.map(({wallMs,solveMs})=>({wallMs,solveMs})),worker:{readyMs,roundTripBatchMs:workerWallMs},coldProcessImportAndFirstSolveMs:cold,processMaxRSSKiB:output.processMaxRSSKiB,checks:output.checks}));
}
