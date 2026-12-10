// STILL v2 concept: sculpted alabaster/porcelain hand & slender wrist wearing
// a 14K gold-filled permanent bracelet with weld-closure micro-spark and charm.
// Three.js r180, vendored locally. Zero network calls, zero tracking.
import * as T from './vendor/three-0.180.0.min.js';

const TAU = Math.PI * 2;
// Weld occurs right on the front-facing wrist arc so the closure spark is clearly visible.
const WELD_ANGLE = Math.PI * 0.44;
const OPEN_GAP = 0.48;

class Oval extends T.Curve {
  constructor(a, b) { super(); this.a = a; this.b = b; }
  getPoint(t, out = new T.Vector3()) {
    const s = t * TAU;
    return out.set(Math.cos(s) * this.a, Math.sin(s) * this.b, 0);
  }
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function studioEnvironment(renderer) {
  // Warm editorial gallery studio: bright softboxes for crisp gold reflections
  // plus soft taupe/espresso flags for sculptural alabaster contour shading.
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
  add(new T.SphereGeometry(14, 24, 16), '#bfa98d', 0.72, [0, 0, 0], [1, 1, 1]);
  // Overhead warm ivory softbox
  add(box, '#fff6e8', 8.5, [-1.5, 9, 3.5], [8, 0.3, 5]);
  // Key softbox upper-left
  add(box, '#ffefd6', 7.5, [-9, 3.5, 4.5], [0.3, 6.5, 4.5]);
  // Bright champagne rim strip right-back
  add(box, '#fff8ed', 8.2, [8.5, 4.5, -3.5], [0.3, 7, 4]);
  // Front specular strip for gold links
  add(box, '#fff5e4', 5.2, [2.2, 1.4, 10.5], [2.4, 5.5, 0.3]);
  // Warm bounce fill below
  add(box, '#f4ddc0', 2.4, [0, -8.5, 4], [9, 0.3, 4]);
  // Crisp dark studio flags so gold links have rich luxury dark/light contrast
  add(box, '#24170c', 1.0, [-5.2, -0.5, 9.0], [1.6, 7.5, 0.3]);
  add(box, '#181008', 1.0, [9.0, -3.5, 2.5], [0.3, 6.0, 6.5]);
  add(box, '#332417', 1.0, [0.5, 2.0, -10.0], [6.5, 7.0, 0.3]);

  const pm = new T.PMREMGenerator(renderer);
  const tex = pm.fromScene(room, 0.03).texture;
  pm.dispose();
  return tex;
}

// Smooth Catmull-Rom interpolation across scalar keyframes
function sampleProfile(keys, t) {
  const n = keys.length - 1;
  const f = clamp(t, 0, 1) * n;
  const i = Math.min(Math.floor(f), n - 1);
  const u = f - i;
  const p0 = keys[Math.max(0, i - 1)];
  const p1 = keys[i];
  const p2 = keys[i + 1];
  const p3 = keys[Math.min(n, i + 2)];
  const cr = (a, b, c, d) => 0.5 * (
    2 * b +
    (-a + c) * u +
    (2 * a - 5 * b + 4 * c - d) * u * u +
    (-a + 3 * b - 3 * c + d) * u * u * u
  );
  const out = {};
  for (const k of Object.keys(p1)) out[k] = cr(p0[k], p1[k], p2[k], p3[k]);
  return out;
}

// Anatomical forearm -> slender wrist -> sculpted palm cross-section evaluator.
// Coordinates: +X radial (thumb side), -X ulnar (pinky side), +Z palmar (front), -Z dorsal (back).
const BODY_KEYS = [
  { y: -2.45, cx: -0.06, cz: -0.07, rx: 0.44, rz: 0.35, thenar: 0.00, hollow: 0.00, arch: 0.00 },
  { y: -1.65, cx: -0.04, cz: -0.05, rx: 0.38, rz: 0.30, thenar: 0.00, hollow: 0.00, arch: 0.00 },
  { y: -0.95, cx: -0.02, cz: -0.02, rx: 0.33, rz: 0.25, thenar: 0.00, hollow: 0.00, arch: 0.00 },
  { y: -0.46, cx:  0.00, cz:  0.00, rx: 0.295, rz: 0.215, thenar: 0.00, hollow: 0.00, arch: 0.00 }, // slender wrist
  { y: -0.18, cx:  0.01, cz:  0.01, rx: 0.312, rz: 0.212, thenar: 0.02, hollow: 0.00, arch: 0.00 }, // wrist crease
  { y:  0.14, cx:  0.04, cz:  0.02, rx: 0.385, rz: 0.210, thenar: 0.095, hollow: 0.012, arch: 0.016 }, // heel of palm
  { y:  0.48, cx:  0.03, cz:  0.02, rx: 0.432, rz: 0.195, thenar: 0.115, hollow: 0.028, arch: 0.024 }, // mid palm
  { y:  0.74, cx:  0.00, cz:  0.01, rx: 0.428, rz: 0.172, thenar: 0.035, hollow: 0.020, arch: 0.020 }, // upper palm
  { y:  0.90, cx: -0.01, cz:  0.00, rx: 0.398, rz: 0.140, thenar: 0.00, hollow: 0.006, arch: 0.014 }, // knuckle ridge
  { y:  0.97, cx: -0.01, cz: -0.004, rx: 0.320, rz: 0.095, thenar: 0.00, hollow: 0.00, arch: 0.008 }  // smooth knuckle dome
];

function evalBodyRing(t, theta, out = new T.Vector3()) {
  const s = sampleProfile(BODY_KEYS, t);
  const c = Math.cos(theta), sn = Math.sin(theta);

  // Subtle sculpted squircle cross-section in palm
  const palmZone = smoothstep(0.36, 0.70, t) * (1 - smoothstep(0.88, 1.0, t));
  const sq = 1 + palmZone * 0.05 * Math.cos(4 * theta);

  let x = s.cx + c * s.rx * sq;
  let z = s.cz + sn * s.rz * sq;

  // Anatomical knuckle arch: middle highest, gently sloping to pinky
  const topZone = smoothstep(0.70, 1.0, t);
  const knuckleArc = topZone * (0.042 * Math.exp(-Math.pow((c - 0.18) / 0.55, 2)) - 0.072 * smoothstep(-0.25, -1.0, c));

  // Subtle palmar hollow (+Z center) & dorsal metacarpal arch (-Z)
  if (sn > 0) {
    const centerMask = Math.pow(sn, 2.2) * (1 - 0.55 * c * c);
    z -= s.hollow * centerMask;
  } else {
    z -= s.arch * Math.pow(-sn, 1.6);
  }

  // Thenar eminence (smooth thumb muscle pad on +X, +Z side of lower palm)
  const thenarMask = Math.exp(-Math.pow(theta - 0.52, 2) / 0.45);
  x += s.thenar * 0.65 * thenarMask;
  z += s.thenar * 0.78 * thenarMask;

  // Hypothenar gentle fullness (-X, +Z pinky side of palm)
  const hypoMask = Math.exp(-Math.pow(theta - (Math.PI - 0.55), 2) / 0.45);
  z += s.thenar * 0.30 * hypoMask;

  // Subtle ulnar styloid accent near wrist
  const wristBand = Math.exp(-Math.pow((t - 0.33) / 0.09, 2));
  const styloid = Math.exp(-Math.pow(theta - (Math.PI + 0.55), 2) / 0.32);
  x -= wristBand * 0.011 * styloid;
  z -= wristBand * 0.009 * styloid;

  return out.set(x, s.y + knuckleArc, z);
}

// Exact wrist cross-section for permanent bracelet placement
function evalWristContour(theta, yOffset = 0, radialClearance = 0.032, out = new T.Vector3()) {
  const tWrist = 0.335 + yOffset * 0.13;
  evalBodyRing(tWrist, theta, out);
  const s = sampleProfile(BODY_KEYS, tWrist);
  const dx = out.x - s.cx;
  const dz = out.z - s.cz;
  const len = Math.hypot(dx, dz) || 1;
  // Natural slight gravity drape along the wrist curve
  const drape = 0.016 * (0.5 + 0.5 * Math.cos(theta - 0.35));
  const slant = -0.044 * Math.cos(theta + 0.25);
  out.x += (dx / len) * (radialClearance + drape);
  out.z += (dz / len) * (radialClearance + drape);
  out.y += slant;
  return out;
}

function buildLoftedBody(rings = 52, segs = 48) {
  const pos = [];
  const idx = [];
  const v = new T.Vector3();

  // Bottom cap center
  const baseCenter = sampleProfile(BODY_KEYS, 0);
  pos.push(baseCenter.cx, baseCenter.y - 0.04, baseCenter.cz);
  const baseIdx = 0;

  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    for (let j = 0; j < segs; j++) {
      const th = (j / segs) * TAU;
      evalBodyRing(t, th, v);
      pos.push(v.x, v.y, v.z);
    }
  }

  // Smooth top dome center
  const topCenter = sampleProfile(BODY_KEYS, 1);
  const topIdx = pos.length / 3;
  pos.push(topCenter.cx, topCenter.y + 0.025, topCenter.cz);

  // Bottom cap (outward normal pointing -Y)
  for (let j = 0; j < segs; j++) {
    const a = 1 + j;
    const b = 1 + ((j + 1) % segs);
    idx.push(baseIdx, a, b);
  }

  // Main loft quads (CCW outward normals: v_up x v_th = outward)
  for (let i = 0; i < rings; i++) {
    const r0 = 1 + i * segs;
    const r1 = 1 + (i + 1) * segs;
    for (let j = 0; j < segs; j++) {
      const jn = (j + 1) % segs;
      idx.push(r0 + j, r1 + jn, r0 + jn);
      idx.push(r0 + j, r1 + j, r1 + jn);
    }
  }

  // Top dome cap (outward normal pointing +Y)
  const lastRow = 1 + rings * segs;
  for (let j = 0; j < segs; j++) {
    const jn = (j + 1) % segs;
    idx.push(lastRow + j, topIdx, lastRow + jn);
  }

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function cubicPoint(p0, p1, p2, p3, t, out) {
  const mt = 1 - t;
  const a = mt * mt * mt, b = 3 * mt * mt * t, c = 3 * mt * t * t, d = t * t * t;
  return out.set(
    a * p0.x + b * p1.x + c * p2.x + d * p3.x,
    a * p0.y + b * p1.y + c * p2.y + d * p3.y,
    a * p0.z + b * p1.z + c * p2.z + d * p3.z
  );
}

function cubicTangent(p0, p1, p2, p3, t, out) {
  const mt = 1 - t;
  const a = 3 * mt * mt, b = 6 * mt * t, c = 3 * t * t;
  return out.set(
    a * (p1.x - p0.x) + b * (p2.x - p1.x) + c * (p3.x - p2.x),
    a * (p1.y - p0.y) + b * (p2.y - p1.y) + c * (p3.y - p2.y),
    a * (p1.z - p0.z) + b * (p2.z - p1.z) + c * (p3.z - p2.z)
  ).normalize();
}

// Sculpted tapered finger with parallel-transport framing, subtle knuckle articulation,
// smooth root tucked cleanly inside the palm, oval cross-section, and domed fingertip.
function buildSculptedFinger({ p0, p1, p2, p3, rBase, rTip, baseFlare = 1.12, oval = 0.90, steps = 28, segs = 22, isThumb = false }) {
  const pos = [];
  const idx = [];
  const pts = [];
  const tans = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push(cubicPoint(p0, p1, p2, p3, t, new T.Vector3()));
    tans.push(cubicTangent(p0, p1, p2, p3, t, new T.Vector3()));
  }

  // Parallel-transport (Bishop) frame so fingers never twist
  const normals = [];
  const binormals = [];
  const ref = new T.Vector3(0, 0, 1);
  let n = new T.Vector3().copy(ref).addScaledVector(tans[0], -ref.dot(tans[0])).normalize();
  let b = new T.Vector3().crossVectors(tans[0], n).normalize();
  normals.push(n.clone());
  binormals.push(b.clone());

  const axis = new T.Vector3();
  const prevT = new T.Vector3();
  for (let i = 1; i <= steps; i++) {
    prevT.copy(tans[i - 1]);
    axis.crossVectors(prevT, tans[i]);
    const sinA = axis.length();
    if (sinA > 1e-6) {
      axis.divideScalar(sinA);
      const cosA = clamp(prevT.dot(tans[i]), -1, 1);
      const angle = Math.atan2(sinA, cosA);
      const kDotN = axis.dot(n);
      const kCrossN = new T.Vector3().crossVectors(axis, n);
      n = n.clone().multiplyScalar(Math.cos(angle))
        .addScaledVector(kCrossN, Math.sin(angle))
        .addScaledVector(axis, kDotN * (1 - Math.cos(angle)))
        .normalize();
    }
    b = new T.Vector3().crossVectors(tans[i], n).normalize();
    n = new T.Vector3().crossVectors(b, tans[i]).normalize();
    normals.push(n.clone());
    binormals.push(b.clone());
  }

  // Base cap center (tucked inside palm)
  pos.push(pts[0].x, pts[0].y, pts[0].z);
  const startCapIdx = 0;

  const domeRings = 6;
  const totalRings = steps + domeRings;
  const ringData = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let r = rBase + (rTip - rBase) * Math.pow(t, 0.88);
    // Gentle root flare tucked into the palm
    const rootBlend = Math.pow(1 - smoothstep(0, 0.22, t), 1.6);
    r *= 1 + (baseFlare - 1) * rootBlend;
    // Understated sculptural joint contours (PIP & DIP)
    if (!isThumb) {
      r *= 1 + 0.038 * Math.exp(-Math.pow((t - 0.44) / 0.085, 2));
      r *= 1 + 0.028 * Math.exp(-Math.pow((t - 0.74) / 0.075, 2));
      r *= 1 - 0.024 * Math.exp(-Math.pow((t - 0.59) / 0.085, 2));
    } else {
      r *= 1 + 0.055 * Math.exp(-Math.pow((t - 0.48) / 0.12, 2));
    }
    ringData.push({ c: pts[i], n: normals[i], b: binormals[i], r, oval, t });
  }

  // Smooth rounded hemispherical fingertip dome
  const tipC = pts[steps];
  const tipT = tans[steps];
  const tipN = normals[steps];
  const tipB = binormals[steps];
  const tipLen = rTip * 1.15;
  for (let d = 1; d <= domeRings; d++) {
    const a = (d / (domeRings + 0.3)) * (Math.PI / 2);
    const c = tipC.clone().addScaledVector(tipT, Math.sin(a) * tipLen);
    ringData.push({ c, n: tipN, b: tipB, r: rTip * Math.cos(a), oval: oval * (0.94 + 0.06 * Math.cos(a)), t: 1 });
  }

  const p = new T.Vector3();
  for (let i = 0; i <= totalRings; i++) {
    const rd = ringData[i];
    for (let j = 0; j < segs; j++) {
      const th = (j / segs) * TAU;
      const cs = Math.cos(th), sn = Math.sin(th);
      let radN = rd.r * rd.oval;
      if (rd.t > 0.80 && sn < 0) radN *= 0.92;
      p.copy(rd.c)
        .addScaledVector(rd.b, cs * rd.r)
        .addScaledVector(rd.n, sn * radN);
      pos.push(p.x, p.y, p.z);
    }
  }

  const tipApex = tipC.clone().addScaledVector(tipT, tipLen);
  const endCapIdx = pos.length / 3;
  pos.push(tipApex.x, tipApex.y, tipApex.z);

  // Base cap (outward normal pointing -T)
  for (let j = 0; j < segs; j++) {
    const jn = (j + 1) % segs;
    idx.push(startCapIdx, 1 + j, 1 + jn);
  }
  // Shaft + dome quads (CCW outward normals: v_up x v_th = T x n = +b = outward)
  for (let i = 0; i < totalRings; i++) {
    const r0 = 1 + i * segs;
    const r1 = 1 + (i + 1) * segs;
    for (let j = 0; j < segs; j++) {
      const jn = (j + 1) % segs;
      idx.push(r0 + j, r1 + jn, r0 + jn);
      idx.push(r0 + j, r1 + j, r1 + jn);
    }
  }
  // Tip apex cap (outward normal pointing +T)
  const lastRow = 1 + totalRings * segs;
  for (let j = 0; j < segs; j++) {
    const jn = (j + 1) % segs;
    idx.push(lastRow + j, endCapIdx, lastRow + jn);
  }

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function buildSculptedHand(material, phone) {
  const group = new T.Group();
  const body = new T.Mesh(buildLoftedBody(phone ? 38 : 52, phone ? 36 : 48), material);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const fSteps = phone ? 22 : 28;
  const fSegs = phone ? 18 : 22;

  // Five gracefully poised fingers rooted cleanly INSIDE the palm's sculpted knuckle dome
  // Relaxed editorial jewellery-display arch: graceful stagger & soft inward curve.
  const fingers = [
    // Index finger — poised, soft graceful arch
    {
      p0: new T.Vector3(0.25, 0.81, -0.015),
      p1: new T.Vector3(0.30, 1.18, 0.05),
      p2: new T.Vector3(0.31, 1.48, 0.21),
      p3: new T.Vector3(0.26, 1.71, 0.40),
      rBase: 0.088, rTip: 0.060, baseFlare: 1.08, oval: 0.90
    },
    // Middle finger — tallest focal line, graceful soft curve
    {
      p0: new T.Vector3(0.085, 0.86, -0.02),
      p1: new T.Vector3(0.095, 1.28, 0.045),
      p2: new T.Vector3(0.085, 1.62, 0.21),
      p3: new T.Vector3(0.045, 1.87, 0.42),
      rBase: 0.090, rTip: 0.062, baseFlare: 1.08, oval: 0.90
    },
    // Ring finger — soft editorial inward curve
    {
      p0: new T.Vector3(-0.095, 0.84, -0.01),
      p1: new T.Vector3(-0.115, 1.20, 0.085),
      p2: new T.Vector3(-0.14, 1.48, 0.29),
      p3: new T.Vector3(-0.16, 1.68, 0.51),
      rBase: 0.085, rTip: 0.058, baseFlare: 1.08, oval: 0.90
    },
    // Pinky finger — delicate, subtly curled & poised
    {
      p0: new T.Vector3(-0.26, 0.75, 0.005),
      p1: new T.Vector3(-0.32, 1.02, 0.10),
      p2: new T.Vector3(-0.36, 1.24, 0.27),
      p3: new T.Vector3(-0.38, 1.40, 0.45),
      rBase: 0.075, rTip: 0.050, baseFlare: 1.10, oval: 0.92
    },
    // Thumb — deeply rooted inside radial palm/thenar pad, poised in soft opposition
    {
      p0: new T.Vector3(0.14, 0.15, -0.01),
      p1: new T.Vector3(0.42, 0.36, 0.11),
      p2: new T.Vector3(0.56, 0.64, 0.26),
      p3: new T.Vector3(0.53, 0.93, 0.39),
      rBase: 0.122, rTip: 0.069, baseFlare: 1.10, oval: 0.88, isThumb: true
    }
  ];

  for (const cfg of fingers) {
    const mesh = new T.Mesh(buildSculptedFinger({ ...cfg, steps: fSteps, segs: fSegs }), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  return group;
}

// Instanced oval-link gold bracelet hugging the exact wrist perimeter
function makeWristBracelet({ count, a, b, wire, material, detail, yOffset, clearance }) {
  const geo = new T.TubeGeometry(new Oval(a, b), detail[0], wire, detail[1], true);
  const mesh = new T.InstancedMesh(geo, material, count);
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;

  const p = new T.Vector3(), q = new T.Vector3();
  const x = new T.Vector3(), n = new T.Vector3(), bi = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3();
  const m = new T.Matrix4();

  function at(th, gap, out) {
    const distFromWeld = Math.abs(Math.atan2(Math.sin(th - WELD_ANGLE), Math.cos(th - WELD_ANGLE)));
    const lift = gap > 0 ? smoothstep(1.1, 0.0, distFromWeld) * gap * 0.15 : 0;
    return evalWristContour(th, yOffset, clearance + lift, out);
  }

  function pose(gap) {
    const arc = TAU - gap;
    for (let i = 0; i < count; i++) {
      const th = WELD_ANGLE + gap / 2 + ((i + 0.5) / count) * arc;
      at(th, gap, p);
      at(th + 0.02, gap, q);
      x.subVectors(q, p).normalize();
      n.set(p.x, 0, p.z).normalize();
      bi.crossVectors(x, n).normalize();
      n.crossVectors(bi, x).normalize();
      const roll = (i % 2 ? 1 : -1) * (Math.PI * 0.25);
      y.copy(n).multiplyScalar(Math.cos(roll)).addScaledVector(bi, Math.sin(roll));
      z.crossVectors(x, y);
      m.makeBasis(x, y, z).setPosition(p);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  return { mesh, pose, point: (th, gap, out) => at(th, gap, out) };
}

function starGeometry(scale = 1) {
  const v = [], rim = [], N = 16, depth = 0.026 * scale;
  for (let i = 0; i < N; i++) {
    const r = (i % 2 ? 0.044 : (i % 4 === 0 ? 0.17 : 0.115)) * scale;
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

function sparkTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 44);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.18, 'rgba(255,241,202,1)');
  r.addColorStop(0.42, 'rgba(235,186,92,.58)');
  r.addColorStop(1, 'rgba(235,186,92,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(248,214,132,0.95)';
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const s = (i * TAU) / 8;
    const d = i % 2 ? 4 : 62;
    g.lineTo(64 + Math.cos(s) * d, 64 + Math.sin(s) * d);
  }
  g.fill();
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function start(canvas, { phone = false, onReady, onLost } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  const maxDpr = phone ? 1.25 : 1.75;
  let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  scene.environment = studioEnvironment(renderer);
  const camera = new T.PerspectiveCamera(27, 1, 0.1, 40);

  // Luxury warm alabaster/porcelain matte-satin sculpture material
  // Richer warm ivory-biscuit tone so the sculpture stands out with gallery chiaroscuro on #f6f1ea
  const porcelain = new T.MeshStandardMaterial({
    color: '#e5d4bf',
    roughness: 0.43,
    metalness: 0.0,
    envMapIntensity: 0.56
  });

  // 14K gold-filled permanent bracelet materials
  const goldMain = new T.MeshStandardMaterial({
    color: '#e6bf72',
    metalness: 1.0,
    roughness: 0.17,
    envMapIntensity: 1.38
  });
  const goldFine = new T.MeshStandardMaterial({
    color: '#ecd092',
    metalness: 1.0,
    roughness: 0.15,
    envMapIntensity: 1.32
  });
  const goldFacet = new T.MeshStandardMaterial({
    color: '#e8c47a',
    metalness: 1.0,
    roughness: 0.24,
    flatShading: true,
    envMapIntensity: 1.48
  });

  const rig = new T.Group();
  scene.add(rig);

  const hand = buildSculptedHand(porcelain, phone);
  rig.add(hand);

  const detail = phone ? [18, 6] : [26, 8];
  // 64 main interlocking oval links + 74 delicate companion links = 138 links (<= 180)
  const mainBracelet = makeWristBracelet({
    count: 64,
    a: 0.039,
    b: 0.025,
    wire: 0.0092,
    material: goldMain,
    detail,
    yOffset: 0.05,
    clearance: 0.030
  });
  const stackBracelet = makeWristBracelet({
    count: 74,
    a: 0.032,
    b: 0.018,
    wire: 0.0058,
    material: goldFine,
    detail,
    yOffset: -0.14,
    clearance: 0.028
  });
  rig.add(mainBracelet.mesh, stackBracelet.mesh);
  stackBracelet.pose(0);

  // Dangling faceted 8-point STILL star charm on a tiny gold jump ring
  const charmPivot = new T.Group();
  const jumpRing = new T.Mesh(new T.TorusGeometry(0.026, 0.006, 8, 22), goldMain);
  jumpRing.position.y = -0.026;
  jumpRing.rotation.y = 0.7;
  const starMesh = new T.Mesh(starGeometry(0.98), goldFacet);
  starMesh.position.y = -0.205;
  starMesh.castShadow = jumpRing.castShadow = true;
  charmPivot.add(jumpRing, starMesh);
  scene.add(charmPivot);

  // Weld micro-spark sprite positioned directly at the closure point on the wrist
  const spark = new T.Sprite(new T.SpriteMaterial({
    map: sparkTexture(),
    transparent: true,
    depthTest: false,
    toneMapped: false,
    opacity: 0
  }));
  rig.add(spark);

  // Editorial 3-point gallery lighting: warm key casting bracelet shadow onto porcelain wrist,
  // crisp champagne rim separating silhouette from ivory backdrop, soft warm fill.
  const key = new T.DirectionalLight('#fff5e6', 1.45);
  key.position.set(-2.6, 3.8, 4.6);
  key.castShadow = true;
  key.shadow.mapSize.set(phone ? 512 : 1024, phone ? 512 : 1024);
  Object.assign(key.shadow.camera, { left: -2.4, right: 2.4, top: 2.6, bottom: -2.4, near: 1, far: 14 });
  key.shadow.radius = 5;
  key.shadow.bias = -0.0005;
  scene.add(key);

  const rim = new T.DirectionalLight('#ffe4b8', 1.25);
  rim.position.set(3.8, 2.2, -3.2);
  scene.add(rim);

  const fill = new T.DirectionalLight('#eddcc6', 0.36);
  fill.position.set(2.5, -1.8, 3.2);
  scene.add(fill);

  // Soft shadow backdrop plane behind sculpture for subtle editorial depth
  const backdrop = new T.Mesh(
    new T.PlaneGeometry(10, 10),
    new T.ShadowMaterial({ color: '#5c4223', opacity: 0.065 })
  );
  backdrop.position.set(0.2, 0.1, -1.4);
  backdrop.receiveShadow = true;
  scene.add(backdrop);

  // ---- animation & interaction state
  let gap = OPEN_GAP, clock = 0, closing = -1, flash = 0;
  let px = 0, py = 0, tx = 0, ty = 0, scroll = 0, scrollT = 0;
  const anchorPos = new T.Vector3();
  const swing = { x: null, v: 0, f: 0, w: 0 };

  function updateCharm(dt) {
    // Anchor on the visible outer-front lower curve of the wrist bracelet so all 8 star points gleam clearly
    mainBracelet.point(Math.PI * 0.78, gap, anchorPos);
    mainBracelet.mesh.localToWorld(anchorPos);
    anchorPos.x -= 0.02;
    anchorPos.z += 0.04;
    charmPivot.position.copy(anchorPos);
    if (swing.x === null || !dt) {
      swing.x = anchorPos.x;
      charmPivot.rotation.set(0.08, 0, -0.08);
      return;
    }
    const v = (anchorPos.x - swing.x) / dt;
    const acc = (v - swing.v) / dt;
    swing.x = anchorPos.x;
    swing.v = v;
    swing.w += (-24 * swing.f - 2.6 * swing.w - clamp(acc, -10, 10) * 1.4) * dt;
    swing.f = clamp(swing.f + swing.w * dt, -0.45, 0.45);
    charmPivot.rotation.set(0.08, 0, -0.08 + swing.f);
  }

  function draw(dt) {
    const breathe = Math.sin(clock * 0.62) * 0.018;
    const swayY = Math.sin(clock * 0.34) * 0.11;
    rig.rotation.set(
      0.11 + py * 0.11 + scroll * 0.16,
      -0.56 + swayY + px * 0.34 + scroll * 0.58,
      -0.25 - px * 0.04 + scroll * 0.09
    );
    rig.position.set(0.06, -0.14 + breathe + scroll * 0.22, 0);
    rig.updateMatrixWorld(true);

    updateCharm(dt);
    starMesh.rotation.y = 0.35 + Math.sin(clock * 0.72) * 0.35 + scroll * 0.8;

    mainBracelet.point(WELD_ANGLE, gap, spark.position);
    spark.material.opacity = flash;
    spark.scale.setScalar(0.16 + flash * 0.44);
    spark.material.rotation = flash * 0.7;

    renderer.render(scene, camera);
  }

  function size() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(1.98 / half, 1.48 / (half * camera.aspect));
    camera.position.set(0.05, 0.22, dist);
    camera.lookAt(0.06, 0.10, 0.04);
    camera.updateProjectionMatrix();
  }

  // ---- loop: pauses cleanly off-screen & when tab is hidden
  let raf = 0, last = 0, onScreen = true, frozen = false, samples = [], step = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const raw = last ? now - last : 16;
    last = now;
    const dt = Math.min(raw / 1000, 1 / 24);
    clock += dt;
    px += (tx - px) * 0.055;
    py += (ty - py) * 0.055;
    scroll += (scrollT - scroll) * 0.08;

    if (closing >= 0) {
      closing += dt;
      const k = clamp((closing - 0.55) / 1.9, 0, 1);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      gap = OPEN_GAP * (1 - e);
      mainBracelet.pose(gap);
      if (k === 1) { closing = -1; flash = 1; }
    } else if (flash > 0) {
      flash = Math.max(0, flash - dt * 1.25);
    }

    draw(dt);

    samples.push(raw);
    if (samples.length === 16) {
      const mid = samples.slice().sort((a, b) => a - b)[8];
      samples = [];
      if (mid > 46) {
        step++;
        if (step === 1) { dpr = Math.min(1, dpr); size(); }
        else if (step === 2) { key.castShadow = false; backdrop.visible = false; }
        else freeze();
      } else if (step && mid < 24) {
        step = Math.max(0, step - 0.25);
      }
    }
  }

  function settle() {
    gap = 0; closing = -1; flash = 0;
    mainBracelet.pose(0);
    draw(0);
  }
  function freeze() {
    frozen = true; stop();
    key.castShadow = true; backdrop.visible = true;
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    size(); settle();
    canvas.dataset.state = 'still';
  }
  function play() {
    if (!raf && onScreen && !document.hidden && !frozen) {
      last = 0; samples = [];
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

  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') {
      tx = (e.clientX / innerWidth) * 2 - 1;
      ty = (e.clientY / innerHeight) * 2 - 1;
    }
  }, { passive: true });
  let touchStartX = null;
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') touchStartX = e.clientX;
  }, { passive: true });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' && touchStartX !== null) {
      tx = clamp(((e.clientX - touchStartX) / 140), -1, 1);
    }
  }, { passive: true });
  const endTouch = () => { touchStartX = null; };
  canvas.addEventListener('pointerup', endTouch, { passive: true });
  canvas.addEventListener('pointercancel', endTouch, { passive: true });

  addEventListener('scroll', () => { scrollT = clamp(scrollY / innerHeight, 0, 1); }, { passive: true });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); frozen = true; onLost && onLost(); });

  mainBracelet.pose(gap);
  size();
  draw(0);
  closing = 0;
  onReady && onReady();
  play();

  return {
    still(open = false, scale = 2) {
      stop();
      dpr = scale;
      size();
      frozen = true;
      gap = open ? OPEN_GAP : 0;
      flash = open ? 0 : 0.24;
      clock = 0;
      px = py = scroll = 0;
      mainBracelet.pose(gap);
      draw(0);
      return canvas.toDataURL('image/png');
    }
  };
}
