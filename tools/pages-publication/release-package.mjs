// Package only a known release/rollback profile; no deploy or repository writes.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectedBIProfile, connectedBIRecoveryProfile, visualProfile, visualRecoveryProfile, experienceProfile, experienceRecoveryProfile, cinematicProfile, filmProfile, editorialProfile, asterOverviewProfile, biFirstVisitProfile, customerProfile, deliveryProfile, disruptionProfile, entryPlacementProfile, firstVisitProfile, homeFocusProfile, journeyCardsProfile, livingPlantProfile, livingPreviewCtaProfile, livingPreviewProfile, mobilePreviewProfile, navigationProfile, pilotProfile, select, verifyManifest } from './manual-gate.mjs';

const [profile, source, payload, out, httpReceipt, ...extra] = process.argv.slice(2);
assert.ok(out && !extra.length,
  'usage: node tools/pages-publication/release-package.mjs PROFILE SOURCE SHA256 FRESH_OUTPUT_DIR [NEW_HTTP_RECEIPT]');
select(profile, source, payload);
const flags = profile === connectedBIProfile ? ['--bi-visual-staging'] : (profile === connectedBIRecoveryProfile || profile === visualProfile) ? ['--experience-visual-staging'] : (profile === experienceProfile || profile === visualRecoveryProfile) ? ['--experience-staging'] : (profile === cinematicProfile || profile === experienceRecoveryProfile) ? ['--route-editorial-staging'] : profile === filmProfile ? ['--portfolio-film-staging'] : profile === editorialProfile ? ['--portfolio-editorial-staging'] : profile === asterOverviewProfile ? ['--aster-overview-preview-staging'] : (profile === livingPreviewProfile || profile === livingPreviewCtaProfile || profile === homeFocusProfile || profile === mobilePreviewProfile || profile === navigationProfile) ? ['--living-plant-preview-staging'] : profile === livingPlantProfile ? ['--living-plant-staging'] : profile === journeyCardsProfile || profile === entryPlacementProfile || profile === biFirstVisitProfile || profile === firstVisitProfile || profile === customerProfile ? ['--pilot-customer-delivery-staging']
  : profile === deliveryProfile ? ['--pilot-delivery-risk-staging']
  : profile === disruptionProfile ? ['--pilot-disruption-staging'] : profile === pilotProfile ? ['--pilot-staging'] : [];
const here = fileURLToPath(new URL('.', import.meta.url));
function run(script, args) {
  const result = spawnSync(process.execPath, [join(here, script), ...args],
    {encoding:'utf8', maxBuffer:8*1024*1024});
  if (result.error) throw result.error;
  assert.equal(result.status,0,result.stderr);
  return result.stdout;
}
const build = run('build.mjs', [source, out, ...flags]);
verifyManifest(profile, source, payload, JSON.parse(readFileSync(join(out, 'manifest.json'), 'utf8')));
if (httpReceipt) writeFileSync(httpReceipt, run('verify.mjs', [out, ...flags]), {flag:'wx'});
process.stdout.write(build);
