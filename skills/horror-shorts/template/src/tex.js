import * as THREE from 'three';

// Every texture is painted in code on a canvas. Seeded, so each render is identical.
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
export function toTex(c, { repeat = [1, 1], srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const css = c => '#' + new THREE.Color(c).getHexString();
function blotch(g, r, W, H, n, cols, a0, a1, r0, r1) {
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, R = r0 + r() * (r1 - r0), a = a0 + r() * (a1 - a0), c = new THREE.Color(cols[Math.floor(r() * cols.length)]);
    const k = `${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0}`;
    const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(${k},${a})`); gr.addColorStop(1, `rgba(${k},0)`);
    g.fillStyle = gr;
    for (const ox of [0, W, -W]) for (const oy of [0, H, -H]) { // draw wrapped copies, so tiles have no seam
      if ((ox > 0 && x > R) || (ox < 0 && x < W - R) || (oy > 0 && y > R) || (oy < 0 && y < H - R)) continue;
      g.save(); g.translate(ox, oy); g.fillRect(x - R, y - R, R * 2, R * 2); g.restore();
    }
  }
}
export function crack(g, r, x, y, a, len, w, col) { // a branching ink crack
  g.strokeStyle = col; g.lineCap = 'round';
  while (len > 0 && w > 0.4) {
    const s = 6 + r() * 14, nx = x + Math.cos(a) * s, ny = y + Math.sin(a) * s;
    g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
    x = nx; y = ny; a += (r() - 0.5) * 1.1; len -= s; w *= 0.965;
    if (r() < 0.16) crack(g, r, x, y, a + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.7), len * 0.5, w * 0.7, col);
  }
}

export function plaster(col = 0x3f6468, { seed = 3, band = null, repeat = [1, 1], cracks = 7 } = {}) {
  const r = rng(seed), [c, g] = canvas(1024);
  g.fillStyle = css(col); g.fillRect(0, 0, 1024, 1024);
  blotch(g, r, 1024, 1024, 160, [0x000000, 0xffffff, 0x2a1c12, 0x9fc0b8], 0.03, 0.12, 30, 200);
  if (band) { g.fillStyle = css(band); g.globalAlpha = 0.92; g.fillRect(0, 760, 1024, 264); g.globalAlpha = 1; blotch(g, r, 1024, 1024, 60, [0x000000], 0.03, 0.12, 30, 120); }
  for (let i = 0; i < cracks; i++) crack(g, r, r() * 1024, r() * 1024, r() * 6.28, 160 + r() * 260, 2.4, 'rgba(12,10,10,.55)');
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,240,220'},${r() * 0.10})`; g.fillRect(r() * 1024, r() * 1024, 1 + r() * 2, 1 + r() * 2); }
  return toTex(c, { repeat });
}
export function wood(col = 0x5a3820, { seed = 7, planks = 5, repeat = [1, 1] } = {}) {
  const r = rng(seed), [c, g] = canvas(512, 1024), base = new THREE.Color(col);
  for (let p = 0; p < planks; p++) {
    const x0 = p * 512 / planks, w = 512 / planks, k = 0.75 + r() * 0.5;
    g.fillStyle = '#' + base.clone().multiplyScalar(k).getHexString(); g.fillRect(x0, 0, w, 1024);
    g.save(); g.beginPath(); g.rect(x0, 0, w, 1024); g.clip();
    for (let i = 0; i < 26; i++) { const x = x0 + r() * w; g.strokeStyle = `rgba(${r() < 0.6 ? '15,8,4' : '200,140,80'},${0.12 + r() * 0.25})`; g.lineWidth = 1 + r() * 2.5; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 1024; y += 48) g.lineTo(x + Math.sin(y * 0.012 + i) * 5, y); g.stroke(); }
    g.restore(); g.fillStyle = 'rgba(5,3,2,.85)'; g.fillRect(x0 - 2, 0, 4, 1024);
  }
  return toTex(c, { repeat });
}
export function ground(col = 0x4a3a30, seed = 11, repeat = [10, 10]) {
  const r = rng(seed), [c, g] = canvas(1024); g.fillStyle = css(col); g.fillRect(0, 0, 1024, 1024);
  blotch(g, r, 1024, 1024, 160, [0x000000, 0x8a6a4c, 0x1a2a30], 0.05, 0.2, 20, 140);
  for (let i = 0; i < 9000; i++) { const v = 40 + r() * 110 | 0; g.fillStyle = `rgba(${v + 14},${v},${v - 12},${0.1 + r() * 0.3})`; const w = 1 + r() * 4; g.fillRect(r() * 1024, r() * 1024, w, w * (0.4 + r())); }
  for (let i = 0; i < 9; i++) crack(g, r, r() * 1024, r() * 1024, r() * 6.28, 200, 2, 'rgba(0,0,0,.35)');
  return toTex(c, { repeat });
}
// woven cloth. border = accent colour striped along both u edges (a dupatta border)
// pattern: 'phool' embroidered flowers, 'check' plaid, 'dhari' stripes, 'buta' small dots. gore: 0..1 old blood and dirt
export function cloth(col, { border = null, seed = 5, repeat = [1, 1], pattern = null, accent = 0xe0b050, gore = 0, stain = null } = {}) {
  const r = rng(seed), [c, g] = canvas(1024); g.fillStyle = css(col); g.fillRect(0, 0, 1024, 1024);
  blotch(g, r, 1024, 1024, 60, [0x000000, 0xffffff], 0.02, 0.06, 60, 260);
  for (let y = 0; y < 1024; y += 16) for (let x = 0; x < 1024; x += 16) { // knit stitches
    g.strokeStyle = `rgba(0,0,0,${0.16 + r() * 0.16})`; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y + 11); g.lineTo(x + 16, y); g.stroke();
    g.strokeStyle = 'rgba(255,240,220,.10)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 5); g.lineTo(x + 8, y + 16); g.lineTo(x + 16, y + 5); g.stroke();
  }
  const ac = new THREE.Color(accent), A = css(ac), D = '#' + ac.clone().multiplyScalar(0.55).getHexString();
  if (pattern === 'phool') for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { // chain-stitch flowers
    g.save(); g.translate(x * 256 + (y % 2 ? 128 : 0) + 64, y * 256 + 128); g.rotate((r() - 0.5) * 0.6); g.lineCap = 'round';
    g.strokeStyle = 'rgba(40,70,30,.9)'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 20); g.quadraticCurveTo(22, 60, -6, 100); g.stroke();
    for (const [lx, ly] of [[18, 58], [-8, 78]]) { g.fillStyle = 'rgba(62,96,42,.95)'; g.beginPath(); g.ellipse(lx + 14, ly, 18, 8, -0.5, 0, 7); g.fill(); }
    for (let k = 0; k < 6; k++) { g.save(); g.rotate(k / 6 * 6.283); g.fillStyle = A; g.beginPath(); g.ellipse(0, -30, 15, 25, 0, 0, 7); g.fill(); g.strokeStyle = D; g.lineWidth = 2.5; for (let q = -2; q <= 2; q++) { g.beginPath(); g.moveTo(0, -8); g.lineTo(q * 5, -48 + Math.abs(q) * 5); g.stroke(); } g.restore(); }
    g.fillStyle = '#5a1c10'; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.restore();
  }
  if (pattern === 'buta') for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { g.fillStyle = A; const X = x * 85.33 + (y % 2 ? 42 : 0) + 20, Y = y * 85.33 + 42; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(X + Math.cos(k * 1.257) * 9, Y + Math.sin(k * 1.257) * 9, 5.5, 0, 7); g.fill(); } }
  if (pattern === 'check' || pattern === 'dhari') { g.globalAlpha = 0.55; for (let k = 0; k < 8; k++) { g.fillStyle = A; g.fillRect(k * 128 + 20, 0, 14, 1024); g.fillStyle = D; g.fillRect(k * 128 + 70, 0, 34, 1024); if (pattern === 'check') { g.fillStyle = A; g.fillRect(0, k * 128 + 20, 1024, 14); g.fillStyle = D; g.fillRect(0, k * 128 + 70, 1024, 34); } } g.globalAlpha = 1; }
  if (gore) { blotch(g, r, 1024, 1024, 11 * gore, [0x1a0405, 0x2c0808, 0x0c0a08], 0.22, 0.55, 170, 430); for (let i = 0; i < 40 * gore; i++) { const x = r() * 1024, y = r() * 700, l = 60 + r() * 260, gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(40,4,6,.9)'); gr.addColorStop(1, 'rgba(40,4,6,0)'); g.fillStyle = gr; g.fillRect(x, y, 3 + r() * 9, l); } }
  if (stain) { blotch(g, r, 1024, 1024, 22, stain, 0.25, 0.6, 90, 330); const q = new THREE.Color(stain[0]), k = `${q.r * 255 | 0},${q.g * 255 | 0},${q.b * 255 | 0}`; for (let i = 0; i < 46; i++) { const x = r() * 1024, y = r() * 760, l = 80 + r() * 280, gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, `rgba(${k},.75)`); gr.addColorStop(1, `rgba(${k},0)`); g.fillStyle = gr; g.fillRect(x, y, 3 + r() * 10, l); } } // pond mud and running water
  if (border) for (const x0 of [0, 1024 - 110]) {
    g.fillStyle = css(border); g.fillRect(x0, 0, 110, 1024);
    g.fillStyle = 'rgba(20,10,10,.55)'; for (let y = -110; y < 1024; y += 44) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + 110, y + 40); g.lineTo(x0 + 110, y + 56); g.lineTo(x0, y + 16); g.fill(); }
    for (let i = 0; i < 1024; i += 6) { g.fillStyle = `rgba(0,0,0,${r() * 0.2})`; g.fillRect(x0, i, 110, 2); }
  }
  return toTex(c, { repeat });
}

// ---------- eyes ----------
// eyeball; the iris sits at the sphere's front pole (+z), u = 0.25
export function eyeTex({ iris = 0x4a2a14, blind = false, ghost = false, glow = 0xff9a1a, dead = 0 } = {}) {
  const [c, g] = canvas(1024, 512), x = 256, y = 256, r = rng(9);
  g.fillStyle = ghost ? '#020203' : '#efe6d8'; g.fillRect(0, 0, 1024, 512);
  if (!ghost) for (let i = 0; i < 26; i++) { const a = r() * 6.28; crack(g, r, x + Math.cos(a) * 185, y + Math.sin(a) * 185, a + Math.PI + (r() - 0.5), 50 + r() * 40, 1.6, 'rgba(170,40,30,.35)'); }
  const disc = (R, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); };
  if (ghost) { const gr = g.createRadialGradient(x, y, 8, x, y, 70), k = css(glow), d = '#' + new THREE.Color(glow).multiplyScalar(0.35).getHexString(); gr.addColorStop(0, '#ffe9a0'); gr.addColorStop(0.42, k); gr.addColorStop(0.8, d); gr.addColorStop(1, '#000'); disc(70, gr); for (let i = 0; i < 40; i++) { const a = r() * 6.28; g.strokeStyle = 'rgba(60,14,0,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + Math.cos(a) * 20, y + Math.sin(a) * 20); g.lineTo(x + Math.cos(a) * 58, y + Math.sin(a) * 58); g.stroke(); } disc(15, '#000'); }
  else if (dead) { g.fillStyle = '#a9b0a8'; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 34; i++) { const a = r() * 6.28; crack(g, r, x + Math.cos(a) * 190, y + Math.sin(a) * 190, a + Math.PI + (r() - 0.5), 60 + r() * 60, 2.0, 'rgba(40,40,46,.45)'); } const gr = g.createRadialGradient(x, y, 10, x, y, 80); gr.addColorStop(0, '#59676a'); gr.addColorStop(0.30, '#8c9c9d'); gr.addColorStop(0.80, '#b3c1bf'); gr.addColorStop(1, '#5d6b6c'); disc(80, gr); disc(24, 'rgba(20,26,28,.85)'); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x + 24, y - 28, 8, 0, 7); g.fill(); } // clouded by water
  else if (blind) { const gr = g.createRadialGradient(x, y, 6, x, y, 84); gr.addColorStop(0, '#f4fbff'); gr.addColorStop(0.7, '#b7d0dc'); gr.addColorStop(1, '#8aa4b2'); disc(84, gr); }
  else {
    disc(86, '#1a0c06'); const k = new THREE.Color(iris); disc(78, css(k));
    for (let i = 0; i < 70; i++) { const a = i / 70 * 6.28, l = k.clone().multiplyScalar(0.6 + r() * 1.5); g.strokeStyle = '#' + l.getHexString(); g.lineWidth = 3; g.beginPath(); g.moveTo(x + Math.cos(a) * 32, y + Math.sin(a) * 32); g.lineTo(x + Math.cos(a) * (60 + r() * 16), y + Math.sin(a) * (60 + r() * 16)); g.stroke(); }
    disc(35, '#050303'); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(x + 22, y - 26, 9, 0, 7); g.fill();
  }
  return toTex(c);
}
export function glowTex(inner = '255,255,255', soft = false) { // soft: the halo of a flame, it fades out without an edge
  const [c, g] = canvas(128), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${inner},1)`); gr.addColorStop(0.25, `rgba(${inner},.45)`); if (soft) for (let i = 1; i < 12; i++) gr.addColorStop(0.25 + 0.75 * i / 12, `rgba(${inner},${(0.45 * (1 - i / 12) ** 2.3).toFixed(4)})`); gr.addColorStop(1, `rgba(${inner},0)`); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return toTex(c);
}
// white folk floor/wall art (mandana style), transparent background
export function mandanaTex(seed = 4) {
  const [c, g] = canvas(1024); g.translate(512, 512); g.strokeStyle = g.fillStyle = 'rgba(238,228,206,.92)'; g.lineCap = 'round';
  for (const [R, w] of [[470, 7], [446, 3], [300, 6], [150, 5]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke(); }
  for (let i = 0; i < 24; i++) { g.save(); g.rotate(i / 24 * 6.2832); g.lineWidth = 5; g.beginPath(); g.moveTo(0, -306); g.quadraticCurveTo(46, -372, 0, -440); g.quadraticCurveTo(-46, -372, 0, -306); g.stroke(); g.beginPath(); g.arc(0, -372, 9, 0, 7); g.fill(); g.restore(); }
  for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * 6.2832); g.lineWidth = 6; g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(90, -160, 0, -292); g.quadraticCurveTo(-90, -160, 0, -20); g.stroke(); for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(0, -90 - k * 36, 6, 0, 7); g.fill(); } g.restore(); }
  return toTex(c);
}

// cracked pond mud, tileable. r = crack lines, g = when this flake turns (0..1), b = grain
let CRK = null;
export function crackTex() {
  if (CRK) return CRK; const N = 512, G = 9, r = rng(33), pts = [...Array(G * G)].map((_, i) => [(i % G + 0.15 + 0.7 * r()) / G, (Math.floor(i / G) + 0.15 + 0.7 * r()) / G, r()]), [c, g] = canvas(N), im = g.createImageData(N, N), d = im.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N + 0.012 * Math.sin(y / N * 6.2832 * 7), v = y / N + 0.012 * Math.sin(x / N * 6.2832 * 6), cx = Math.floor(u * G), cy = Math.floor(v * G); let a = 9, b = 9, q = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = (cx + i + G) % G, Y = (cy + j + G) % G, p = pts[Y * G + X], px = p[0] + (cx + i - X) / G, py = p[1] + (cy + j - Y) / G, D = Math.hypot(u - px, v - py) * G; if (D < a) { b = a; a = D; q = p[2]; } else if (D < b) b = D; }
    const k = (y * N + x) * 4, e = Math.max(0, 1 - (b - a) / 0.16); d[k] = 255 * e; d[k + 1] = 255 * (0.15 + 0.7 * q); d[k + 2] = 90 + 120 * r(); d[k + 3] = 255;
  }
  g.putImageData(im, 0, 0); return CRK = toTex(c, { srgb: false });
}

// a finger's smear of soot, soft at the edge
let SOOT = null;
export function sootTex() { // a dab of the finger that was dragged a little downward: skin shows through the ridges and at the edge
  if (SOOT) return SOOT; const N = 256, [c, g] = canvas(N), im = g.createImageData(N, N), r = rng(5), d = im.data, st = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N * 2 - 1, v = y / N * 2 - 1, a = Math.atan2(v + 0.12, u), R = 0.60 + 0.050 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 7 + 2) + 0.022 * Math.sin(a * 13) + 0.014 * Math.sin(a * 29 + 1), q = Math.hypot(u, (v + 0.12) * 0.95) / R, ridge = 0.5 + 0.5 * Math.sin((u * 0.35 + v) * 40 + 2.4 * Math.sin(u * 4.6 + v * 2)), n = r();
    const core = 1 - st(0.74, 1.16, q + (n - 0.5) * 0.22), drag = Math.exp(-(((u - 0.10 - v * 0.15) / 0.34) ** 2)) * st(0.05, 0.40, v) * (1 - st(0.55, 1.0, v + (n - 0.5) * 0.2)) * (0.35 + 0.40 * (Math.sin(u * 60) > 0 ? 1 : 0.4)), al = Math.max(core * (0.84 + 0.16 * ridge) * (0.94 + 0.06 * n), drag * 0.62), k = (y * N + x) * 4;
    d[k] = 255 * (0.42 + 0.44 * ridge * (1 - 0.4 * q) + 0.14 * n); d[k + 1] = d[k] * 0.96; d[k + 2] = d[k] * 0.93; d[k + 3] = 255 * Math.min(1, al);
  }
  g.putImageData(im, 0, 0); return SOOT = toTex(c);
}
