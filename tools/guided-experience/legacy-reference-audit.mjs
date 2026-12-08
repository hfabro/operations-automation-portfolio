import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const release='c5bed8c2d2a2749736935be885a806d25f988c7c',tree='04a057b9516d57c54c445544ad9559afe34f7653';
const git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:32*1024*1024});
assert.equal(git('rev-parse','HEAD^').trim(),release);
assert.equal(git('rev-parse',release+'^{tree}').trim(),tree);
const targets=['scripts/operations-data.js','scripts/operations-systems.js','scripts/workflow-contracts.js','scripts/workflow-recreations.js'];
const tracked=git('ls-tree','-r','--name-only',release).trim().split('\n');
const groups={};
for(const target of targets){
 const bytes=execFileSync('git',['show',release+':'+target]);
 const needle=target.split('/').at(-1);
 let matches='';
 try{matches=git('grep','-I','-n','-F','-e',needle,release,'--','.')}catch(e){if(e.status!==1)throw e}
 const refs=matches.trim().split('\n').filter(Boolean).map(l=>{const m=l.match(/^[^:]+:(.*?):(\d+):/);assert.ok(m,l.slice(0,200));return {path:m[1],line:Number(m[2])}});
 const files=[...new Set(refs.map(r=>r.path))];
 groups[target]={bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),references:files.map(path=>({path,count:refs.filter(r=>r.path===path).length,classification:path.endsWith('.html')?'HTML — inspect load vs discussion':path.startsWith('tools/')||path.startsWith('.github/')?'developer tooling / records':path.endsWith('.md')?'documentation':path.startsWith('scripts/')||path.startsWith('demos/')||path.startsWith('enterprise/')?'application source — inspect': 'other — inspect'}))};
}
const symbols=['OPS_DATA','WORKFLOW_CONTRACTS','WORKFLOW_RECREATIONS'];
for(const symbol of symbols){let matches='';try{matches=git('grep','-I','-l','-F','-e',symbol,release,'--','.')}catch(e){if(e.status!==1)throw e}console.log(JSON.stringify({symbol,files:matches.trim().split('\n').filter(Boolean).map(x=>x.slice(release.length+1))}))}
const html=tracked.filter(p=>p.endsWith('.html')),direct=[];
for(const path of html){const s=git('show',release+':'+path);for(const t of targets){const name=t.split('/').at(-1);if([...s.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].some(m=>m[1].split('?')[0].endsWith('/'+name)||m[1].split('?')[0]===name))direct.push({path,target:t})}}
console.log(JSON.stringify({release,tree,tracked:tracked.length,html:html.length,directScriptConsumers:direct,groups},null,2));
console.log('Reference inventory only. Dynamic loading, generator reachability, tooling and historical records require review before removal.');
