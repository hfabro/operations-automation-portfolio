import { wallGeometry } from '../../work/workplace-planning/wall-geometry.js';
import {
  BoxGeometry, BufferGeometry, CylinderGeometry, DirectionalLight, Float32BufferAttribute, HemisphereLight,
  InstancedMesh, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, OrthographicCamera, PerspectiveCamera, PCFShadowMap, Plane, Raycaster, Scene, Vector2, Vector3, WebGLRenderer
} from 'three';
import { catalog, envelope, isDeskZone, isWorkstation, stripDepth, stripY, toPlan, toScene } from '../../work/workplace-planning/spatial.js';

const wallHeight = 2.7;
const eyeHeightM = 1.65;
const zoneColors = { dedicated: 0xa9bdc9, shared: 0x8eb7ac, meeting: 0xbcb0c5,
  circulation: 0xe2e6e9, support: 0xb8c3cf, core: 0x85949e };
const shortNames = { admin: 'Admin', engineering: 'Engineering', spine: 'Circulation', support: 'Support', core: 'Core' };
const angle = -.39;
const tilt = .71;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function createOfficeScene(host, onLoss) {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 200);
  const walkthroughCamera = new PerspectiveCamera(65, 1, .05, 120);
  let walkPose;
  const target = new Vector3();
  const projected = new Vector3(), scale = new Vector3(), shift = new Vector3();
  const matrix = new Object3D();
  const pointer = new Vector2();
  const ray = new Raycaster();
  const floorPlane = new Plane(new Vector3(0, 1, 0), 0);
  const input = new AbortController();
  const box = new BoxGeometry();
  const cylinder = new CylinderGeometry(.5, .5, 1, 12);
  const surfaces = new Map();
  const meshList = [];
  let renderer, canvas, resize, intersection, theme, raf, frameCount = 0;
  let floor, objects, walls, selected, marked, furniture, partitionMesh;
  let topologyKey, focused, architectureBuilds = 0;
  const pickIds = new Map();
  const primaryPart = new Map();
  let wallMode, dirty = true, stopped = false;
  const labels = [];
  let yaw = angle, pitch = tilt, zoom = 1;
  let first = true;
  const light = new DirectionalLight(0xfff5e7, 2.2);
  light.position.set(-16, 25, 13);
  light.castShadow = true;
  light.shadow.camera.left = light.shadow.camera.bottom = -34;
  light.shadow.camera.top = light.shadow.camera.right = 34;
  light.shadow.camera.far = 75;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.normalBias = .035;
  scene.add(new HemisphereLight(0xeaf4ff, 0x737986, 1.45), light);
  const clearanceLines = new LineSegments(new BufferGeometry(), material(0x285f57, true));
  const activeLines = new LineSegments(new BufferGeometry(), material(0xffa622, true));
  const focusLines = new LineSegments(new BufferGeometry(), material(0xe56618, true));
  scene.add(clearanceLines, activeLines, focusLines);
  const ghostMesh = new Mesh(box, new MeshBasicMaterial({ color: 0x2c9276, transparent: true,
    opacity: .63, depthTest: false, depthWrite: false }));
  ghostMesh.visible = false;
  ghostMesh.renderOrder = 4;
  scene.add(ghostMesh);

  function material(color, line = false) {
    const key = line ? -color : color;
    if (!surfaces.has(key)) {
      surfaces.set(key, line ? new LineBasicMaterial({ color, depthTest: false })
        : new MeshStandardMaterial({ color, roughness: .88 }));
    }
    return surfaces.get(key);
  }

  function dropMeshes(meshes) {
    for (const mesh of meshes) {
      scene.remove(mesh);
      mesh.dispose();
      meshList.splice(meshList.indexOf(mesh), 1);
    }
  }

  function dispose() {
    if (stopped) return;
    stopped = true;
    input.abort();
    cancelAnimationFrame(raf);
    resize?.disconnect();
    intersection?.disconnect();
    theme?.disconnect();
    dropMeshes([...meshList]);
    box.dispose();
    cylinder.dispose();
    for (const surface of surfaces.values()) surface.dispose();
    clearanceLines.geometry.dispose();
    activeLines.geometry.dispose();
    focusLines.geometry.dispose();
    ghostMesh.material.dispose();
    light.shadow.dispose();
    renderer?.dispose();
    renderer?.forceContextLoss();
    canvas?.remove();
    for (const { node } of labels) node.remove();
  }

  function dimensions(block) {
    matrix.position.set(block.x, block.y, block.z);
    matrix.scale.set(block.w, block.h, block.d);
    matrix.rotation.set(0, block.yaw ?? 0, 0);
    matrix.updateMatrix();
    return matrix.matrix;
  }

  function batches(specs) {
    return specs.map(([color, blocks, profile]) => {
      const mesh = new InstancedMesh(profile === "round" ? cylinder : box, material(color), blocks.length);
      blocks.forEach((block, index) => mesh.setMatrixAt(index, dimensions(block)));
      mesh.castShadow = blocks.some(block => block.y > 0);
      mesh.receiveShadow = true;
      scene.add(mesh);
      meshList.push(mesh);
      return mesh;
    });
  }

  function architecture(layout, fullWalls) {
    const groups = new Map();
    const originX = layout.width / 2, originZ = layout.depth / 2;
    const add = (color, x, y, z, w, h, d) => {
      if (!groups.has(color)) groups.set(color, []);
      groups.get(color).push({ x: x - originX, y, z: z - originZ, w, h, d });
    };
    const height = fullWalls ? wallHeight : .86;
    const editedRooms = new Map(layout.architecture?.rooms.map(room => [room.id, room]));
    const ground = wallGeometry(layout);
    const partitionColor = 0xe1e5ea;
    for (const solid of ground.partition) {
      const h = fullWalls ? solid.heightMm / 1000 : height;
      add(partitionColor, (solid.left + solid.right) / 2000, h / 2, (solid.top + solid.bottom) / 2000,
        (solid.right - solid.left) / 1000, h, (solid.bottom - solid.top) / 1000);
    }
    const opening = layout.architecture?.internalOpening;
    if (opening) add(0x54716f, (opening.left + opening.right) / 2000, .016, (opening.top + opening.bottom) / 2000,
      (opening.right - opening.left) / 1000, .035, (opening.bottom - opening.top) / 1000);
    const wall = box => add(0xe3e7e9, (box.left + box.right) / 2000, height / 2, (box.top + box.bottom) / 2000,
      (box.right - box.left) / 1000, height, (box.bottom - box.top) / 1000);
    add(0x8397a6, originX, -.44, originZ, layout.width + .52, .5, layout.depth + .52);
    add(0x31485e, originX, -.72, originZ, layout.width + .45, .12, layout.depth + .45);
    for (const box of ground.perimeter) wall(box);
    for (const zone of layout.spaces) {
      const x = zone.x + zone.w / 2, z = zone.y + zone.h / 2;
      add(zoneColors[zone.kind], x, -.07, z, zone.w - .045, .14, zone.h - .045);
      if (zone.kind === 'circulation') continue;
      const room = editedRooms.get(zone.id);
      const boundary = ground.zones.get(zone.id);
      if (boundary.side) wall(boundary.side);
      for (const box of boundary.runs) wall(box);
      if (room) {
        for (const door of room.openings) {
          add(0x54716f, (door.startXMm + door.widthMm / 2) / 1000, .016, boundary.edge / 1000, door.widthMm / 1000, .035, .28);
        }
        continue;
      }
      const edge = boundary.edge / 1000;
      if (zone.door) {
        add(0x54716f, zone.x + zone.door.offset, .016, edge, zone.door.width, .035, .28);
        for (const side of [-1, 1]) {
          add(0x637687, zone.x + zone.door.offset + zone.door.width * side / 2, height / 2, edge, .08, height, .15);
        }
        if (fullWalls) add(0xe3e7e9, zone.x + zone.door.offset, 2.43, edge, zone.door.width, .54, .12);
      }
      if (!layout.base && zone.kind === 'meeting') {
        add(0xbe946c, x, .77, z, 2.15, .075, 3.05);
        for (const end of [-1, 1]) add(0x445364, x, .37, z + end, 1.45, .74, .12);
        for (const side of [-1, 1]) for (const offset of [-1.1, 0, 1.1]) {
          add(0x65758b, x + side * 1.53, .43, z + offset, .51, .12, .48);
          add(0x586b80, x + side * 1.77, .66, z + offset, .09, .43, .48);
        }
        for (const end of [-1, 1]) {
          add(0x65758b, x, .43, z + end * 2, .51, .12, .48);
          add(0x586b80, x, .66, z + end * 2.23, .51, .43, .09);
        }
      }
      if ((!layout.base && zone.kind === 'support') || zone.kind === 'core') {
        for (let i = 0; i < 3; i++) add(0x738692, x - .7 + i * .7, .55, z + 1.5, .62, 1.1, .55);
      }
    }
    const meshes = batches([...groups]);
    partitionMesh = meshes[[...groups.keys()].indexOf(partitionColor)];
    canvas.dataset.partitionSegments = partitionMesh?.count ?? 0;
    canvas.dataset.architectureBuilds = ++architectureBuilds;
    return meshes;
  }

  function labelZones(layout) {
    for (const { node } of labels.splice(0)) node.remove();
    for (const zone of layout.spaces) {
      const node = document.createElement('span');
      node.className = 'scene-zone-label';
      node.textContent = shortNames[zone.id] ?? zone.name;
      node.setAttribute('aria-hidden', 'true');
      const x = zone.x + zone.w / 2 - layout.width / 2;
      const labelDepth = isDeskZone(zone) ? zone.y + zone.h - 2.4 : layout.base && zone.door
        ? stripY(zone) + stripDepth / 2 : zone.y + zone.h * .76;
      const z = labelDepth - layout.depth / 2;
      host.append(node);
      labels.push({ node, x, z, width: node.offsetWidth, height: node.offsetHeight,
        secondary: ['core', 'support', 'circulation'].includes(zone.kind) });
    }
    labels.sort((a, b) => Number(a.secondary) - Number(b.secondary));
  }

  function furnishings(layout) {
    const parts = [];
    const desks = layout.objects.filter(isWorkstation);
    const partsFor = (items, color, width, height, depth, lx, y, lz, pick = false, primary = false, profile = "box", turn = 0) => {
      if (!items.length) return;
      const blocks = items.map(item => {
        const { x, z, yaw } = toScene(item, layout);
        const c = Math.cos(yaw), s = Math.sin(yaw);
        return { x: x + lx * c + lz * s, z: z - lx * s + lz * c, y, yaw: yaw + turn, w: width, h: height, d: depth };
      });
      parts.push({ items, color, blocks, pick, primary, profile });
    };
    // Generic furniture styling only: the model retains authoritative furniture,
    // orientation, capacity and clearance. Added trim is not a new object.
    const desk = catalog['generic-desk'];
    const wood = 0xc49768, edge = 0xa9774c, metal = 0x535c61;
    const upholstery = 0x3e5966, cushion = 0x536e77, dark = 0x27383e;
    partsFor(desks, wood, desk.width, .065, desk.depth, 0, .76, 0, true, true);
    partsFor(desks, edge, .98, .018, .58, 0, .72, 0);
    for (const x of [-.42, .42]) for (const z of [-.23, .23]) {
      partsFor(desks, metal, .045, .70, .045, x, .35, z);
      partsFor(desks, dark, .055, .025, .055, x, .018, z);
    }
    partsFor(desks, metal, .85, .05, .06, 0, .68, -.22);
    partsFor(desks, edge, .72, .22, .025, 0, .55, -.25);
    // Managerial workstation accessories: screen, stand, keyboard and mouse.
    partsFor(desks, dark, .40, .25, .038, 0, .973, -.19);
    partsFor(desks, 0x829fa9, .364, .214, .008, 0, .973, -.166);
    partsFor(desks, metal, .045, .115, .035, 0, .84, -.19);
    partsFor(desks, dark, .19, .018, .135, 0, .801, -.16);
    partsFor(desks, dark, .31, .014, .115, 0, .802, .105);
    partsFor(desks, 0xa9b8bc, .275, .006, .085, 0, .811, .105);
    partsFor(desks, dark, .05, .018, .075, .22, .804, .10);
    // Office seat remains part of the workstation's visual representation.
    partsFor(desks, upholstery, .43, .090, .39, 0, .46, .49, true);
    partsFor(desks, cushion, .39, .026, .35, 0, .518, .49);
    partsFor(desks, upholstery, .40, .33, .060, 0, .68, .65, true);
    partsFor(desks, cushion, .35, .28, .027, 0, .68, .616);
    partsFor(desks, metal, .053, .36, .053, 0, .24, .49, false, false, 'round');
    for (const x of [-.205, .205]) {
      partsFor(desks, metal, .035, .15, .035, x, .56, .51);
      partsFor(desks, dark, .055, .035, .20, x, .64, .49);
    }
    for (let n = 0; n < 5; n++) {
      const a = n * Math.PI * 2 / 5, x = Math.sin(a), z = Math.cos(a);
      partsFor(desks, metal, .042, .037, .176, x * .085, .075, .49 + z * .085, false, false, 'box', a);
      partsFor(desks, dark, .047, .048, .047, x * .17, .035, .49 + z * .17, false, false, 'round');
    }

    const itemsFor = id => layout.objects.filter(item => item.catalogId === id);
    const tables = itemsFor('meeting-table'), table = catalog['meeting-table'];
    partsFor(tables, wood, table.width, .08, table.depth, 0, table.height - .04, 0, true, true);
    partsFor(tables, edge, table.width - .035, .02, table.depth - .035, 0, table.height - .09, 0);
    for (const side of [-.77, .77]) {
      for (const z of [-.36, .36]) partsFor(tables, metal, .07, .66, .07, side, .33, z);
      partsFor(tables, metal, .05, .05, .72, side, .64, 0);
    }
    const chairs = itemsFor('meeting-chair'), chair = catalog['meeting-chair'];
    partsFor(chairs, upholstery, chair.width - .06, .09, chair.depth - .06, 0, .45, 0, true, true);
    partsFor(chairs, cushion, .44, .028, .44, 0, .51, 0);
    partsFor(chairs, upholstery, .46, .32, .052, 0, chair.height - .16, .23, true);
    for (const x of [-.20, .20]) for (const z of [-.20, .20]) partsFor(chairs, metal, .035, .40, .035, x, .20, z);
    const cabinets = itemsFor('storage-cabinet'), cabinet = catalog['storage-cabinet'];
    partsFor(cabinets, 0x758da8, cabinet.width, cabinet.height, cabinet.depth, 0, cabinet.height / 2, 0, true, true);
    for (const x of [-.292, .292]) {
      partsFor(cabinets, 0x8fa6b5, .565, .93, .025, x, .545, .25);
      partsFor(cabinets, metal, .035, .18, .030, x > 0 ? .065 : -.065, .60, .27);
    }

    // Merge decorative parts by shared geometry/material; keep pickable groups
    // independent so instance IDs and the primary selection surface are intact.
    const selectable = parts.filter(p => p.pick || p.primary);
    const decorative = new Map();
    for (const part of parts.filter(p => !p.pick && !p.primary)) {
      const key = part.profile + ':' + part.color;
      const group = decorative.get(key);
      if (group) group.blocks.push(...part.blocks);
      else decorative.set(key, { ...part, blocks: [...part.blocks] });
    }
    const renderParts = [...selectable, ...decorative.values()];
    const meshes = batches(renderParts.map(({ color, blocks, profile }) => [color, blocks, profile]));
    pickIds.clear();
    primaryPart.clear();
    renderParts.forEach(({ items, pick, primary }, index) => {
      const mesh = meshes[index];
      if (pick) pickIds.set(mesh, items.map(item => item.id));
      if (primary) items.forEach((item, instance) => primaryPart.set(item.id, { mesh, instance }));
    });
    return meshes;
  }

  function lines(mesh, items, regions = []) {
    const vertices = [];
    for (const item of items) {
      const { left, right, top, bottom } = envelope(item);
      addLoop(left / 1000, top / 1000, right / 1000, bottom / 1000);
    }
    for (const { left, right, top, bottom } of regions) addLoop(left / 1000, top / 1000, right / 1000, bottom / 1000);
    if (mesh === clearanceLines) {
      for (const { left, right, top, bottom } of floor.architecture?.partitionApproaches ?? []) {
        addLoop(left / 1000, top / 1000, right / 1000, bottom / 1000);
      }
      for (const zone of floor.spaces.filter(zone => zone.door)) {
        addLoop(zone.x, stripY(zone), zone.x + zone.w, stripY(zone) + stripDepth);
      }
    }
    mesh.geometry.dispose();
    mesh.geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(vertices, 3));
    mesh.visible = vertices.length > 0;
    function addLoop(left, top, right, bottom) {
      const corners = [[left, top], [right, top], [right, bottom], [left, bottom]];
      for (let i = 0; i < 4; i++) for (const [x, y] of [corners[i], corners[(i + 1) % 4]]) {
        vertices.push(x - floor.width / 2, .04, y - floor.depth / 2);
      }
    }
  }

  // Intersection notifications are wake-ups, not the authoritative visibility
  // state: fast scrolling can leave a delivered entry stale after re-entry.
  // This host is in the document's normal layout, not a virtualized scrollport.
  function hostInView() {
    const rect = host.getBoundingClientRect();
    const viewport = document.documentElement;
    return host.isConnected && rect.width > 0 && rect.height > 0 &&
      rect.right > 0 && rect.bottom > 0 &&
      rect.left < viewport.clientWidth && rect.top < viewport.clientHeight;
  }

  function schedulePaint() {
    if (!stopped && dirty && !raf && !document.hidden && hostInView()) {
      raf = requestAnimationFrame(paint);
    }
  }

  function requestPaint() {
    dirty = true;
    schedulePaint();
  }

  function updateCamera() {
    const aspect = host.clientWidth / Math.max(1, host.clientHeight);
    const w = floor.width, d = floor.depth;
    const horiz = (w * Math.abs(Math.cos(yaw)) + d * Math.abs(Math.sin(yaw))) / 2;
    const vertical = (w * Math.abs(Math.sin(yaw)) + d * Math.abs(Math.cos(yaw))) / 2 * Math.sin(pitch);
    const halfHeight = Math.max((horiz + 1.5) / Math.max(.1, aspect), vertical + 2.8) * zoom;
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(75).add(target);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function updateWalkthroughCamera() {
    const { x, y, heading, pitch: eyePitch } = walkPose;
    const theta = heading * Math.PI / 180, tilt = eyePitch * Math.PI / 180;
    const px = x / 1000 - floor.width / 2, pz = y / 1000 - floor.depth / 2;
    walkthroughCamera.aspect = host.clientWidth / host.clientHeight;
    walkthroughCamera.position.set(px, eyeHeightM, pz);
    walkthroughCamera.lookAt(px + Math.sin(theta) * Math.cos(tilt), eyeHeightM + Math.sin(tilt),
      pz - Math.cos(theta) * Math.cos(tilt));
    walkthroughCamera.updateProjectionMatrix();
    walkthroughCamera.updateMatrixWorld();
  }

  function setWalkPose(pose) {
    walkPose = pose;
    canvas.dataset.viewMode = pose ? 'walkthrough' : 'orbit';
    requestPaint();
  }

  function paint() {
    raf = 0;
    const w = host.clientWidth, h = host.clientHeight;
    if (!floor || stopped || document.hidden || !w || !h || !hostInView()) return;
    dirty = false;
    const dpr = Math.min(devicePixelRatio, w < 650 ? 1.25 : 1.5);
    if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr);
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) renderer.setSize(w, h, false);
    renderer.setClearColor(getComputedStyle(host).getPropertyValue('--office-backdrop').trim() || '#deebf2');
    if (walkPose) updateWalkthroughCamera();
    else updateCamera();
    const start = performance.now();
    const overlays = [clearanceLines, activeLines, focusLines];
    const shown = walkPose && overlays.map(line => line.visible);
    if (shown) overlays.forEach(line => { line.visible = false; });
    renderer.render(scene, walkPose ? walkthroughCamera : camera);
    if (shown) overlays.forEach((line, index) => { line.visible = shown[index]; });
    const labelBounds = [];
    for (const { node, x, z, width, height, secondary } of labels) {
      if (walkPose) {
        node.hidden = true;
        continue;
      }
      projected.set(x, 1.03, z).project(camera);
      const left = (projected.x + 1) * w / 2;
      const top = (1 - projected.y) * h / 2;
      const bounds = { left: left - width / 2 - 3, right: left + width / 2 + 3,
        top: top - height / 2 - 2, bottom: top + height / 2 + 2 };
      node.hidden = zoom < .44 || bounds.left < 0 || bounds.right > w || bounds.top < 0 || bounds.bottom > h ||
        (secondary && w < 430) || labelBounds.some(used =>
          bounds.left < used.right && bounds.right > used.left && bounds.top < used.bottom && bounds.bottom > used.top);
      if (!node.hidden) {
        labelBounds.push(bounds);
        node.style.left = left + 'px';
        node.style.top = top + 'px';
      }
    }
    const { calls, triangles } = renderer.info.render;
    const { geometries, textures } = renderer.info.memory;
    Object.assign(canvas.dataset, { frames: ++frameCount, drawCalls: calls, triangles, geometries, textures,
      submissionMs: (performance.now() - start).toFixed(2) });
    const part = primaryPart.get(selected);
    if (part) {
      part.mesh.getMatrixAt(part.instance, matrix.matrix);
      const actual = matrix.position.setFromMatrixPosition(matrix.matrix);
      canvas.dataset.deskCenter = [actual.x, actual.z].map(n => Math.round(n * 1000) / 1000).join(',');
      projected.setFromMatrixColumn(matrix.matrix, 0).normalize();
      canvas.dataset.deskXAxis = [projected.x, projected.z].map(n => Math.round(n * 1000) / 1000).join(',');
    } else {
      delete canvas.dataset.deskCenter;
      delete canvas.dataset.deskXAxis;
    }
  }

  function update({ layout, selection, selectedIds, ghost, focus, clearance, walls: fullWalls }) {
    const nextKey = layout.topology && JSON.stringify(layout.topology);
    const shellChanged = first || layout.width !== floor.width || layout.depth !== floor.depth ||
      (layout.base?.id ?? layout.id) !== (floor.base?.id ?? floor.id) || !!layout.base !== !!floor.base || wallMode !== fullWalls || nextKey !== topologyKey;
    const desksChanged = first || layout.objects !== objects;
    if (shellChanged) {
      if (walls) dropMeshes(walls);
      walls = architecture(layout, fullWalls);
      labelZones(layout);
      wallMode = fullWalls;
      topologyKey = nextKey;
      if (!floor || layout.width !== floor.width || layout.depth !== floor.depth) control('frame');
    }
    floor = layout;
    if (desksChanged) {
      if (furniture) dropMeshes(furniture);
      furniture = furnishings(layout);
      objects = layout.objects;
    }
    if (shellChanged || desksChanged) renderer.shadowMap.needsUpdate = true;
    if (clearance && (shellChanged || desksChanged || !clearanceLines.visible)) lines(clearanceLines, objects);
    if (shellChanged || focused !== focus) {
      focused = focus;
      const architecture = floor.architecture;
      const region = focus === 'divider-opening' ? architecture?.internalOpening : architecture?.rooms.find(room => room.id === focus);
      lines(focusLines, [], focus === 'divider' ? architecture?.partitionSolids : region ? [region] : []);
      canvas.dataset.architectureFocus = focusLines.visible ? focus : '';
    }
    clearanceLines.visible = clearance;
    if (marked !== selectedIds || desksChanged) {
      selected = selection;
      marked = selectedIds;
      const selectedSet = new Set(marked);
      lines(activeLines, objects.filter(item => selectedSet.has(item.id)));
    }
    ghostMesh.visible = !!ghost && Number.isFinite(ghost.x) && Number.isFinite(ghost.y);
    if (ghostMesh.visible) {
      const { left, right, top, bottom } = envelope(ghost);
      ghostMesh.position.set((left + right) / 2000 - layout.width / 2, .045, (top + bottom) / 2000 - layout.depth / 2);
      ghostMesh.scale.set((right - left) / 1000, .05, (bottom - top) / 1000);
      ghostMesh.material.color.setHex(ghost.issue ? 0xc34135 : 0x26b184);
    }
    first = false;
    requestPaint();
  }

  function cast(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    ray.setFromCamera(pointer, camera);
  }

  function point(event) {
    if (!floor || !frameCount) return null;
    cast(event);
    const world = ray.ray.intersectPlane(floorPlane, projected);
    return world && toPlan(world, floor);
  }

  function pick(event) {
    if (!frameCount) return undefined;
    cast(event);
    const hit = ray.intersectObjects([...pickIds.keys()])[0];
    return hit && pickIds.get(hit.object)[hit.instanceId];
  }

  function zoneAt(event) {
    if (!floor?.architecture) return;
    const spot = point(event);
    if (!spot) return;
    if (partitionMesh && ray.intersectObject(partitionMesh).length) return 'divider';
    const gap = floor.architecture.internalOpening;
    if (gap && spot.x * 1000 >= gap.left && spot.x * 1000 <= gap.right &&
        spot.y * 1000 >= gap.top && spot.y * 1000 <= gap.bottom) return gap.id;
    return floor.spaces.find(zone => spot.x >= zone.x && spot.x < zone.x + zone.w &&
      spot.y >= zone.y && spot.y < zone.y + zone.h)?.id;
  }

  function pan(start, dx, dy) {
    const factor = 2 * camera.top / Math.max(1, host.clientHeight);
    const right = scale.setFromMatrixColumn(camera.matrixWorld, 0);
    const up = shift.setFromMatrixColumn(camera.matrixWorld, 1);
    target.copy(start).addScaledVector(right, -dx * factor).addScaledVector(up, dy * factor);
    target.set(clamp(target.x, -35, 35), 0, clamp(target.z, -35, 35));
  }

  function control(action) {
    switch (action) {
      case 'frame': yaw = angle; pitch = tilt; zoom = 1; target.set(0, 0, 0); break;
      case 'top': yaw = 0; pitch = Math.PI / 2 - .0001; break;
      case 'angled': yaw = angle; pitch = tilt; break;
      case 'left': yaw -= .24; break;
      case 'right': yaw += .24; break;
      case 'up': pitch = clamp(pitch + .15, .25, Math.PI / 2 - .0001); break;
      case 'down': pitch = clamp(pitch - .15, .25, Math.PI / 2 - .0001); break;
      case 'in': zoom = clamp(zoom * .8, .22, 2); break;
      case 'out': zoom = clamp(zoom / .8, .22, 2); break;
      case 'pan-left': pan(target.clone(), 40, 0); break;
      case 'pan-right': pan(target.clone(), -40, 0); break;
      case 'pan-up': pan(target.clone(), 0, -40); break;
      case 'pan-down': pan(target.clone(), 0, 40); break;
    }
    requestPaint();
  }

  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'default' });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.type = PCFShadowMap;
    canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.dataset.renderer = 'webgl2';
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      onLoss();
    }, { signal: input.signal });
    canvas.addEventListener('wheel', event => {
      if (walkPose || !event.ctrlKey) return;
      event.preventDefault();
      control(event.deltaY < 0 ? 'in' : 'out');
    }, { passive: false, signal: input.signal });
    host.append(canvas);
    resize = new ResizeObserver(requestPaint);
    resize.observe(host);
    intersection = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) requestPaint();
    });
    intersection.observe(host);
    // Recover a pending invalidation on actual viewport re-entry even when
    // an observer transition was coalesced or missed. Clean scrolling does
    // not schedule a GPU frame. Abort on the existing disposal signal.
    window.addEventListener('scroll', schedulePaint, {
      capture: true, passive: true, signal: input.signal
    });
    theme = new MutationObserver(requestPaint);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    document.addEventListener('visibilitychange', requestPaint, { signal: input.signal });
    return { canvas, update, setWalkPose, dispose, point, pick, zoneAt, control, navigation: {
      begin: event => ({ yaw, pitch, start: target.clone(), pan: event.shiftKey }),
      move(state, dx, dy) {
        if (state.pan) pan(state.start, dx, dy);
        else {
          yaw = state.yaw - dx * .009;
          pitch = clamp(state.pitch + dy * .006, .25, Math.PI / 2 - .0001);
        }
        requestPaint();
      }
    } };
  } catch (error) {
    dispose();
    throw error;
  }
}
