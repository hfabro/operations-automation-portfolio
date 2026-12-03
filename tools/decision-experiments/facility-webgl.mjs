import * as THREE from './vendor/three.module.js';
import { crossing, routeFor } from './facility-model.mjs';

const world = ([x, y, z]) => new THREE.Vector3((x - 305) / 25, z / 25, (y - 150) / 25);
const colors = { cooling: 0x408dff, selected: 0x46ddff, offline: 0x75849c, tray: 0xf3b663 };
const elevation = 3.35;

export function createFacilityScene(host, select, onLoss, nodes) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setClearColor(0x142743);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.addEventListener('webglcontextlost', onLoss);
  host.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, .1, 100);
  const target = new THREE.Vector3(0, .7, 0);
  const equipment = new Map();
  const pipes = new Map();
  const pickable = [];
  const annotation = document.createElement('span');
  annotation.className = 'facility-annotation';
  annotation.setAttribute('aria-hidden', 'true');
  host.append(annotation);
  let activeAsset;
  let azimuth = -.65;
  let radius = 23;
  let pointer;
  const material = color => new THREE.MeshStandardMaterial({ color, roughness: .72, metalness: .15 });
  const solid = (geometry, surface, position, id) => {
    const item = new THREE.Mesh(geometry, surface);
    item.position.copy(position);
    scene.add(item);
    if (id) {
      item.userData.asset = id;
      pickable.push(item);
    }
    return item;
  };
  function beam(from, to, surface, diameter = .12, id) {
    const direction = to.clone().sub(from);
    if (direction.lengthSq() < .00001) return;
    const item = solid(new THREE.CylinderGeometry(diameter, diameter, direction.length(), 8), surface,
      from.clone().lerp(to, .5), id);
    item.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  }
  const ambient = new THREE.HemisphereLight(0xe0efff, 0x617183, 2.7);
  scene.add(ambient);
  const key = new THREE.DirectionalLight(0xffead0, 2.8);
  key.position.set(-7, 10, 6);
  scene.add(key);
  const floor = material(0x51667d);
  const tile = material(0x22364c);
  const conduit = material(0x7c8ea4);
  solid(new THREE.BoxGeometry(23, .2, 13), floor, new THREE.Vector3(0, -.13, 0));
  solid(new THREE.BoxGeometry(10, .03, 5.8), tile, new THREE.Vector3(4.8, -.01, -3));
  solid(new THREE.BoxGeometry(10, .03, 4.6), tile, new THREE.Vector3(4.8, -.01, 3.6));
  const grid = new THREE.GridHelper(22, 22, 0x889cb2, 0x627b95);
  grid.material.transparent = true;
  grid.material.opacity = .24;
  grid.scale.z = .57;
  scene.add(grid);
  for (const x of [-10, .5, 10]) {
    for (const z of [-6, 5.9]) beam(new THREE.Vector3(x, 0, z), new THREE.Vector3(x, 5.2, z), conduit, .12);
  }
  for (const x of [-10, .5, 10]) beam(new THREE.Vector3(x, 5.2, -6), new THREE.Vector3(x, 5.2, 5.9), conduit, .1);

  for (const node of nodes) {
    const position = world(node.at);
    const surface = material(0x99bad2);
    equipment.set(node.id, surface);
    if (node.id === 'source') {
      solid(new THREE.BoxGeometry(2.4, .85, 1.65), surface, position.clone().add(new THREE.Vector3(0, .42, 0)), node.id);
      for (const x of [-.65, .65]) {
        solid(new THREE.CylinderGeometry(.38, .38, .14, 16), conduit,
          position.clone().add(new THREE.Vector3(x, .92, 0)), node.id);
      }
    } else if (!node.demand) {
      solid(new THREE.BoxGeometry(.65, .52, .72), surface, position, node.id);
      beam(position.clone().setY(.2), position, conduit, .055);
    } else if (node.id === 'wash') {
      solid(new THREE.CylinderGeometry(.58, .58, 1.6, 18), surface, position.clone().add(new THREE.Vector3(0, .8, 0)), node.id);
      solid(new THREE.BoxGeometry(1.9, .16, 1.3), conduit, position.clone().add(new THREE.Vector3(0, .08, 0)), node.id);
    } else {
      const size = node.id === 'line' ? [2.8, .65, 1.2] : [2.25, 1.65, 1.55];
      solid(new THREE.BoxGeometry(...size), surface, position.clone().add(new THREE.Vector3(0, size[1] / 2, 0)), node.id);
      solid(new THREE.BoxGeometry(.9, .32, 1.58), tile, position.clone().add(new THREE.Vector3(.25, size[1] * .76, 0)), node.id);
    }

    if (!node.upstream) continue;
    const pipe = material(colors.cooling);
    pipes.set(node.id, pipe);
    const route = routeFor(node).map(world);
    for (let index = 1; index < route.length; index += 1) {
      beam(route[index - 1], route[index], pipe, .11);
      solid(new THREE.SphereGeometry(.12, 8, 6), pipe, route[index]);
    }
  }
  const tray = material(colors.tray);
  const [trayStart, trayEnd] = crossing.tray.map(world);
  beam(trayStart, trayEnd, tray, .14, 'crossing');
  for (const z of [trayStart.z, trayEnd.z]) beam(new THREE.Vector3(trayStart.x, trayStart.y, z), new THREE.Vector3(trayStart.x, 5.2, z), conduit, .045);

  function paint() {
    if (host.clientWidth === 0 || host.clientHeight === 0) return;
    const width = host.clientWidth;
    const height = host.clientHeight;
    const pixels = renderer.getPixelRatio();
    if (canvas.width !== Math.floor(width * pixels) || canvas.height !== Math.floor(height * pixels)) {
      renderer.setSize(width, height, false);
    }
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    camera.position.set(Math.sin(azimuth) * radius, radius * .62, Math.cos(azimuth) * radius);
    camera.lookAt(target.clone().setY(elevation / 4));
    renderer.render(scene, camera);
    const anchor = activeAsset === 'crossing' ? world(crossing.tray[0]) : world(nodes.find(node => node.id === activeAsset)?.at ?? crossing.tray[0]);
    anchor.y += .7;
    anchor.project(camera);
    const left = (anchor.x + 1) / 2 * 100;
    const top = (1 - anchor.y) / 2 * 100;
    annotation.hidden = left < 5 || left > 95 || top < 8 || top > 96;
    annotation.style.left = Math.min(85, Math.max(15, left)) + '%';
    annotation.style.top = top + '%';
    annotation.textContent = activeAsset === 'crossing' ? 'Crossing A' : nodes.find(node => node.id === activeAsset)?.label ?? '';
    canvas.dataset.drawCalls = renderer.info.render.calls;
    canvas.dataset.triangles = renderer.info.render.triangles;
  }
  const observer = new ResizeObserver(paint);
  observer.observe(host);
  canvas.addEventListener('pointerdown', event => {
    pointer = { x: event.clientX, y: event.clientY, azimuth };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!pointer || Math.abs(pointer.x - event.clientX) < 5) return;
    azimuth = pointer.azimuth + (pointer.x - event.clientX) * .012;
    paint();
  });
  canvas.addEventListener('pointercancel', () => { pointer = null; });
  canvas.addEventListener('pointerup', event => {
    const down = pointer;
    pointer = null;
    if (!down || Math.hypot(down.x - event.clientX, down.y - event.clientY) > 7) return;
    const bounds = canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(
      (event.clientX - bounds.left) / bounds.width * 2 - 1,
      1 - (event.clientY - bounds.top) / bounds.height * 2
    ), camera);
    const hit = ray.intersectObjects(pickable)[0];
    if (hit) select(hit.object.userData.asset);
  });
  function update(status, active) {
    activeAsset = active;
    const selection = status.find(node => node.id === (active === 'crossing' ? crossing.asset : active));
    const selectedPath = new Set(selection?.path.map(node => node.id));
    for (const node of status) {
      const activePipe = selectedPath.has(node.id);
      const color = activePipe ? colors.selected : colors.cooling;
      const pipe = pipes.get(node.id);
      if (pipe) pipe.color.setHex(node.supplied ? color : colors.offline);
      const asset = equipment.get(node.id);
      asset.color.setHex(node.id === active ? colors.selected : node.supplied ? 0x99bad2 : colors.offline);
    }
    tray.color.setHex(active === 'crossing' ? colors.tray : 0xb68c57);
    paint();
  }
  return {
    update, paint,
    orbit(direction) { azimuth += direction * .4; paint(); },
    zoom(direction) { radius = Math.min(33, Math.max(13, radius + direction * 4)); paint(); },
    reset() { azimuth = -.65; radius = 23; paint(); },
    dispose() {
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', onLoss);
      const surfaces = new Set();
      scene.traverse(item => {
        item.geometry?.dispose();
        if (item.material) surfaces.add(item.material);
      });
      surfaces.forEach(surface => surface.dispose());
      renderer.dispose();
      canvas.remove();
      annotation.remove();
    }
  };
}
