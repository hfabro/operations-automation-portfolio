// Review-only cutover policy. A profile is not authorization; the owner
// must approve the exact workflow ref/tuple before the environment gate.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const evidence = name => JSON.parse(readFileSync(new URL('evidence/'+name+'.json',import.meta.url),'utf8'));
const current = evidence('pr134-manifest'), recovery = evidence('pr133-recovery');
export const pilotProfile = 'aster-production-pilot-release';
export const disruptionProfile = 'aster-production-disruption-release';
export const deliveryProfile = 'aster-production-delivery-risk-release';
export const customerProfile = 'aster-production-customer-delivery-release';
export const firstVisitProfile = 'portfolio-first-visit-release';
export const biFirstVisitProfile = 'portfolio-bi-first-visit-release';
export const livingPlantProfile = 'aster-living-plant-release';
export const livingPlant = Object.freeze(evidence(livingPlantProfile));
export const livingPreviewProfile = 'aster-living-plant-preview-release';
export const livingPreview = Object.freeze(evidence(livingPreviewProfile));
export const livingPreviewCtaProfile = 'aster-living-plant-preview-cta-release';
const livingPreviewCta = evidence(livingPreviewCtaProfile);
export const homeFocusProfile = 'portfolio-home-focus-release';
export const homeFocus = Object.freeze(evidence(homeFocusProfile));
export const mobilePreviewProfile = 'living-plant-mobile-preview-release';
export const mobilePreview = Object.freeze(evidence(mobilePreviewProfile));
export const navigationProfile = 'portfolio-navigation-release';
export const navigationRelease = Object.freeze(evidence(navigationProfile));
export const asterOverviewProfile = 'aster-overview-preview-release';
export const asterOverviewRelease = Object.freeze(evidence(asterOverviewProfile));
export const filmProfile = 'portfolio-film-release';
export const filmRelease = Object.freeze(evidence(filmProfile));
export const experienceProfile = 'portfolio-experience-release';
export const experienceRecoveryProfile = 'portfolio-experience-recovery';
export const experienceRelease = Object.freeze(evidence(experienceProfile));
export const experienceRecovery = Object.freeze(evidence(experienceRecoveryProfile));
export const visualProfile = 'portfolio-remaining-visual-release';
export const visualRecoveryProfile = 'portfolio-remaining-visual-recovery';
export const visualRelease = Object.freeze(evidence(visualProfile));
export const visualRecovery = Object.freeze(evidence(visualRecoveryProfile));
export const connectedBIProfile = 'portfolio-connected-bi-release';
export const connectedBIRecoveryProfile = 'portfolio-connected-bi-recovery';
export const connectedBIRelease = Object.freeze(evidence(connectedBIProfile));
export const connectedBIRecovery = Object.freeze(evidence(connectedBIRecoveryProfile));
export const cinematicProfile = 'portfolio-cinematic-release';
export const cinematicRelease = Object.freeze(evidence(cinematicProfile));
export const editorialProfile = 'portfolio-editorial-release';
export const editorialRelease = Object.freeze(evidence(editorialProfile));
export const journeyCardsProfile = 'aster-production-journey-cards-release';
export const entryPlacementProfile = 'portfolio-entry-placement-release';
const entryPlacement = evidence(entryPlacementProfile);
export const entryPlacementHomeCss = entryPlacement.homeCss;
const firstVisit = evidence(firstVisitProfile), biFirstVisit = evidence(biFirstVisitProfile);
export const firstVisitHomeCss = firstVisit.homeCss;
const customer = evidence(customerProfile);
const pilot = evidence(pilotProfile), disruption = evidence(disruptionProfile), delivery = evidence(deliveryProfile);
const tuple = x => Object.freeze({
  revision:x.revision, tree:x.tree, allowlistSha256:x.allowlistSha256, payloadSha256:x.payloadSha256,
});
export const profiles = Object.freeze(Object.assign(Object.create(null),{
  [pilotProfile]:tuple(pilot),
  [disruptionProfile]:tuple(disruption),
  [deliveryProfile]:tuple(delivery),
  [customerProfile]:tuple(customer),
  [firstVisitProfile]:tuple(firstVisit),
  [biFirstVisitProfile]:tuple(biFirstVisit),
  [entryPlacementProfile]:tuple(entryPlacement),
  [livingPlantProfile]:tuple(livingPlant),
  [livingPreviewProfile]:tuple(livingPreview),
  [livingPreviewCtaProfile]:tuple(livingPreviewCta),
  [homeFocusProfile]:tuple(homeFocus),
  [mobilePreviewProfile]:tuple(mobilePreview),
  [navigationProfile]:tuple(navigationRelease),
  [asterOverviewProfile]:tuple(asterOverviewRelease),
  [editorialProfile]:tuple(editorialRelease),
  [filmProfile]:tuple(filmRelease),
  [cinematicProfile]:tuple(cinematicRelease),
  [connectedBIProfile]:tuple(connectedBIRelease),
  [connectedBIRecoveryProfile]:tuple(connectedBIRecovery),
  [visualProfile]:tuple(visualRelease),
  [visualRecoveryProfile]:tuple(visualRecovery),
  [experienceProfile]:tuple(experienceRelease),
  [experienceRecoveryProfile]:tuple(experienceRecovery),
  [journeyCardsProfile]:tuple(evidence(journeyCardsProfile)),
  'strategy-clarity-release':tuple(evidence('strategy-clarity-release')), 'visitor-copy-release':tuple(evidence('visitor-copy-release')), 'pr134-cutover':tuple(current), 'pr133-recovery':tuple(recovery),
}));
export const requiredHidden = Object.freeze(['.nojekyll','.well-known/security.txt']);
const legacy = Object.freeze({paths:Object.freeze(current.files.map(f=>f.path)),
  omitted:Object.freeze(current.omittedToolHtml), htmlPages:58, fileCount:367, exclusionCount:19});
const expanded = Object.freeze({paths:Object.freeze([...legacy.paths,...pilot.addedPaths].sort()),
  omitted:Object.freeze([...legacy.omitted,pilot.addedExclusion].sort()),
  htmlPages:pilot.htmlPages,fileCount:pilot.fileCount,exclusionCount:20});
const disrupted = Object.freeze({paths:Object.freeze([...expanded.paths,...disruption.addedPaths].sort()),
  omitted:expanded.omitted, htmlPages:disruption.htmlPages,fileCount:disruption.fileCount,exclusionCount:expanded.exclusionCount});
const deliveryRisk = Object.freeze({paths:Object.freeze([...disrupted.paths,...delivery.addedPaths].sort()),
  omitted:disrupted.omitted, htmlPages:delivery.htmlPages,fileCount:delivery.fileCount,exclusionCount:disrupted.exclusionCount});
const customerDelivery = Object.freeze({paths:Object.freeze([...deliveryRisk.paths,...customer.addedPaths].sort()),
  omitted:deliveryRisk.omitted, htmlPages:customer.htmlPages,fileCount:customer.fileCount,exclusionCount:deliveryRisk.exclusionCount});
const livingInventory=Object.freeze({paths:Object.freeze([...customerDelivery.paths,...livingPlant.addedPaths].sort()),
  omitted:customerDelivery.omitted,htmlPages:livingPlant.htmlPages,fileCount:livingPlant.fileCount,exclusionCount:customerDelivery.exclusionCount});
const previewInventory=Object.freeze({paths:Object.freeze([...livingInventory.paths,...livingPreview.addedPaths].sort()),
  omitted:livingInventory.omitted,htmlPages:livingPreview.htmlPages,fileCount:livingPreview.fileCount,exclusionCount:livingInventory.exclusionCount});
const asterOverviewInventory=Object.freeze({...previewInventory,paths:Object.freeze([...previewInventory.paths,'enterprise/gameplay-preview.js'].sort()),fileCount:398});
const editorialInventory=Object.freeze({...asterOverviewInventory,paths:Object.freeze([...asterOverviewInventory.paths,'assets/portfolio-editorial.css','scripts/home-editorial.js'].sort()),fileCount:400});
const filmInventory=Object.freeze({...editorialInventory,paths:Object.freeze([...editorialInventory.paths,...filmRelease.addedPaths].sort()),fileCount:406});
const cinematicInventory=Object.freeze({...filmInventory,paths:Object.freeze([...filmInventory.paths,...cinematicRelease.addedPaths].sort()),htmlPages:64,fileCount:416});
const experienceInventory=Object.freeze({...cinematicInventory,paths:Object.freeze([...cinematicInventory.paths,...experienceRelease.addedPaths].sort()),htmlPages:67,fileCount:453});
function inventory(profile) {
  const visualInventory={...experienceInventory,paths:Object.freeze([...experienceInventory.paths.filter(p=>!visualRelease.removedPaths.includes(p)),...visualRelease.addedPaths].sort())};
  if(profile===connectedBIProfile)return {...visualInventory,paths:Object.freeze([...visualInventory.paths,...connectedBIRelease.addedPaths].sort()),fileCount:connectedBIRelease.fileCount};
  if(profile===connectedBIRecoveryProfile||profile===visualProfile)return visualInventory;
  if(profile===visualRecoveryProfile||profile===experienceProfile)return experienceInventory;
  if(profile===experienceRecoveryProfile)return cinematicInventory;
  if(profile===cinematicProfile)return cinematicInventory;
  if(profile===filmProfile)return filmInventory;
  if(profile===editorialProfile)return editorialInventory;
  if(profile===asterOverviewProfile)return asterOverviewInventory;
  if(profile===livingPreviewProfile||profile===livingPreviewCtaProfile||profile===homeFocusProfile||profile===mobilePreviewProfile||profile===navigationProfile)return previewInventory;
  if(profile===livingPlantProfile)return livingInventory;
  return profile === journeyCardsProfile || profile === entryPlacementProfile || profile === biFirstVisitProfile || profile === firstVisitProfile || profile === customerProfile ? customerDelivery : profile === deliveryProfile ? deliveryRisk : profile === disruptionProfile ? disrupted : profile === pilotProfile ? expanded : legacy;
}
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
  const {paths,omitted,htmlPages,fileCount,exclusionCount}=inventory(profile);
  assert.equal(manifest.htmlPages,htmlPages,'Manifest visitor page count differs');
  assert.equal(manifest.fileCount,fileCount,'Manifest file count differs');
  assert.equal(manifest.files.length,fileCount,'Manifest file row count differs');
  assert.equal(new Set(paths).size,fileCount,'Profile paths must be distinct');
  assert.equal(paths.filter(path=>path.endsWith('.html')).length,htmlPages,'Profile HTML inventory differs');
  assert.deepEqual(manifest.files.map(f=>f.path),paths,'Manifest path set differs');
  assert.deepEqual(manifest.omittedToolHtml,omitted,`The ${exclusionCount} tool URL probes must not shrink or change`);
  assert.equal(new Set(omitted).size,exclusionCount);
  const files=new Set(paths);
  for(const path of requiredHidden)assert.ok(files.has(path),'Required hidden path missing: '+path);
  assert.ok(omitted.every(path=>!files.has(path)));
  assert.ok(paths.every(path=>!path.startsWith('tools/')&&!path.startsWith('.github/')&&path!=='manifest.json'));
  for(const e of manifest.files){
    assert.ok(Number.isSafeInteger(e.bytes)&&e.bytes>=0);
    assert.match(e.sha256,/^[a-f0-9]{64}$/);
    assert.match(e.blob,/^[a-f0-9]{40}$/);
  }
  assert.equal(manifest.totalBytes,manifest.files.reduce((total,file)=>total+file.bytes,0),'Manifest total byte count differs');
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
