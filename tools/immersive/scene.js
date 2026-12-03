import {
  ACESFilmicToneMapping, BoxGeometry, Color, CylinderGeometry, DirectionalLight,
  HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, OrthographicCamera, Raycaster, Scene, SphereGeometry, Vector2, Vector3,
  WebGLRenderer
} from 'three';

const v = (x, y, z) => new Vector3(x, y, z);
const up = v(0, 1, 0);
const rad = Math.PI / 180;
const palette = {
  slab: 0x697d8b, concrete: 0xadb5b7, seam: 0x85949b, epoxy: 0x84999e,
  blueFloor: 0x5d7e8d, aisle: 0xc0a252, yellow: 0xf4bc45, white: 0xe4e9e7,
  panel: 0xd6e3de, steel: 0x687d86, iron: 0x294352, rubber: 0x1f2f38,
  orange: 0xef7b35, teal: 0x268984, glass: 0x80b7c5, screen: 0x163946,
  green: 0x9cf3c0, vents: 0x536975, red: 0xd96843, parcel: 0xc69861,
  frame: 0x486678, wall: 0xa8bbc2, sky: 0xa9cbd6, door: 0x718b97
};

function makeFactory(scene, model) {
  const solid = new BoxGeometry(1, 1, 1);
  const cylinder = new CylinderGeometry(.5, .5, 1, 12);
  const round = new SphereGeometry(.5, 10, 6);
  const transform = new Object3D();
  const batches = new Map();
  const objects = [];
  const paint = Object.fromEntries(Object.entries(palette).map(([key, color]) => [
    key, new MeshStandardMaterial({ color, roughness: key === 'screen' ? .32 : .76,
      metalness: ['steel','iron','vents','frame'].includes(key) ? .32 : .04 })
  ]));
  let assetId = null;
  let ox = 0, oy = 0, oz = 0;
  function part(geometry, surface, x, y, z, sx, sy, sz, rotation = 0, direction) {
    transform.position.set(x + ox, y + oy, z + oz);
    transform.scale.set(sx, sy, sz);
    transform.rotation.set(0, rotation, 0);
    if (direction) transform.quaternion.setFromUnitVectors(up, direction);
    transform.updateMatrix();
    let bySurface = batches.get(geometry);
    if (!bySurface) batches.set(geometry, bySurface = new Map());
    let items = bySurface.get(surface);
    if (!items) bySurface.set(surface, items = []);
    items.push({ matrix: new Matrix4().copy(transform.matrix), assetId });
  }
  const box = (m, x, y, z, w, h, d, turn) => part(solid, m, x, y, z, w, h, d, turn);
  const drum = (m,x,y,z,d,h) => part(cylinder,m,x,y,z,d,h,d);
  function rod(m, a, b, d) {
    const direction = new Vector3().subVectors(b, a);
    const length = direction.length();
    if (length < .0001) return;
    const middle = a.clone().lerp(b, .5);
    part(cylinder,m,middle.x,middle.y,middle.z,d,length,d,0,direction.normalize());
  }
  box('slab',0,-.39,0,model.site.width,.74,model.site.depth);
  box('concrete',0,-.045,0,26.86,.1,16.86);
  for (let x = -12; x <= 12; x += 3) box('seam',x,.009,0,.023,.008,16.8);
  for (let z = -6; z <= 6; z += 3) box('seam',0,.01,z,26.8,.008,.022);
  for (const zone of model.zones) {
    const [x,z,x2,z2] = zone.bounds;
    box(zone.id === 'aster:utilities' ? 'blueFloor' : 'epoxy',(x+x2)/2,.02,(z+z2)/2,x2-x,.018,z2-z);
    for (const edge of [z,z2]) box('white',(x+x2)/2,.034,edge,x2-x,.012,.025);
    for (const edge of [x,x2]) box('white',edge,.034,(z+z2)/2,.025,.012,z2-z);
  }
  for (const [x,z,x2,z2] of model.aisles) {
    box('aisle',(x+x2)/2,.044,(z+z2)/2,x2-x,.012,z2-z);
    if (x2-x > z2-z) {
      for (let start = x+.65; start < x2-.5; start += 1.35) box('white',start,.055,(z+z2)/2,.65,.01,.035);
    } else {
      for (let start = z+.65; start < z2-.5; start += 1.35) box('white',(x+x2)/2,.055,start,.035,.01,.65);
    }
  }

  // Open on the visitor side. Glazing and the partial roof establish the building envelope.
  for (const x of [-13.15,-8.75,-4.35,.05,4.45,8.85,13.15]) {
    box('frame',x,2.79,-8.18,.17,5.58,.30);
    box('steel',x,.14,-8.18,.43,.27,.57);
    box('frame',x,1.92,-7.97,.068,3.75,.08);
  }
  for (const x of [-13.15,-4.35,4.45,13.15]) {
    box('frame',x,2.78,8.05,.15,5.56,.23);
    box('steel',x,.15,8.05,.39,.29,.44);
    box('frame',x,5.5,-4.4,.19,.25,7.6);
    for (const z of [-7,-5,-3]) box('white',x,5.34,z,.55,.065,.13);
  }
  box('frame',0,5.57,-8.2,26.5,.22,.22);
  box('wall',0,.67,-8.39,26.48,1.35,.16);
  box('wall',0,4.93,-8.39,26.48,1.05,.16);
  for (let x = -12.6; x < 13.1; x += 2.2) box('sky',x+.55,2.8,-8.41,2.12,2.72,.11);
  for (const y of [1.45,2.28,3.32,4.2]) box('frame',0,y,-8.3,26.45,.065,.14);
  box('frame',-13.2,5.56,-4.22,.24,.24,8);
  box('frame',13.2,5.56,-4.22,.24,.24,8);
  box('wall',0,5.67,-7.6,26.65,.10,1.45);
  for (let x=-13; x<13.3; x+=.44) box('steel',x,5.74,-7.58,.035,.065,1.47);
  for (const z of [-6.8,-4.78]) {
    box('white',0,4.86,z,25.8,.07,.18);
    for (const x of [-12,-4,4,12]) rod('steel',v(x,4.86,z),v(x,5.63,z),.035);
  }
  box('wall',-13.21,1.8,5.03,.19,3.55,5.55);
  box('frame',-13.09,1.53,5.03,.16,2.98,3.23);
  for (let y=.25; y < 2.94; y+=.17) box('door',-12.99,y,5.03,.12,.145,2.92);
  for (const z of [3.35,6.7]) drum('yellow',-12.83,.43,z,.14,.85);
  for (let x=-12.4; x<-9.7; x+=.45) box('yellow',x,.05,7.67,.25,.02,.57,-.42);

  // High-wall air distribution and a service spine, as architectural context only.
  rod('steel',v(-12.8,4.68,-7.6),v(12.75,4.68,-7.6),.46);
  for (const x of [-12,-8,-4,0,4,8,12]) {
    rod('iron',v(x,4.68,-7.6),v(x,4.68,-6.7),.21);
    box('vents',x,4.68,-6.71,.30,.21,.13);
    box('yellow',x,4.68,-7.6,.064,.48,.48);
  }
  for (const x of [-13.12,13.12]) {
    box('wall',x,1.02,-5.18,.14,2.02,5.68);
    box('steel',x,2.05,-5.18,.19,.075,5.68);
  }
  for (const x of [-6.8,-5.38,-3.96]) {
    box('teal',x,.54,6.27,1.12,1.03,1.06);
    box('iron',x,1.07,6.27,1.14,.065,1.09);
    box('white',x,.71,6.81,.33,.095,.03);
  }
  for (const x of [2.66,10.6]) {
    box('iron',x,.10,-5.7,1.54,.15,1.49);
    box('panel',x,.53,-5.7,1.42,.77,1.35);
    box('teal',x,.95,-5.7,1.51,.085,1.44);
    box('steel',x,.58,-5.01,.47,.065,.045);
  }
  for (const x of [3.88,11.58]) {
    box('steel',x,.51,5.62,1.4,.14,.73);
    for (const side of [-1,1]) {
      box('iron',x+side*.47,.26,5.62,.085,.50,.5);
      box('parcel',x+side*.36,.77,5.65,.45,.35,.39);
    }
  }
  for (const x of [1.29,12.34]) for (let z=-6.55;z<.3;z+=1.1) box('yellow',x,.054,z,.068,.012,.55);
  for (const x of [3.54,6.6,9.58]) for (let stripe=0;stripe<5;stripe++) box('white',x+stripe*.16,.06,1.24,.066,.012,.70);

  function console(x,z,height=1.25) {
    box('iron',x,.14,z,.43,.24,.38);
    box('steel',x,height/2,z,.15,height,.16);
    box('panel',x,height,z,.5,.46,.23);
    box('screen',x,height+.075,z+.122,.33,.17,.024);
    box('green',x,height+.077,z+.14,.21,.025,.01);
    drum('red',x-.13,height+.23,z,.074,.10);
  }
  function skid(w,d) {
    box('iron',0,.17,0,w,.26,d);
    for (const x of [-w*.39,w*.39]) for (const z of [-d*.34,d*.34]) box('rubber',x,.055,z,.25,.11,.23);
  }
  function conveyor(x,z,length,width,y) {
    for (const side of [-1,1]) {
      box('teal',x,y,z+side*width/2,length,.18,.09);
      for (const end of [-1,1]) box('steel',x+end*length*.40,y/2,z+side*width*.4,.10,y,.10);
    }
    for (let dx=-length/2+.14; dx<length/2; dx+=.128) rod('steel',v(x+dx,y+.03,z-width/2),v(x+dx,y+.03,z+width/2),.077);
  }
  for (const asset of model.assets) {
    [ox,oy,oz] = asset.at;
    assetId = asset.id;
    switch (asset.shape) {
      case 'chiller':
        skid(2.94,1.87);
        box('panel',0,.84,0,2.77,1.24,1.76);
        box('iron',0,1.49,0,2.81,.12,1.8);
        for (const x of [-.88,0,.88]) {
          drum('rubber',x,1.57,0,.7,.08);
          for (let blade=0; blade<6; blade++) box('steel',x,1.62,0,.59,.025,.072,blade*Math.PI/6);
          drum('orange',x,1.632,0,.12,.045);
        }
        for (let y=.43; y<=1.28; y+=.08) box('vents',0,y,.896,2.46,.043,.027);
        for (const x of [-1.3,.0,1.3]) box('panel',x,.86,.93,.085,1.09,.045);
        console(-1.57,.56,1.08);
        break;
      case 'header':
        box('steel',0,-.41,0,.34,.76,.36);
        box('iron',0,-.81,0,.54,.14,.51);
        box('panel',0,-.18,0,.54,.45,.49);
        box('teal',0,-.11,.26,.22,.13,.052);
        break;
      case 'cnc':
        skid(3.28,2.08);
        box('panel',0,1.18,0,3.2,1.95,1.96);
        box('iron',0,1.89,0,3.25,.14,2.015);
        box('steel',.07,1.23,1.015,1.92,1.38,.08);
        for (const x of [-.4,.56]) {
          box('iron',x,1.29,1.069,.91,1.19,.07);
          box('glass',x,1.45,1.112,.69,.69,.028);
          box('frame',x,1.17,1.143,.68,.06,.025);
          box('white',x+.26,1.17,1.15,.04,.26,.064);
        }
        box('teal',0,.5,1.048,3.07,.21,.075);
        for (let y=.74; y<1.47; y+=.09) box('vents',-1.32,y,1.02,.27,.039,.04);
        console(1.43,1.14,1.42);
        drum('green',1.36,2.24,.66,.13,.19);
        drum('iron',1.36,2.075,.66,.077,.18);
        break;
      case 'wash':
        skid(2.69,1.52);
        drum('steel',-.48,.96,0,1.15,1.28);
        part(round,'panel',-.48,1.59,0,1.15,.44,1.15);
        drum('iron',-.48,1.84,0,.35,.14);
        for (const y of [.58,1.44]) drum('panel',-.48,y,0,1.19,.053);
        box('panel',.72,.91,-.18,.83,1.15,.95);
        box('teal',.72,1.04,.31,.61,.34,.05);
        box('screen',.72,1.07,.347,.34,.13,.029);
        for (const x of [.25,.93]) {
          rod('teal',v(x,.43,.61),v(x,1.65,.61),.13);
          rod('steel',v(x,1.65,.61),v(-.37,1.65,.61),.13);
          drum('orange',x,.9,.62,.24,.08);
        }
        break;
      case 'line':
        conveyor(0,-.62,5.98,.85,.72);
        conveyor(1.85,.55,2.35,.81,.78);
        box('frame',-1.26,.36,.56,1.52,.58,1.1);
        drum('iron',-1.26,.72,.58,.78,.17);
        drum('orange',-1.26,.9,.58,.54,.38);
        const shoulder = v(-1.26,1.03,.58);
        const elbow = v(-1.66,1.95,.48);
        const wrist = v(-.75,2.19,-.28);
        rod('orange',shoulder,elbow,.34);
        rod('orange',elbow,wrist,.245);
        rod('iron',wrist,v(-.73,1.71,-.43),.12);
        for (const p of [shoulder,elbow,wrist]) part(round,'iron',p.x,p.y,p.z,.34,.28,.31);
        for (const x of [-2.8,.16]) for (const z of [-1.16,1.24]) {
          box('yellow',x,.91,z,.069,1.78,.069);
          box('rubber',x,.064,z,.21,.12,.18);
        }
        for (const z of [-1.16,1.24]) {
          for (const y of [.28,1.47,1.8]) box('yellow',-1.32,y,z,2.94,.045,.044);
          for (let x=-2.79; x<.16; x+=.155) box('iron',x,.87,z,.019,1.2,.021);
        }
        box('iron',2.4,.6,1.13,.47,.97,.46);
        console(2.66,1.26,1.22);
        for (const [x,z] of [[-2.42,-.62],[.76,-.62],[2.07,.5]]) {
          box('parcel',x,.92,z,.40,.34,.32);
          box('white',x,1.103,z,.076,.021,.32);
        }
        break;
      case 'rack':
        for (const x of [-2.38,0,2.38]) for (const z of [-.77,.77]) box('teal',x,1.23,z,.11,2.45,.13);
        for (const y of [.25,1.08,1.92]) {
          box('orange',0,y,0,4.82,.12,1.67);
          for (const x of [-1.78,-.63,.57,1.73]) {
            box('parcel',x,y+.25,0,.81,.37,1.12);
            box('white',x,y+.44,0,.092,.031,1.12);
          }
        }
        break;
      case 'compressor':
      case 'switchgear':
        extraEquipment(asset.shape, { box, drum, console, skid });
        break;
    }
  }
  for (const [geometry, surfaces] of batches) {
    for (const [key, items] of surfaces) {
      const mesh = new InstancedMesh(geometry,paint[key],items.length);
      for (let i=0; i<items.length; i++) mesh.setMatrixAt(i,items[i].matrix);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.ids = items.map(item=>item.assetId);
      mesh.computeBoundingSphere();
      objects.push(mesh);
      scene.add(mesh);
    }
  }
  return { objects, cylinder, round, solid };
}

function extraEquipment(shape, { box, drum, console, skid }) {
  if (shape === 'compressor') {
    skid(2.3,1.57);
    box('teal',-.16,.9,-.1,1.83,1.34,1.4);
    for (let y=.45;y<1.45;y+=.09) box('iron',-.26,y,.62,1.2,.037,.041);
    drum('steel',.82,1.03,-.28,.59,1.64);
    drum('yellow',.82,1.884,-.28,.24,.091);
    console(.77,.68,1.12);
  } else {
    skid(2.35,1.08);
    for (const x of [-.77,0,.77]) {
      box('panel',x,1.11,0,.73,1.91,1.03);
      box('iron',x,1.57,.528,.46,.37,.027);
      box('green',x-.09,1.60,.55,.078,.044,.01);
      box('steel',x+.23,.92,.54,.042,.23,.06);
    }
  }
}

export function createScene(host, model, onPick, onLoss) {
  let renderer;
  let observer;
  let visibility;
  let frame = 0;
  let disposed = false;
  let canvas;
  let badge;
  const elevationLabels = [];
  const controller = new AbortController();
  const scene = new Scene();
  const camera = new OrthographicCamera(-18,18,10,-10,.1,120);
  let visible = true;
  let angle = -.42, pitch = .62, scale = 1;
  let target = v(0,1.12,0);
  let active;
  const vector = new Vector3();
  function dispose() {
    disposed = true;
    controller.abort();
    cancelAnimationFrame(frame);
    observer?.disconnect();
    visibility?.disconnect();
    const geometries = new Set();
    const materials = new Set();
    scene.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      if (node.material) materials.add(node.material);
      if (node.isInstancedMesh || node.isLight) node.dispose?.();
    });
    geometries.forEach(item => item.dispose());
    materials.forEach(item => item.dispose());
    renderer?.dispose();
    renderer?.forceContextLoss();
    canvas?.remove();
    badge?.remove();
    elevationLabels.forEach(label=>label.remove());
  }
  try {
    renderer = new WebGLRenderer({antialias:true,alpha:false,powerPreference:'default'});
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.29;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden','true');
    badge = document.createElement('span');
    badge.setAttribute('aria-hidden','true');
    badge.className = 'scene-label';
    host.append(canvas,badge);
    const sunlight = new DirectionalLight(0xffead5,2.6);
    sunlight.position.set(-12,20,9);
    sunlight.castShadow = true;
    sunlight.shadow.camera.left = sunlight.shadow.camera.bottom = -21;
    sunlight.shadow.camera.right = sunlight.shadow.camera.top = 21;
    sunlight.shadow.camera.far = 62;
    sunlight.shadow.mapSize.set(1024,1024);
    sunlight.shadow.normalBias = .065;
    const rim = new DirectionalLight(0xa5dfff,1.35);
    rim.position.set(6,7,-13);
    scene.add(new HemisphereLight(0xdff4ff,0x73716e,1.8),sunlight,rim);
    const { objects, cylinder, round, solid } = makeFactory(scene, model);
    const pipes = new Map();
    const offline = new MeshBasicMaterial({color:0x5b4e59});
    const reference = new MeshBasicMaterial({color:0xf6be62});
    const indicator = new MeshBasicMaterial({color:0xffe89c});
    const pipeColors = {cooling:0x398eff,air:0x37d9b4,power:0xf5b958};
    function segment(a,b,material,diameter,geometry = cylinder) {
      const direction = new Vector3().subVectors(b,a);
      if (direction.lengthSq()<.000001) return null;
      const mesh = new Mesh(geometry,material);
      mesh.position.copy(a).lerp(b,.5);
      mesh.scale.set(diameter,direction.length(),diameter);
      mesh.quaternion.setFromUnitVectors(up,direction.normalize());
      scene.add(mesh);
      return mesh;
    }
    const trayParts = [];
    const selectedMarker = v(...model.byId[model.selection.crossing].at);
    let showElevation = false;
    const [trayA,trayB] = model.tray.map(point=>v(...point));
    const rail = new MeshStandardMaterial({color:0xce9d54,roughness:.66,metalness:.32});
    for (const x of [-.18,.18]) {
      const from = trayA.clone().add(v(x,0,0));
      const to = trayB.clone().add(v(x,0,0));
      trayParts.push(segment(from,to,rail,.09,solid));
    }
    for (let z=trayA.z; z<=trayB.z+.01; z+=.27) trayParts.push(segment(v(trayA.x-.19,trayA.y,z),v(trayA.x+.19,trayA.y,z),rail,.045,solid));
    const mark = new Mesh(round, reference);
    mark.scale.setScalar(.26);
    mark.position.set(...model.byId[model.selection.crossing].at);
    scene.add(mark);
    const dimension = [];
    for (let y=selectedMarker.y+.14; y<trayA.y; y+=.20) {
      dimension.push(segment(v(selectedMarker.x,y,selectedMarker.z),v(selectedMarker.x,y+.09,selectedMarker.z),reference,.08));
    }
    for (const height of [trayA.y,selectedMarker.y]) {
      const label=document.createElement('span');
      label.className='scene-label scene-level';
      label.setAttribute('aria-hidden','true');
      label.textContent=height.toFixed(2)+' m';
      host.append(label);
      elevationLabels.push(label);
    }
    const focus = new Mesh(solid, indicator);
    scene.add(focus);
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      if (!disposed) onLoss();
    }, { signal:controller.signal });
    function paint() {
      frame = 0;
      const width = host.clientWidth, height = host.clientHeight;
      if (disposed || !visible || document.hidden || !width || !height) return;
      const aspect = width/height;
      const wide = Math.max(18.6,10.1*aspect)*scale;
      camera.left = -wide;
      camera.right = wide;
      camera.top = wide/aspect;
      camera.bottom = -wide/aspect;
      camera.updateProjectionMatrix();
      const radius = 43;
      camera.position.set(Math.sin(angle)*Math.cos(pitch)*radius,Math.sin(pitch)*radius,Math.cos(angle)*Math.cos(pitch)*radius).add(target);
      camera.lookAt(target);
      const pixels = Math.min(window.devicePixelRatio, width<720 ? 1.25 : 1.5);
      if (renderer.getPixelRatio() !== pixels) renderer.setPixelRatio(pixels);
      if(canvas.width!==Math.floor(width*pixels) || canvas.height!==Math.floor(height*pixels)) renderer.setSize(width,height,false);
      renderer.setClearColor(getComputedStyle(host).getPropertyValue('--scene-backdrop').trim() || '#b6ced5');
      renderer.render(scene,camera);
      function positionLabel(label, at) {
        at.project(camera);
        label.hidden = Math.abs(at.x)>.89 || Math.abs(at.y)>.88;
        label.style.left = (at.x+1)*50+'%';
        label.style.top = (1-at.y)*50+'%';
      }
      if (active) {
        vector.set(...active.at);
        vector.y += active.size[1]+.4;
        positionLabel(badge,vector);
        if (showElevation) badge.hidden=true;
        badge.textContent = active.tag;
      }
      elevationLabels.forEach((label,index)=>{
        label.hidden=!showElevation;
        if (showElevation) positionLabel(label,selectedMarker.clone().setY(index===0?trayA.y:selectedMarker.y));
      });
      canvas.dataset.drawCalls = renderer.info.render.calls;
      canvas.dataset.triangles = renderer.info.render.triangles;
      canvas.dataset.geometries = renderer.info.memory.geometries;
      canvas.dataset.textures = renderer.info.memory.textures;
      canvas.dataset.frames = String(Number(canvas.dataset.frames ?? 0)+1);
    }
    function requestPaint() {
      if (!frame && !disposed && visible && !document.hidden) frame = requestAnimationFrame(paint);
    }
    observer = new ResizeObserver(requestPaint);
    observer.observe(host);
    visibility = new IntersectionObserver(([entry])=>{
      visible = entry.isIntersecting;
      if (visible) requestPaint();
    });
    visibility.observe(host);
    document.addEventListener('visibilitychange',requestPaint,{signal:controller.signal});
    const theme = new MutationObserver(requestPaint);
    theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    controller.signal.addEventListener('abort',()=>theme.disconnect(),{once:true});
    const ray = new Raycaster();
    let pointer;
    canvas.addEventListener('pointerdown',event=>{
      if (!event.isPrimary || event.button!==0) return;
      pointer = { x:event.clientX,y:event.clientY,angle,pitch };
      canvas.setPointerCapture(event.pointerId);
    },{signal:controller.signal});
    canvas.addEventListener('pointermove',event=>{
      if (!pointer || !event.isPrimary || event.pointerType==='touch') return;
      const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y;
      if (Math.hypot(dx,dy)<5) return;
      angle=pointer.angle-dx*.009;
      pitch=Math.min(1.30,Math.max(.16,pointer.pitch+dy*.006));
      requestPaint();
    },{signal:controller.signal});
    canvas.addEventListener('pointercancel',()=>{pointer=null;},{signal:controller.signal});
    canvas.addEventListener('pointerup',event=>{
      if (!pointer || !event.isPrimary) return;
      const movement = Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y);
      pointer=null;
      if(movement>8) return;
      const rect=canvas.getBoundingClientRect();
      ray.setFromCamera(new Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2),camera);
      const hit = ray.intersectObjects(trayParts[0].visible ? [...objects,...trayParts] : objects)[0];
      const key = trayParts.includes(hit?.object) ? model.selection.crossing : hit?.object.userData.ids?.[hit.instanceId];
      if (key) onPick(key);
    },{signal:controller.signal});
    function update({layer,result,path,active: key}) {
      active = model.byId[key];
      for (const entry of pipes.values()) {
        entry.nodes.forEach(node=>node.visible=false);
        entry.dashes.visible=false;
      }
      for (const edge of result.edges) {
        if (layer === 'floor') break;
        let entry = pipes.get(edge.id);
        if (!entry) {
          const surface = new MeshBasicMaterial();
          const points = edge.points.map(point=>v(...point));
          const nodes = points.slice(1).map((end,index)=>segment(points[index],end,surface,.127)).filter(Boolean);
          const sections = [];
          for (let index=1; index<points.length; index++) {
            const start=points[index-1], end=points[index];
            const length=start.distanceTo(end);
            for (let offset=0;offset<length-.005;offset+=.46) {
              sections.push([start.clone().lerp(end,offset/length),start.clone().lerp(end,Math.min(offset+.29,length)/length)]);
            }
          }
          const dashes=new InstancedMesh(cylinder,offline,sections.length);
          const transform=new Object3D();
          sections.forEach(([a,b],index)=>{
            const direction=b.clone().sub(a);
            transform.position.copy(a).lerp(b,.5);
            transform.scale.set(.125,direction.length(),.125);
            transform.quaternion.setFromUnitVectors(up,direction.normalize());
            transform.updateMatrix();
            dashes.setMatrixAt(index,transform.matrix);
          });
          scene.add(dashes);
          entry={nodes,dashes,surface};
          pipes.set(edge.id,entry);
        }
        entry.surface.color.setHex(path.has(edge.to) ? pipeColors[layer] : new Color(pipeColors[layer]).multiplyScalar(.53).getHex());
        const diameter=path.has(edge.to)?.164:.116;
        for (const node of entry.nodes) {
          node.visible=edge.supplied;
          node.scale.x=node.scale.z=diameter;
        }
        entry.dashes.visible=!edge.supplied;
      }
      trayParts.forEach(part=>part.visible=layer==='cooling');
      mark.visible=key===model.selection.crossing && layer==='cooling';
      if (!mark.visible) showElevation=false;
      dimension.forEach(part=>part.visible=showElevation);
      const [x,y,z] = active.at;
      const [w,,d] = active.size;
      focus.visible=w>1;
      focus.position.set(x,y+.075,z+d*.5+.19);
      focus.scale.set(Math.max(w,.4),.043,.055);
      requestPaint();
    }
    return {
      update,
      orbit(turn) { angle += turn*26*rad; requestPaint(); },
      elev(delta) { pitch = Math.max(.16,Math.min(1.30,pitch+delta*.16)); requestPaint(); },
      zoom(delta) { scale = Math.max(.27,Math.min(1.55,scale*delta)); requestPaint(); },
      focus(crossing) {
        showElevation = crossing && mark.visible;
        dimension.forEach(part=>part.visible=showElevation);
        target = v(...active.at);
        target.y += active.size[1]*.38;
        angle = crossing ? -.63 : -.47;
        pitch = crossing ? .24 : .47;
        scale = crossing ? .34 : .36;
        requestPaint();
      },
      reset() {
        showElevation=false;
        dimension.forEach(part=>part.visible=false);
        target = v(0,1.12,0); angle = -.42; pitch = .62; scale = 1;
        requestPaint();
      },
      dispose
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
