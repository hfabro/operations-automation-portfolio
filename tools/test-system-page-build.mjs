import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,copyFileSync,readFileSync,writeFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const source=fileURLToPath(new URL('./build-system-pages.mjs',import.meta.url));
const checked=spawnSync(process.execPath,[source,'--check'],{encoding:'utf8'});
assert.equal(checked.status,0,checked.stderr);
const parent=resolve(tmpdir());
const temporary=mkdtempSync(join(parent,'portfolio-system-pages-'));
try{
  mkdirSync(join(temporary,'tools'));const generator=join(temporary,'tools/build-system-pages.mjs');copyFileSync(source,generator);
  mkdirSync(join(temporary,'tools/design-system'));
  mkdirSync(join(temporary,'scripts'));
  mkdirSync(join(temporary,'assets'));
  mkdirSync(join(temporary,'tools/immersive-experience/cinematic-walkthrough'),{recursive:true});
  for(const input of ['styles.css','scripts/theme.js','tools/design-system/brand.mjs','tools/plant-hub-markup.mjs','tools/immersive-experience/cinematic-walkthrough/frontline-entry.mjs','assets/route-editorial.css']){
    copyFileSync(fileURLToPath(new URL('../'+input,import.meta.url)),join(temporary,input));
  }
  const run=(...args)=>spawnSync(process.execPath,[generator,...args],{encoding:'utf8'});
  const initial=run();assert.equal(initial.status,0,initial.stderr);
  const slugs=readdirSync(join(temporary,'demos'));assert.deepEqual(slugs.sort(),['ehs-control','electrical-analytics','facility-leaks','forklift-fleet','plant-operations-hub','service-intake','toolbox-talks']);
  for(const slug of slugs){const html=readFileSync(join(temporary,'demos',slug,'index.html'),'utf8');if(slug==="facility-leaks"){assert.match(html,/class="demo-workspace-page"/);}else{assert.match(html,/class="demo-workspace-page frontline-demo"/);assert.match(html,/route-editorial\.css\?v=[0-9a-f]{16}/);assert.match(html,/class="frontline-launch"/);}if(["ehs-control","service-intake","plant-operations-hub"].includes(slug)){assert.match(html,/class="frontline-context"/);assert.match(html,/Representative [^<]+<\/figcaption>/);}assert.match(html,/data-series-position="footer"/);assert.match(html,/scripts\/demo-workspace\.js/);assert.doesNotMatch(html,/scripts\/(?:operations-data|operations-systems|workflow-contracts|workflow-recreations)\.js/);assert.doesNotMatch(html,/Recreation boundary and privacy|Employer branding, records/);if(slug==='forklift-fleet'){assert.match(html,/scripts\/fleet-entry\.js/);assert.doesNotMatch(html,/scripts\/operations-systems\.js/);}if(slug==='electrical-analytics'){assert.match(html,/scripts\/electrical-entry\.js/);assert.doesNotMatch(html,/scripts\/operations-systems\.js/);}if(slug==='toolbox-talks'){assert.match(html,/scripts\/learning-entry\.js/);assert.doesNotMatch(html,/scripts\/operations-systems\.js/);}if(slug==='ehs-control'){assert.match(html,/scripts\/environmental-entry\.js/);assert.doesNotMatch(html,/scripts\/operations-systems\.js/);}if(['service-intake','facility-leaks'].includes(slug)){assert.match(html,/scripts\/annex-entry\.js/);assert.doesNotMatch(html,/scripts\/operations-systems\.js/);}}
  assert.equal(run('--check').status,0);
  const page=join(temporary,'demos/electrical-analytics/index.html');
  const expected=readFileSync(page,'utf8');const damaged=expected.replace('class="demo-workspace-page frontline-demo"','class="missing-workspace"');writeFileSync(page,damaged);
  assert.notEqual(damaged,expected,'The drift fixture must actually change the page');
  const stale=run('--check');assert.equal(stale.status,1);assert.match(stale.stderr,/electrical-analytics/);assert.equal(readFileSync(page,'utf8'),damaged,'Check mode must not overwrite edited output');
  const rebuilt=run();assert.equal(rebuilt.status,0,rebuilt.stderr);assert.equal(readFileSync(page,'utf8'),expected);assert.equal(run('--check').status,0);
  console.log('PASS: generated pages match source; rebuild retains shared framing/help; drift is rejected without writes; regeneration restores output.');
}finally{
  // Delete only this test's newly created, verified temporary directory.
  const target=resolve(temporary);
  assert.equal(dirname(target),parent);assert.ok(basename(target).startsWith('portfolio-system-pages-'));
  rmSync(target,{recursive:true,force:true});
}
