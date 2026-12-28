import * as THREE from 'three';

// Loads the characters in assets/cast (heads, hands and feet reshaped from CC0 MakeHuman meshes).
//   await loadCast(['dadi', 'beta', 'chudail'])   once, before any makePerson (main.js does it for the MODELS list of a part)
const lib = {}, tl = new THREE.TextureLoader(), T = { int16: Int16Array, int8: Int8Array, uint16: Uint16Array, uint8: Uint8Array, uint32: Uint32Array };
const get = async (u, k) => { const r = await fetch(u); if (!r.ok) throw new Error(`${u} missing in assets/cast`); return r[k](); };
const tex = async (u, srgb = true) => { const t = await tl.loadAsync(u); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

export async function loadCast(names) {
  if (!lib.common) lib.common = { teeth: await tex('assets/cast/common_teeth.jpg'), tongue: await tex('assets/cast/common_tongue.jpg'), lash: await tex('assets/cast/common_lash.png') };
  await Promise.all([...new Set(names)].filter(n => !lib[n]).map(async n => {
    const b = `assets/cast/${n}`, [meta, bin, skin, nrm, limb] = await Promise.all([get(b + '.json', 'json'), get(b + '.bin', 'arrayBuffer'), tex(b + '_skin.jpg'), tex(b + '_nrm.jpg', false), tex(b + '_limb.jpg')]);
    const arr = ([o, len, t]) => new T[t](bin, o, len), parts = {};
    for (const [k, p] of Object.entries(meta.parts)) {
      const f = (a, q) => Float32Array.from(a, x => x * q); parts[k] = { pos: f(arr(p.pos), p.q / 32767), nor: f(arr(p.nor), 1 / 127), uv: f(arr(p.uv), (p.uvk || 1) / 65535), idx: arr(p.idx), col: p.col ? arr(p.col) : null,
        morphs: Object.fromEntries(Object.entries(p.morphs).map(([m, d]) => [m, { i: arr(d.i), p: f(arr(d.p), d.q / 32767), n: f(arr(d.m), 2 / 127) }])) };
    }
    lib[n] = { meta, parts, skin, nrm, limb };
  }));
}
export const model = n => { if (!lib[n]) throw new Error(`character "${n}" is not loaded: add it to MODELS of this part`); return lib[n]; };
export const common = () => lib.common;

// one geometry per person, reshaped on the CPU: set({ blinkL: 1, open: .4 })
export function morphGeo(p) {
  const g = new THREE.BufferGeometry(), pos = p.pos.slice(), nor = p.nor.slice(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2)); g.setIndex(new THREE.BufferAttribute(p.idx, 1)); let last = '';
  g.set = w => {
    const on = Object.entries(w).filter(([k, v]) => Math.abs(v) > 0.002 && p.morphs[k]), key = on.map(([k, v]) => k + v.toFixed(3)).join(); if (key === last) return false; last = key; pos.set(p.pos); nor.set(p.nor);
    for (const [k, v] of on) { const m = p.morphs[k]; for (let a = 0; a < m.i.length; a++) { const i = m.i[a] * 3, b = a * 3; pos[i] += v * m.p[b]; pos[i + 1] += v * m.p[b + 1]; pos[i + 2] += v * m.p[b + 2]; nor[i] += v * m.n[b]; nor[i + 1] += v * m.n[b + 1]; nor[i + 2] += v * m.n[b + 2]; } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; return true;
  };
  return g;
}
// distance from the middle of the head to its outside, for cloth that has to lie on it
export function hull(points, c, na = 40, ne = 24) {
  const H = new Float32Array(na * ne); let B = H;
  for (const P of points) for (let i = 0; i < P.length; i += 3) { const x = P[i] - c[0], y = P[i + 1] - c[1], z = P[i + 2] - c[2], r = Math.hypot(x, y, z), a = Math.floor((Math.atan2(x, z) / Math.PI / 2 + 0.5) * na) % na, e = Math.min(ne - 1, Math.floor((Math.asin(y / r) / Math.PI + 0.5) * ne)); if (r > H[e * na + a]) H[e * na + a] = r; }
  for (let k = 0; k < 2; k++) { const N = new Float32Array(na * ne); for (let e = 0; e < ne; e++) for (let a = 0; a < na; a++) { let s = 0, n = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const v = B[Math.min(ne - 1, Math.max(0, e + y)) * na + (a + x + na) % na]; if (v) { s += v; n++; } } N[e * na + a] = Math.max(B[e * na + a], n ? s / n : 0); } B = N; }
  return (x, y, z) => { const r = Math.hypot(x, y, z), a = (Math.atan2(x, z) / Math.PI / 2 + 0.5) * na - 0.5, e = Math.min(ne - 1.001, Math.max(0, (Math.asin(y / r) / Math.PI + 0.5) * ne - 0.5)), a0 = Math.floor(a), e0 = Math.floor(e), fa = a - a0, fe = e - e0, v = (p, q) => B[p * na + (q + na) % na]; return (v(e0, a0) * (1 - fa) + v(e0, a0 + 1) * fa) * (1 - fe) + (v(e0 + 1, a0) * (1 - fa) + v(e0 + 1, a0 + 1) * fa) * fe; };
}
