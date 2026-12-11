// Animated physics diagrams drawn on a 880x470 canvas (2x supersampled).
// Signature: fn(c, W, H, time, step, stepT, params, stepStarts)
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const COL = { ink: '#f2f5ff', dim: '#9fb0e8', acc: '#ffd54a', blue: '#5aa9ff', green: '#5df0a0', red: '#ff7a6b', org: '#ffa94d', pink: '#ff8ad8', cyan: '#4de3ff' };
const FONT = '"DejaVu Sans", sans-serif';

function txt(c, s, x, y, o = {}) {
  c.font = `${o.bold === false ? '' : 'bold '}${o.size || 20}px ${FONT}`;
  c.fillStyle = o.color || COL.ink; c.textAlign = o.align || 'center'; c.textBaseline = o.base || 'middle';
  if (o.stroke) { c.lineWidth = 4; c.strokeStyle = '#0a1030'; c.lineJoin = 'round'; c.strokeText(s, x, y); }
  c.fillText(s, x, y);
}
function ln(c, x1, y1, x2, y2, color = COL.ink, w = 2, dash = null) {
  c.beginPath(); c.setLineDash(dash || []); c.strokeStyle = color; c.lineWidth = w; c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]);
}
function arrow(c, x1, y1, x2, y2, color = COL.ink, w = 3, head = 11) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ln(c, x1, y1, x2 - Math.cos(a) * head * 0.6, y2 - Math.sin(a) * head * 0.6, color, w);
  c.beginPath(); c.fillStyle = color; c.moveTo(x2, y2);
  c.lineTo(x2 - head * Math.cos(a - 0.4), y2 - head * Math.sin(a - 0.4)); c.lineTo(x2 - head * Math.cos(a + 0.4), y2 - head * Math.sin(a + 0.4)); c.closePath(); c.fill();
}
function circ(c, x, y, r, color, w = 2, dash = null, fill = null) {
  c.beginPath(); c.setLineDash(dash || []); c.arc(x, y, Math.max(0, r), 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); } if (color) { c.strokeStyle = color; c.lineWidth = w; c.stroke(); } c.setLineDash([]);
}
function dot(c, x, y, r = 5, color = COL.acc) { circ(c, x, y, r, null, 0, null, color); }
function fadeIn(stepT, d = 0.5) { return clamp(stepT / d); }
function lamColor(l) { // l in [0,1]: blue -> red
  const h = 240 - 240 * l; return `hsl(${h},95%,60%)`;
}
function dimension(c, x1, y1, x2, y2, label, color = COL.ink, off = 0) {
  arrow(c, x1, y1, x2, y2, color, 2, 9); arrow(c, x2, y2, x1, y1, color, 2, 9);
  txt(c, label, (x1 + x2) / 2 + off, (y1 + y2) / 2 - 14, { size: 20, color });
}
function angleArc(c, x, y, r, a0, a1, color, label, lr = 1.5) {
  c.beginPath(); c.strokeStyle = color; c.lineWidth = 2.5; c.arc(x, y, r, a0, a1, a1 < a0); c.stroke();
  const m = (a0 + a1) / 2; txt(c, label, x + Math.cos(m) * r * lr, y + Math.sin(m) * r * lr, { size: 20, color });
}

export const D = {};

// ---------------------------------------------------------------- Capacitor / displacement current
D.capacitor = (c, W, H, time, step, stepT) => {
  const cy = 235, xL = 385, xR = 495, ph = (time * 0.8) % 1;
  ln(c, 70, cy, xL, cy, COL.ink, 4); ln(c, xR, cy, 810, cy, COL.ink, 4);
  ln(c, xL, cy - 95, xL, cy + 95, COL.blue, 7); ln(c, xR, cy - 95, xR, cy + 95, COL.red, 7);
  for (let i = 0; i < 4; i++) { // conduction current dots in wires
    const x = 90 + ((i * 70 + ph * 70) % 280); dot(c, x, cy, 5, COL.acc);
    const x2 = 520 + ((i * 70 + ph * 70) % 280); dot(c, x2, cy, 5, COL.acc);
  }
  arrow(c, 200, cy - 22, 270, cy - 22, COL.acc, 3); txt(c, 'I (conduction current)', 170, cy - 44, { size: 18, color: COL.acc, align: 'left' });
  txt(c, 'plate A', xL, cy + 118, { size: 18, color: COL.blue }); txt(c, 'plate B', xR, cy + 118, { size: 18, color: COL.red });
  const q = 1 + Math.floor(((time * 0.5) % 1) * 6); // charges build up
  for (let i = 0; i < q; i++) { txt(c, '+', xL - 14, cy - 80 + i * 28, { size: 22, color: COL.blue }); txt(c, '−', xR + 14, cy - 80 + i * 28, { size: 22, color: COL.red }); }
  const nE = 1 + q;
  for (let i = 0; i < nE; i++) { const y = cy - 80 + i * (160 / nE) + 10; arrow(c, xL + 8, y, xR - 8, y, 'rgba(255,255,255,.55)', 2, 8); }
    if (step >= 1) { // Amperian loop around the wire
    const a = fadeIn(stepT); c.globalAlpha = a;
    c.beginPath(); c.setLineDash([8, 6]); c.strokeStyle = COL.green; c.lineWidth = 3; c.ellipse(260, cy, 24, 70, 0, 0, TAU); c.stroke(); c.setLineDash([]);
    c.fillStyle = 'rgba(93,240,160,.15)'; c.beginPath(); c.ellipse(260, cy, 24, 70, 0, 0, TAU); c.fill();
    txt(c, 'Amperian loop', 260, cy + 98, { size: 18, color: COL.green }); txt(c, 'Surface S1: the wire passes through it', 40, 70, { size: 17, color: COL.green, align: 'left' });
    c.globalAlpha = 1;
  }
  if (step >= 2) { // bulging surface S2 passes through the gap
    const a = fadeIn(stepT); c.globalAlpha = a;
    c.beginPath(); c.strokeStyle = COL.red; c.lineWidth = 3; c.setLineDash([8, 6]);
    c.moveTo(260, cy - 70); c.bezierCurveTo(330, cy - 120, 440, cy - 80, 440, cy); c.bezierCurveTo(440, cy + 80, 330, cy + 120, 260, cy + 70); c.stroke(); c.setLineDash([]);
    txt(c, 'Surface S2: goes through the gap,', 520, 60, { size: 17, color: COL.red, align: 'left' }); txt(c, 'NO conduction current crosses it', 520, 84, { size: 17, color: COL.red, align: 'left' });
    c.globalAlpha = 1;
  }
  if (step >= 3) { // displacement current
    const a = fadeIn(stepT); c.globalAlpha = a;
    const pulse = 0.6 + 0.4 * Math.sin(time * 6);
    c.fillStyle = `rgba(255,169,77,${0.25 * pulse})`; c.fillRect(xL + 2, cy - 90, xR - xL - 4, 180);
    txt(c, 'Id = ε₀ dΦE/dt', (xL + xR) / 2, cy + 72, { size: 22, color: COL.org, stroke: true });
    txt(c, 'changing E  ⇒  displacement current', 640, cy + 150, { size: 19, color: COL.org });
    c.globalAlpha = 1;
  }
};

// ---------------------------------------------------------------- EM wave in 3D
D.emwave = (c, W, H, time, step, stepT) => {
  const ox = 90, oy = 255, L = 700, lam = 230, A = 95, v = 140;
  const bx = -0.62, by = 0.5; // screen offset of the B direction (into the page)
  const P = (x, e, b) => [ox + x + bx * b, oy - e + by * b];
  // axis
  arrow(c, ox, oy, ox + L + 40, oy, COL.ink, 3); txt(c, 'direction of propagation (c)', 860, oy + 30, { size: 18, color: COL.ink, align: 'right' });
  // planes
  c.fillStyle = 'rgba(90,169,255,.07)'; c.beginPath(); c.moveTo(...P(0, -A - 10, 0)); c.lineTo(...P(L, -A - 10, 0)); c.lineTo(...P(L, A + 10, 0)); c.lineTo(...P(0, A + 10, 0)); c.fill();
  c.fillStyle = 'rgba(255,169,77,.07)'; c.beginPath(); c.moveTo(...P(0, 0, -A)); c.lineTo(...P(L, 0, -A)); c.lineTo(...P(L, 0, A)); c.lineTo(...P(0, 0, A)); c.fill();
  const k = TAU / lam, w = k * v;
  const hiE = step === 1, hiB = step === 2;
  // B curve (orange) and E curve (blue)
  for (const which of ['B', 'E']) {
    c.beginPath(); c.lineWidth = which === 'E' ? (hiE ? 5 : 3.5) : (hiB ? 5 : 3.5); c.strokeStyle = which === 'E' ? COL.blue : COL.org;
    for (let x = 0; x <= L; x += 4) { const a = A * Math.sin(k * x - w * time); const p = which === 'E' ? P(x, a, 0) : P(x, 0, a); x === 0 ? c.moveTo(...p) : c.lineTo(...p); }
    c.stroke();
    for (let x = 0; x <= L; x += 20) {
      const a = A * Math.sin(k * x - w * time); const p0 = P(x, 0, 0), p1 = which === 'E' ? P(x, a, 0) : P(x, 0, a);
      ln(c, p0[0], p0[1], p1[0], p1[1], which === 'E' ? 'rgba(90,169,255,.55)' : 'rgba(255,169,77,.55)', 1.6);
    }
  }
  txt(c, 'E  (electric field)', ox + 40, oy - A - 36, { size: 21, color: COL.blue, align: 'left' });
  txt(c, 'B  (magnetic field)', ox - 80, oy + 120, { size: 21, color: COL.org, align: 'left' });
  if (step >= 3) {
    const a = fadeIn(stepT); c.globalAlpha = a; const x0 = 720, y0 = 92;
    c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(640, 6, 230, 134);
    arrow(c, x0, y0, x0, y0 - 62, COL.blue, 4); txt(c, 'E', x0 - 16, y0 - 62, { color: COL.blue, size: 22 });
    arrow(c, x0, y0, x0 + bx * 70, y0 + by * 70, COL.org, 4); txt(c, 'B', x0 + bx * 70 - 14, y0 + by * 70 + 4, { color: COL.org, size: 22 });
    arrow(c, x0, y0, x0 + 80, y0, COL.ink, 4); txt(c, 'E × B', x0 + 90, y0 - 4, { size: 20, align: 'left' });
    txt(c, 'E ⟂ B ⟂ direction', 755, 126, { size: 16, color: COL.acc });
    c.globalAlpha = 1;
  }
};

// ---------------------------------------------------------------- EM spectrum
const BANDS = [
  { n: 'Radio', c: '#ff6b6b', l: '> 0.1 m', f: '< 3 GHz', s: 'Oscillating circuits in antennas', u: 'Radio and TV broadcast, mobile communication' },
  { n: 'Microwave', c: '#ffa94d', l: '1 mm – 0.1 m', f: '3 GHz – 300 GHz', s: 'Klystron / magnetron valves', u: 'Radar, microwave oven, satellite links' },
  { n: 'Infrared', c: '#ff5252', l: '700 nm – 1 mm', f: '300 GHz – 430 THz', s: 'Hot bodies, molecular vibrations', u: 'Remote controls, night vision, physiotherapy, greenhouse effect' },
  { n: 'Visible', c: '#5df0a0', l: '400 – 700 nm', f: '430 – 750 THz', s: 'Atomic electrons, Sun, lamps', u: 'Vision, photography, optical communication' },
  { n: 'Ultraviolet', c: '#8a7bff', l: '1 – 400 nm', f: '750 THz – 300 PHz', s: 'Sun, special lamps, arcs', u: 'Sterilising water (LASIK eye surgery), detecting forged notes' },
  { n: 'X-rays', c: '#4de3ff', l: '0.01 – 10 nm', f: '30 PHz – 30 EHz', s: 'High-speed electrons hitting a metal target', u: 'Medical imaging, airport security, crystal structure' },
  { n: 'Gamma', c: '#e6e6ff', l: '< 0.01 nm', f: '> 30 EHz', s: 'Radioactive nuclei', u: 'Cancer treatment, sterilising food, nuclear studies' },
];
D.spectrum = (c, W, H, time, step, stepT) => {
  const bw = 120, x0 = 20, y0 = 80;
  arrow(c, 40, 40, 840, 40, COL.dim, 2.5); txt(c, 'frequency and energy increase  →', 440, 22, { size: 18, color: COL.dim });
  arrow(c, 840, 190, 40, 190, COL.dim, 2.5); txt(c, '←  wavelength increases', 440, 210, { size: 18, color: COL.dim });
  BANDS.forEach((b, i) => {
    const on = step === i + 1, x = x0 + i * bw;
    c.fillStyle = b.c; c.globalAlpha = step === 0 || on ? 1 : 0.35;
    c.fillRect(x + 2, y0 + (on ? -8 : 0), bw - 4, 90 + (on ? 16 : 0));
    c.globalAlpha = 1;
    txt(c, b.n, x + bw / 2, y0 + 45, { size: 19, color: '#101020' });
  });
  const vx = x0 + 3 * bw; const g = c.createLinearGradient(vx, 0, vx + bw, 0);
  ['#8b00ff', '#4b0082', '#0000ff', '#00ff00', '#ffff00', '#ff7f00', '#ff0000'].forEach((cl, i) => g.addColorStop(i / 6, cl));
  c.globalAlpha = (step === 0 || step === 4) ? 1 : 0.35; c.fillStyle = g; c.fillRect(vx + 2, y0 + 62, bw - 4, 24); c.globalAlpha = 1;
  if (step >= 1 && step <= 7) {
    const b = BANDS[step - 1], a = fadeIn(stepT, 0.4); c.globalAlpha = a;
    c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(30, 235, 820, 215);
    c.fillStyle = b.c; c.fillRect(30, 235, 10, 215);
    txt(c, b.n, 60, 262, { size: 30, color: b.c, align: 'left' });
    txt(c, 'Wavelength:  ' + b.l, 60, 305, { size: 21, align: 'left' }); txt(c, 'Frequency:  ' + b.f, 60, 338, { size: 21, align: 'left' });
    txt(c, 'Source:  ' + b.s, 60, 378, { size: 21, color: COL.acc, align: 'left' }); txt(c, 'Uses:  ' + b.u, 60, 415, { size: 21, color: COL.green, align: 'left' });
    c.globalAlpha = 1;
  } else if (step >= 8) {
    txt(c, 'All travel at c = 3 × 10⁸ m/s in vacuum', 440, 320, { size: 30, color: COL.acc });
    txt(c, 'c = f λ', 440, 375, { size: 30, color: '#fff' });
  }
};

// ---------------------------------------------------------------- Wavefront types
D.wavefronts = (c, W, H, time, step, stepT) => {
  const pw = 290, cy = 235, ph = (time * 0.5) % 1;
  const panels = [{ t: 'Spherical', s: 'point source', x: 150 }, { t: 'Plane', s: 'source very far away', x: 440 }, { t: 'Cylindrical', s: 'linear (slit) source', x: 730 }];
  panels.forEach((p, i) => {
    if (step < i + 1) return; const a = i + 1 === step ? fadeIn(stepT) : 1; c.globalAlpha = a;
    txt(c, p.t, p.x, 30, { size: 25, color: COL.acc }); txt(c, p.s, p.x, 58, { size: 17, color: COL.dim });
    c.save(); c.beginPath(); c.rect(p.x - pw / 2 + 6, 80, pw - 12, 340); c.clip();
    if (i === 0) {
      dot(c, p.x, cy, 7, COL.acc);
      for (let k = 0; k < 4; k++) { const r = (k + ph) * 40; circ(c, p.x, cy, r, COL.blue, 3); }
      for (let a2 = 0; a2 < 8; a2++) { const an = a2 * TAU / 8; arrow(c, p.x + Math.cos(an) * 20, cy + Math.sin(an) * 20, p.x + Math.cos(an) * 150, cy + Math.sin(an) * 150, 'rgba(255,255,255,.35)', 1.5, 8); }
    } else if (i === 1) {
      for (let k = -1; k < 4; k++) { const x = p.x - 120 + (k + ph) * 70; ln(c, x, 90, x, 410, COL.blue, 3.5); }
      for (let y = 120; y < 410; y += 60) arrow(c, p.x - 130, y, p.x + 130, y, 'rgba(255,255,255,.35)', 1.5, 8);
    } else {
      ln(c, p.x, 120, p.x, 350, COL.acc, 7);
      for (let k = 0; k < 4; k++) { const r = (k + ph) * 36 + 6, ry = r * 0.36; c.strokeStyle = COL.blue; c.lineWidth = 3; c.beginPath(); c.ellipse(p.x, 120, r, ry, 0, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(p.x, 350, r, ry, 0, 0, Math.PI); c.stroke(); ln(c, p.x - r, 120, p.x - r, 350, COL.blue, 2.5); ln(c, p.x + r, 120, p.x + r, 350, COL.blue, 2.5); }
    }
    c.restore(); c.globalAlpha = 1;
  });
  if (step >= 4) txt(c, 'Rays are always perpendicular to the wavefront', 440, 445, { size: 22, color: COL.green });
};

// ---------------------------------------------------------------- Huygens principle
D.huygens = (c, W, H, time, step, stepT) => {
  const x0 = 250, ys = [], N = 9; for (let i = 0; i < N; i++) ys.push(95 + i * 35);
  const R = step >= 2 ? (step === 2 ? 125 * ease(clamp(stepT / 3)) : 125) : 0;
  ln(c, x0, 80, x0, 390, COL.blue, 4); txt(c, 'primary wavefront', x0 - 40, 36, { size: 19, color: COL.blue, align: 'right' }); txt(c, 'A', x0 - 20, 80, { size: 20 }); txt(c, 'B', x0 - 20, 390, { size: 20 });
  if (step >= 1) { const a = fadeIn(stepT); ys.forEach((y) => dot(c, x0, y, 6 * (step === 1 ? a : 1), COL.acc)); }
  if (step >= 2) {
    c.save(); ys.forEach((y) => { c.beginPath(); c.arc(x0, y, R, -Math.PI / 2, Math.PI / 2); c.strokeStyle = 'rgba(93,240,160,.8)'; c.lineWidth = 2; c.stroke(); });
    c.setLineDash([5, 6]); ys.forEach((y) => { c.beginPath(); c.arc(x0, y, R, Math.PI / 2, 1.5 * Math.PI); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; c.stroke(); }); c.restore();
    txt(c, 'secondary wavelets  (radius = v t)', 640, 380, { size: 19, color: COL.green });
  }
  if (step >= 3) { const a = fadeIn(stepT); c.globalAlpha = a; ln(c, x0 + 125, 80, x0 + 125, 390, COL.acc, 5); txt(c, "new wavefront A'B'", x0 + 150, 36, { size: 19, color: COL.acc, align: 'left' }); arrow(c, x0 + 10, 235, x0 + 115, 235, COL.ink, 2, 9); dimension(c, x0, 410, x0 + 125, 410, 'v t', COL.ink); c.globalAlpha = 1; }
  if (step >= 4) { const a = fadeIn(stepT); c.globalAlpha = a; txt(c, 'no backward wave', 120, 235, { size: 19, color: COL.red }); txt(c, '✕', 120, 262, { size: 34, color: COL.red }); c.globalAlpha = 1; }
};

// ---------------------------------------------------------------- Reflection (Huygens)
D.reflection = (c, W, H, time, step, stepT) => {
  const i = 35 * Math.PI / 180, A = [300, 390], Lw = 195;
  const B = [A[0] + Lw * Math.cos(i), A[1] - Lw * Math.sin(i)];
  const t = (A[1] - B[1]) / Math.cos(i), Cx = B[0] + t * Math.sin(i), C = [Cx, 390];
  const bc = t, E = [A[0] + bc * Math.sin(i), A[1] - bc * Math.cos(i)];
  ln(c, 60, 390, 820, 390, COL.ink, 5); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(60, 390, 760, 24); txt(c, 'plane reflecting surface (mirror)', 640, 440, { size: 18, color: COL.dim });
  ln(c, C[0], 390, C[0], 100, COL.dim, 1.6, [6, 6]); txt(c, 'normal', C[0] + 30, 110, { size: 16, color: COL.dim });
  // incident wavefront AB with rays
  const slide = step === 1 ? (1 - ease(clamp(stepT / 2.5))) * 0.6 : 0;
  const sh = [-slide * 200 * Math.sin(i), -slide * 200 * Math.cos(i)];
  ln(c, A[0] + sh[0], A[1] + sh[1], B[0] + sh[0], B[1] + sh[1], COL.blue, 4);
  txt(c, 'A', A[0] - 16, A[1] - 12, { size: 20 }); txt(c, 'B', B[0] - 16, B[1] - 8, { size: 20 }); txt(c, 'C', C[0] + 6, C[1] + 20, { size: 20 });
  const rays = [[A, 0], [[A[0] + Lw * 0.5 * Math.cos(i), A[1] - Lw * 0.5 * Math.sin(i)], 1], [B, 2]];
  for (const [p0] of rays) arrow(c, p0[0] - 150 * Math.sin(i) + sh[0], p0[1] - 150 * Math.cos(i) + sh[1], p0[0] + sh[0], p0[1] + sh[1], 'rgba(255,255,255,.55)', 2, 9);
  txt(c, 'incident wavefront', B[0] + 22, B[1] - 26, { size: 18, color: COL.blue, align: 'left' });
  if (step >= 2) { const a = fadeIn(stepT), r = bc * (step === 2 ? ease(clamp(stepT / 2.5)) : 1);
    c.save(); c.beginPath(); c.arc(A[0], A[1], r, -Math.PI, 0); c.strokeStyle = COL.green; c.lineWidth = 2.5; c.stroke(); c.restore();
    ln(c, B[0], B[1], C[0], C[1], COL.ink, 2, [5, 5]); txt(c, 'wavelet from A', A[0] - 20, A[1] + 22, { size: 17, color: COL.green, align: 'right' }); }
  if (step >= 3) { const a = fadeIn(stepT); c.globalAlpha = a; ln(c, C[0], C[1], E[0], E[1], COL.org, 4); txt(c, 'E', E[0] - 14, E[1] - 12, { size: 20 }); txt(c, 'reflected wavefront CE', E[0] - 10, E[1] - 30, { size: 18, color: COL.org, align: 'right' });
    arrow(c, C[0], C[1], C[0] + 150 * Math.sin(i), C[1] - 150 * Math.cos(i), 'rgba(255,255,255,.6)', 2, 9); ln(c, A[0], A[1], E[0], E[1], COL.dim, 1.5, [5, 5]); c.globalAlpha = 1; }
  if (step >= 4) { const a = fadeIn(stepT); c.globalAlpha = a;
    angleArc(c, C[0], C[1], 70, -Math.PI / 2 - i, -Math.PI / 2, COL.acc, 'i', 1.4); angleArc(c, C[0], C[1], 70, -Math.PI / 2, -Math.PI / 2 + i, COL.acc, 'r', 1.4);
    txt(c, 'ΔABC ≅ ΔAEC  ⇒  i = r', 660, 70, { size: 25, color: COL.acc, stroke: true }); c.globalAlpha = 1; }
};

// ---------------------------------------------------------------- Refraction (Huygens) with animated waves
D.refraction = (c, W, H, time, step, stepT) => {
  const n = 1.5, i = 50 * Math.PI / 180, r = Math.asin(Math.sin(i) / n), yI = 250;
  c.fillStyle = 'rgba(90,169,255,.09)'; c.fillRect(0, yI, 880, 220); ln(c, 0, yI, 880, yI, COL.ink, 3);
  txt(c, 'medium 1 (air): v₁, n₁ = 1', 150, 30, { size: 19, color: COL.blue }); txt(c, 'medium 2 (glass): v₂ < v₁, n₂ = 1.5', 190, 450, { size: 19, color: COL.green });
  const l1 = 70, dx = l1 / Math.sin(i), ph = (time * 0.5) % 1, alpha = step >= 2 ? 0.28 : 1;
  c.globalAlpha = alpha;
  for (let k = -12; k < 16; k++) {
    const x0 = (k - ph) * dx + 300;
    let a = [x0, yI], b = [x0 + 330 * Math.cos(i), yI - 330 * Math.sin(i)];
    c.save(); c.beginPath(); c.rect(0, 0, 880, yI); c.clip(); ln(c, a[0], a[1], b[0], b[1], COL.blue, 3); c.restore();
    b = [x0 - 330 * Math.cos(r), yI + 330 * Math.sin(r)];
    c.save(); c.beginPath(); c.rect(0, yI, 880, 220); c.clip(); ln(c, x0, yI, b[0], b[1], COL.green, 3); c.restore();
  }
  c.globalAlpha = 1;
  if (step === 1) {
    txt(c, 'λ₂ = λ₁ / n  (shorter)', 690, 330, { size: 21, color: COL.green, stroke: true }); txt(c, 'frequency f stays the same', 690, 362, { size: 20, color: COL.acc, stroke: true });
  }
  if (step >= 2) {
    const A = [400, yI], Lw = 130, B = [A[0] + Lw * Math.cos(i), A[1] - Lw * Math.sin(i)];
    const t = (A[1] - B[1]) / Math.cos(i) * -1, C = [B[0] + (yI - B[1]) / Math.cos(i) * Math.sin(i), yI], bc = (yI - B[1]) / Math.cos(i);
    const E = [A[0] + (bc / n) * Math.sin(r), A[1] + (bc / n) * Math.cos(r)];
    ln(c, C[0], 60, C[0], 440, COL.dim, 1.5, [6, 6]); txt(c, 'normal', C[0] + 34, 70, { size: 16, color: COL.dim });
    ln(c, A[0], A[1], B[0], B[1], COL.blue, 4.5); ln(c, B[0], B[1], C[0], C[1], COL.ink, 2, [5, 5]);
    txt(c, 'A', A[0] - 14, A[1] - 12, { size: 20 }); txt(c, 'B', B[0] - 14, B[1] - 6, { size: 20 }); txt(c, 'C', C[0] + 12, C[1] - 14, { size: 20 });
    arrow(c, B[0] - 90 * Math.sin(i), B[1] - 90 * Math.cos(i), B[0], B[1], 'rgba(255,255,255,.6)', 2, 9);
    const R = (bc / n) * (step === 2 ? ease(clamp(stepT / 2.5)) : 1);
    c.save(); c.beginPath(); c.rect(0, yI, 880, 220); c.clip(); c.beginPath(); c.arc(A[0], A[1], R, 0, Math.PI); c.strokeStyle = COL.green; c.lineWidth = 2.5; c.stroke(); c.restore();
    txt(c, 'BC = v₁τ', (B[0] + C[0]) / 2 + 40, (B[1] + C[1]) / 2 - 6, { size: 18, color: COL.blue, align: 'left' });
    if (step >= 3) { const a = fadeIn(stepT); c.globalAlpha = a; ln(c, C[0], C[1], E[0], E[1], COL.org, 4.5); ln(c, A[0], A[1], E[0], E[1], COL.green, 2.5); txt(c, 'E', E[0] - 14, E[1] + 14, { size: 20 }); txt(c, 'AE = v₂τ', (A[0] + E[0]) / 2 - 62, (A[1] + E[1]) / 2 + 12, { size: 18, color: COL.green });
      ln(c, E[0], E[1], E[0] + 90 * Math.sin(r), E[1] + 90 * Math.cos(r), 'rgba(255,255,255,.6)', 2); c.globalAlpha = 1; }
    if (step >= 4) { const a = fadeIn(stepT); c.globalAlpha = a;
      angleArc(c, C[0], yI, 52, -Math.PI / 2 - i, -Math.PI / 2, COL.acc, 'i', 1.5); angleArc(c, C[0], yI, 52, Math.PI / 2 - r, Math.PI / 2, COL.acc, 'r', 1.5);
      txt(c, 'sin i / sin r = BC / AE = v₁ / v₂ = n', 560, 30, { size: 23, color: COL.acc, stroke: true }); c.globalAlpha = 1; }
  }
};

// ---------------------------------------------------------------- Superposition of two waves
D.superposition = (c, W, H, time, step, stepT, p) => {
  const phis = [0, Math.PI, Math.PI / 2, 0], labels = ['φ = 0', 'φ = π', 'φ = π/2', ''];
  const target = step >= 1 ? phis[Math.min(step, 4) - 1] : 0, prev = step >= 2 ? phis[Math.min(step, 4) - 2] : 0;
  const phi = lerp(prev, target, ease(clamp(stepT / 1.2)));
  const k = TAU / 160, w = TAU * 0.5, A = 45;
  const rows = [{ y: 105, t: 'wave 1 + wave 2' }, { y: 330, t: 'resultant' }];
  ln(c, 20, 105, 860, 105, 'rgba(255,255,255,.2)', 1); ln(c, 20, 330, 860, 330, 'rgba(255,255,255,.2)', 1);
  txt(c, 'two coherent waves', 24, 30, { size: 19, color: COL.dim, align: 'left' }); txt(c, 'resultant (superposition)', 24, 238, { size: 19, color: COL.dim, align: 'left' });
  const curve = (f, y, col, wd) => { c.beginPath(); c.strokeStyle = col; c.lineWidth = wd; for (let x = 20; x <= 860; x += 3) { const yy = y - f(x); x === 20 ? c.moveTo(x, yy) : c.lineTo(x, yy); } c.stroke(); };
  const y1 = (x) => A * Math.sin(k * x - w * time), y2 = (x) => A * Math.sin(k * x - w * time + phi);
  curve(y1, 105, COL.blue, 3); curve(y2, 105, COL.org, 3);
  curve((x) => y1(x) + y2(x), 330, COL.ink, 4.5);
  const amp = 2 * Math.abs(Math.cos(phi / 2));
  if (step >= 1) {
    txt(c, labels[Math.min(step, 4) - 1] || '', 780, 30, { size: 26, color: COL.acc, stroke: true });
    const verdict = amp > 1.9 ? 'CONSTRUCTIVE  (resultant amplitude 2A)' : amp < 0.1 ? 'DESTRUCTIVE  (resultant amplitude 0)' : 'PARTIAL  (amplitude 2A cos(φ/2))';
    txt(c, verdict, 440, 440, { size: 23, color: amp > 1.9 ? COL.green : amp < 0.1 ? COL.red : COL.acc });
  }
};

// ---------------------------------------------------------------- Ripple tank (two sources)
const off = typeof document !== 'undefined' ? document.createElement('canvas') : null;
if (off) { off.width = 220; off.height = 118; }
D.ripple = (c, W, H, time, step, stepT) => {
  const ctx = off.getContext('2d'), img = ctx.createImageData(220, 118), d = img.data;
  const lam = 9, k = TAU / lam, w = TAU * 0.6, s1 = [110, 59 - 18], s2 = [110, 59 + 18], two = step >= 2, marks = step >= 3;
  for (let y = 0; y < 118; y++) for (let x = 0; x < 220; x++) {
    const r1 = Math.hypot(x - s1[0], y - s1[1]), r2 = Math.hypot(x - s2[0], y - s2[1]);
    let v = Math.cos(k * r1 - w * time) / Math.sqrt(1 + r1 * 0.08) + (two ? Math.cos(k * r2 - w * time) / Math.sqrt(1 + r2 * 0.08) : 0);
    v = v / (two ? 1.7 : 0.95);
    let R = 40 + 90 * Math.max(0, v) , G = 55 + 50 * Math.abs(v) , B = 90 + 120 * Math.max(0, -v);
    if (marks && two) { const dl = Math.abs(r1 - r2) / lam, fr = dl - Math.round(dl), ho = Math.abs(fr); if (ho < 0.025) { R = 255; G = 220; B = 60; } else if (Math.abs(ho - 0.5) < 0.025) { R = 80; G = 255; B = 255; } }
    const o = (y * 220 + x) * 4; d[o] = R; d[o + 1] = G; d[o + 2] = B; d[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(off, 0, 0, 880, 470);
  dot(c, s1[0] * 4, s1[1] * 4, 8, '#fff'); txt(c, 'S₁', s1[0] * 4 - 26, s1[1] * 4, { size: 20, stroke: true });
  if (two) { dot(c, s2[0] * 4, s2[1] * 4, 8, '#fff'); txt(c, 'S₂', s2[0] * 4 - 26, s2[1] * 4, { size: 20, stroke: true }); }
  if (marks) { txt(c, 'yellow: constructive (Δ = nλ)', 660, 440, { size: 19, color: COL.acc, stroke: true }); txt(c, 'cyan: destructive (Δ = (n + ½)λ)', 660, 414, { size: 19, color: COL.cyan, stroke: true }); }
};

// ---------------------------------------------------------------- Young's double slit geometry
D.ydse = (c, W, H, time, step, stepT) => {
  const cy = 235, sx = 70, b0 = 160, b1 = 300, scr = 770, S1 = [b1, cy - 22], S2 = [b1, cy + 22], Py = 105, P = [scr, Py];
  // barriers
  c.fillStyle = '#c9d3ff'; c.fillRect(b0 - 3, 60, 6, cy - 60 - 6); c.fillRect(b0 - 3, cy + 6, 6, 400 - cy);
  c.fillRect(b1 - 3, 60, 6, S1[1] - 60 - 5); c.fillRect(b1 - 3, S1[1] + 5, 6, S2[1] - S1[1] - 10); c.fillRect(b1 - 3, S2[1] + 5, 6, 400 - S2[1]);
  ln(c, scr, 60, scr, 400, COL.dim, 4); dot(c, sx, cy, 8, COL.acc); txt(c, 'S', sx, cy + 24, { size: 19 }); txt(c, 'S₁', b1 + 22, S1[1] - 10, { size: 19, color: COL.green, align: 'left' }); txt(c, 'S₂', b1 + 22, S2[1] + 14, { size: 19, color: COL.green, align: 'left' });
  txt(c, 'screen', scr, 425, { size: 18, color: COL.dim }); txt(c, 'O', scr + 20, cy, { size: 18 });
  const ph = (time * 0.5) % 1; c.save(); c.beginPath(); c.rect(b1, 60, scr - b1, 340); c.clip();
  for (const S of [S1, S2]) for (let k = 0; k < 9; k++) circ(c, S[0], S[1], (k + ph) * 55, 'rgba(90,169,255,.28)', 1.6); c.restore();
  if (step >= 1) { dimension(c, b1, 440, scr, 440, 'D', COL.acc); const a = fadeIn(stepT); dimension(c, b1 - 38, S1[1], b1 - 38, S2[1], '', COL.acc); txt(c, 'd', b1 - 55, cy, { size: 20, color: COL.acc }); }
  if (step >= 2) { const a = fadeIn(stepT); c.globalAlpha = a; ln(c, S1[0], S1[1], P[0], P[1], COL.org, 3); ln(c, S2[0], S2[1], P[0], P[1], COL.red, 3); dot(c, P[0], P[1], 7, COL.acc); txt(c, 'P', P[0] + 18, P[1], { size: 20, color: COL.acc }); txt(c, 'y', P[0] + 16, (P[1] + cy) / 2, { size: 20, color: COL.acc }); ln(c, scr + 8, cy, scr + 8, Py, COL.acc, 2); c.globalAlpha = 1; }
  if (step >= 3) { const a = fadeIn(stepT); c.globalAlpha = a;
    const m = [b1, cy], th = Math.atan2(cy - Py, scr - b1); ln(c, m[0], m[1], scr, cy, COL.dim, 1.5, [6, 6]); angleArc(c, m[0], m[1], 80, 0, -th, COL.acc, 'θ', 1.35);
    const u = [Math.cos(-th), Math.sin(-th)]; const F = [S1[0] + 0, S1[1]]; // foot of perpendicular from S1 onto S2P
    const dir = [P[0] - S2[0], P[1] - S2[1]], len = Math.hypot(...dir), du = [dir[0] / len, dir[1] / len]; const t2 = (S1[0] - S2[0]) * du[0] + (S1[1] - S2[1]) * du[1]; const Fp = [S2[0] + du[0] * t2, S2[1] + du[1] * t2];
    ln(c, S1[0], S1[1], Fp[0], Fp[1], COL.acc, 2, [4, 4]); ln(c, S2[0], S2[1], Fp[0], Fp[1], COL.pink, 5); txt(c, 'Δ', (S2[0] + Fp[0]) / 2 - 8, (S2[1] + Fp[1]) / 2 + 22, { size: 20, color: COL.pink });
    txt(c, 'Δ = S₂P − S₁P = d sinθ ≈ d y / D', 470, 28, { size: 23, color: COL.acc, stroke: true }); c.globalAlpha = 1; }
  if (step >= 4) { const a = fadeIn(stepT); c.globalAlpha = a; const bet = 45;
    for (let n = -3; n <= 3; n++) { const y = cy - n * bet; if (y < 70 || y > 395) continue; c.fillStyle = COL.acc; c.fillRect(scr - 7, y - 4, 14, 8); const yd = y - bet / 2; if (n > -3) { c.fillStyle = '#0a0f2a'; c.fillRect(scr - 7, yd - 3, 14, 6); } }
    txt(c, 'bright: Δ = nλ', 12, 330, { size: 16, color: COL.acc, align: 'left' }); txt(c, 'dark: Δ=(n+½)λ', 12, 354, { size: 16, color: COL.dim, align: 'left' }); c.globalAlpha = 1; }
};

// ---------------------------------------------------------------- Fringe pattern and how β changes
D.ydse_pattern = (c, W, H, time, step, stepT) => {
  const base = 48, targets = [base, base, base, base * 1.6, base * 0.5, base * 1.0 * 2, base * 0.62];
  const seq = [1, 1, 1, 1.6, 0.8, 0.5, 2.0]; // step 0..6 -> beta multiplier
  const cur = seq[Math.min(step, 6)], prev = seq[Math.max(0, Math.min(step, 6) - 1)];
  const bt = base * lerp(step >= 1 ? prev : cur, cur, ease(clamp(stepT / 1.2)));
  const lamCol = step === 3 ? lamColor(0.95) : step === 4 ? lamColor(0.2) : lamColor(0.55);
  const x0 = 440; const gy = 215, gh = 120;
  ln(c, 40, gy, 840, gy, COL.dim, 1.5); ln(c, x0, gy - 140, x0, gy + 10, COL.dim, 1);
  c.beginPath(); c.strokeStyle = lamCol; c.lineWidth = 3.5;
  for (let x = 40; x <= 840; x += 2) { const I = Math.cos(Math.PI * (x - x0) / bt) ** 2, y = gy - I * gh; x === 40 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
  txt(c, 'Intensity I', 90, 40, { size: 19, color: COL.dim });
  // fringe strip
  for (let x = 40; x < 840; x += 2) { const I = Math.cos(Math.PI * (x - x0) / bt) ** 2; c.fillStyle = `rgba(${lamCol.match(/\d+/g).length ? '' : ''}0,0,0,0)`; const hh = 40 + 0; c.globalAlpha = 1; c.fillStyle = shade(lamCol, I); c.fillRect(x, 270, 2, 70); }
  txt(c, 'screen view (bright and dark fringes)', 440, 360, { size: 17, color: COL.dim });
  if (step >= 2) { const a = fadeIn(stepT); c.globalAlpha = a; const xa = x0, xb = x0 + bt; dimension(c, xa, gy + 40, xb, gy + 40, '', COL.acc); txt(c, 'β', (xa + xb) / 2, gy + 62, { size: 26, color: COL.acc }); c.globalAlpha = 1; }
  txt(c, 'β = λ D / d', 440, 420, { size: 28, color: COL.acc, stroke: true });
  const notes = ['', '', '', 'λ larger (red)  ⇒  fringes wider', 'λ smaller (blue)  ⇒  fringes narrower', 'slit gap d doubled  ⇒  β halves', 'screen distance D doubled  ⇒  β doubles'];
  txt(c, notes[Math.min(step, 6)] || '', 440, 450, { size: 20, color: COL.green });
};
function shade(hsl, I) { const m = hsl.match(/hsl\((\d+(?:\.\d+)?),/); const h = m ? +m[1] : 60; return `hsl(${h},95%,${6 + 54 * I}%)`; }

// ---------------------------------------------------------------- Single-slit diffraction
D.single_slit = (c, W, H, time, step, stepT) => {
  const cy = 235, bx = 190, scr = 540; let a = 74;
  const ph = (time * 0.5) % 1;
  if (step >= 5) a = lerp(74, 40, ease(clamp(stepT / 1.5)));
  const half = a / 2, lam = 28;
  // incident plane wave
  for (let k = 0; k < 5; k++) { const x = 20 + (k + ph) * 42; if (x < bx - 4) ln(c, x, 70, x, 400, COL.blue, 2.5); }
  c.fillStyle = '#c9d3ff'; c.fillRect(bx - 4, 60, 8, cy - half - 60); c.fillRect(bx - 4, cy + half, 8, 400 - cy - half);
  txt(c, 'a', bx - 28, cy, { size: 22, color: COL.acc }); arrow(c, bx - 14, cy - half + 3, bx - 14, cy - half - 1, COL.acc, 2, 7); dimension(c, bx - 14, cy - half, bx - 14, cy + half, '', COL.acc);
  ln(c, scr, 60, scr, 400, COL.dim, 4); txt(c, 'screen', scr, 425, { size: 18, color: COL.dim });
  if (step >= 1) { c.save(); c.beginPath(); c.rect(bx + 4, 60, scr - bx - 4, 340); c.clip(); const N = 7; for (let i = 0; i < N; i++) { const y = cy - half + 6 + (i * (a - 12)) / (N - 1); dot(c, bx, y, 3.5, COL.acc); for (let k = 0; k < 6; k++) { const r = (k + ph) * 38; c.beginPath(); c.arc(bx, y, r, -1.3, 1.3); c.strokeStyle = 'rgba(93,240,160,.28)'; c.lineWidth = 1.4; c.stroke(); } } c.restore(); }
  const y1 = lam * (scr - bx) / a * 0.6; // schematic first-minimum height
  if (step >= 2) { const f = fadeIn(stepT); c.globalAlpha = f;
    const P1 = [scr, cy - y1]; ln(c, bx, cy - half, P1[0], P1[1], COL.org, 2.5); ln(c, bx, cy, P1[0], P1[1], COL.red, 2.5);     dot(c, P1[0], P1[1], 6, COL.acc); txt(c, 'P (first minimum)', P1[0] - 12, P1[1] - 18, { size: 18, color: COL.acc, align: 'right' });
    txt(c, 'first minimum:  a sinθ = λ', 20, 22, { size: 22, color: COL.acc, align: 'left' }); txt(c, 'pairs from the two half-slits differ by λ/2 ⇒ cancel', 20, 46, { size: 16, color: COL.green, align: 'left' }); c.globalAlpha = 1; }
  if (step >= 3) { const f = fadeIn(stepT); c.globalAlpha = f; c.beginPath(); c.strokeStyle = COL.ink; c.lineWidth = 3.5;
    const sc = a / 74;
    for (let y = -200; y <= 200; y += 2) { const u = Math.PI * y * sc / (y1 * 0.9 * 1); const s = Math.abs(u) < 1e-6 ? 1 : (Math.sin(u) / u) ** 2; const x = scr + 6 + s * 160; y === -200 ? c.moveTo(x, cy + y) : c.lineTo(x, cy + y); } c.stroke(); txt(c, 'intensity', scr + 90, 40, { size: 18, color: COL.dim }); c.globalAlpha = 1; }
  if (step >= 4) { const f = fadeIn(stepT); c.globalAlpha = f; const w2 = y1 * 0.9 * (74 / a); dimension(c, scr + 190, cy - w2, scr + 190, cy + w2, '', COL.acc); txt(c, '2λD/a', scr + 204, cy, { size: 21, color: COL.acc, align: 'left' }); txt(c, 'central maximum width', 740, 440, { size: 16, color: COL.acc }); c.globalAlpha = 1; }
  if (step >= 5) txt(c, 'slit narrower  ⇒  central maximum WIDER', 330, 455, { size: 22, color: COL.green });
};
