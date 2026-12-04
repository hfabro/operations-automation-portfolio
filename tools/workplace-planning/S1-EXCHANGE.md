# S1 furniture and portable layouts

S1 extends the six-field spatial record `{id,catalogId,spaceId,x,y,rotation}`. The fixed layouts, geographic assignment, existing native exchange modes and version 1 release remain their own sources. The enterprise affiliation stays in the E1 reference catalog outside both layout versions. Partition, door, shell and specialist policy edits are outside S1.

## Catalog and transaction rules

Catalog revision `larkspur-furniture-r1` is immutable for this format. These are original fictional dimensions. Clearance is an axis-aligned rectangle after applying the orientation, measured around the same center as the physical footprint. The full clearance must fit within its named zone, avoid the 1.20 m door approach strip, and avoid other envelopes. Touching edges is allowed. Chairs are independent conceptual furnishings and may be arranged around the table with disjoint envelopes. The bundled workstation remains one physical planning unit. No table, chair or cabinet changes the existing room-seat evidence, assigned office headcount, observations or workstation pools.

| Catalog ID | Physical width × depth × height, m | Envelope, m | Allowed zone | Workstations |
| --- | --- | --- | --- | --- |
| generic-desk | 1.00 × 0.60 × 0.75 | 1.20 × 1.40 | Dedicated or shared | 1 |
| meeting-table | 2.00 × 1.00 × 0.74 | 2.60 × 1.60 | Meeting | 0 |
| meeting-chair | 0.55 × 0.55 × 0.86 | 0.75 × 0.80 | Meeting | 0 |
| storage-cabinet | 1.20 × 0.50 × 1.10 | 1.40 × 0.95 | Support | 0 |

Group selection is temporary and stays outside portable files. Translation and duplication use integer millimetre offsets. Rotation uses a shared explicit pivot, either the active object's center or the center of the selected clearance bounds. Round a half-millimetre center once with `Math.round` before the common rotation, so member offsets remain exact. An operation preserves zone assignments, member IDs and classifications. Duplication allocates new IDs. Every final proposed member is checked against the final set, including inter-member conflicts and total desk area. A successful operation makes one undo record, including group selection. The editor preserves the active set on failure and restores the recorded set on undo/redo.

The fixed 3D views retain their illustrative furnishings. Drafts show canonical furniture in editable meeting and support zones, so rendered context cannot duplicate or obscure a proposed object. The conceptual core remains protected.

## Version 1 and version 2 interoperability

- The existing `workplace-layout/1` parser, strict object whitelist, published schema and sample, locked catalog shape, base anchors, canonical serialization and fingerprints remain identical. Desk-only edits and groups remain v1 when their ancestry is v1.
- `workplace-layout/2` uses the same six object fields, limits, coordinate conventions, planning inputs and strict local parser. The exact locked context carries the S1 catalog and its revision. A separate published schema identifies v2. The version-specific base anchors bind both the catalog and unchanged built-in baseline records. User JSON cannot declare dimensions, costs, approvals or executable content.
- Committing new catalog furniture is an explicit edit. Export then creates a separate v2 document. Original files and imported copies are preserved. A v2 revision and its descendants keep v2, even if all added furniture is removed. If an unexported furniture edit is undone on a v1 draft, desk-only export remains v1. No lossy v1 export is offered.
- A verified v1 parent is valid for a v2 child at the same canonical dataset and built-in layout. A v1 child cannot claim a known v2 parent. Both base anchors must validate against their own versions. The unchanged v1 parent fingerprint names the original file's content, never the new file. An unavailable parent remains unverified. Preserve approved object classifications for retained IDs. Reject a file that changes the classification of a retained base or known-parent object.
- Imported files still stage demand and geometry differences and require confirmation. Neither file reading nor compatibility detection overwrites existing drafts, files, demand settings or history. Preview and live capacity use `model.js`. Edited layouts remain unpriced and preserve historical observations and the built-in recommendation boundary.

## Acceptance oracles

The released `layout-schema.json` SHA-256 is `b9c23e44a852bec865cf2e7de58603f2fd3d9ce5af4dc0d5aea5ebe849a14271` and the released `layout-example.json` SHA-256 is `ef86053b71dfd61e5b6b1305e07f58a1db2dd94747380768e646a0ea0cc5fe56`. Preserve these along with all four v1 base fingerprints, the 120/136/144/160 workstation options, six-desk and seven-desk exchange checks, 275/360 observed desk-hours, and the existing financial and approval scopes. Validate separately timed browser downloads, import/reload, stale and malformed inputs, a group using vacated positions, whole-group undo/redo, blocked edits, shared-pivot rotation, unique copies and synchronized 2D/WebGL transforms.
