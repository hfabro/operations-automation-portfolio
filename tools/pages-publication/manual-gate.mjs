// Review-only cutover policy. A profile is not authorization; the owner
// must approve the exact workflow ref/tuple before the environment gate.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const evidence = name => JSON.parse(readFileSync(new URL('evidence/'+name+'.json',import.meta.url),'utf8'));
const current = evidence('pr134-manifest'), recovery = evidence('pr133-recovery');
const tuple = x => Object.freeze({
  revision:x.revision, tree:x.tree, allowlistSha256:x.allowlistSha256, payloadSha256:x.payloadSha256,
});
export const profiles = Object.freeze(Object.assign(Object.create(null),{
  'strategy-clarity-release':tuple(evidence('strategy-clarity-release')), 'visitor-copy-release':tuple(evidence('visitor-copy-release')), 'pr134-cutover':tuple(current), 'pr133-recovery':tuple(recovery),
}));
export const requiredHidden = Object.freeze(['.nojekyll','.well-known/security.txt']);
const paths = current.files.map(f=>f.path);
const omitted = current.omittedToolHtml;
const hash = value => createHash('sha256').update(value).digest('hex');

export function select(profile, source, digest) {
  assert.ok(Object.hasOwn(profiles,profile),'Unreviewed release profile');
  assert.match(source ?? '',/^[a-f0-9]{40}$/,'Enter the full approved source commit');
  assert.match(digest ?? '',/^[a-f0-9]{64}$/,'Enter the full approved payload SHA-256');
  const p=profiles[profile];
  assert.equal(source,p.revision,'Source commit does not match the approved profile');
  assert.equal(digest,p.payloadSha256,'Payload digest does not match the approved profile');
  return p;
}
export function verifyManifest(profile,source,digest,manifest) {
  const p=select(profile,source,digest);
  for(const k of Object.keys(p))assert.equal(manifest[k],p[k],'Manifest mismatch: '+k);
  assert.equal(manifest.version,1);
  assert.equal(manifest.htmlPages,58);
  assert.equal(manifest.fileCount,367);
  assert.deepEqual(manifest.files.map(f=>f.path),paths,'Manifest path set differs');
  assert.deepEqual(manifest.omittedToolHtml,omitted,'The 19 tool URL probes must not shrink or change');
  assert.equal(omitted.length,19);
  const files=new Set(paths);
  for(const path of requiredHidden)assert.ok(files.has(path),'Required hidden path missing: '+path);
  assert.ok(omitted.every(path=>!files.has(path)));
  assert.ok(paths.every(path=>!path.startsWith('tools/')&&!path.startsWith('.github/')&&path!=='manifest.json'));
  for(const e of manifest.files){
    assert.ok(Number.isSafeInteger(e.bytes)&&e.bytes>=0);
    assert.match(e.sha256,/^[a-f0-9]{64}$/);
    assert.match(e.blob,/^[a-f0-9]{40}$/);
  }
  assert.equal(hash(JSON.stringify(manifest.files)),digest,'Manifest entries do not hash to approved payload');
  return manifest;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [profile,source,digest,file,...extra]=process.argv.slice(2);
  assert.equal(extra.length,0,'Unexpected arguments');
  if(file)verifyManifest(profile,source,digest,JSON.parse(readFileSync(file,'utf8')));
  else select(profile,source,digest);
  console.log(JSON.stringify({profile,source,payloadSha256:digest,manifestChecked:Boolean(file)}));
}
