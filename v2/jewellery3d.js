// STILL v2 concept: Interactive 3D Jewellery Studio showcase inside #jewellery.
// Displays STILL's 14K Gold-Filled & Sterling Silver permanent chains paired with
// STILL's real charm silhouettes (8-Point Star, Triangle, Minimalist Disc).
// Three.js r180, vendored locally. Zero network calls, zero tracking.
import * as T from './vendor/three-0.180.0.min.js';

const TAU = Math.PI * 2;

class Oval extends T.Curve {
  constructor(a, b) { super(); this.a = a; this.b = b; }
  getPoint(t, out = new T.Vector3()) {
    const s = t * TAU;
    return out.set(Math.cos(s) * this.a, Math.sin(s) * this.b, 0);
  }
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

function studioEnv(renderer) {
  // Bright balanced studio environment so both warm 14K gold and bright sterling silver gleam
  const room = new T.Scene();
  const add = (geo, color, power, pos, scale) => {
    const mat = new T.MeshBasicMaterial({
      color: new T.Color(color).multiplyScalar(power),
      side: T.BackSide
    });
    const m = new T.Mesh(geo, mat);
    m.position.set(...pos);
    m.scale.set(...scale);
    room.add(m);
  };
  const box = new T.BoxGeometry(1, 1, 1);
  add(new T.SphereGeometry(14, 24, 16), '#cec4b8', 0.88, [0, 0, 0], [1, 1, 1]);
  add(box, '#fffaf0', 9.0, [0, 8.5, 2.5], [8, 0.3, 5]);
  add(box, '#fff2dc', 7.2, [-8.5, 2.5, 3.5], [0.3, 6.5, 4]);
  add(box, '#f6f9ff', 7.0, [8.5, 3.5, 3.0], [0.3, 6.0, 5]);
  add(box, '#ffffff', 5.2, [1.5, 1.0, 10.5], [2.2, 5.5, 0.3]);
  add(box, '#241a10', 1.0, [-4.8, -0.5, 9.0], [1.4, 7.0, 0.3]);
  add(box, '#1b1d22', 1.0, [8.8, -3.2, -1.0], [0.3, 5.5, 6.0]);
  add(box, '#f5e7d2', 2.8, [0, -8.0, 3.5], [9, 0.3, 3.5]);

  const pm = new T.PMREMGenerator(renderer);
  const tex = pm.fromScene(room, 0.028).texture;
  pm.dispose();
  return tex;
}

// Gracefully draped closed permanent chain loop (bracelet, anklet, or necklace silhouette)
function makeDrapedChain({ count, a, b, wire, rx, ry, droop, wave, tiltX, tiltY, tiltZ, offset, material, detail }) {
  const geo = new T.TubeGeometry(new Oval(a, b), detail[0], wire, detail[1], true);
  const mesh = new T.InstancedMesh(geo, material, count);
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;

  const p = new T.Vector3(), q = new T.Vector3();
  const x = new T.Vector3(), n = new T.Vector3(), bi = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3();
  const m = new T.Matrix4();

  function at(th, out) {
    // Organic teardrop/draped loop curve
    const c = Math.cos(th), s = Math.sin(th);
    const stretch = s < 0 ? 1 + droop * (-s) : 1;
    const px = c * rx * (1 - 0.06 * Math.max(0, -s));
    const py = s * ry * stretch;
    const pz = wave * Math.sin(th * 2 + 0.5);
    return out.set(px, py, pz);
  }

  for (let i = 0; i < count; i++) {
    const th = ((i + 0.5) / count) * TAU;
    at(th, p);
    at(th + 0.015, q);
    x.subVectors(q, p).normalize();
    n.set(Math.cos(th), Math.sin(th), 0).normalize();
    bi.crossVectors(x, n).normalize();
    n.crossVectors(bi, x).normalize();
    const roll = (i % 2 ? 1 : -1) * (Math.PI * 0.25);
    y.copy(n).multiplyScalar(Math.cos(roll)).addScaledVector(bi, Math.sin(roll));
    z.crossVectors(x, y);
    m.makeBasis(x, y, z).setPosition(p);
    mesh.setMatrixAt(i, m);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.rotation.set(tiltX, tiltY, tiltZ);
  mesh.position.set(...offset);

  return { mesh, point: (th, out) => at(th, out) };
}

function starCharmGeometry() {
  // STILL's faceted 8-point star charm
  const v = [], rim = [], N = 16, depth = 0.045;
  for (let i = 0; i < N; i++) {
    const r = i % 2 ? 0.072 : (i % 4 === 0 ? 0.285 : 0.195);
    const s = (i / N) * TAU + Math.PI / 2;
    rim.push([Math.cos(s) * r, Math.sin(s) * r, 0]);
  }
  for (let i = 0; i < N; i++) {
    const p = rim[i], q = rim[(i + 1) % N];
    v.push(0, 0, depth, ...p, ...q, 0, 0, -depth, ...q, ...p);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

function triangleCharmGeometry() {
  // STILL's double-layered geometric triangle charm (echoing STILL's mountain/triangle bracelets)
  const tri = (r, K) => {
    const k = new K();
    for (let i = 0; i < 3; i++) {
      const s = Math.PI / 2 + (i * TAU) / 3;
      k[i ? 'lineTo' : 'moveTo'](Math.cos(s) * r, Math.sin(s) * r);
    }
    k.closePath();
    return k;
  };
  const outer = tri(0.24, T.Shape);
  outer.holes.push(tri(0.155, T.Path));
  const inner = tri(0.10, T.Shape);
  const g = new T.ExtrudeGeometry([outer, inner], {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.009,
    bevelSegments: 2
  });
  g.center();
  return g;
}

function discCharmGeometry() {
  // Minimalist bevelled circular disc medallion charm (NO diamonds, NO rings)
  const circle = new T.Shape();
  circle.absarc(0, 0, 0.215, 0, TAU, false);
  const g = new T.ExtrudeGeometry(circle, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.011,
    bevelSegments: 4,
    curveSegments: 40
  });
  g.center();
  return g;
}

export function start(canvas, { phone = false, onReady, onLost } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  const maxDpr = phone ? 1.25 : 1.5;
  let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  scene.environment = studioEnv(renderer);
  const camera = new T.PerspectiveCamera(28, 1, 0.1, 40);

  // Authentic STILL metals: 14K Gold-Filled & Sterling Silver
  const goldPrimary = new T.MeshStandardMaterial({ color: '#e4bc6e', metalness: 1.0, roughness: 0.18, envMapIntensity: 1.3 });
  const goldFine = new T.MeshStandardMaterial({ color: '#ecd196', metalness: 1.0, roughness: 0.15, envMapIntensity: 1.25 });
  const goldFacet = new T.MeshStandardMaterial({ color: '#e8c47a', metalness: 1.0, roughness: 0.24, flatShading: true, envMapIntensity: 1.4 });
  const goldSatin = new T.MeshStandardMaterial({ color: '#e3bb70', metalness: 1.0, roughness: 0.22, envMapIntensity: 1.35 });

  const silverPrimary = new T.MeshStandardMaterial({ color: '#cfd5de', metalness: 1.0, roughness: 0.16, envMapIntensity: 1.35 });
  const silverFine = new T.MeshStandardMaterial({ color: '#d8dee6', metalness: 1.0, roughness: 0.14, envMapIntensity: 1.32 });
  const silverFacet = new T.MeshStandardMaterial({ color: '#d3d9e2', metalness: 1.0, roughness: 0.22, flatShading: true, envMapIntensity: 1.42 });
  const silverSatin = new T.MeshStandardMaterial({ color: '#cbd2dc', metalness: 1.0, roughness: 0.2, envMapIntensity: 1.38 });

  const rig = new T.Group();
  scene.add(rig);

  const detail = phone ? [18, 6] : [26, 8];
  // Three gracefully layered permanent chain loops (54 + 58 + 50 = 162 links)
  // Front statement bracelet loop
  const frontChain = makeDrapedChain({
    count: 54, a: 0.068, b: 0.044, wire: 0.0135,
    rx: 0.92, ry: 0.88, droop: 0.16, wave: 0.04,
    tiltX: -0.34, tiltY: -0.22, tiltZ: 0.06,
    offset: [-0.04, 0.18, 0.14],
    material: goldPrimary, detail
  });
  // Sweeping companion necklace/anklet loop
  const midChain = makeDrapedChain({
    count: 58, a: 0.064, b: 0.036, wire: 0.0095,
    rx: 1.12, ry: 1.06, droop: 0.22, wave: 0.06,
    tiltX: -0.24, tiltY: 0.24, tiltZ: -0.14,
    offset: [0.16, 0.22, -0.06],
    material: goldFine, detail
  });
  // Delicate inner bracelet accent loop
  const innerChain = makeDrapedChain({
    count: 50, a: 0.056, b: 0.034, wire: 0.009,
    rx: 0.78, ry: 0.76, droop: 0.14, wave: 0.045,
    tiltX: -0.42, tiltY: -0.34, tiltZ: 0.18,
    offset: [-0.22, 0.12, -0.14],
    material: goldFine, detail
  });
  rig.add(frontChain.mesh, midChain.mesh, innerChain.mesh);

  // Centerpiece dangling charm hanging from a delicate jump ring on frontChain
  const charmPivot = new T.Group();
  const jumpRing = new T.Mesh(new T.TorusGeometry(0.048, 0.0095, 8, 24), goldPrimary);
  jumpRing.position.y = -0.046;
  jumpRing.rotation.y = 0.85;
  jumpRing.castShadow = true;
  charmPivot.add(jumpRing);

  const starMesh = new T.Mesh(starCharmGeometry(), goldFacet);
  starMesh.position.y = -0.34;
  starMesh.castShadow = true;

  const triMesh = new T.Mesh(triangleCharmGeometry(), goldSatin);
  triMesh.position.y = -0.29;
  triMesh.castShadow = true;
  triMesh.visible = false;

  // Minimalist disc with a delicate recessed border ring
  const discGroup = new T.Group();
  discGroup.position.y = -0.29;
  const discBody = new T.Mesh(discCharmGeometry(), goldSatin);
  discBody.castShadow = true;
  const discRim = new T.Mesh(new T.TorusGeometry(0.165, 0.007, 8, 36), goldPrimary);
  discRim.position.z = 0.022;
  const discRimBack = discRim.clone();
  discRimBack.position.z = -0.022;
  discGroup.add(discBody, discRim, discRimBack);
  discGroup.visible = false;

  const charmBody = new T.Group();
  charmBody.add(starMesh, triMesh, discGroup);
  charmPivot.add(charmBody);
  scene.add(charmPivot);

  // Soft studio backdrop shadow receiver
  const wall = new T.Mesh(
    new T.PlaneGeometry(10, 10),
    new T.ShadowMaterial({ color: '#4c3518', opacity: 0.11 })
  );
  wall.position.z = -1.1;
  wall.receiveShadow = true;
  scene.add(wall);

  const key = new T.DirectionalLight('#fff8ee', 0.95);
  key.position.set(-1.6, 2.8, 5.5);
  key.castShadow = true;
  key.shadow.mapSize.set(phone ? 512 : 1024, phone ? 512 : 1024);
  Object.assign(key.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 1, far: 12 });
  key.shadow.radius = 7;
  key.shadow.bias = -0.0005;
  scene.add(key);

  const rim = new T.DirectionalLight('#ffffff', 0.55);
  rim.position.set(2.8, 1.5, -2.5);
  scene.add(rim);

  // ---- state
  let currentMetal = 'gold';
  let currentCharm = 'star';
  let clock = 0, spinBoost = 0;
  let px = 0, py = 0, tx = 0, ty = 0;
  const anchor = new T.Vector3();

  function applyMetal(metal) {
    currentMetal = metal;
    if (metal === 'silver') {
      frontChain.mesh.material = silverPrimary;
      midChain.mesh.material = silverFine;
      innerChain.mesh.material = silverFine;
      jumpRing.material = silverPrimary;
      starMesh.material = silverFacet;
      triMesh.material = silverSatin;
      discBody.material = silverSatin;
      discRim.material = discRimBack.material = silverPrimary;
    } else if (metal === 'mixed') {
      frontChain.mesh.material = goldPrimary;
      midChain.mesh.material = silverPrimary;
      innerChain.mesh.material = silverFine;
      jumpRing.material = goldPrimary;
      starMesh.material = goldFacet;
      triMesh.material = goldSatin;
      discBody.material = goldSatin;
      discRim.material = discRimBack.material = silverPrimary;
    } else {
      frontChain.mesh.material = goldPrimary;
      midChain.mesh.material = goldFine;
      innerChain.mesh.material = goldFine;
      jumpRing.material = goldPrimary;
      starMesh.material = goldFacet;
      triMesh.material = goldSatin;
      discBody.material = goldSatin;
      discRim.material = discRimBack.material = goldPrimary;
    }
    spinBoost = 1.0;
    if (!raf) draw(0);
  }

  function applyCharm(charm) {
    currentCharm = charm;
    starMesh.visible = charm === 'star';
    triMesh.visible = charm === 'triangle';
    discGroup.visible = charm === 'disc';
    spinBoost = 1.15;
    if (!raf) draw(0);
  }

  function draw(dt) {
    if (spinBoost > 0) spinBoost = Math.max(0, spinBoost - dt * 1.9);
    const turn = Math.sin(clock * 0.42) * 0.24 + px * 0.42;
    rig.rotation.set(py * 0.16, turn, Math.sin(clock * 0.28) * 0.04);
    rig.position.y = Math.sin(clock * 0.55) * 0.025;
    rig.updateMatrixWorld(true);

    frontChain.point(-Math.PI / 2, anchor);
    frontChain.mesh.localToWorld(anchor);
    charmPivot.position.copy(anchor);
    charmPivot.rotation.z = -px * 0.16 + Math.sin(clock * 0.85) * 0.04;
    charmBody.rotation.y = 0.28 + Math.sin(clock * 0.65) * 0.36 + spinBoost * Math.PI * 0.85;

    renderer.render(scene, camera);
  }

  function size() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(1.50 / half, 1.40 / (half * camera.aspect));
    camera.position.set(0, 0.03, dist);
    camera.lookAt(0, 0.0, 0);
    camera.updateProjectionMatrix();
  }

  // ---- loop: pauses completely when off-screen or when tab is hidden
  let raf = 0, last = 0, onScreen = false;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const raw = last ? now - last : 16;
    last = now;
    const dt = Math.min(raw / 1000, 1 / 24);
    clock += dt;
    px += (tx - px) * 0.06;
    py += (ty - py) * 0.06;
    draw(dt);
  }
  function play() {
    if (!raf && onScreen && !document.hidden) {
      last = 0;
      raf = requestAnimationFrame(frame);
      canvas.dataset.state = 'running';
    }
  }
  function stop() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; canvas.dataset.state = 'paused'; }
  }

  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; onScreen ? play() : stop(); }, { threshold: 0.02 }).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : play()));
  new ResizeObserver(() => { size(); draw(0); }).observe(canvas);

  // Interactive pointer/touch tilt scoped to the studio canvas container
  const box = canvas.parentElement || canvas;
  box.addEventListener('pointermove', e => {
    const r = box.getBoundingClientRect();
    tx = clamp(((e.clientX - r.left) / (r.width || 1)) * 2 - 1, -1, 1);
    ty = clamp(((e.clientY - r.top) / (r.height || 1)) * 2 - 1, -1, 1);
  }, { passive: true });
  box.addEventListener('pointerleave', () => { tx = 0; ty = 0; }, { passive: true });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); onLost && onLost(); });

  size();
  draw(0);
  onReady && onReady();

  return {
    setMetal: applyMetal,
    setCharm: applyCharm,
    state: () => ({ metal: currentMetal, charm: currentCharm }),
    still(metal = 'mixed', charm = 'star', scale = 2) {
      stop();
      dpr = scale;
      size();
      applyMetal(metal);
      applyCharm(charm);
      spinBoost = 0;
      clock = 0;
      px = py = 0;
      draw(0);
      return canvas.toDataURL('image/png');
    }
  };
}
