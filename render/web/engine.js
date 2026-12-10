// 3D explainer engine: procedural characters + sets, deterministic per-frame rendering.
// Everything is generated in code (no external assets), so there are no licensing issues.
import * as THREE from 'three';

const W = 720, H = 1280;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 400);
const root = new THREE.Group();
scene.add(root);
renderer.autoClear = false;
const hudScene = new THREE.Scene();
const hudCam = new THREE.OrthographicCamera(-4.5, 4.5, 8, -8, 0.1, 10); hudCam.position.z = 5;
let hudItems = [];

// ---------- helpers ----------
const rand = (() => { let s = 12345; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const V = (a) => new THREE.Vector3(...a);

const toonGrad = (() => {
  const c = document.createElement('canvas'); c.width = 4; c.height = 1;
  const g = c.getContext('2d');
  ['#555', '#999', '#ddd', '#fff'].forEach((col, i) => { g.fillStyle = col; g.fillRect(i, 0, 1, 1); });
  const t = new THREE.CanvasTexture(c);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  return t;
})();
const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: toonGrad, ...extra });
const basic = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, ...extra });

const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.45)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
function glow(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(size, size, 1);
  return s;
}

const textCache = new Map();
function textSprite(str, { size = 1, color = '#ffffff', stroke = '#000000', font = 'bold 110px Arial Black, Impact, sans-serif' } = {}) {
  const key = str + color + stroke + font;
  let tex = textCache.get(key);
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  g.font = font;
  const w = Math.ceil(g.measureText(str).width) + 60, h = 190;
  if (!tex) {
    c.width = w; c.height = h;
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = stroke; g.strokeText(str, w / 2, h / 2 + 4);
    g.fillStyle = color; g.fillText(str, w / 2, h / 2 + 4);
    tex = new THREE.CanvasTexture(c); tex.userData = { w, h };
    textCache.set(key, tex);
  }
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  m.scale.set(size * tex.userData.w / tex.userData.h, size, 1);
  m.renderOrder = 10;
  return m;
}

// Screen-space text that always fits the portrait frame (world units: 9 wide x 16 tall).
function hudText(str, y, { size = 1.1, color = '#ffffff', stroke = '#000000', pop = true } = {}) {
  const s = textSprite(str, { size, color, stroke });
  const maxW = 8.3;
  let k = 1; if (s.scale.x > maxW) k = maxW / s.scale.x;
  const base = new THREE.Vector3(s.scale.x * k, s.scale.y * k, 1);
  s.position.set(0, y, 0); s.scale.copy(base);
  hudScene.add(s); hudItems.push({ s, base, pop });
  return s;
}

function noiseTexture(base, blobs, n = 220, w = 1024, h = 512) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    g.fillStyle = blobs[i % blobs.length];
    g.globalAlpha = 0.5 + rand() * 0.5;
    const x = rand() * w, y = rand() * h, r = 8 + rand() * 46;
    for (const dx of [-w, 0, w]) { g.beginPath(); g.ellipse(x + dx, y, r * 1.6, r, rand() * 3, 0, 7); g.fill(); }
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const earthTex = (() => noiseTexture('#1f78d1', ['#3fae4c', '#3fae4c', '#2e8b3d', '#ffffff', '#e9f4ff'], 150))();
const earthHotTex = (() => noiseTexture('#b5481f', ['#7a2b12', '#e0722a', '#4d1a0c', '#f0a030'], 150))();
const sunTex = (() => noiseTexture('#ffb21a', ['#ff8a00', '#ffd23f', '#ff9d1f', '#ffe27a'], 260))();
const giantTex = (() => noiseTexture('#d62b12', ['#8f1204', '#ff5a1f', '#a81808', '#ff7a2f'], 260))();

// ---------- characters ----------
function addFace(parent, r, { eye = 0.17, gap = 0.34, y = 0.12, z = null, brows = null } = {}) {
  const face = new THREE.Group();
  z = z ?? r * 0.9;
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group();
    const white = new THREE.Mesh(new THREE.SphereGeometry(r * eye, 14, 12), basic('#ffffff'));
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * eye * 0.5, 10, 8), basic('#101018'));
    pupil.position.z = r * eye * 0.72;
    e.add(white, pupil);
    e.position.set(s * r * gap, r * y, z);
    e.scale.set(1, 1.15, 0.6);
    face.add(e); eyes.push({ g: e, pupil });
    if (brows) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(r * 0.32, r * 0.07, r * 0.05), basic('#2a1200'));
      b.position.set(s * r * gap, r * (y + 0.27), z + r * 0.05);
      b.rotation.z = s * brows;
      face.add(b);
    }
  }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(r * 0.16, 12, 10), basic('#3a0a14'));
  mouth.position.set(0, -r * 0.25, z * 0.98);
  mouth.scale.set(1.3, 0.35, 0.4);
  face.add(mouth);
  parent.add(face);
  return { face, eyes, mouth };
}

function makeKid({ shirt = '#ff5d73', pants = '#2b3a67', skin = '#f2b88c', hair = '#2a1b12' } = {}) {
  const g = new THREE.Group();
  const rig = {};
  const body = new THREE.Group(); g.add(body); rig.body = body;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.45, 6, 12), toon(shirt));
  torso.position.y = 1.22; body.add(torso);
  const hips = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), toon(pants));
  hips.position.y = 0.88; hips.scale.set(1, 0.7, 0.9); body.add(hips);
  const headG = new THREE.Group(); headG.position.y = 1.88; body.add(headG); rig.head = headG;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14), toon(skin)); headG.add(head);
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.355, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), toon(hair));
  hairM.position.y = 0.03; hairM.rotation.x = -0.25; headG.add(hairM);
  const f = addFace(headG, 0.34, { eye: 0.2, gap: 0.36, y: 0.06 });
  rig.eyes = f.eyes; rig.mouth = f.mouth;
  const mkLimb = (x, y, len, col, hand) => {
    const p = new THREE.Group(); p.position.set(x, y, 0);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, len, 4, 8), toon(col)); m.position.y = -len / 2 - 0.05; p.add(m);
    if (hand) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), toon(hand)); h.position.y = -len - 0.12; p.add(h); }
    return p;
  };
  rig.armL = mkLimb(0.42, 1.48, 0.42, shirt, skin); rig.armR = mkLimb(-0.42, 1.48, 0.42, shirt, skin);
  rig.legL = mkLimb(0.16, 0.85, 0.5, pants, '#ffffff'); rig.legR = mkLimb(-0.16, 0.85, 0.5, pants, '#ffffff');
  body.add(rig.armL, rig.armR, rig.legL, rig.legR);
  g.userData.rig = rig;
  return g;
}

function animateKid(g, anim, t, talk) {
  const r = g.userData.rig;
  r.body.position.set(0, 0, 0); r.body.rotation.set(0, 0, 0);
  r.head.rotation.set(0, 0, 0);
  for (const k of ['armL', 'armR', 'legL', 'legR']) r[k].rotation.set(0, 0, 0);
  const s = Math.sin, c = Math.cos;
  switch (anim) {
    case 'walk': case 'run': {
      const f = anim === 'run' ? 11 : 7, a = anim === 'run' ? 0.95 : 0.6;
      r.legL.rotation.x = s(t * f) * a; r.legR.rotation.x = -s(t * f) * a;
      r.armL.rotation.x = -s(t * f) * a; r.armR.rotation.x = s(t * f) * a;
      r.body.position.y = Math.abs(s(t * f)) * 0.08; r.body.rotation.x = anim === 'run' ? 0.18 : 0.04; break; }
    case 'panic':
      r.armL.rotation.z = 2.5 + s(t * 28) * 0.25; r.armR.rotation.z = -2.5 - s(t * 26) * 0.25;
      r.body.position.x = s(t * 31) * 0.03; r.head.rotation.z = s(t * 22) * 0.15; r.head.rotation.y = s(t * 17) * 0.25;
      r.legL.rotation.x = s(t * 20) * 0.4; r.legR.rotation.x = -s(t * 20) * 0.4; break;
    case 'point':
      r.armR.rotation.x = -1.45; r.armR.rotation.z = -0.15; r.armL.rotation.z = 0.15;
      r.head.rotation.y = -0.2 + s(t * 2) * 0.05; r.body.position.y = s(t * 3) * 0.015; break;
    case 'shrug': {
      const k = ease(clamp((t % 1.6) / 0.3));
      r.armL.rotation.z = 0.9 * k; r.armR.rotation.z = -0.9 * k; r.armL.rotation.x = -0.5 * k; r.armR.rotation.x = -0.5 * k;
      r.head.rotation.z = 0.2 * s(t * 2.5); r.body.position.y = 0.06 * k; break; }
    case 'laugh':
      r.body.position.y = Math.abs(s(t * 9)) * 0.1; r.head.rotation.x = -0.3; r.body.rotation.x = -0.1;
      r.armL.rotation.z = 0.5; r.armR.rotation.z = -0.5; break;
    case 'awe':
      r.head.rotation.x = -0.45; r.armL.rotation.z = 0.25; r.armR.rotation.z = -0.25;
      r.body.position.y = s(t * 2) * 0.02; break;
    case 'cheer':
      r.body.position.y = Math.abs(s(t * 6)) * 0.22;
      r.armL.rotation.z = 2.7 + s(t * 12) * 0.2; r.armR.rotation.z = -2.7 - s(t * 12) * 0.2; break;
    case 'wave':
      r.armR.rotation.z = -2.5 + s(t * 10) * 0.35; r.armL.rotation.z = 0.1; r.body.position.y = s(t * 3) * 0.02; break;
    case 'gulp':
      r.head.rotation.x = 0.15 + s(t * 6) * 0.05; r.armL.rotation.z = 0.2; r.armR.rotation.z = -0.2;
      r.body.position.x = s(t * 40) * 0.012; break;
    default:
      r.body.position.y = s(t * 2.2) * 0.02; r.armL.rotation.z = 0.12; r.armR.rotation.z = -0.12;
      r.head.rotation.y = s(t * 0.9) * 0.1;
  }
  const open = talk ? 0.45 + 0.55 * Math.abs(s(t * 11 + s(t * 3))) : 0.2;
  r.mouth.scale.y = 0.2 + open * 0.9;
  const blink = (t % 3.1) > 3.0 ? 0.1 : 1;
  for (const e of r.eyes) e.g.scale.y = 1.15 * blink;
}

function makeBuddy(kind, radius, mood = 'happy') {
  const g = new THREE.Group();
  const isSun = kind === 'sun' || kind === 'giant';
  const tex = kind === 'earth' ? earthTex : kind === 'hot' ? earthHotTex : kind === 'giant' ? giantTex : sunTex;
  const sphereMat = isSun ? new THREE.MeshBasicMaterial({ map: tex }) : toon('#ffffff', { map: tex });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 36, 28), sphereMat);
  g.add(sphere);
  const f = addFace(g, radius, { eye: 0.14, gap: 0.3, y: 0.15, z: radius * 0.93, brows: mood === 'angry' ? 0.45 : null });
  g.userData = { sphere, mood, radius, ...f };
  if (isSun) {
    const col = kind === 'giant' ? '#ff3b1f' : '#ffb347';
    g.add(glow(col, radius * 3.4, 0.9), glow('#ffe9a0', radius * 2.2, 0.55));
    g.userData.glows = g.children.slice(-2);
  }
  return g;
}
function animateBuddy(g, t, talk, mood) {
  const u = g.userData;
  u.sphere.rotation.y = t * 0.25;
  mood = mood || u.mood;
  const m = u.mouth;
  const panic = mood === 'panic' || mood === 'hot';
  m.scale.set(1.3, panic ? 1.4 : talk ? 0.3 + 0.9 * Math.abs(Math.sin(t * 11)) : 0.4, 0.4);
  for (const e of u.eyes) { e.g.scale.set(panic ? 1.35 : 1, panic ? 1.55 : 1.15, 0.6); e.pupil.scale.setScalar(panic ? 0.55 : 1); }
  u.face.position.x = panic ? Math.sin(t * 40) * u.radius * 0.015 : 0;
  if (u.glows) { const p = 1 + Math.sin(t * 2.2) * 0.04; u.glows[0].scale.setScalar(u.radius * 3.4 * p); }
}

function makeStars(n = 900, r0 = 60, r1 = 160) {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = r0 + rand() * (r1 - r0), a = rand() * Math.PI * 2, b = Math.acos(2 * rand() - 1);
    pos.set([r * Math.sin(b) * Math.cos(a), r * Math.cos(b), r * Math.sin(b) * Math.sin(a)], i * 3);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.55, sizeAttenuation: true }));
}

function arrow(color, len, thick = 0.12) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(thick, thick, len, 8), basic(color));
  shaft.position.y = len / 2; g.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(thick * 2.4, thick * 4, 10), basic(color));
  head.position.y = len + thick * 2; g.add(head);
  return g;
}
function ring(radius, color, tube = 0.03, opacity = 0.6) {
  return new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 96),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity }));
}

// ---------- sets ----------
// Each set(P, ctx) builds objects under ctx.g and returns {cam(u), update(t,u,talk)}.
const SETS = {
  hook(P, { g }) {
    const sun = makeBuddy('sun', 4.2, 'angry'); sun.position.set(1.0, 4.6, -15); g.add(sun);
    const earth = makeBuddy('earth', 1.2, 'panic'); earth.position.set(0, 0.0, 0); g.add(earth);
    const sweat = glow('#9fd8ff', 0.35, 0.9); g.add(sweat);
    return {
      cam: (u) => ({ pos: [0, 0.2, lerp(8.5, 6.5, easeOut(u))], target: [0, 0.6, 0] }),
      update: (t, u, talk) => { animateBuddy(sun, t, talk, 'angry'); animateBuddy(earth, t, false, 'panic');
        earth.position.y = Math.sin(t * 6) * 0.04; sweat.position.set(0.95, 0.5 + ((t * 1.2) % 1) * -0.8, 1.4); } };
  },
  question(P, { g, light }) {
    const kid = makeKid(P.kid); kid.position.set(0, -1.6, 0); g.add(kid);
    const sun = makeBuddy('sun', 6, 'angry'); sun.position.set(-3, 5, -18); g.add(sun);
    const q = textSprite('?', { size: 1.6, color: '#ffe14d' }); g.add(q);
    return {
      cam: (u) => ({ pos: [0, 0.4, lerp(8, 6.2, easeOut(u))], target: [0, 0.2, 0] }),
      update: (t, u, talk) => { animateKid(kid, P.anim || 'point', t, talk); animateBuddy(sun, t, false, 'angry');
        q.position.set(0.9, 2.3 + Math.sin(t * 3) * 0.12, 0); q.scale.multiplyScalar(1); } };
  },
  orbit(P, { g }) {
    const sun = makeBuddy('sun', 1.5, 'happy'); g.add(sun);
    const R = 6; const orbitRing = ring(R, '#6fa8ff', 0.04, 0.55); orbitRing.rotation.x = Math.PI / 2; g.add(orbitRing);
    const earth = makeBuddy('earth', 0.7, 'happy'); g.add(earth);
    const pull = arrow('#5aa9ff', 2.2, 0.07); g.add(pull);
    const label = textSprite(P.label || 'FALLING!', { size: 0.9, color: '#6fd0ff' }); g.add(label);
    return {
      cam: (u) => { const a = u * 0.9 + 0.3; return { pos: [Math.sin(a) * 4, 13 - u * 2, 14 - u * 3], target: [0, 0, 0] }; },
      update: (t, u, talk) => {
        const a = t * 0.9; earth.position.set(Math.cos(a) * R, 0, Math.sin(a) * R);
        animateBuddy(sun, t, false); animateBuddy(earth, t, talk);
        const dir = new THREE.Vector3().copy(earth.position).multiplyScalar(-1).normalize();
        pull.position.copy(earth.position).addScaledVector(dir, 1.1); pull.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        pull.scale.setScalar(0.8 + 0.25 * Math.sin(t * 6));
        label.position.copy(earth.position).add(new THREE.Vector3(0, 1.8, 0)); } };
  },
  sideways(P, { g }) {
    const sun = makeBuddy('sun', 3, 'happy'); sun.position.set(0, -9, -2); g.add(sun);
    const earth = makeBuddy('earth', 0.8, 'happy'); g.add(earth);
    const gravity = arrow('#5aa9ff', 1.8, 0.09); gravity.rotation.z = Math.PI; g.add(gravity);
    const vel = arrow('#6bff8a', 2.6, 0.09); vel.rotation.z = -Math.PI / 2; g.add(vel);
    hudText('GRAVITY PULLS DOWN', -5.6, { color: '#6fb8ff', size: 0.9 }); hudText('67,000 MPH SIDEWAYS', 5.6, { color: '#7dff9a', size: 0.9 });
    const lines = []; for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.03, 0.03), basic('#ffffff', { transparent: true, opacity: 0.5 })); l.userData.y = (rand() - 0.5) * 8; l.userData.o = rand() * 20; g.add(l); lines.push(l); }
    return {
      cam: (u) => ({ pos: [lerp(-1, 1, u), 0.5, 9], target: [0, -0.5, 0] }),
      update: (t, u, talk) => { earth.position.set(0, 0.6 + Math.sin(t * 1.6) * 0.1, 0); animateBuddy(earth, t, talk, 'happy'); animateBuddy(sun, t, false);
        gravity.position.set(0, -0.3, 0); vel.position.set(0.9, 0.6, 0);
        for (const l of lines) { l.position.set(6 - ((t * 9 + l.userData.o) % 14), l.userData.y, -1); } } };
  },
  longfall(P, { g }) {
    const sun = makeBuddy('sun', 8, 'happy'); sun.position.set(-6, 1, -26); g.add(sun);
    const planet = new THREE.Mesh(new THREE.SphereGeometry(2.4, 32, 24), toon('#ffffff', { map: earthTex })); planet.position.y = -2.6; g.add(planet);
    const kid = makeKid(P.kid); kid.scale.setScalar(0.6); kid.position.set(0, -0.2, 0.2); g.add(kid);
    return {
      cam: (u) => ({ pos: [lerp(-2, 2, u), 1.2, 7], target: [0, 0.2, 0] }),
      update: (t, u, talk) => { planet.rotation.x = t * 0.2; animateKid(kid, P.anim || 'awe', t, talk); animateBuddy(sun, t, false); } };
  },
  fight(P, { g }) {
    const sun = makeBuddy('sun', 1.7, 'angry'); g.add(sun);
    const ins = [], outs = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const o = arrow('#ff7a1a', 1.1, 0.1); o.userData.a = a; g.add(o); outs.push(o);
      const n = arrow('#4da3ff', 1.1, 0.1); n.userData.a = a; g.add(n); ins.push(n);
    }
    if (P.emphasis !== 'fusion') hudText('GRAVITY', 5.6, { color: '#6fb8ff', size: 1.3 });
    if (P.emphasis !== 'gravity') hudText('FUSION', -5.6, { color: '#ffa04d', size: 1.3 });
    return {
      cam: (u) => ({ pos: [0, 0, lerp(11, 8.5, easeOut(u))], target: [0, 0, 0] }),
      update: (t, u, talk) => { animateBuddy(sun, t, false, 'angry'); sun.scale.setScalar(1 + Math.sin(t * 5) * 0.03);
        const place = (o, rr, inward) => { const a = o.userData.a; o.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0);
          const dir = new THREE.Vector3(Math.cos(a), Math.sin(a), 0).multiplyScalar(inward ? -1 : 1);
          o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); };
        const k = 0.5 + 0.5 * Math.sin(t * 4);
        for (const o of ins) place(o, 3.6 - k * 0.4 - 0.9, true);
        for (const o of outs) place(o, 2.5 + k * 0.4, false); } };
  },
  fuel(P, { g }) {
    const sun = makeBuddy('sun', 2, 'happy'); g.add(sun);
    const parts = []; for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), basic('#9be8ff')); m.userData = { a: rand() * 6.28, b: (rand() - 0.5) * 2, o: rand() }; g.add(m); parts.push(m); }
    hudText('600,000,000 TONS', 5.8, { color: '#ffe14d', size: 1.2 }); hudText('EVERY SECOND', -5.6, { color: '#ffffff', size: 1.2 });
    return {
      cam: (u) => ({ pos: [lerp(-1.5, 1.5, u), 0.3, 10], target: [0, 0, 0] }),
      update: (t, u, talk) => { animateBuddy(sun, t, talk, 'happy');
        for (const p of parts) { const k = ((t * 0.7 + p.userData.o) % 1); const r = lerp(8, 2.2, k);
          p.position.set(Math.cos(p.userData.a) * r, Math.sin(p.userData.a) * r * 0.9, p.userData.b * r * 0.3); p.scale.setScalar(1 - k * 0.5); } } };
  },
  suspense(P, { g }) {
    const kid = makeKid(P.kid); kid.position.set(0, -1.6, 0); g.add(kid);
    const ex = textSprite('!', { size: 2, color: '#ff4d4d' }); g.add(ex);
    const red = glow('#ff2a1a', 18, 0.35); red.position.set(0, 1, -5); g.add(red);
    return {
      cam: (u) => ({ pos: [0, lerp(0.3, 0.1, u), lerp(7, 3.8, easeOut(u))], target: [0, 0.2, 0] }),
      update: (t, u, talk) => { animateKid(kid, 'gulp', t, talk); ex.position.set(1.3, 2.3 + Math.sin(t * 8) * 0.08, 0); } };
  },
  clock(P, { g }) {
    const sun = makeBuddy('sun', 2.4, 'happy'); sun.position.set(0, 1.4, 0); g.add(sun);
    hudText('5 BILLION', -4.2, { color: '#ffe14d', size: 1.8 }); hudText('YEARS LEFT', -5.9, { color: '#ffffff', size: 1.3 });
    return {
      cam: (u) => ({ pos: [0, 0, lerp(11, 8.5, easeOut(u))], target: [0, 0, 0] }),
      update: (t, u, talk) => { animateBuddy(sun, t, talk, 'happy'); sun.userData.sphere.material.color.setScalar(lerp(1, 0.75, u)); } };
  },
  redgiant(P, { g }) {
    const giant = makeBuddy('giant', 9, 'angry'); giant.position.set(0, 0, -26); g.add(giant);
    const earth = makeBuddy('earth', 0.9, 'panic'); earth.position.set(0, 1.2, 0); g.add(earth);
    return {
      cam: (u) => ({ pos: [0, 0.2, lerp(7, 5, u)], target: [0, 0, 0] }),
      update: (t, u, talk) => { const s = lerp(0.35, 1.35, easeOut(clamp(u * 1.3))); giant.scale.setScalar(s); giant.position.z = -26 + u * 14;
        animateBuddy(giant, t, false, 'angry'); animateBuddy(earth, t, false, 'panic'); earth.position.y = 1.2 + Math.sin(t * 8) * 0.05; } };
  },
  boil(P, { g }) {
    const earth = makeBuddy('earth', 2.0, 'hot'); g.add(earth);
    const steam = []; for (let i = 0; i < 26; i++) { const s = glow('#ffffff', 1.1, 0.35); s.userData = { x: (rand() - 0.5) * 3, o: rand() }; g.add(s); steam.push(s); }
    hudText('1 BILLION YEARS', 5.6, { color: '#ffb04d', size: 1.3 });
    const glowRed = glow('#ff5a1f', 9, 0.4); glowRed.position.z = -2; g.add(glowRed);
    return {
      cam: (u) => ({ pos: [0, 0.2, lerp(9, 7, u)], target: [0, 0.2, 0] }),
      update: (t, u, talk) => { animateBuddy(earth, t, false, 'hot'); const k = clamp(u * 1.5);
        earth.userData.sphere.material.map = k > 0.45 ? earthHotTex : earthTex; earth.userData.sphere.material.needsUpdate = true;
        for (const s of steam) { const p = (t * 0.5 + s.userData.o) % 1; s.position.set(s.userData.x * (0.6 + p), 1.2 + p * 3.2, 1.5); s.material.opacity = 0.4 * (1 - p) * k; } } };
  },
  stretch(P, { g }) {
    const giant = makeBuddy('giant', 2.6, 'angry'); g.add(giant);
    const earth = makeBuddy('earth', 0.6, 'panic'); g.add(earth);
    const o1 = ring(6.5, '#ffffff', 0.03, 0.35), o2 = ring(9.5, '#7fb4ff', 0.04, 0.7);
    o1.rotation.x = o2.rotation.x = Math.PI / 2; g.add(o1, o2);
    hudText('PULLED IN?', 5.6, { color: '#ff6b4d', size: 1.4 });
    return {
      cam: (u) => ({ pos: [0, 15, 10 + u * 2], target: [0, 0, 0] }),
      update: (t, u, talk) => { animateBuddy(giant, t, false, 'angry'); animateBuddy(earth, t, false, 'panic');
        const r = u < 0.6 ? lerp(6.5, 9.5, ease(u / 0.6)) : lerp(9.5, 3.4, ease((u - 0.6) / 0.4));
        const a = t * 1.1; earth.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); } };
  },
  shrug(P, { g }) {
    const kid = makeKid(P.kid); kid.position.set(0, -1.6, 0); g.add(kid);
    const qs = []; for (let i = 0; i < 5; i++) { const q = textSprite('?', { size: 1.1, color: ['#ffe14d', '#6fd0ff', '#ff8aa0'][i % 3] }); qs.push(q); g.add(q); }
    if (P.text) hudText(P.text, 5.6, { color: '#ffffff', size: 1.4 });
    return {
      cam: (u) => ({ pos: [lerp(1.2, -1.2, u), 0.3, 7.4], target: [0, 0.2, 0] }),
      update: (t, u, talk) => { animateKid(kid, 'shrug', t, talk);
        qs.forEach((q, i) => q.position.set(Math.sin(i * 1.7 + t) * 2, 1.2 + ((t * 0.8 + i * 0.37) % 1.4) * 1.6, Math.cos(i) * 0.5)); } };
  },
  cta(P, { g }) {
    const earth = makeBuddy('earth', 1.1, 'happy'); earth.position.set(0, 0.2, 0); g.add(earth);
    const a = hudText('SWALLOWED?', -4.6, { color: '#ff7a5c', size: 1.5 });
    const b = hudText('SURVIVES?', -6.4, { color: '#6bff9a', size: 1.5 });
    const kid = makeKid(P.kid); kid.scale.setScalar(0.7); kid.position.set(-2.4, -1.1, 0.5); g.add(kid);
    return {
      cam: (u) => ({ pos: [0, 0.2, lerp(9, 7.5, u)], target: [0, -0.8, 0] }),
      update: (t, u, talk) => { animateBuddy(earth, t, talk, 'happy'); earth.position.y = 0.6 + Math.sin(t * 3) * 0.08;
        animateKid(kid, 'cheer', t, talk); } };
  },
  outro(P, { g }) {
    const sun = makeBuddy('sun', 4, 'happy'); sun.position.set(3, 2.5, -10); g.add(sun);
    const earth = makeBuddy('earth', 1.0, 'happy'); earth.position.set(-1.6, -0.6, 0); g.add(earth);
    const kid = makeKid(P.kid); kid.scale.setScalar(0.75); kid.position.set(1.4, -1.5, 0.5); g.add(kid);
    return {
      cam: (u) => ({ pos: [0, 0.3, lerp(5.5, 9, easeOut(u))], target: [0, 0, 0] }),
      update: (t, u, talk) => { animateBuddy(sun, t, false, 'happy'); animateBuddy(earth, t, talk, 'happy'); animateKid(kid, 'wave', t, talk); } };
  },
};

// ---------- timeline ----------
let timeline = null, cur = -1, built = null, stars = null, curG = null;
const keyLight = new THREE.DirectionalLight('#fff1d6', 2.2); keyLight.position.set(4, 6, 8); scene.add(keyLight);
scene.add(new THREE.AmbientLight('#7d86c9', 1.6));
const rim = new THREE.DirectionalLight('#6fa8ff', 1.2); rim.position.set(-6, 2, -4); scene.add(rim);

window.setup = (tl) => { timeline = tl; scene.background = new THREE.Color('#060818'); stars = makeStars(); scene.add(stars); return true; };

function build(i) {
  if (curG) { root.remove(curG); }
  for (const h of hudItems) hudScene.remove(h.s); hudItems = [];
  const shot = timeline.shots[i];
  curG = new THREE.Group(); root.add(curG);
  const fn = SETS[shot.set] || SETS.question;
  built = fn(shot.params || {}, { g: curG });
  scene.background = new THREE.Color(shot.bg || '#060818');
  cur = i;
}

window.renderFrame = (time) => {
  let i = timeline.shots.findIndex((s) => time >= s.start && time < s.start + s.dur);
  if (i < 0) i = timeline.shots.length - 1;
  if (i !== cur) build(i);
  const s = timeline.shots[i];
  const t = time - s.start, u = clamp(t / s.dur);
  built.update(time, u, true);
  for (const h of hudItems) {
    const k = h.pop ? 1 + 0.18 * Math.sin(clamp(t / 0.3) * Math.PI) * (t < 0.3 ? 1 : 0) - (t < 0.3 ? (1 - easeOut(clamp(t / 0.3))) * 0.6 : 0) : 1;
    h.s.scale.set(h.base.x * Math.max(0.05, k), h.base.y * Math.max(0.05, k), 1);
  }
  const cm = built.cam(u);
  const p = V(cm.pos), tg = V(cm.target);
  const mv = s.cam || 'none';
  if (mv === 'shake') { p.x += Math.sin(time * 53) * 0.05; p.y += Math.cos(time * 47) * 0.05; }
  if (mv === 'push') p.lerp(tg, u * 0.18);
  if (mv === 'pull') p.addScaledVector(p.clone().sub(tg).normalize(), u * 1.8);
  if (mv === 'drift') { p.x += Math.sin(time * 0.7) * 0.5; p.y += Math.cos(time * 0.5) * 0.25; }
  if (mv === 'punch') p.lerp(tg, 0.22 * (1 - easeOut(clamp(t / 0.25))));
  camera.position.copy(p); camera.lookAt(tg);
  stars.rotation.y = time * 0.01;
  renderer.clear();
  renderer.render(scene, camera);
  renderer.clearDepth();
  renderer.render(hudScene, hudCam);
  return i;
};
window.__ready = true;
