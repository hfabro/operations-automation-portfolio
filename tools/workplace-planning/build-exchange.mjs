import { readFile, writeFile } from 'node:fs/promises';
import { fixture } from '../../work/workplace-planning/fixture.js';
import { allowsCatalog, applyCommand, catalog, isDeskZone, legacyCatalog, referenceDesks, rotations } from '../../work/workplace-planning/spatial.js';
import { architecturalVersion, conventions, createArchitecturalLayoutDocument, createLayoutDocument, dataset, expandedVersion, getAnchor, limits, objectFields, objectLimit,
  readArchitecturalLayoutDocument, readLayoutDocument, serializeLayout, version } from '../../work/workplace-planning/exchange.js';

const root = new URL('../../work/workplace-planning/', import.meta.url);
const entries = await Promise.all(fixture.layouts.map(layout => getAnchor(layout.id)));
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const integer = (minimum, maximum) => ({ type: 'integer', minimum, maximum });
const coordinate = { type: 'number', minimum: 0, maximum: 200, multipleOf: .001 };
const consts = fields => Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, { const: value }]));
const record = (properties, required = Object.keys(properties)) => ({ type: 'object', additionalProperties: false, required, properties });
const plain = maxLength => ({ type: 'string', maxLength,
  not: { pattern: '[<>\\u0000-\\u001f\\u007f-\\u009f\\u061c\\u200b-\\u200f\\u202a-\\u202e\\u2060-\\u206f]|[A-Za-z][A-Za-z0-9+.-]*://|(?:^|\\s)//' } });
const properties = {
  ...consts({ schemaVersion: version, ...dataset, ...conventions }),
  baseLayoutId: { enum: fixture.layouts.map(layout => layout.id) },
  baseLayoutRevision: { enum: fixture.layouts.map(layout => layout.revision) },
  baseFingerprint: { $ref: '#/$defs/sha256' },
  parentFingerprint: { anyOf: [{ type: 'null' }, { $ref: '#/$defs/sha256' }] },
  fingerprint: { $ref: '#/$defs/sha256' },
  lockedContext: { type: 'object', description: 'Exact read-only fictional context resolved against baseLayoutId.' },
  planning: record({ department: { enum: fixture.departments.map(item => item.id) },
    growth: integer(0, 40), attendance: integer(0, 100), loading: integer(50, 100) }),
  proposal: record({ title: { ...plain(limits.title), minLength: 1, pattern: '\\S' }, notes: plain(limits.notes) }, ['title']),
  objects: { type: 'array', maxItems: objectLimit, items: { $ref: '#/$defs/workstation' } }
};
const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'Larkspur portable workplace layout v1',
  description: 'Fictional fixture. The Studio checks duplicate JSON members and object IDs, UTF-8 size, depth, hashes, plain text, clearance, spacing and zone fit in addition to this schema.',
  ...record(properties, Object.keys(properties).filter(key => key !== 'fingerprint')),
  $defs: { sha256: hash, workstation: record({
    id: { type: 'string', pattern: '^[a-z0-9][a-z0-9-]{0,63}$' },
    catalogId: { enum: Object.keys(legacyCatalog) },
    spaceId: { enum: [...new Set(fixture.layouts.flatMap(layout => layout.spaces.filter(isDeskZone).map(space => space.id)))] },
    x: coordinate, y: coordinate, rotation: { enum: rotations }
  }, objectFields) },
  allOf: entries.map(({ identity, baseFingerprint }) => ({
    if: { properties: { baseLayoutId: { const: identity.baseLayoutId } }, required: ['baseLayoutId'] },
    then: { properties: consts({ baseLayoutRevision: identity.baseLayoutRevision, baseFingerprint, lockedContext: identity.lockedContext }) }
  }))
};
const expandedEntries = await Promise.all(fixture.layouts.map(layout => getAnchor(layout.id, expandedVersion)));
const expandedSchema = structuredClone(schema);
expandedSchema.title = 'Larkspur portable workplace layout v2';
expandedSchema.description = 'Fictional S1 furniture catalog. The Studio verifies exact anchors, record identities, allowed zones, fit and clearance before import.';
expandedSchema.properties.schemaVersion.const = expandedVersion;
const zones = fixture.layouts.flatMap(layout => layout.spaces);
const propertiesV2 = expandedSchema.$defs.workstation.properties;
propertiesV2.catalogId.enum = Object.keys(catalog);
propertiesV2.spaceId.enum = [...new Set(zones.filter(zone => Object.keys(catalog).some(id => allowsCatalog(zone, id))).map(zone => zone.id))];
expandedSchema.$defs.workstation.allOf = Object.keys(catalog).map(id => ({
  if: { properties: { catalogId: { const: id } } },
  then: { properties: { spaceId: { enum: [...new Set(zones.filter(zone => allowsCatalog(zone, id)).map(zone => zone.id))] } } }
}));
expandedSchema.allOf = expandedEntries.map(({ identity, baseFingerprint }) => ({
  if: { properties: { baseLayoutId: { const: identity.baseLayoutId } }, required: ['baseLayoutId'] },
  then: { properties: consts({ baseLayoutRevision: identity.baseLayoutRevision, baseFingerprint, lockedContext: identity.lockedContext }) }
}));

const base = entries.find(entry => entry.identity.baseLayoutId === 'reconfigure');
const parent = await createLayoutDocument('reconfigure', base.objects, fixture.scenario, { title: 'Reconfigure layout' });
const objects = referenceDesks.reduce((list, placement, index) =>
  applyCommand(base.layout, list, { type: 'place', id: 'example-desk-' + (index + 1), placement }), base.objects);
const example = await createLayoutDocument('reconfigure', objects, fixture.scenario, {
  title: 'Six shared desks in Project studio',
  notes: 'The new desks use open locations in the built-in Reconfigure footprint.'
}, parent);
const sample = serializeLayout(example);
await readLayoutDocument(sample);

const { identity: identityV3, baseFingerprint: baseV3, objects: baselineObjects } = await getAnchor('reconfigure', architecturalVersion);
const propertiesV3 = {
  ...expandedSchema.properties,
  ...consts({ ...identityV3, baseFingerprint: baseV3 }),
  topology: record({
    divider: { anyOf: [{ type: 'null' }, record({
      xMm: integer(20000, 27000),
      opening: record({ startYMm: integer(16200, 28900), widthMm: integer(900, 1200) })
    }, ['xMm'])] },
    spineOpenings: { type: 'array', minItems: 1, maxItems: 2, items: record({
      id: { enum: identityV3.lockedContext.structuralProfile.spineOpeningSlots },
      startXMm: integer(17000, 30000), widthMm: integer(900, 1200)
    }) }
  })
};
const schemaV3 = {
  $schema: schema.$schema,
  title: 'Larkspur portable workplace layout v3',
  description: 'Fictional Reconfigure architecture. The Studio checks final room coverage, door setbacks and overlap, wall and furniture clearance, and exact revision integrity beyond this schema.',
  ...record(propertiesV3, Object.keys(propertiesV3).filter(key => key !== 'fingerprint')),
  $defs: structuredClone(expandedSchema.$defs)
};
schemaV3.$defs.workstation.properties.spaceId.enum.push('s2-meeting-ab');
for (const rule of schemaV3.$defs.workstation.allOf) {
  if (catalog[rule.if.properties.catalogId.const].kind === 'meeting') {
    rule.then.properties.spaceId.enum.push('s2-meeting-ab');
  }
}
// Explicit independent sample coordinates in whole mm, using the released 136 desks.
const topologyExample = {
  divider: { xMm: 23500 },
  spineOpenings: [
    { id: 'spine-a', startXMm: 20500, widthMm: 1000 },
    { id: 'spine-b', startXMm: 26500, widthMm: 1000 }
  ]
};
const exampleV3 = await createArchitecturalLayoutDocument('reconfigure', baselineObjects, fixture.scenario,
  { title: 'Move the meeting divider 500 mm west' }, topologyExample);
const sampleV3 = serializeLayout(exampleV3);
await readArchitecturalLayoutDocument(sampleV3);



for (const [name, text] of [['layout-schema.json', JSON.stringify(schema, null, 2) + '\n'], ['layout-example.json', sample],
  ['layout-schema-v2.json', JSON.stringify(expandedSchema, null, 2) + '\n'],
  ['layout-schema-v3.json', JSON.stringify(schemaV3, null, 2) + '\n'], ['layout-example-v3.json', sampleV3]]) {
  const url = new URL(name, root);
  if (process.argv.includes('--check')) {
    if (await readFile(url, 'utf8') !== text) throw new Error('Stale layout exchange projection: ' + name);
  } else await writeFile(url, text);
}
console.log('Portable layout schema and six-desk example verified. Example fingerprint ' + example.fingerprint);
