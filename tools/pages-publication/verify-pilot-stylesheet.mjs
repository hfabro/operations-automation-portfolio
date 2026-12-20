import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';

import {pathToFileURL} from 'node:url';

export async function verifyPilotStylesheet(manifest, base) {
  const pilot = 'enterprise/production-pilot/';
  const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

  async function verify(path, url, type) {
    const expected = manifest.files.find(file => file.path === path);
    assert.ok(expected, 'Missing manifest entry: ' + path);
    const response = await fetch(new URL(url, base), {
      redirect: 'manual',
      headers: {'Cache-Control': 'no-cache'},
      signal: AbortSignal.timeout(10000),
    });
    assert.equal(response.status, 200, url);
    const contentType = response.headers.get('content-type');
    assert.match(contentType ?? '', type, url);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert.equal(sha256(bytes), expected.sha256, url);
    return {bytes, contentType};
  }

  const cssPath = pilot + 'pilot.css';
  const css = manifest.files.find(file => file.path === cssPath);
  assert.ok(css, 'Missing manifest entry: ' + cssPath);
  const reference = 'pilot.css?v=' + css.sha256.slice(0, 16);
  const html = await verify(pilot + 'index.html', pilot, /^text\/html(?:\s*;|$)/i);
  assert.ok(html.bytes.toString('utf8').includes('<link rel="stylesheet" href="' + reference + '">'),
    'Pilot HTML must request the pinned stylesheet: ' + reference);
  const response = await verify(cssPath, pilot + reference, /^text\/css(?:\s*;|$)/i);
  return {
    revision: manifest.revision,
    payloadSha256: manifest.payloadSha256,
    path: pilot + reference,
    contentType: response.contentType,
    sha256: css.sha256,
  };
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [manifestPath, base, ...extra] = process.argv.slice(2);
  assert.ok(manifestPath && base && !extra.length,
    'Usage: node tools/pages-publication/verify-pilot-stylesheet.mjs MANIFEST SITE_BASE_URL');

  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  console.log(JSON.stringify(await verifyPilotStylesheet(manifest,base)));
}
