// STILL v2 hero: interactive 3D real-arm studio canvas built around the real
// photographed wrist & 14K gold permanent bracelet with localized metallic
// specular shimmer and signature weld micro-spark.
// Three.js r180, vendored locally. Zero network calls, zero tracking.
import * as T from './vendor/three-0.180.0.min.js';

const TAU = Math.PI * 2;
const PLANE_SIZE = 3.2;
const ADDITIVE_BLENDING = 2; // THREE.AdditiveBlending
// UV coordinates on the 1:1 real-arm photograph (Three.js v=0 bottom, v=1 top):
// double-triangle charm (0.595, 0.415), star charm (0.553, 0.386), fine chain weld join (0.625, 0.468)
const WELD_UV = { u: 0.625, v: 0.468 };
const WELD_BLOOM_DURATION = 1.85;

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

function sparkTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);

  // Soft champagne-gold radial halo
  const halo = g.createRadialGradient(64, 64, 0, 64, 64, 46);
  halo.addColorStop(0.0, 'rgba(255, 253, 245, 1)');
  halo.addColorStop(0.16, 'rgba(255, 239, 194, 0.92)');
  halo.addColorStop(0.42, 'rgba(232, 186, 98, 0.36)');
  halo.addColorStop(1.0, 'rgba(232, 186, 98, 0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, 128, 128);

  // Crisp 4-point champagne-gold star flare
  const flare = (rx, ry, rot, alpha) => {
    g.save();
    g.translate(64, 64);
    g.rotate(rot);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    grad.addColorStop(0.0, `rgba(255, 254, 248, ${alpha})`);
    grad.addColorStop(0.28, `rgba(252, 229, 166, ${alpha * 0.8})`);
    grad.addColorStop(0.7, `rgba(226, 176, 86, ${alpha * 0.22})`);
    grad.addColorStop(1.0, 'rgba(226, 176, 86, 0)');
    g.fillStyle = grad;
    g.beginPath();
    g.ellipse(0, 0, rx, ry, 0, 0, TAU);
    g.fill();
    g.restore();
  };

  flare(60, 2.2, 0, 0.96);
  flare(60, 2.2, Math.PI / 2, 0.96);
  // Subtle secondary diagonal glints for jewel-like crispness
  flare(24, 1.3, Math.PI / 4, 0.42);
  flare(24, 1.3, -Math.PI / 4, 0.42);

  // Bright pinpoint core
  const core = g.createRadialGradient(64, 64, 0, 64, 64, 11);
  core.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  core.addColorStop(0.45, 'rgba(255, 244, 210, 0.85)');
  core.addColorStop(1.0, 'rgba(255, 232, 172, 0)');
  g.fillStyle = core;
  g.beginPath();
  g.arc(64, 64, 11, 0, TAU);
  g.fill();

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const VERT_CONTOUR = /* glsl */ `
  #include <begin_vertex>
  {
    // Gentle sculptural Z relief along the diagonal arm & wrist silhouette
    // so subtle 3D rig tilts reveal tactile studio depth without distorting anatomy.
    vec2 p = uv - vec2(0.54, 0.44);
    float ca = 0.788, sa = -0.616;
    vec2 rot = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);
    float along = exp(-pow(rot.x / 0.48, 2.0));
    float across = exp(-pow(rot.y / 0.17, 2.0));
    float wristFocus = exp(-dot(uv - vec2(0.59, 0.42), uv - vec2(0.59, 0.42)) / 0.045);
    float edgeFade = smoothstep(0.02, 0.16, uv.x) * smoothstep(0.02, 0.16, 1.0 - uv.x)
                   * smoothstep(0.02, 0.16, uv.y) * smoothstep(0.02, 0.16, 1.0 - uv.y);
    transformed.z += (0.042 * along * across + 0.022 * wristFocus) * edgeFade;
  }
`;

const FRAG_PARS = /* glsl */ `
  uniform vec3 uParallax;
  uniform vec3 uLight;
  uniform float uTime;

  vec3 stillLinToSrgb(vec3 c) {
    return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2));
  }
`;

const FRAG_MAP = /* glsl */ `
  #ifdef USE_MAP
    vec2 baseUv = vMapUv;

    // Soft geometric arm/wrist depth mask for subtle 2.5D parallax (<= 0.008 UV)
    vec2 dArm = baseUv - vec2(0.54, 0.44);
    float ca = 0.788, sa = -0.616;
    vec2 rArm = vec2(dArm.x * ca - dArm.y * sa, dArm.x * sa + dArm.y * ca);
    float armGeom = exp(-pow(rArm.x / 0.56, 2.0)) * exp(-pow(rArm.y / 0.22, 2.0));

    // Base unshifted sample to gate parallax off the clean ivory backdrop
    vec3 baseLin = texture2D(map, baseUv).rgb;
    vec3 baseSrgb = stillLinToSrgb(baseLin);
    float bgDist = length(baseSrgb - vec3(0.965, 0.945, 0.918));
    float subjectMask = smoothstep(0.035, 0.14, bgDist);
    float depthWeight = clamp(armGeom * 0.75 + 0.25, 0.0, 1.0) * subjectMask;

    // Clamped subtle 2.5D parallax shift (strictly <= 0.008 UV)
    vec2 shift = clamp(uParallax.xy, vec2(-0.0078), vec2(0.0078)) * depthWeight;
    vec2 uv = clamp(baseUv + shift, vec2(0.001), vec2(0.999));

    vec4 texel = texture2D(map, uv);
    vec3 colLin = texel.rgb;
    vec3 colSrgb = stillLinToSrgb(colLin);

    // ---- Localized 14K gold specular shimmer sweep ----
    // Rotated bracelet band centered around double-triangle charm (0.595, 0.415),
    // covering star charm (0.553, 0.386) and fine companion gold chain.
    vec2 bp = uv - vec2(0.595, 0.415);
    vec2 bRot = vec2(bp.x * 0.47 + bp.y * 0.883, -bp.x * 0.883 + bp.y * 0.47);
    float braceletBand = exp(-pow(bRot.x / 0.135, 2.0)) * exp(-pow(bRot.y / 0.072, 2.0));
    float starZone = exp(-dot(uv - vec2(0.553, 0.386), uv - vec2(0.553, 0.386)) / 0.0009);
    float triZone  = exp(-dot(uv - vec2(0.595, 0.415), uv - vec2(0.595, 0.415)) / 0.0022);
    float jewelArea = clamp(max(braceletBand, max(starZone, triZone)), 0.0, 1.0);

    // Strict 14K gold pixel gate (warm yellow-gold metallic reflectance vs peachy skin & ivory backdrop):
    // Measured in sRGB: skin hueRatio ~0.41-0.46, 14K gold charms/links hueRatio ~0.54-0.64, backdrop sat ~0.05.
    float rb = max(colSrgb.r - colSrgb.b, 0.0);
    float gb = max(colSrgb.g - colSrgb.b, 0.0);
    float sat = rb / max(colSrgb.r, 0.001);
    float hueRatio = gb / max(rb, 0.001);
    float isWarmOrder = step(colSrgb.b, colSrgb.g) * step(colSrgb.g, colSrgb.r);
    float goldHue = smoothstep(0.495, 0.565, hueRatio);
    float goldSat = smoothstep(0.24, 0.40, sat);
    float goldLuma = smoothstep(0.58, 0.82, colSrgb.r);
    float goldMask = jewelArea * isWarmOrder * goldHue * goldSat * goldLuma;

    // Sweeping diagonal specular highlight driven by pointer, scroll & subtle time drift
    float sweepCoord = dot(bp, normalize(vec2(0.76, 0.65))) * 11.5;
    float sweepPhase = uLight.x * 1.85 + uLight.y * 1.15 + sin(uTime * 0.55) * 0.9;
    float specMain = exp(-pow(sweepCoord - sweepPhase, 2.0) * 2.4);
    float specFine = exp(-pow(sweepCoord + sweepPhase * 0.65 - 0.55, 2.0) * 7.0) * 0.55;
    float shimmer = (specMain + specFine) * goldMask * uLight.z;

    // Luminous champagne-gold highlight in linear space (never tints skin or ivory backdrop)
    vec3 champagneLin = vec3(1.0, 0.87, 0.55);
    colLin += champagneLin * shimmer * 0.36;

    // ---- Smooth soft-feathered perimeter alpha mask ----
    // Ensures canvas blends seamlessly into #f6f1ea with ZERO hard rectangle edge even while tilting in 3D.
    float aLeft   = smoothstep(0.004, 0.032, baseUv.x);
    float aTop    = smoothstep(0.008, 0.068, 1.0 - baseUv.y);
    float aRight  = smoothstep(0.008, 0.075, 1.0 - baseUv.x);
    float aBottom = smoothstep(0.008, 0.075, baseUv.y);

    // Slightly wider (~11-12%) graceful soft fade on bottom-right forearm exit corner (u -> 1, v -> 0)
    float wBrR = smoothstep(0.48, 0.18, baseUv.y);
    float wBrB = smoothstep(0.50, 0.80, baseUv.x);
    float aRightEff  = mix(aRight,  smoothstep(0.010, 0.120, 1.0 - baseUv.x), wBrR);
    float aBottomEff = mix(aBottom, smoothstep(0.010, 0.120, baseUv.y),       wBrB);
    float brCorner   = smoothstep(1.96, 1.66, baseUv.x + (1.0 - baseUv.y));

    float edgeAlpha = aLeft * aTop * aRightEff * aBottomEff * (0.14 + 0.86 * brCorner);

    diffuseColor = vec4(colLin, edgeAlpha);
  #endif
`;

export function start(canvas, { phone = false, onReady, onLost } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  const maxDpr = phone ? 1.25 : 1.75;
  let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = 0; // NoToneMapping for 1:1 sRGB photographic fidelity matching .poster

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(26, 1, 0.1, 30);

  const rig = new T.Group();
  scene.add(rig);

  const shaderUniforms = {
    uParallax: { value: new T.Vector3(0, 0, 0) },
    uLight: { value: new T.Vector3(0, 0, 0.72) },
    uTime: { value: 0 }
  };

  const geo = new T.PlaneGeometry(PLANE_SIZE, PLANE_SIZE, 24, 24);
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false
  });
  mat.onBeforeCompile = shader => {
    shader.uniforms.uParallax = shaderUniforms.uParallax;
    shader.uniforms.uLight = shaderUniforms.uLight;
    shader.uniforms.uTime = shaderUniforms.uTime;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', VERT_CONTOUR);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <map_fragment>', FRAG_MAP);
  };
  mat.customProgramCacheKey = () => 'still-real-arm-hero-v2';

  const armMesh = new T.Mesh(geo, mat);
  rig.add(armMesh);

  // Signature STILL weld micro-spark positioned at the fine gold chain weld join
  // (u=0.625, v=0.468) mapped onto the rig's local plane coordinates so it moves in lockstep with the arm.
  const weldBaseX = (WELD_UV.u - 0.5) * PLANE_SIZE;
  const weldBaseY = (WELD_UV.v - 0.5) * PLANE_SIZE;
  const spark = new T.Sprite(new T.SpriteMaterial({
    map: sparkTexture(),
    transparent: true,
    blending: ADDITIVE_BLENDING,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    opacity: 0
  }));
  spark.position.set(weldBaseX, weldBaseY, 0.085);
  rig.add(spark);

  // ---- animation & interaction state
  let ready = false, lost = false;
  let clock = 0, bloomAge = 0;
  let px = 0, py = 0, tx = 0, ty = 0, scroll = 0, scrollT = 0;
  let activity = 0, prevTx = 0, prevTy = 0, prevScrollT = 0;
  let stillSparkOpacity = null;
  let shimmerScale = 1.0;

  function size() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Match .poster's object-fit: contain 1:1 with zero scale jump when .live activates
    const halfFov = Math.tan((camera.fov * Math.PI) / 360);
    const halfPlane = PLANE_SIZE * 0.5;
    const dist = Math.max(halfPlane / halfFov, halfPlane / (halfFov * camera.aspect));
    camera.position.set(0, 0, dist);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }

  function draw() {
    if (!ready || lost) return;

    const breatheY = Math.sin(clock * 0.58) * 0.012;
    const idleYaw = Math.sin(clock * 0.36) * 0.018;
    const idlePitch = Math.cos(clock * 0.44) * 0.010;

    // Subtle Cartier-grade 3D tilt reacting smoothly to pointer, touch drag, idle breath & scroll
    rig.rotation.set(
      idlePitch + py * 0.048 + scroll * 0.042,
      idleYaw + px * 0.072 + scroll * 0.055,
      -px * 0.012 + scroll * 0.018
    );
    rig.position.set(px * 0.018, breatheY + scroll * 0.04, 0);

    // Subtle 2.5D depth parallax UV offset (clamped <= 0.0075 UV)
    const parX = clamp(-px * 0.0055 - scroll * 0.0022, -0.0075, 0.0075);
    const parY = clamp(py * 0.0045 - scroll * 0.0028, -0.0075, 0.0075);
    shaderUniforms.uParallax.value.set(parX, parY, 0);
    const shimmerGain = (0.62 + 0.38 * clamp(activity + Math.abs(px) * 0.45 + scroll * 0.5, 0, 1)) * shimmerScale;
    shaderUniforms.uLight.value.set(px + scroll * 0.8, py - scroll * 0.5, shimmerGain);
    shaderUniforms.uTime.value = clock;

    // Lock spark onto the weld join including the tiny 2.5D parallax offset
    spark.position.set(
      weldBaseX - parX * PLANE_SIZE,
      weldBaseY - parY * PLANE_SIZE,
      0.085
    );

    // Weld spark envelope: initial ~1.85s graceful bloom + fade, then delicate twinkle on pointer/scroll
    let sparkOp = 0;
    if (stillSparkOpacity !== null) {
      sparkOp = stillSparkOpacity;
    } else {
      let bloom = 0;
      if (bloomAge < WELD_BLOOM_DURATION) {
        const t = bloomAge / WELD_BLOOM_DURATION;
        const rise = clamp(t / 0.16, 0, 1);
        const fall = Math.pow(1 - clamp((t - 0.14) / 0.86, 0, 1), 2.1);
        bloom = rise * rise * (3 - 2 * rise) * fall * 0.92;
      }
      const pulse = 0.5 + 0.5 * Math.sin(clock * 2.6 + px * 3.0 + scroll * 4.0);
      const twinkle = activity * (0.12 + 0.16 * pulse);
      sparkOp = clamp(Math.max(bloom, twinkle), 0, 0.95);
    }

    spark.material.opacity = sparkOp;
    spark.scale.setScalar(0.14 + sparkOp * 0.34);
    spark.material.rotation = clock * 0.18 + px * 0.35 + sparkOp * 0.25;

    renderer.render(scene, camera);
  }

  // ---- loop: pauses cleanly off-screen & when tab is hidden
  let raf = 0, last = 0, onScreen = true, frozen = false, samples = [], step = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const raw = last ? now - last : 16;
    last = now;
    const dt = Math.min(raw / 1000, 1 / 24);
    clock += dt;
    bloomAge += dt;

    // Track pointer/scroll motion to wake the delicate golden twinkle
    const motion = Math.hypot(tx - prevTx, ty - prevTy) * 4.5 + Math.abs(scrollT - prevScrollT) * 5.0;
    prevTx = tx; prevTy = ty; prevScrollT = scrollT;
    activity = clamp(Math.max(activity - dt * 0.65, motion), 0, 1);

    px += (tx - px) * 0.06;
    py += (ty - py) * 0.06;
    scroll += (scrollT - scroll) * 0.08;

    draw();

    // Adaptive FPS degradation / freeze safeguard
    samples.push(raw);
    if (samples.length === 16) {
      const mid = samples.slice().sort((a, b) => a - b)[8];
      samples = [];
      if (mid > 46) {
        step++;
        if (step === 1) { dpr = Math.min(1, dpr); size(); }
        else if (step === 2) { shimmerScale = 0.5; }
        else freeze();
      } else if (step && mid < 24) {
        step = Math.max(0, step - 0.25);
      }
    }
  }

  function freeze() {
    frozen = true;
    stop();
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    bloomAge = WELD_BLOOM_DURATION;
    activity = 0;
    stillSparkOpacity = 0.16;
    size();
    draw();
    canvas.dataset.state = 'still';
  }

  function play() {
    if (ready && !lost && !raf && onScreen && !document.hidden && !frozen) {
      last = 0; samples = [];
      raf = requestAnimationFrame(frame);
      canvas.dataset.state = 'running';
    }
  }

  function stop() {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
      canvas.dataset.state = 'paused';
    }
  }

  new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    onScreen ? play() : stop();
  }, { threshold: 0.02 }).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : play()));
  new ResizeObserver(() => { size(); draw(); }).observe(canvas);

  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') {
      tx = clamp((e.clientX / innerWidth) * 2 - 1, -1, 1);
      ty = clamp((e.clientY / innerHeight) * 2 - 1, -1, 1);
    }
  }, { passive: true });

  let touchStartX = null, touchStartY = null;
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') {
      touchStartX = e.clientX;
      touchStartY = e.clientY;
    }
  }, { passive: true });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' && touchStartX !== null) {
      tx = clamp((e.clientX - touchStartX) / 140, -1, 1);
      ty = clamp((e.clientY - touchStartY) / 140, -1, 1);
    }
  }, { passive: true });
  const endTouch = () => { touchStartX = touchStartY = null; };
  canvas.addEventListener('pointerup', endTouch, { passive: true });
  canvas.addEventListener('pointercancel', endTouch, { passive: true });

  addEventListener('scroll', () => { scrollT = clamp(scrollY / innerHeight, 0, 1); }, { passive: true });
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    lost = true;
    stop();
    frozen = true;
    onLost && onLost();
  });

  // ---- Texture initialization: reuse existing .poster <img> (zero duplicate download)
  function activateWithImage(img) {
    if (ready || lost) return;
    const tex = new T.CanvasTexture(img);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    tex.needsUpdate = true;

    mat.map = tex;
    mat.needsUpdate = true;
    ready = true;
    size();
    draw();
    onReady && onReady();
    play();
  }

  function loadFallbackImage() {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (img.naturalWidth > 0) activateWithImage(img);
      else { lost = true; onLost && onLost(); }
    };
    img.onerror = () => { lost = true; onLost && onLost(); };
    img.src = phone ? 'img/hand-bracelet-v2-m.webp?v=20261210b' : 'img/hand-bracelet-v2.webp?v=20261210b';
  }

  const poster = document.querySelector('.poster');
  if (poster && poster.complete && poster.naturalWidth > 0) {
    activateWithImage(poster);
  } else if (poster) {
    poster.addEventListener('load', () => {
      if (poster.naturalWidth > 0) activateWithImage(poster);
      else loadFallbackImage();
    }, { once: true });
    poster.addEventListener('error', loadFallbackImage, { once: true });
  } else {
    loadFallbackImage();
  }

  return {
    still(open = false, scale = 2) {
      if (!ready && poster && poster.complete && poster.naturalWidth > 0) {
        activateWithImage(poster);
      }
      stop();
      dpr = scale;
      size();
      frozen = true;
      clock = 0;
      bloomAge = WELD_BLOOM_DURATION;
      px = py = scroll = 0;
      activity = open ? 0 : 0.65;
      stillSparkOpacity = open ? 0 : 0.24;
      draw();
      return canvas.toDataURL('image/png');
    }
  };
}
