// Lecture engine: DOM text/equations (KaTeX) + canvas physics diagrams + 3D teacher + subtitles.
// Deterministic: renderFrame(time) draws exactly that moment from the timeline.
import * as THREE from 'three';
import katex from '/node_modules/katex/dist/katex.mjs';
import { makeKid, animateKid } from './characters.js';
import { D } from './diagrams.js';

const $ = (id) => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
let TL = null, curSeg = -1, segState = null;

// ---------- teacher ----------
const tr = new THREE.WebGLRenderer({ canvas: $('teacher'), alpha: true, antialias: true });
tr.setPixelRatio(1); tr.setSize(320, 510, false); tr.outputColorSpace = THREE.SRGBColorSpace;
const ts = new THREE.Scene();
const tcam = new THREE.PerspectiveCamera(34, 320 / 510, 0.1, 50);
tcam.position.set(0, 0.55, 5.3); tcam.lookAt(0, 0.45, 0);
ts.add(new THREE.AmbientLight('#aab4ff', 1.7));
const key = new THREE.DirectionalLight('#fff3dd', 2.4); key.position.set(3, 5, 6); ts.add(key);
const rim = new THREE.DirectionalLight('#6fa8ff', 1.2); rim.position.set(-4, 2, -3); ts.add(rim);
const teacher = makeKid({ shirt: '#3d7bff', pants: '#1f2a52', hair: '#1b1209' });
teacher.position.set(0, -0.9, 0); ts.add(teacher);

// ---------- rich text (inline $math$) ----------
function rich(s) {
  return s.split('$').map((part, i) => i % 2 ? katex.renderToString(part, { throwOnError: false }) :
    part.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*\*(.+?)\*\*/g, '<b style="color:var(--acc)">$1</b>')).join('');
}
function disp(tex) { return katex.renderToString(tex, { displayMode: true, throwOnError: false }); }

function buildItems(seg) {
  const box = $('text'); box.innerHTML = '';
  const els = [];
  const p = seg.params;
  if (p.table) {
    const t = document.createElement('table');
    t.innerHTML = '<tr>' + p.table.cols.map((c) => `<th>${rich(c)}</th>`).join('') + '</tr>';
    for (const r of p.table.rows) {
      const tr_ = document.createElement('tr'); tr_.className = 'row';
      tr_.innerHTML = r.map((c) => `<td>${rich(c)}</td>`).join('');
      t.appendChild(tr_); els.push(tr_);
    }
    box.appendChild(t);
    if (p.table.fs) t.style.fontSize = p.table.fs + 'px';
    return els;
  }
  for (const raw of p.items || []) {
    const d = document.createElement('div'); d.className = 'item';
    let s = raw;
    if (s.startsWith('=')) { d.classList.add('eq'); d.innerHTML = disp(s.slice(1)); }
    else if (s.startsWith('>')) { d.classList.add('key'); d.innerHTML = rich(s.slice(1).trim()); }
    else if (s.startsWith('#')) { d.classList.add('ans'); d.innerHTML = rich(s.slice(1).trim()); }
    else if (s.startsWith('?')) { d.classList.add('q'); d.innerHTML = rich(s.slice(1).trim()); }
    else if (s.startsWith('-')) { d.innerHTML = rich(s.slice(1).trim()); }
    else { d.classList.add('bul'); d.innerHTML = rich(s); }
    if (p.fs) d.style.fontSize = p.fs + 'px';
    box.appendChild(d); els.push(d);
  }
  return els;
}

// ---------- timeline helpers ----------
function prepare(tl) {
  for (const seg of tl.segments) {
    // time at which each reveal step (1..n) begins
    seg.stepStart = [];
    seg.lines.forEach((l, i) => {
      const r = l.show ?? i + 1;
      for (let k = seg.stepStart.length; k < r; k++) seg.stepStart[k] = l.start;
    });
  }
}

function enter(i) {
  const seg = TL.segments[i]; const p = seg.params || (seg.params = {});
  $('chip').textContent = seg.chip || TL.chip || '';
  $('heading').textContent = p.heading || '';
  const isDiag = seg.scene === 'diagram';
  $('diagram').style.display = isDiag ? 'block' : 'none';
  $('caption').style.display = isDiag ? 'block' : 'none';
  $('title').style.display = seg.scene === 'title' ? 'block' : 'none';
  $('text').style.display = (seg.scene === 'text') ? 'block' : 'none';
  segState = { items: [] };
  if (seg.scene === 'text') {
    $('text').style.transform = ''; $('text').style.width = '880px';
    segState.items = buildItems(seg);
    const h = $('text').scrollHeight, maxH = 515;  // shrink long slides so they never touch the subtitle band
    if (h > maxH) { const k = maxH / h; $('text').style.transformOrigin = 'top left'; $('text').style.transform = `scale(${k})`; $('text').style.width = (880 / k) + 'px'; }
  }
  if (seg.scene === 'title') { $('title').querySelector('h1').innerHTML = rich(p.title || '').replace(/&lt;br&gt;/g, '<br>'); $('title').querySelector('h2').innerHTML = rich(p.subtitle || ''); }
  if (isDiag && p.textTop) $('caption').style.display = 'block';
  curSeg = i;
}

window.setup = async (tl) => {
  TL = tl; prepare(tl);
  await document.fonts.load('700 30px NotoDeva', 'अआइ'); await document.fonts.ready;
  return true;
};

window.renderFrame = (time) => {
  let si = TL.segments.findIndex((s) => time >= s.start && time < s.start + s.dur);
  if (si < 0) si = TL.segments.length - 1;
  if (si !== curSeg) enter(si);
  const seg = TL.segments[si], p = seg.params;
  const t = time - seg.start;

  // current line + reveal step
  let li = -1;
  for (let i = 0; i < seg.lines.length; i++) if (time >= seg.lines[i].start - 0.02) li = i;
  const line = li >= 0 ? seg.lines[li] : null;
  const step = line ? (line.show ?? li + 1) : 0;
  const stepT = step > 0 ? time - seg.stepStart[step - 1] : t;
  const speaking = line && time >= line.speechStart && time <= line.speechEnd;

  // progress bar, subtitles
  $('prog').style.width = (100 * time / TL.total).toFixed(2) + '%';
  const sub = $('sub');
  if (line && time >= line.start - 0.02 && time <= line.end + 0.15) { if (sub.dataset.k !== seg.id + ':' + li) { sub.textContent = line.say; sub.style.fontSize = (line.say.length > 120 ? 26 : line.say.length > 90 ? 29 : 31) + 'px'; sub.dataset.k = seg.id + ':' + li; } sub.style.opacity = '1'; }
  else sub.style.opacity = '0';

  // DOM reveal with deterministic fade
  if (seg.scene === 'text') {
    segState.items.forEach((el, k) => {
      const st = seg.stepStart[k];
      const a = st === undefined ? 0 : clamp((time - st) / 0.35);
      el.style.opacity = a; el.style.transform = `translateY(${(1 - a) * 12}px)`;
    });
  }
  if (seg.scene === 'title') { const a = clamp(t / 0.6); $('title').style.opacity = a; }

  // diagram
  if (seg.scene === 'diagram') {
    const cv = $('diagram'), c = cv.getContext('2d');
    c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, 880, 470);
    const fn = D[p.name];
    if (fn) fn(c, 880, 470, time, step, stepT, p, seg.stepStart);
    const caps = p.captions || [];
    const cap = $('caption'); const ctext = caps[Math.min(step, caps.length) - 1] || '';
    if (cap.dataset.k !== ctext) { cap.innerHTML = rich(ctext); cap.dataset.k = ctext; }
  }

  // teacher
  const anim = (line && line.anim) || seg.teacher || (seg.scene === 'diagram' ? 'point' : 'idle');
  teacher.rotation.y = anim === 'point' ? -0.5 : 0;
  animateKid(teacher, anim, time, !!speaking);
  tr.render(ts, tcam);
  return si;
};
window.__ready = true;
