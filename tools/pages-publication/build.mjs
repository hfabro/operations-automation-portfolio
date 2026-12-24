// No deploy capability. Copies trusted regular blobs from one exact commit.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const allowPath = fileURLToPath(new URL('allowlist.json', import.meta.url));
const basePolicy = readFileSync(allowPath);
const allow = JSON.parse(basePolicy);
const [revision, target, mode, ...extra] = process.argv.slice(2);
const biVisualStaging = mode === '--bi-visual-staging';
const experienceVisualStaging = biVisualStaging || mode === '--experience-visual-staging';
const experienceStaging = experienceVisualStaging || mode === '--experience-staging';
const routeEditorialStaging = experienceStaging || mode === '--route-editorial-staging';
const walkthroughStaging = routeEditorialStaging || mode === '--cinematic-walkthrough-staging';
const portfolioFilmStaging = walkthroughStaging || mode === '--portfolio-film-staging';
const portfolioReelStaging = mode === '--portfolio-reel-staging';
const editorialStaging = portfolioFilmStaging || portfolioReelStaging || mode === '--portfolio-editorial-staging';
const asterOverviewStaging = editorialStaging || mode === '--aster-overview-preview-staging';
const previewStaging = asterOverviewStaging || mode === '--living-plant-preview-staging';
const livingStaging = previewStaging || mode === '--living-plant-staging';
const customerStaging = mode === '--pilot-customer-delivery-staging' || livingStaging;
const deliveryStaging = mode === '--pilot-delivery-risk-staging' || customerStaging;
const disruptionStaging = mode === '--pilot-disruption-staging' || deliveryStaging;
const pilotStaging = mode === '--pilot-staging' || disruptionStaging;
assert.match(revision ?? '', /^[a-f0-9]{40}$/, 'supply one full lowercase Git commit SHA');
assert.ok(target && (mode === undefined || pilotStaging) && !extra.length,
  'usage: node tools/pages-publication/build.mjs COMMIT NEW_OUTPUT_DIR [--pilot-staging|--pilot-disruption-staging|--pilot-delivery-risk-staging|--pilot-customer-delivery-staging|--living-plant-staging|--living-plant-preview-staging|--aster-overview-preview-staging|--portfolio-editorial-staging|--portfolio-reel-staging|--portfolio-film-staging|--cinematic-walkthrough-staging|--route-editorial-staging|--experience-staging|--experience-visual-staging|--bi-visual-staging]');
const countHtml = paths => paths.filter(p => p.endsWith('.html')).length;
assert.ok(allow.version === 1 && countHtml(allow.files) === 58);
assert.deepEqual([...new Set(allow.files)].sort(), allow.files, 'base allowlist must be unique and sorted');
let policyDigest = sha(basePolicy);
let inventory = allow.files;
if (pilotStaging) {
  const overlayBytes = readFileSync(new URL('production-pilot-staging.json', import.meta.url));
  const overlay = JSON.parse(overlayBytes);
  assert.equal(overlay.version, 1);
  assert.deepEqual(overlay.files, ['index.html','model.mjs','pilot.css','pilot.mjs']
    .map(name => 'enterprise/production-pilot/' + name));
  inventory = [...allow.files, ...overlay.files].sort();
  const policy = [basePolicy, overlayBytes];
  if (disruptionStaging) {
    const bytes = readFileSync(new URL('production-pilot-disruption-staging.json', import.meta.url));
    const admitted = JSON.parse(bytes);
    assert.equal(admitted.version, 1);
    assert.deepEqual(admitted.files, ['index.html','model.mjs','preview.css','view.mjs']
      .map(name => 'enterprise/production-pilot/disruption/' + name));
    inventory = [...inventory, ...admitted.files].sort();
    policy.push(bytes);
  }
  if (deliveryStaging) {
    const bytes = readFileSync(new URL('production-pilot-delivery-risk-staging.json', import.meta.url));
    const admitted = JSON.parse(bytes);
    assert.equal(admitted.version, 1);
    assert.deepEqual(admitted.files, ['index.html','model.mjs','view.mjs']
      .map(name => 'enterprise/production-pilot/delivery-risk/' + name));
    inventory = [...inventory, ...admitted.files].sort();
    policy.push(bytes);
  }
  if (customerStaging) {
    const bytes=readFileSync(new URL('production-pilot-customer-delivery-staging.json', import.meta.url));
    const admitted=JSON.parse(bytes);
    assert.equal(admitted.version,1);
    assert.deepEqual(admitted.files,['index.html','model.mjs','view.mjs']
      .map(name=>'enterprise/production-pilot/customer-delivery/'+name));
    inventory=[...inventory,...admitted.files].sort();
    policy.push(bytes);
  }
  if (livingStaging) {
    const bytes=readFileSync(new URL(experienceVisualStaging ? 'living-plant-visual-staging.json' : 'living-plant-staging.json', import.meta.url));
    const admitted=JSON.parse(bytes);
    assert.equal(admitted.version,1);
    const prefix='enterprise/living-plant/';
    const files=admitted.files;
    assert.equal(files.length,12);
    assert.deepEqual([...new Set(files)].sort(),files);
    assert.deepEqual(files.filter(path=>!path.startsWith(prefix+'assets/')),['index.html','notices/REACT-DOM-LICENSE.txt','notices/REACT-LICENSE.txt','notices/SCHEDULER-LICENSE.txt','notices/THREE-LICENSE.txt'].map(name=>prefix+name));
    const assets=files.filter(path=>path.startsWith(prefix+'assets/')).map(path=>path.slice((prefix+'assets/').length));
    assert.equal(assets.filter(name=>/^[A-Za-z0-9_-]+-[A-Za-z0-9_-]{8}\.js$/.test(name)).length,6);
    assert.equal(assets.filter(name=>/^index-[A-Za-z0-9_-]{8}\.css$/.test(name)).length,1);
    inventory=[...inventory,...files].sort();
    policy.push(bytes);
  }
  if (previewStaging) {
    const bytes=readFileSync(new URL('living-plant-preview-staging.json',import.meta.url));
    const admitted=JSON.parse(bytes);
    assert.deepEqual(admitted,{version:1,files:["assets/living-plant-preview.css","assets/living-plant-preview.js","assets/showcase/living-plant-preview.mp4","assets/showcase/living-plant-preview.webp"]});
    inventory=[...inventory,...admitted.files].sort();
    policy.push(bytes);
  }
  if (asterOverviewStaging) {
    const bytes=readFileSync(new URL('aster-overview-preview-staging.json',import.meta.url));
    const admitted=JSON.parse(bytes);
    assert.deepEqual(admitted,{version:1,files:['enterprise/gameplay-preview.js']});
    inventory=[...inventory,...admitted.files].sort();
    policy.push(bytes);
  }
  if (editorialStaging) {
    const bytes = readFileSync(new URL('portfolio-editorial-staging.json', import.meta.url));
    const admitted = JSON.parse(bytes);
    assert.deepEqual(admitted, {version:1,files:['assets/portfolio-editorial.css','scripts/home-editorial.js']});
    inventory = [...inventory, ...admitted.files].sort();
    policy.push(bytes);
  }
  if (portfolioReelStaging) {
    const bytes = readFileSync(new URL('portfolio-reel-staging.json', import.meta.url));
    const admitted = JSON.parse(bytes);
    assert.deepEqual(admitted, {version:1,files:['assets/showcase/portfolio-demo-reel.mp4']});
    inventory = [...inventory, ...admitted.files].sort();
    policy.push(bytes);
  }
  if (portfolioFilmStaging) {
    const bytes = readFileSync(new URL('portfolio-film-staging.json', import.meta.url));
    const admitted = JSON.parse(bytes);
    assert.deepEqual(admitted, {version:1,files:['assets/portfolio-film-layout.css','assets/showcase/portfolio-film-home.mp4','assets/showcase/portfolio-home-poster.webp','assets/showcase/portfolio-introduction-poster.webp','assets/showcase/portfolio-introduction.mp4','scripts/home-visible-video.js']});
    inventory = [...inventory, ...admitted.files].sort();
    policy.push(bytes);
  }
  if (walkthroughStaging) {
    const bytes=readFileSync(new URL('cinematic-walkthrough-staging.json',import.meta.url));
    const admitted=JSON.parse(bytes);
    const expected=['art/arrival.webp','art/office.webp','art/production.webp','art/quality.webp','art/receiving.webp','art/utilities.webp','index.html','walk.css','walk.js'].map(path=>'walkthrough/'+path);
    assert.deepEqual(admitted,{version:1,files:expected});
    inventory=[...inventory,...admitted.files].sort();
    policy.push(bytes);
  }
  if(routeEditorialStaging){
    const bytes=readFileSync(new URL('route-editorial-staging.json',import.meta.url));
    const admitted=JSON.parse(bytes);assert.deepEqual(admitted,{version:1,files:['assets/route-editorial.css']});
    inventory=[...inventory,...admitted.files].sort();policy.push(bytes);
  }
  if (experienceStaging) {
    const bytes=readFileSync(new URL('experience-staging.json', import.meta.url));
    const admitted=JSON.parse(bytes);
    assert.equal(admitted.version,1);
    assert.equal(admitted.files.length,37);
    assert.equal(countHtml(admitted.files),3);
    assert.deepEqual([...new Set(admitted.files)].sort(),admitted.files);
    assert.ok(admitted.files.every(path=>/^(?:assets|demos|scripts|work)\//.test(path)));
    assert.ok(admitted.files.every(path=>!inventory.includes(path)));
    inventory=[...inventory,...admitted.files].sort();policy.push(bytes);
  }
  if(biVisualStaging){const bytes=readFileSync(new URL('bi-visual-staging.json',import.meta.url));const admitted=JSON.parse(bytes);assert.deepEqual(admitted,{version:1,files:['assets/showcase/bi-process-pump.webp']});assert.ok(admitted.files.every(path=>!inventory.includes(path)));inventory=[...inventory,...admitted.files].sort();policy.push(bytes);}
  policyDigest = sha(Buffer.concat(policy));
}
const out = resolve(target);
assert.ok(!existsSync(out), 'output directory must not exist');
assert.ok(!inside(root, out), 'place output outside the checkout');
const site = resolve(out, 'site');
const fileSet = new Set(inventory);
assert.deepEqual([...fileSet].sort(), inventory, 'allowlist must be unique and sorted');
const roots = new Set(allow.roots), rootFiles = new Set(allow.rootFiles);
if(walkthroughStaging)roots.add('walkthrough');
const omissions = new Set(Object.keys(allow.reviewedOmissions));
assert.ok(git(['cat-file', '-t', revision]).toString().trim() === 'commit', 'revision must identify a commit');
const tree = git(['rev-parse', revision + '^{tree}']).toString().trim();
const records = new Map(git(['ls-tree', '-rz', revision]).toString().split('\0').filter(Boolean).map(line => {
  const tab = line.indexOf('\t');
  const [mode,type,id] = line.slice(0,tab).split(' ');
  return [line.slice(tab+1), {mode,type,id}];
}));
for(const path of records.keys()) {
  if(!rootFiles.has(path) && !roots.has(path.split('/')[0])) continue;
  assert.ok(fileSet.has(path) || omissions.has(path), 'unreviewed file in publication scope: '+path);
}
for(const path of [...fileSet,...omissions]) {
  const r=records.get(path);
  assert.ok(r?.type==='blob' && r.mode==='100644', 'missing or non-regular reviewed input: '+path);
  assert.ok(isSafe(path) && (rootFiles.has(path) || roots.has(path.split('/')[0])), 'forbidden path: '+path);
  assert.ok(!(fileSet.has(path)&&omissions.has(path)), 'conflicting decision for '+path);
}
for(const path of rootFiles) assert.ok(fileSet.has(path),'required root file missing: '+path);

const ids = inventory.map(path=>records.get(path).id);
const bytes = git(['cat-file','--batch'], Buffer.from(ids.join('\n')+'\n'));
const payload = new Map(), manifest = [];
let pos = 0;
for(const [i,path] of inventory.entries()) {
  const eol=bytes.indexOf(10,pos);
  assert.ok(eol>=pos,'invalid Git blob header');
  const [id,type,length]=bytes.toString('ascii',pos,eol).split(' ');
  const size=Number(length);
  assert.ok(id===ids[i] && type==='blob' && Number.isSafeInteger(size) && size>=0);
  const start=eol+1,end=start+size;
  assert.equal(bytes[end],10,'invalid Git blob boundary');
  const data=bytes.subarray(start,end);
  payload.set(path,data);
  manifest.push({path,bytes:size,sha256:sha(data),blob:id});
  pos=end+1;
}
assert.equal(pos,bytes.length,'unexpected blob data');
verifyReferences(payload);
mkdirSync(out);
mkdirSync(site);
for(const [path,data] of payload) {
  const dest=resolve(site,path);
  assert.ok(inside(site,dest));
  mkdirSync(dirname(dest),{recursive:true});
  writeFileSync(dest,data,{flag:'wx',mode:0o644});
}
assert.deepEqual(walk(site).sort(),inventory,'unexpected output in site artifact');
for(const entry of manifest) assert.equal(sha(readFileSync(resolve(site,entry.path))),entry.sha256,entry.path);
const audit={version:1,revision,tree,allowlistSha256:policyDigest,htmlPages:countHtml(inventory),fileCount:manifest.length,
  totalBytes:manifest.reduce((sum,e)=>sum+e.bytes,0),payloadSha256:sha(JSON.stringify(manifest)),
  omittedToolHtml:[...records.keys()].filter(p=>p.startsWith('tools/')&&p.endsWith('.html')).sort(),files:manifest};
writeFileSync(resolve(out,'manifest.json'),JSON.stringify(audit,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({revision,tree,htmlPages:audit.htmlPages,files:audit.fileCount,payloadSha256:audit.payloadSha256}));

function sha(data) { return createHash('sha256').update(data).digest('hex'); }
function inside(dir, path) { return path===dir || path.startsWith(dir.endsWith(sep)?dir:dir+sep); }
function isSafe(path) {
  return path==='.nojekyll'||path==='.well-known/security.txt'||
    path.split('/').every(s=>/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(s)&&!s.endsWith('.'));
}
function git(args,input) {
  const result=spawnSync('git',args,{cwd:root,input,maxBuffer:64*1024*1024});
  if(result.error)throw result.error;
  assert.equal(result.status,0,result.stderr.toString());
  return result.stdout;
}
function walk(dir) {
  return readdirSync(dir).flatMap(name=>{
    const path=resolve(dir,name), st=lstatSync(path);
    assert.ok(st.isDirectory()||st.isFile());
    return st.isDirectory()?walk(path):[relative(site,path).split(sep).join('/')];
  });
}
function verifyReferences(files) {
  const origin='https://hfabro.github.io', project='/operations-automation-portfolio/';
  for(const [path,buffer] of files) {
    if(!/\.(html|css|m?js|xml|txt)$/.test(path))continue;
    const text=buffer.toString('utf8');
    let refs=[];
    if(path.endsWith('.html')) {
      refs=[...text.matchAll(/\b(?:href|src|poster)\s*=\s*["']([^"']+)["']/gi)].map(m=>m[1]);
      refs.push(...[...text.matchAll(/<meta\b[^>]*\b(?:property="og:(?:url|image)"|name="factory-native-script")[^>]*\bcontent="([^"]+)"/g)].map(m=>m[1]));
      if (path==='index.html' && previewStaging) {
        refs.push(...[...text.matchAll(/<video\b[^>]*\bdata-source="([^"]+)"/g)].map(m=>m[1]));
      }
    } else if (path.endsWith('.css')) {
      refs=[...text.matchAll(/(?:url\(\s*|@import\s+)["']?([^"'\s)]+)/gi)].map(m=>m[1]);
    } else if (/\.m?js$/.test(path)&&!path.endsWith('.bundle.js')) {
      refs=[...text.matchAll(/(?:\bimport\s*(?:\(\s*)?|\bfrom\s*)["']((?:\.\.?\/)[^"'\n]+\.m?js(?:\?[^"'\n]*)?)["']/g)].map(m=>m[1]);
    } else if(path==='sitemap.xml'||path==='robots.txt'||path==='.well-known/security.txt'){
      refs=[...text.matchAll(/https:\/\/hfabro\.github\.io\/operations-automation-portfolio\/[^\s<]*/g)].map(m=>m[0]);
    }
    for(const ref of refs) {
      if(ref.startsWith('#')) continue;
      const url=new URL(ref.replaceAll('&amp;','&'),origin+project+path);
      if(url.origin!==origin||!url.pathname.startsWith(project))continue;
      const key=decodeURIComponent(url.pathname.slice(project.length));
      assert.ok(files.has(key)||files.has(key.replace(/\/$/,'')+'/index.html')||(!key&&files.has('index.html')),
        path+' refers to an unpublished file: '+ref);
    }
  }
}
