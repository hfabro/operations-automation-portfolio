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
  // No decorative production machinery or staging objects outside the admitted asset envelopes.
  for (const x of [1.29,12.34]) for (let z=-6.55;z<.3;z+=1.1) box('yellow',x,.054,z,.068,.012,.55);
  for (const x of [3.54,6.6,9.58]) for (let stripe=0;stripe<5;stripe++) box('white',x+stripe*.16,.06,1.24,.066,.012,.70);

  // All body meshes are authored in normalized envelope coordinates.
  for (const asset of model.assets) {
    [ox,oy,oz] = asset.at;
    assetId = asset.id;
    const [w,h,d] = asset.size;
    const B = (m,x,y,z,sx,sy,sz) => box(m,x*w,y*h,z*d,sx*w,sy*h,sz*d);
    const D = (m,x,y,z,diam,ht) => drum(m,x*w,y*h,z*d,diam*Math.min(w,d),ht*h);
    // Illustrative equipment surface details only, bounded by the admitted envelope.
    const detail = (m,x,y,z,sx,sy,sz) => {
      if(Math.abs(x)+sx/2>.500001 || Math.abs(z)+sz/2>.500001 || y-sy/2<-.000001 || y+sy/2>1.000001) throw Error('Illustrative detail outside asset envelope');
      B(m,x,y,z,sx,sy,sz);
    };
    const base = () => B('iron',0,.065,0,.96,.13,.96);
    const control = (x,z,y=.66) => {
      B('iron',x,y,z,.14,.25,.09);
      B('screen',x,y+.035,z+.05,.10,.115,.012);
      B('green',x-.035,y-.045,z+.05,.018,.027,.012);
      B('red',x+.035,y-.045,z+.05,.018,.027,.012);
    };
    switch (asset.shape) {
      case 'chiller':
        base();
        B('panel',0,.47,0,.94,.68,.91);
        B('iron',0,.84,0,.95,.08,.92);
        for (const x of [-.29,0,.29]) {
          D('rubber',x,.90,0,.34,.035);
          D('steel',x,.925,0,.27,.022);
          D('orange',x,.944,0,.055,.022);
          for(const z of [-.09,0,.09]) B('vents',x,.947,z,.15,.01,.015);
        }
        for(let y=.23;y<.77;y+=.065)B('vents',0,y,.467,.80,.027,.016);
        break;
      case 'header':
        box('steel',0,-.41,0,.34,.76,.36);
        box('iron',0,-.81,0,.54,.14,.51);
        box('panel',0,-.18,0,.54,.45,.49);
        box('teal',0,-.11,.26,.22,.13,.052);
        break;
      case 'laser':
        base();
        B('panel',0,.48,0,.95,.70,.90);
        B('iron',0,.85,0,.97,.09,.92);
        B('teal',-.13,.30,.463,.61,.10,.028);
        B('iron',-.13,.56,.464,.61,.39,.03);
        B('glass',-.13,.59,.482,.54,.28,.019);
        for(const x of [-.40,-.13,.14])B('frame',x,.59,.494,.014,.29,.01);
        B('steel',-.13,.39,.485,.54,.025,.018);
        B('panel',.355,.55,.455,.17,.48,.06);
        control(.355,.43,.65);
        for(let y=.24;y<.51;y+=.06)B('vents',.34,y,.492,.12,.022,.012);
        D('green',.39,.948,-.27,.045,.08);
        // Layered panel seams, trim, handles and nonfunctional hardware marks.
        for(const z of [-.225,.205]){
          detail('seam',-.477,.48,z,.008,.60,.35);
          detail('panel',-.482,.48,z,.009,.574,.325);
          detail('frame',-.489,.52,z+.119,.014,.105,.014);
          for(const yy of [.215,.745])for(const zz of [-.145,.145])
            detail('steel',-.490,yy,z+zz,.008,.012,.012);
        }
        for(const x of [-.435,.435])detail('steel',x,.898,0,.025,.009,.89);
        detail('frame',0,.898,-.438,.88,.009,.021);
        detail('steel',-.13,.187,.456,.62,.018,.010);
        detail('iron',-.432,.48,.465,.018,.24,.018);
        detail('steel',-.432,.48,.480,.015,.15,.018);
        detail('white',.345,.765,.487,.106,.025,.008);
        for(const yy of [.24,.72])detail('steel',.444,yy,.489,.012,.012,.009);
        break;
      case 'seam-weld':
        base();
        B('iron',-.25,.53,-.13,.27,.82,.64);
        B('panel',.06,.79,-.13,.70,.20,.63);
        B('teal',.05,.34,.05,.75,.14,.70);
        B('steel',.02,.43,.10,.65,.045,.64);
        B('orange',.06,.65,.04,.21,.16,.32);
        D('steel',.06,.53,.04,.23,.10);
        D('steel',.06,.45,.04,.23,.055);
        B('steel',.09,.49,.27,.39,.025,.20);
        for(const x of [-.40,.42])B('yellow',x,.52,.39,.025,.86,.035);
        B('glass',0,.67,-.39,.82,.47,.025);
        B('yellow',0,.91,.39,.87,.028,.035);
        control(.34,.30,.69);
        break;
      case 'assembly-bench':
        for(const x of [-.43,.43])for(const z of [-.39,.39])B('frame',x,.25,z,.055,.50,.06);
        B('steel',0,.53,0,.97,.08,.94);
        B('teal',0,.23,0,.89,.055,.82);
        B('iron',0,.82,-.40,.91,.30,.08);
        B('steel',0,.79,-.31,.91,.045,.21);
        for(const x of [-.32,-.12,.08,.28]){
          B('parcel',x,.85,-.31,.16,.09,.14);
          B('white',x,.86,-.23,.08,.022,.012);
        }
        B('frame',-.12,.62,.06,.46,.095,.52);
        B('white',-.12,.68,.06,.41,.025,.45);
        for(let x=-.30;x<.09;x+=.039)B('teal',x,.70,.06,.015,.035,.40);
        B('panel',.29,.66,.08,.27,.16,.40);
        B('iron',.29,.75,.08,.22,.025,.34);
        break;
      case 'thermal-test':
        base();
        B('panel',0,.49,0,.94,.75,.91);
        B('iron',0,.89,0,.95,.09,.92);
        B('steel',-.14,.53,.463,.62,.62,.03);
        B('iron',-.14,.57,.480,.51,.42,.02);
        B('glass',-.14,.57,.492,.43,.34,.012);
        B('white',.153,.51,.49,.025,.25,.019);
        B('teal',.32,.50,.463,.23,.61,.035);
        control(.32,.43,.69);
        for(let y=.23;y<.48;y+=.06)B('vents',.32,y,.492,.17,.022,.012);
        D('green',.36,.954,-.22,.046,.06);
        break;
      case 'rack':
        for(const x of [-.46,0,.46])for(const z of [-.43,.43])B('teal',x,.50,z,.024,.98,.045);
        for(const y of [.10,.43,.77]){
          B('orange',0,y,0,.96,.045,.94);
          for(const x of [-.36,-.12,.12,.36]){
            B('parcel',x,y+.095,0,.19,.13,.66);
            B('white',x,y+.11,.34,.09,.027,.012);
          }
        }
        break;
      case 'compressor':
        base();
        B('teal',-.11,.43,-.05,.70,.65,.81);
        for(let y=.24;y<.73;y+=.065)B('iron',-.15,y,.367,.50,.025,.015);
        D('steel',.335,.51,-.10,.29,.84);
        D('yellow',.335,.95,-.10,.12,.045);
        control(.17,.38,.60);
        for(const z of [-.24,.17]){
          detail('frame',-.463,.432,z,.009,.57,.32);
          detail('teal',-.469,.432,z,.008,.544,.296);
          detail('iron',-.476,.50,z+.107,.012,.095,.018);
          for(const yy of [.19,.67])for(const zz of [-.13,.13])
            detail('steel',-.476,yy,z+zz,.009,.015,.013);
        }
        for(const x of [-.405,.105])detail('frame',x,.463,.379,.023,.515,.015);
        for(const yy of [.205,.721])detail('steel',-.15,yy,.379,.51,.022,.013);
        detail('frame',-.15,.463,.381,.018,.49,.014);
        detail('white',-.28,.745,.365,.14,.025,.01);
        detail('iron',.335,.11,-.10,.22,.11,.31);
        D('iron',.335,.26,-.10,.30,.026);
        D('iron',.335,.76,-.10,.30,.026);
        break;
      case 'switchgear':
        base();
        for(const x of [-.32,0,.32]){
          B('panel',x,.51,0,.30,.87,.94);
          B('iron',x,.72,.48,.21,.15,.017);
          B('green',x-.06,.73,.494,.028,.022,.012);
          B('steel',x+.105,.43,.486,.018,.12,.016);
        }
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

export const sceneRevision = 'aster-hall-r2';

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
