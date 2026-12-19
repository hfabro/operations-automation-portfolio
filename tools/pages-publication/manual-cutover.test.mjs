import assert from 'node:assert/strict';
import { spawn,spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync } from 'node:fs';
import { dirname,join } from 'node:path';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { pilotProfile,profiles,select,verifyManifest } from './manual-gate.mjs';
import { probe } from './manual-live.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const current=profiles['pr134-cutover'], recovery=profiles['pr133-recovery'];
const known=JSON.parse(readFileSync(join(here,'evidence/pr134-manifest.json'),'utf8'));
const bogus='0'.repeat(64);

test('the owner must supply the exact profile/source/digest tuple',()=>{
  const copy=profiles['visitor-copy-release'];
  const pilot=profiles[pilotProfile], strategy=profiles['strategy-clarity-release'];
  assert.equal(select(pilotProfile,pilot.revision,pilot.payloadSha256),pilot);
  // The original hosted proof is historical, not a second eligible pilot.
  assert.throws(()=>select(pilotProfile,'6dbc1ca188ca6f7aeadf026631db7e330f7f496f',
    '5efadb4ecf2c9b9d5b1c0c5d5d1c71e2ebe89311749a216ee8a280e753c13e1b'),/Source commit/);
  assert.throws(()=>select(pilotProfile,pilot.revision,
    '5efadb4ecf2c9b9d5b1c0c5d5d1c71e2ebe89311749a216ee8a280e753c13e1b'),/Payload digest/);
  for (const [profile, cross] of [[pilotProfile,strategy],['strategy-clarity-release',pilot]]) {
    assert.throws(()=>select(profile,cross.revision,cross.payloadSha256),/Source commit/);
    assert.throws(()=>select(profile,profiles[profile].revision,cross.payloadSha256),/Payload digest/);
  }
  assert.throws(()=>select('--pilot-staging',pilot.revision,pilot.payloadSha256),/Unreviewed release profile/);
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
      run(process.execPath,[join(here,'release-package.mjs'),profile,p.revision,p.payloadSha256,out]);
      const pilot=profile===pilotProfile;
      const counts=pilot?{files:371,aliases:41,omits:20}:{files:367,aliases:40,omits:19};
      const file=join(out,'manifest.json');
      const manifest=verifyManifest(profile,p.revision,p.payloadSha256,JSON.parse(readFileSync(file,'utf8')));
      if(pilot){
        const gate=m=>verifyManifest(profile,p.revision,p.payloadSha256,m);
        const catalogPath='enterprise/catalog-v1.json';
        assert.equal(manifest.files.find(row=>row.path===catalogPath)?.sha256,
          'c3f0a1c06dd0629c795ff1b63153fd1e500c46bc2564febea8a059014bba99ed');
        const catalog=JSON.parse(readFileSync(join(out,'site',catalogPath),'utf8'));
        assert.deepEqual(catalog.routes.filter(row=>row.url==='enterprise/production-pilot/'),
          [{family:'enterprise',url:'enterprise/production-pilot/'}]);
        assert.match(readFileSync(join(out,'site/enterprise/production-pilot/index.html'),'utf8'),
          /<meta name="robots" content="noindex, nofollow">/);
        assert.doesNotMatch(readFileSync(join(out,'site/sitemap.xml'),'utf8'),
          /enterprise\/production-pilot\//);
        for(const field of ['revision','tree','allowlistSha256','payloadSha256'])
          assert.throws(()=>gate({...manifest,[field]:bogus}),new RegExp('Manifest mismatch: '+field));
        assert.throws(()=>gate({...manifest,omittedToolHtml:manifest.omittedToolHtml.slice(0,-1)}),/20 tool URL probes/);
        assert.throws(()=>gate({...manifest,files:manifest.files.slice().reverse()}),/Manifest path set differs/);
        assert.throws(()=>gate({...manifest,fileCount:367,htmlPages:58}),/visitor page count/);
        const strategy=profiles['strategy-clarity-release'];
        assert.throws(()=>verifyManifest('strategy-clarity-release',strategy.revision,strategy.payloadSha256,manifest),/revision/);
        const raw=command(process.execPath,[join(here,'build.mjs'),p.revision,join(out,'default-should-fail')]);
        assert.notEqual(raw.status,0);assert.match(raw.stderr,/unreviewed file in publication scope/);
      }
      const download=join(out,'download');
      mkdirSync(download);
      const tar=join(download,'artifact.tar');
      run('tar',['--dereference','--hard-dereference','--directory',join(out,'site'),'-cf',tar,'.']);
      const r=JSON.parse(run('python3',[join(here,'manual-verify-tar.py'),file,download]));
      assert.equal(r.regularFiles,counts.files);assert.equal(r.authorTestPagesExcluded,counts.omits);
      assert.deepEqual(r.hiddenFilesVerified,['.nojekyll','.well-known/security.txt']);assert.equal(r.result,'pass');
      if(pilot){
        const module=join(out,'site','enterprise','production-pilot','model.mjs');
        const bytes=readFileSync(module);
        const corrupt=Buffer.from(bytes);corrupt[0]^=1;
        writeFileSync(module,corrupt);
        run('tar',['--dereference','--hard-dereference','--directory',join(out,'site'),'-cf',tar,'.']);
        const badBytes=command('python3',[join(here,'manual-verify-tar.py'),file,download]);
        assert.notEqual(badBytes.status,0);assert.match(badBytes.stderr,/Byte mismatch: enterprise\/production-pilot\/model.mjs/);
        writeFileSync(module,bytes);
        run('tar',['--dereference','--hard-dereference','--directory',join(out,'site'),'-cf',tar,'.']);
      }
      if(pilot||profile==='strategy-clarity-release'){
        const removed=pilot?'./enterprise/production-pilot/model.mjs':'./.well-known/security.txt';
        run('tar',['--delete','-f',tar,removed]);
        const missing=command('python3',[join(here,'manual-verify-tar.py'),file,download]);
        assert.notEqual(missing.status,0);assert.match(missing.stderr,/Archive inventory incomplete/);
        run('tar',['--dereference','--hard-dereference','--directory',join(out,'site'),'-cf',tar,'.']);
      }
      const server=spawn(process.execPath,[join(here,'serve.mjs'),out],{stdio:['ignore','pipe','inherit']});
      try{
        const [line]=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('staging server exited');})]);
        const base=line.toString().trim();
        const good=await probe(base,manifest);
        assert.equal(good.failures,0);assert.equal(good.files,counts.files);assert.equal(good.aliases,counts.aliases);
        assert.equal(good.exclusions,counts.omits);assert.equal(good.retiredRoutes,pilot?0:1);
        assert.equal(good.javascriptMimeChecks,pilot?4:0);
        assert.equal(good.results.find(e=>e.path==='enterprise/production-pilot/').status,pilot?200:404);
        if(profile==='pr134-cutover'){
          writeFileSync(join(out,'site','styles.css'),'unapproved bytes\n');
          const bad=await probe(base,manifest);
          assert.deepEqual(bad.results.filter(e=>!e.ok).map(e=>e.path),['styles.css']);
        }
      }finally{server.kill();}
      if(pilot||profile==='pr134-cutover'){
        writeFileSync(join(out,'extra'),'not allowed');
        run('tar',['-rf',tar,'-C',out,'extra']);
        const bad=command('python3',[join(here,'manual-verify-tar.py'),file,download]);
        assert.notEqual(bad.status,0);
        assert.match(bad.stderr,/Unexpected, duplicate, or nonregular payload entry: extra/);
      }
    }
    for(const [manifestProfile,archiveProfile] of [[pilotProfile,'strategy-clarity-release'],['strategy-clarity-release',pilotProfile]]){
      const clean=join(scratch,'cross-'+archiveProfile);
      mkdirSync(clean);
      run('tar',['--dereference','--hard-dereference','--directory',join(scratch,archiveProfile,'site'),'-cf',join(clean,'artifact.tar'),'.']);
      const cross=command('python3',[join(here,'manual-verify-tar.py'),join(scratch,manifestProfile,'manifest.json'),clean]);
      assert.notEqual(cross.status,0);
    }
  }finally{rmSync(scratch,{recursive:true,force:true});}
});
