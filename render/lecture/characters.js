// Teacher character (shared code with the Shorts engine).
import * as THREE from 'three';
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


export { makeKid, animateKid };
