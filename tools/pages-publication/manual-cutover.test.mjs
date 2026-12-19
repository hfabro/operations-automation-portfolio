import assert from 'node:assert/strict';
import { spawn,spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync } from 'node:fs';
import { dirname,join } from 'node:path';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { profiles,select,verifyManifest } from './manual-gate.mjs';
import { probe } from './manual-live.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const current=profiles['pr134-cutover'], recovery=profiles['pr133-recovery'];
const known=JSON.parse(readFileSync(join(here,'evidence/pr134-manifest.json'),'utf8'));
const bogus='0'.repeat(64);

test('the owner must supply the exact profile/source/digest tuple',()=>{
  const copy=profiles['visitor-copy-release'];
  assert.equal(select('visitor-copy-release',copy.revision,copy.payloadSha256),copy);
  assert.throws(()=>select('visitor-copy-release',current.revision,copy.payloadSha256),/Source commit/);
  assert.throws(()=>select('visitor-copy-release',copy.revision,current.payloadSha256),/Payload digest/);
  assert.equal(select('pr134-cutover',current.revision,current.payloadSha256),current);
  assert.equal(select('pr133-recovery',recovery.revision,recovery.payloadSha256),recovery);
  assert.throws(()=>select('unknown',current.revision,current.payloadSha256),/Unreviewed release profile/);
  assert.throws(()=>select('pr134-cutover',recovery.revision,current.payloadSha256),/Source commit/);
  assert.throws(()=>select('pr134-cutover',current.revision,recovery.payloadSha256),/Payload digest/);
  assert.throws(()=>select('pr133-recovery',recovery.revision,current.payloadSha256),/Payload digest/);
  assert.throws(()=>select('__proto__',current.revision,current.payloadSha256),/Unreviewed release profile/);
  assert.throws(()=>select('pr134-cutover','HEAD',current.payloadSha256),/full approved source/);
});

test('a false manifest cannot reach archive sealing',()=>{
  const gate=m=>verifyManifest('pr134-cutover',current.revision,current.payloadSha256,m);
  assert.equal(gate(known),known);
  assert.throws(()=>gate({...known,revision:recovery.revision}),/Manifest mismatch: revision/);
  assert.throws(()=>gate({...known,tree:recovery.tree}),/Manifest mismatch: tree/);
  assert.throws(()=>gate({...known,allowlistSha256:bogus}),/Manifest mismatch: allowlist/);
  assert.throws(()=>gate({...known,omittedToolHtml:known.omittedToolHtml.slice(1)}),/19 tool URL probes/);
  const files=structuredClone(known.files);files[0].sha256=bogus;
  assert.throws(()=>gate({...known,files}),/do not hash to approved payload/);
});

const command=(tool,args)=>spawnSync(tool,args,{encoding:'utf8'});
function run(tool,args) {
  const r=command(tool,args);
  assert.equal(r.status,0,r.stderr);
  return r.stdout;
}
test('all exact filtered payloads pass; bad bytes and an unexpected archive member fail', async()=>{
  const scratch=mkdtempSync(join(tmpdir(),'cutover-tests-'));
  try{
    for(const [profile,p] of Object.entries(profiles)){
      const out=join(scratch,profile);
      run(process.execPath,[join(here,'build.mjs'),p.revision,out]);
      const file=join(out,'manifest.json');
      const manifest=verifyManifest(profile,p.revision,p.payloadSha256,JSON.parse(readFileSync(file,'utf8')));
      const download=join(out,'download');
      mkdirSync(download);
      const tar=join(download,'artifact.tar');
      run('tar',['--dereference','--hard-dereference','--directory',join(out,'site'),'-cf',tar,'.']);
      const r=JSON.parse(run('python3',[join(here,'manual-verify-tar.py'),file,download]));
      assert.equal(r.regularFiles,367); assert.equal(r.authorTestPagesExcluded,19);assert.equal(r.result,'pass');
      const server=spawn(process.execPath,[join(here,'serve.mjs'),out],{stdio:['ignore','pipe','inherit']});
      try{
        const [line]=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('staging server exited');})]);
        const base=line.toString().trim();
        const good=await probe(base,manifest);
        assert.equal(good.failures,0);assert.equal(good.files,367);assert.equal(good.aliases,40);assert.equal(good.exclusions,19);
        if(profile==='pr134-cutover'){
          writeFileSync(join(out,'site','styles.css'),'unapproved bytes\n');
          const bad=await probe(base,manifest);
          assert.deepEqual(bad.results.filter(e=>!e.ok).map(e=>e.path),['styles.css']);
        }
      }finally{server.kill();}
      if(profile==='pr134-cutover'){
        writeFileSync(join(out,'extra'),'not allowed');
        run('tar',['-rf',tar,'-C',out,'extra']);
        const bad=command('python3',[join(here,'manual-verify-tar.py'),file,download]);
        assert.notEqual(bad.status,0);
        assert.match(bad.stderr,/Unexpected, duplicate, or nonregular payload entry: extra/);
      }
    }
  }finally{rmSync(scratch,{recursive:true,force:true});}
});
