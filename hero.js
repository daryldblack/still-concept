// STILL concept: a procedurally built gold chain that closes itself, then rests.
// Three.js r180, vendored locally. No network calls, no tracking.
import * as T from './vendor/three-0.180.0.min.js';

const TAU = Math.PI * 2;
const WELD_ANGLE = 0.98; // where the two ends meet (upper right)
const OPEN_GAP = 0.36;   // radians left open before the weld

class Oval extends T.Curve {
  constructor(a, b) { super(); this.a = a; this.b = b; }
  getPoint(t, out = new T.Vector3()) {
    const s = t * TAU;
    return out.set(Math.cos(s) * this.a, Math.sin(s) * this.b, 0);
  }
}

function studioEnvironment(renderer) {
  // Small "photo studio": warm room, bright soft boxes, dark flags so the gold has contrast.
  const room = new T.Scene();
  const add = (geo, color, power, pos, scale) => {
    const mat = new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.BackSide });
    const m = new T.Mesh(geo, mat);
    m.position.set(...pos); m.scale.set(...scale);
    room.add(m);
  };
  const box = new T.BoxGeometry(1, 1, 1);
  add(new T.SphereGeometry(12, 24, 16), '#b59a76', 0.75, [0, 0, 0], [1, 1, 1]);
  add(box, '#fff3df', 9, [0, 8, 2], [7, 0.3, 4]);
  add(box, '#ffe7c2', 7, [-8, 2, 3], [0.3, 6, 3]);
  add(box, '#fff8ee', 6, [7, 4, 5], [0.3, 3, 5]);
  add(box, '#ffe0b0', 3, [0, -7, 4], [8, 0.3, 2]);
  add(box, '#fff3df', 4, [2, 1, 10], [1.2, 5, 0.3]);
  add(box, '#2a1c0e', 1, [-4.6, 0, 8.5], [1.5, 7, 0.3]);
  add(box, '#fff1d8', 2.6, [0.5, -2.5, 9.5], [5, 3, 0.3]);
  add(box, '#140d06', 1, [8, -3, 0], [0.3, 5, 6]);
  const pm = new T.PMREMGenerator(renderer);
  const tex = pm.fromScene(room, 0.03).texture;
  pm.dispose();
  return tex;
}

function makeLoop({ count, a, b, wire, material, detail, wobble, shadow }) {
  const geo = new T.TubeGeometry(new Oval(a, b), detail[0], wire, detail[1], true);
  const mesh = new T.InstancedMesh(geo, material, count);
  mesh.castShadow = shadow; mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  const length = count * (2 * a - 2 * wire) * 0.985;
  const p = new T.Vector3(), q = new T.Vector3(), x = new T.Vector3(), n = new T.Vector3(),
        bi = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3(), m = new T.Matrix4();
  const at = (th, r, out) => out.set(Math.cos(th) * r, Math.sin(th) * r, wobble * Math.sin(th * 3 + 0.6));
  const radius = gap => length / (TAU - gap);
  function pose(gap) {
    const r = radius(gap), arc = TAU - gap;
    for (let i = 0; i < count; i++) {
      const th = WELD_ANGLE + gap / 2 + ((i + 0.5) / count) * arc;
      at(th, r, p); at(th + 0.01, r, q);
      x.subVectors(q, p).normalize();
      n.set(Math.cos(th), Math.sin(th), 0);
      bi.crossVectors(x, n).normalize(); n.crossVectors(bi, x);
      const roll = (i % 2 ? 1 : -1) * Math.PI / 4;
      y.copy(n).multiplyScalar(Math.cos(roll)).addScaledVector(bi, Math.sin(roll));
      z.crossVectors(x, y);
      m.makeBasis(x, y, z).setPosition(p);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, pose, point: (th, gap, out) => at(th, radius(gap), out) };
}

function starGeometry() {
  // Eight-point faceted star, like the charm on STILL's own menu.
  const v = [], rim = [], N = 16, depth = 0.05;
  for (let i = 0; i < N; i++) {
    const r = i % 2 ? 0.075 : (i % 4 === 0 ? 0.3 : 0.205);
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

function triangleGeometry() {
  const tri = (r, K) => {
    const k = new K();
    for (let i = 0; i < 3; i++) {
      const s = -Math.PI / 2 + (i * TAU) / 3;
      k[i ? 'lineTo' : 'moveTo'](Math.cos(s) * r, Math.sin(s) * r);
    }
    k.closePath(); return k;
  };
  const outer = tri(0.2, T.Shape); outer.holes.push(tri(0.135, T.Path));
  const inner = tri(0.085, T.Shape);
  return new T.ExtrudeGeometry([outer, inner], { depth: 0.018, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
}

function sparkTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 40);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.16, 'rgba(255,236,186,1)'); r.addColorStop(0.4, 'rgba(236,180,82,.55)'); r.addColorStop(1, 'rgba(236,180,82,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgb(214,150,44)';
  g.beginPath();
  for (let i = 0; i < 8; i++) { const s = i * TAU / 8, d = i % 2 ? 4 : 62; g.lineTo(64 + Math.cos(s) * d, 64 + Math.sin(s) * d); }
  g.fill();
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function start(canvas, { phone = false, onReady, onLost } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  const maxDpr = phone ? 1.25 : 1.75;
  let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  scene.environment = studioEnvironment(renderer);
  const camera = new T.PerspectiveCamera(28, 1, 0.1, 40);

  const gold = new T.MeshStandardMaterial({ color: '#dcb36c', metalness: 1, roughness: 0.2, envMapIntensity: 1.15 });
  const fine = new T.MeshStandardMaterial({ color: '#e6c78c', metalness: 1, roughness: 0.16, envMapIntensity: 1.15 });
  const facet = new T.MeshStandardMaterial({ color: '#e0b970', metalness: 1, roughness: 0.28, flatShading: true, envMapIntensity: 1.3 });

  const ring = new T.Group(); scene.add(ring);
  const detail = phone ? [22, 7] : [32, 9];
  // 76 + 96 = 172 chain links
  const main = makeLoop({ count: 76, a: 0.08, b: 0.054, wire: 0.0145, material: gold, detail, wobble: 0.05, shadow: true });
  const outer = makeLoop({ count: 96, a: 0.0715, b: 0.034, wire: 0.0085, material: fine, detail, wobble: 0.08, shadow: true });
  outer.mesh.rotation.set(0.16, 0.2, 0.3);
  outer.mesh.position.set(0.03, -0.05, 0);
  ring.add(main.mesh, outer.mesh);
  outer.pose(0);

  const jump = new T.TorusGeometry(0.045, 0.009, 8, 24);
  function charm(geo, mat, drop) {
    const g = new T.Group(), body = new T.Mesh(geo, mat), hoop = new T.Mesh(jump, gold);
    hoop.position.y = -0.045; hoop.rotation.y = 1.1;
    body.position.y = -drop; body.castShadow = hoop.castShadow = true;
    g.add(hoop, body); g.userData.body = body; scene.add(g);
    return g;
  }
  const star = charm(starGeometry(), facet, 0.375);
  const tri = charm(triangleGeometry(), new T.MeshStandardMaterial({ color: '#e6c27d', metalness: 1, roughness: 0.36, envMapIntensity: 1.5 }), 0.19);
  tri.userData.body.rotation.x = -0.42;

  const wall = new T.Mesh(new T.PlaneGeometry(12, 12), new T.ShadowMaterial({ color: '#4a3014', opacity: 0.13 }));
  wall.position.z = -0.8; wall.receiveShadow = true; scene.add(wall);

  const key = new T.DirectionalLight('#ffffff', 0.7);
  key.position.set(-1.1, 2, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(phone ? 512 : 1024, phone ? 512 : 1024);
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 12 });
  key.shadow.radius = 9; key.shadow.bias = -0.0005;
  scene.add(key);

  const spark = new T.Sprite(new T.SpriteMaterial({ map: sparkTexture(), transparent: true, depthTest: false, toneMapped: false, opacity: 0 }));
  ring.add(spark);

  // ---- state
  let gap = OPEN_GAP, clock = 0, closing = -1, flash = 0;
  let px = 0, py = 0, tx = 0, ty = 0, scroll = 0, scrollT = 0;
  const a1 = new T.Vector3(), a2 = new T.Vector3();
  const swing = [{ x: null, v: 0, f: 0, w: 0 }, { x: null, v: 0, f: 0, w: 0 }];

  function hang(group, source, angle, g, s, dt) {
    const p = s === swing[0] ? a1 : a2;
    source.point(angle, g, p); source.mesh.localToWorld(p);
    group.position.copy(p);
    if (s.x === null || !dt) { s.x = p.x; return; }
    const v = (p.x - s.x) / dt, acc = (v - s.v) / dt; s.x = p.x; s.v = v;
    s.w += (-26 * s.f - 2.2 * s.w - Math.max(-12, Math.min(12, acc)) * 2) * dt; // damped pendulum
    s.f = Math.max(-0.6, Math.min(0.6, s.f + s.w * dt));
    group.rotation.z = s.f;
  }

  function draw(dt) {
    ring.rotation.set(-0.5 + py * 0.14, -0.34 + Math.sin(clock * 0.32) * 0.28 + px * 0.42 + scroll * 1.4, 0.08 + scroll * 0.12);
    ring.position.y = 0.2 + Math.sin(clock * 0.5) * 0.02;
    ring.updateMatrixWorld(true);
    hang(star, main, -Math.PI / 2 - 0.06, gap, swing[0], dt);
    hang(tri, outer, -Math.PI / 2 - 1.0, 0, swing[1], dt);
    star.userData.body.rotation.y = 0.42 + Math.sin(clock * 0.6) * 0.4 + scroll;
    tri.userData.body.rotation.y = 0.35 + Math.sin(clock * 0.5 + 2) * 0.35;
    main.point(WELD_ANGLE, gap, spark.position);
    spark.material.opacity = flash; spark.scale.setScalar(0.35 + flash * 0.85);
    spark.material.rotation = flash * 0.5;
    renderer.render(scene, camera);
  }

  function size() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(0, -0.12, Math.max(2.12 / half, 1.95 / (half * camera.aspect)));
    camera.lookAt(0, -0.16, 0);
    camera.updateProjectionMatrix();
  }

  // ---- loop: only runs while the hero is on screen and the tab is visible
  let raf = 0, last = 0, onScreen = true, frozen = false, samples = [], stage = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const raw = last ? now - last : 16; last = now;
    const dt = Math.min(raw / 1000, 1 / 24);
    clock += dt;
    px += (tx - px) * 0.05; py += (ty - py) * 0.05; scroll += (scrollT - scroll) * 0.08;
    if (closing >= 0) {
      closing += dt;
      const k = Math.min(Math.max((closing - 0.7) / 2.1, 0), 1);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      gap = OPEN_GAP * (1 - e); main.pose(gap);
      if (k === 1) { closing = -1; flash = 1; }
    } else if (flash > 0) flash = Math.max(0, flash - dt * 1.1);
    draw(dt);
    // Step quality down on slow machines, then hold a still frame rather than stutter.
    samples.push(raw);
    if (samples.length === 14) {
      const mid = samples.slice().sort((a, b) => a - b)[7]; samples = [];
      if (mid > 42) {
        stage++;
        if (stage === 1) { dpr = Math.min(1, dpr); size(); }
        else if (stage === 2) { key.castShadow = false; wall.visible = false; }
        else freeze();
      } else if (stage && mid < 24) stage = Math.max(0, stage - 0.25);
    }
  }
  function settle() { gap = 0; closing = -1; flash = 0; main.pose(0); draw(0); }
  function freeze() { frozen = true; stop(); key.castShadow = true; wall.visible = true; dpr = Math.min(window.devicePixelRatio || 1, maxDpr); size(); settle(); canvas.dataset.state = 'still'; }
  function play() { if (!raf && onScreen && !document.hidden && !frozen) { last = 0; samples = []; raf = requestAnimationFrame(frame); canvas.dataset.state = 'running'; } }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; canvas.dataset.state = 'paused'; } }

  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; onScreen ? play() : stop(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : play()));
  new ResizeObserver(() => { size(); draw(0); }).observe(canvas);
  addEventListener('pointermove', e => { tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  addEventListener('scroll', () => { scrollT = Math.min(scrollY / innerHeight, 1); }, { passive: true });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); frozen = true; onLost && onLost(); });

  main.pose(gap); size(); draw(0);
  closing = 0;
  onReady && onReady();
  play();

  // Used only to export the poster images shown before and instead of WebGL.
  return { still(open, scale = 2) { stop(); dpr = scale; size(); frozen = true; gap = open ? OPEN_GAP : 0; flash = 0; clock = 0; px = py = scroll = 0; main.pose(gap); draw(0); return canvas.toDataURL('image/png'); } };
}
