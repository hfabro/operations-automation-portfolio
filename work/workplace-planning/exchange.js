import { fixture } from './fixture.js';
import { catalog, catalogRevision, initialDesks, isWorkstation, legacyCatalog, stripDepth, validateObjects } from './spatial.js';

import { baselineTopology, normalizeTopology, reconcileTopology, structuralProfile } from './topology.js';

export const version = 'workplace-layout/1';
export const expandedVersion = 'workplace-layout/2';
export const architecturalVersion = 'workplace-layout/3';
export const fileLimit = 256 * 1024;
export const objectLimit = 500;
export const conventions = Object.freeze({ units: 'm', axes: 'x-right/y-down', origin: 'floor-top-left',
  orientation: 'clockwise-degrees', position: 'center' });
export const dataset = Object.freeze({ datasetId: fixture.campus.id, datasetRevision: fixture.schema });
export const limits = Object.freeze({ title: 100, notes: 500 });
export const objectFields = Object.freeze(['id', 'catalogId', 'spaceId', 'x', 'y', 'rotation']);
const hashPattern = /^[a-f0-9]{64}$/u;
const unsafeKeys = new Set(['__proto__', 'constructor', 'prototype']);
const unsafeText = /[<>\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u202a-\u202e\u2060-\u206f\ud800-\udfff]|[a-z][a-z0-9+.-]*:\/\/|(?:file|mailto|data|vbscript|javascript)\s*:|(?:^|\s)\/\/|www\./iu;
const encoder = new TextEncoder();

function reject(path, reason) { throw new Error(path + ' · ' + reason); }

export function parseLayoutJSON(source) {
  if (typeof source !== 'string' || source.length > fileLimit || encoder.encode(source).length > fileLimit) {
    reject('File', 'Use a UTF-8 JSON file of at most 256 KiB.');
  }
  const number = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
  const whitespace = /[ \r\n\t]*/y;
  let i = 0;
  function skip() { whitespace.lastIndex = i; whitespace.exec(source); i = whitespace.lastIndex; }
  function invalid(path) { reject(path, 'Invalid JSON at character ' + (i + 1) + '.'); }
  function quoted(path) {
    const start = i++;
    while (i < source.length) {
      const ch = source[i++];
      if (ch === '"') {
        try { return JSON.parse(source.slice(start, i)); }
        catch { invalid(path); }
      }
      if (ch === '\\') i++;
    }
    invalid(path);
  }
  function value(path, depth) {
    skip();
    if (depth > 16) reject(path, 'JSON nesting exceeds 16 levels.');
    const token = source[i];
    if (token === '"') return quoted(path);
    if (token === '{' || token === '[') {
      const array = token === '[';
      const end = array ? ']' : '}';
      const result = array ? [] : Object.create(null);
      i++;
      skip();
      if (source[i] === end) { i++; return result; }
      while (i < source.length) {
        if (array) {
          if (result.length >= objectLimit) reject(path, 'An array exceeds 500 records.');
          result.push(value(path + '[' + result.length + ']', depth + 1));
        } else {
          if (source[i] !== '"') invalid(path);
          const key = quoted(path);
          if (!/^[A-Za-z0-9_$-]{1,64}$/.test(key) || unsafeKeys.has(key)) reject(path, 'Unsupported member name.');
          const member = path + '.' + key;
          if (Object.hasOwn(result, key)) reject(member, 'Duplicate JSON member.');
          if (Object.keys(result).length >= 64) reject(path, 'An object exceeds 64 members.');
          skip();
          if (source[i++] !== ':') invalid(member);
          result[key] = value(member, depth + 1);
        }
        skip();
        if (source[i] === end) { i++; return result; }
        if (source[i++] !== ',') invalid(path);
        skip();
      }
      invalid(path);
    }
    for (const [word, literal] of [['true', true], ['false', false], ['null', null]]) {
      if (source.startsWith(word, i)) { i += word.length; return literal; }
    }
    number.lastIndex = i;
    const match = number.exec(source);
    if (!match) invalid(path);
    i = number.lastIndex;
    const result = Number(match[0]);
    if (!Number.isFinite(result)) reject(path, 'Numbers must be finite.');
    return result;
  }
  const data = value('$', 1);
  skip();
  if (i !== source.length) invalid('$');
  return data;
}

function shape(value, path, required, optional = []) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) reject(path, 'Expected an object.');
  for (const key of Object.keys(value)) {
    if (!required.includes(key) && !optional.includes(key)) reject(path + '.' + key, 'Unexpected field.');
  }
  for (const key of required) {
    if (!Object.hasOwn(value, key)) reject(path + '.' + key, 'Required field missing.');
  }
}

function match(value, trusted, path) {
  if (Array.isArray(trusted)) {
    if (!Array.isArray(value) || value.length !== trusted.length) reject(path, 'Locked list differs from the built-in source.');
    trusted.forEach((item, index) => match(value[index], item, path + '[' + index + ']'));
  } else if (trusted && typeof trusted === 'object') {
    shape(value, path, Object.keys(trusted));
    for (const [key, item] of Object.entries(trusted)) match(value[key], item, path + '.' + key);
  } else if (value !== trusted) reject(path, 'Value differs from the supported source or convention.');
}

function planningInput(value) {
  shape(value, '$.planning', ['department', 'growth', 'attendance', 'loading']);
  if (!fixture.departments.some(d => d.id === value.department)) reject('$.planning.department', 'Unknown department ID.');
  for (const [key, low, high] of [['growth', 0, 40], ['attendance', 0, 100], ['loading', 50, 100]]) {
    if (!Number.isInteger(value[key]) || value[key] < low || value[key] > high) {
      reject('$.planning.' + key, 'Expected a whole number from ' + low + ' to ' + high + '.');
    }
  }
  return { ...value };
}

function proposalInput(value) {
  shape(value, '$.proposal', ['title'], ['notes']);
  for (const [key, text] of Object.entries(value)) {
    if (typeof text !== 'string' || text.length > limits[key] || unsafeText.test(text) || (key === 'title' && !text.trim())) {
      reject('$.proposal.' + key, 'Use plain single-line text of at most ' + limits[key] + ' characters without markup or links.');
    }
  }
  return { ...value };
}

function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') {
    const ordered = Object.create(null);
    for (const key of Object.keys(value).sort()) ordered[key] = sortKeys(value[key]);
    return ordered;
  }
  return value;
}

const orderedObjects = objects => objects.map(item =>
  Object.fromEntries(objectFields.map(key => [key, item[key]])))
  .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

function validateRecords(layout, objects, schemaVersion, topology) {
  const supported = schemaVersion === version ? legacyCatalog : catalog;
  if (!Array.isArray(objects) || objects.length > objectLimit) reject('$.objects', 'Expected up to 500 objects.');
  for (const [index, item] of objects.entries()) {
    const path = '$.objects[' + index + ']';
    shape(item, path, objectFields);
    if (typeof item.catalogId !== 'string' || !Object.hasOwn(supported, item.catalogId)) {
      reject(path + '.catalogId', 'Choose a supported catalog item for this schema version.');
    }
    for (const axis of ['x', 'y']) {
      const value = item[axis];
      if (!Number.isFinite(value) || value !== Math.round(value * 1000) / 1000) {
        reject(path + '.' + axis, 'Use finite metre coordinates with millimetre precision.');
      }
    }
  }
  if (schemaVersion === architecturalVersion) reconcileTopology(layout, topology, objects);
  else validateObjects(layout, objects);
}

export function serializeLayout(document) {
  return JSON.stringify(sortKeys({ ...normalize(document), fingerprint: document.fingerprint }), null, 2) + '\n';
}

export async function digest(value) {
  const bytes = await crypto.subtle.digest('SHA-256', encoder.encode(JSON.stringify(sortKeys(value))));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

const anchors = new Map();

export function getAnchor(id, schemaVersion = version) {
  if (![version, expandedVersion, architecturalVersion].includes(schemaVersion)) reject('$.schemaVersion', 'Choose layout version 1 or 2.');
  if (schemaVersion === architecturalVersion && id !== 'reconfigure') reject('$.baseLayoutId', 'Architecture is available only on Reconfigure.');
  if (typeof id !== 'string') reject('$.baseLayoutId', 'Choose a supported built-in layout.');
  const key = schemaVersion + ':' + id;
  if (anchors.has(key)) return anchors.get(key);
  const layout = fixture.layouts.find(item => item.id === id);
  if (!layout) reject('$.baseLayoutId', 'Choose a supported built-in layout.');
  const pending = (async () => {
    const lockedContext = {
      campus: fixture.campus, building: fixture.building, floor: fixture.floor, referenceDate: fixture.referenceDate,
      layoutSource: fixture.snapshots.find(item => item.id === layout.snapshot),
      observationSource: fixture.snapshots.find(item => item.id === fixture.observation.snapshot),
      width: layout.width, depth: layout.depth, effective: layout.effective, criteria: fixture.criteria,
      stripDepth, catalog: schemaVersion === version ? legacyCatalog : catalog, departments: fixture.departments,
      spaces: layout.spaces.map(({ capacity, ...zone }) => zone.kind === 'meeting' ? { ...zone, meetingSeats: capacity } : zone)
    };
    if (schemaVersion !== version) lockedContext.catalogRevision = catalogRevision;
    if (schemaVersion === architecturalVersion) lockedContext.structuralProfile = structuralProfile;
    const objects = orderedObjects(layout.spaces.flatMap(initialDesks));
    const identity = { schemaVersion, ...dataset, ...conventions, baseLayoutId: layout.id,
      baseLayoutRevision: layout.revision, lockedContext: structuredClone(lockedContext) };
    const baseline = schemaVersion === architecturalVersion ? { topology: baselineTopology } : {};
    return { identity, baseFingerprint: await digest({ ...identity, ...baseline, objects }),
      layout: { ...layout, workstationM2: fixture.criteria.workstationM2 }, objects };
  })();
  anchors.set(key, pending);
  return pending;
}

function normalize({ fingerprint, ...document }) {
  return { ...document, objects: orderedObjects(document.objects),
    ...(document.schemaVersion === architecturalVersion ? { topology: normalizeTopology(document.topology) } : {}) };
}

function preserveCatalogIds(objects, reference) {
  const before = new Map(reference.map(item => [item.id, item.catalogId]));
  for (const item of objects) {
    if (before.has(item.id) && before.get(item.id) !== item.catalogId) {
      reject('$.objects', 'Keep the catalog identity of retained object ' + item.id + '.');
    }
  }
}

async function seal(document) {
  const payload = normalize(document);
  return { ...payload, fingerprint: await digest(payload) };
}

export function layoutVersion(objects, previous) {
  return previous?.schemaVersion === expandedVersion || objects.some(item => !isWorkstation(item))
    ? expandedVersion : version;
}

export function createLayoutDocument(baseId, objects, planning, proposal, previous) {
  return createDocument(baseId, objects, planning, proposal, previous);
}

export function createArchitecturalLayoutDocument(baseId, objects, planning, proposal, topology, previous) {
  return createDocument(baseId, objects, planning, proposal, previous, normalizeTopology(topology));
}

async function createDocument(baseId, objects, planning, proposal, previous, topology) {
  if (!topology && previous?.schemaVersion === architecturalVersion) {
    reject('$.schemaVersion', 'An architectural revision must retain its topology.');
  }
  const schemaVersion = topology ? architecturalVersion : layoutVersion(objects, previous);
  if (topology && previous) await validateKnownArchitectureParent(baseId, previous.fingerprint, previous);
  const anchor = await getAnchor(baseId, schemaVersion);
  const { identity, baseFingerprint, layout } = anchor;
  validateRecords(layout, objects, schemaVersion, topology);
  preserveCatalogIds(objects, anchor.objects);
  if (previous) preserveCatalogIds(objects, previous.objects);
  const payload = { ...structuredClone(identity), baseFingerprint, objects, ...(topology ? { topology } : {}), planning: planningInput(planning),
    proposal: proposalInput(proposal), parentFingerprint: previous?.parentFingerprint ?? null };
  const unchanged = previous?.baseFingerprint === baseFingerprint &&
    JSON.stringify(sortKeys(normalize(payload))) === JSON.stringify(sortKeys(normalize(previous)));
  if (!unchanged) payload.parentFingerprint = previous?.fingerprint ?? null;
  return seal(payload);
}

export function readLayoutDocument(source, known = () => undefined) {
  return readDocument(source, known);
}

export function readArchitecturalLayoutDocument(source, known = () => undefined) {
  return readDocument(source, known, true);
}

async function validateKnownArchitectureParent(baseId, fingerprint, parent) {
  const isArchitecture = parent.schemaVersion === architecturalVersion;
  const verified = await readDocument(serializeLayout(parent), () => undefined, isArchitecture);
  if (verified.document.baseLayoutId !== baseId || verified.document.fingerprint !== fingerprint ||
      parent.fingerprint !== fingerprint) {
    reject('$.parentFingerprint', 'The known parent belongs to a different revision or base.');
  }
}

export function readStudioLayoutDocument(source, known = () => undefined) {
  return readDocument(source, known, null);
}

async function readDocument(source, known, architectural = false) {
  const raw = parseLayoutJSON(source);
  if (architectural === null) architectural = raw?.schemaVersion === architecturalVersion;
  if (architectural !== (raw?.schemaVersion === architecturalVersion)) {
    reject('$.schemaVersion', architectural ? 'Expected a version 3 architectural layout.' : 'This reader accepts version 1 or 2.');
  }
  shape(raw, '$', ['schemaVersion', 'datasetId', 'datasetRevision', ...Object.keys(conventions), 'baseLayoutId', 'baseLayoutRevision',
    'baseFingerprint', 'parentFingerprint', 'lockedContext', 'objects', 'planning', 'proposal',
    ...(architectural ? ['topology'] : [])], ['fingerprint']);
  if (raw.schemaVersion === expandedVersion && raw.lockedContext?.catalogRevision !== catalogRevision) {
    reject('$.schemaVersion', 'Version 2 requires the released furniture catalog and anchor.');
  }
  const anchor = await getAnchor(raw.baseLayoutId, raw.schemaVersion);
  for (const [key, value] of Object.entries(anchor.identity)) match(raw[key], value, '$.' + key);
  match(raw.baseFingerprint, anchor.baseFingerprint, '$.baseFingerprint');
  if (raw.parentFingerprint !== null && (typeof raw.parentFingerprint !== 'string' || !hashPattern.test(raw.parentFingerprint))) {
    reject('$.parentFingerprint', 'Use null or a lowercase SHA-256 fingerprint.');
  }
  if (Object.hasOwn(raw, 'fingerprint') && (typeof raw.fingerprint !== 'string' || !hashPattern.test(raw.fingerprint))) {
    reject('$.fingerprint', 'Use a lowercase SHA-256 fingerprint or omit this field for an edited proposal.');
  }
  validateRecords(anchor.layout, raw.objects, raw.schemaVersion, raw.topology);
  preserveCatalogIds(raw.objects, anchor.objects);
  const document = await seal({ ...raw, lockedContext: structuredClone(anchor.identity.lockedContext),
    proposal: proposalInput(raw.proposal), planning: planningInput(raw.planning) });
  if (raw.fingerprint !== undefined && raw.fingerprint !== document.fingerprint) {
    reject('$.fingerprint', 'Content differs from the recorded revision. For a proposed edit, move the original fingerprint to parentFingerprint and omit fingerprint.');
  }
  const parent = document.parentFingerprint ? known(document.parentFingerprint) : undefined;
  if (parent) {
    if (architectural) await validateKnownArchitectureParent(document.baseLayoutId, document.parentFingerprint, parent);
    const parentVersion = parent.schemaVersion ?? version;
    const parentAnchor = await getAnchor(document.baseLayoutId, parentVersion);
    if (parent.fingerprint !== document.parentFingerprint || parent.baseFingerprint !== parentAnchor.baseFingerprint ||
        (parentVersion === expandedVersion && document.schemaVersion === version) ||
        (parentVersion === architecturalVersion && !architectural)) {
      reject('$.parentFingerprint', parentVersion === architecturalVersion ? 'A legacy layout cannot descend from a known version 3 revision.' :
        'The known parent revision belongs to a different base or fingerprint, or requires version 2.');
    }
    preserveCatalogIds(document.objects, parent.objects);
  }
  return { document, parent, ancestry: parent ? 'verified' : document.parentFingerprint ? 'unverified' : 'base' };
}

export const assistantInstructions = [
  'Edit the attached fictional Larkspur workplace-layout/1 document. Return one UTF-8 JSON file only.',
  'Keep schemaVersion, dataset, base layout identity, baseFingerprint, lockedContext and coordinate conventions exactly as supplied.',
  'Objects have only id, catalogId, spaceId, x, y and rotation. Keep IDs when moving or rotating desks. Give additions unique IDs of 1–64 lowercase letters, digits or hyphens, starting with a letter or digit. Use the generic-desk catalog and dedicated/shared zones only.',
  'Center x and y are in metres at millimetre precision, with x right and y down from the top left. Rotation is clockwise 0, 90, 180 or 270 degrees. Fit each 1.20 × 1.40 m envelope entirely within its zone, swapping width/depth for 90 or 270 degrees. Avoid overlap and the full-width 1.20 m strip at each desk zone’s spine-facing edge. Edge touching is allowed. Keep the locked area-per-desk threshold.',
  'Keep planning inputs unless asked to propose different demand assumptions. Use plain text for proposal.title and optional proposal.notes. Include no URLs or markup.',
  'For changes, set parentFingerprint to the supplied fingerprint and remove the fingerprint field. The studio validates the file and computes the new fingerprint. Preserve the fingerprint if returning the exact same revision.',
  'Capacity, cost, utilization, approvals and feasibility are calculated locally. Include no fields for derived or approved results.'
].join('\n\n');

export const expandedInstructions = [
  'Edit the attached fictional Larkspur workplace-layout/2 document. Return one UTF-8 JSON file only.',
  'Keep its locked context, catalog revision, base identity, coordinate conventions and baseFingerprint. Objects have only id, catalogId, spaceId, x, y and rotation. Preserve IDs and catalog classifications for retained objects. Give additions distinct IDs using lowercase letters, digits and hyphens.',
  'Use only the locked catalog. Desks belong in dedicated or shared zones. Meeting tables and chairs belong in meeting zones. Cabinets belong in support zones. Only desks contribute to workstation supply.',
  'Use metre coordinates at millimetre precision and clockwise right-angle rotations. The full catalog envelope must fit within its zone, avoid other envelopes, and clear the 1.20 m spine-facing door approach strip. Touching edges is allowed.',
  'Keep planning inputs unless asked to propose new demand. Use plain text title and optional notes. For edits, move the supplied fingerprint to parentFingerprint and omit fingerprint. Include no cost, approval, utilization, geometry attributes or derived results.'
].join('\n\n');
