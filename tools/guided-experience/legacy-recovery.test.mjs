import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const root=new URL('../../',import.meta.url);
const read=path=>readFileSync(new URL(path,root),'utf8');
test('legacy recovery output is canonical and cannot initialize an old business engine',()=>{
 execFileSync(process.execPath,['tools/guided-experience/build-legacy-recovery.mjs','--check'],{cwd:root});
 const code=read('tools/guided-experience/legacy-recovery.js');
 assert.ok(code.includes("previous.inert = true")&&code.includes("legacyRoot.id = 'legacy-retired-system'"));
 assert.ok(code.includes("LADDER_DEMO_DATA = undefined")&&code.includes("DIGITAL_KANBAN_DATA = undefined"));
 assert.ok(code.includes("target.searchParams.set('portfolio-current'"));
 assert.doesNotMatch(code,/localStorage|sessionStorage|indexedDB|fetch\s*\(|location\.(?:reload|assign|replace)\s*\(|innerHTML\s*=/);
 for(const slug of ['service-intake','facility-leaks','ehs-control','toolbox-talks','electrical-analytics','forklift-fleet','ladder-inspection','digital-kanban']){
  const html=read('demos/'+slug+'/index.html');
  assert.doesNotMatch(html,/<script[^>]+src=["'][^"']*(?:operations-(?:data|systems)\.js|workflow-(?:contracts|recreations)\.js|\/demo(?:-data)?\.js|["']demo(?:-data)?\.js)/);
 }
});
