import * as THREE from 'three';
import { makePerson, makeGhost, blinkAt } from './cast.js';
import { lerp, smooth, range, clamp, easeOut, easeIn, kf, V } from './anim.js';
export { THREE, blinkAt, lerp, smooth, range, clamp, easeOut, easeIn, kf, V };

// ---------- wardrobe: who wears what. Give a new story its own colours here; one more line = one more person ----------
// model: a face in assets/cast | robe, scarf or veil, border, accent: colours | pattern: check, dhari (stripes), buta (dots), phool (flowers)
// kid: size of a child | seed: folds and freckles | grey: 0..1 hair | mark: 1 = black dot behind the left ear | ghost: true, glow: colour of its eyes
export const COST = {
  boy:     { model: 'beta', robe: 0xb53a1c, scarf: false, border: 0xe0b050, pattern: 'check', accent: 0xf0c060, kid: 0.76, seed: 3 },
  girl:    { model: 'beti', robe: 0xd8962a, scarf: false, border: 0xc8322a, pattern: 'phool', accent: 0xc8322a, kid: 0.60, seed: 21, hem: 0.20, braids: { color: 0xd8203a, len: 0.10, r: 0.017, out: 0.046, y: 0.035, z: -0.105 } },
  girl2:   { model: 'beti', robe: 0x2c6a78, scarf: false, border: 0xf0c848, pattern: 'phool', accent: 0xf6d468, kid: 0.60, seed: 21, hem: 0.20, braids: { color: 0xf0c020, len: 0.10, r: 0.017, out: 0.046, y: 0.035, z: -0.105 } }, // the same girl in other clothes
  mother:  { model: 'amma', robe: 0x7a2f6a, veil: 0x8a3a78, border: 0xe6c070, pattern: 'phool', accent: 0xf0b0a0, seed: 22, bangles: 0xc0c4cc, nath: true },
  grandma: { model: 'dadi', robe: 0x1f5a4a, veil: 0x1d5446, border: 0xe3c67a, pattern: 'phool', accent: 0xe8b84a, grey: 0.85, bangles: 0xc89a3a, nath: true, seed: 9 },
  headman: { model: 'mukhiya', robe: 0xcfc4a8, scarf: 0x8a5a2a, turban: 0xc4641c, border: null, scarfPattern: 'check', seed: 24, grey: 0.35 },
  priest:  { model: 'pujari', robe: 0xd8842a, scarf: 0xc06a1c, border: null, grey: 0.95, seed: 25, scarfPattern: 'dhari', accent: 0x8a2a14 },
  witch:   { model: 'chudail', ghost: true, robe: 0x5a1416, seed: 26, glow: 0xffc030, feetBackward: true },
  ghoul:   { model: 'pishach', ghost: true, robe: 0x24221e, seed: 27, glow: 0xffb020 },
};
export const models = (...n) => [...new Set(n.map(x => { if (!COST[x]) throw new Error(`nobody is called "${x}" in COST (src/kit.js)`); return COST[x].model; }))];
export const person = (n, o = {}) => (COST[n].ghost ? makeGhost : makePerson)({ ...COST[n], ...o });
// give a set its people: S.p.grandma ... they are hidden and at rest at the start of every frame
export function people(S, ...names) {
  S.p = S.p || {}; for (const n of names) { const [key, who = key] = n.split(':'); const p = person(who, key.startsWith('t_') ? { twin: true } : {}); p.key = key; p.head0 = p.head.position.clone(); p.size0 = p.root.scale.clone(); S.p[key] = p; S.scene.add(p.root); }
  const old = S.reset; S.reset = t => { old && old(t); for (const p of Object.values(S.p)) { p.root.visible = false; p.root.scale.copy(p.size0); if (p.shOn === false) shadow(p, true); for (const c of p.root.children) c.visible = true; p.head.position.copy(p.head0); if (p.hair) p.hair.rotation.set(0, 0, 0); p.rest('L'); p.rest('R'); p.stand(); p.hem(0); p.tuck(false); p.arms(true); p.soot('R', p.opts.sooty ? 1 : 0); p.soot('L', 0); p.face(); p.clay(0); if (p.tika) { p.tika.fade(1); p.tika.shine(0); } } }; return S;
}

// a shadow with a will of its own: 't_boy:boy' is a twin that only throws a shadow. shadow(p, false) takes the real one away for this frame
export const shadow = (p, on) => { if (p.shOn === on) return; p.shOn = on; p.root.traverse(o => { if (o.isMesh) { o.userData.cs ??= o.castShadow; o.castShadow = on && o.userData.cs; } }); };

// ---------- small helpers for shots ----------
export const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), arr = v => [v.x, v.y, v.z], P = (x, y, z) => V(x, y, z);
export const at = (o, x, y, z, ry = 0) => { o.root.visible = true; o.root.rotation.set(0, ry, 0, 'XYZ'); o.root.position.set(x, y, z); o.head.rotation.set(0, 0, 0); return o; };
export const sit = (o, x, z, ry = 0, y = 0) => at(o, x, y - (o.opts.kid ? 0.47 * o.root.scale.x : 0.46), z, ry); // sitting = the hem hides below the floor (y = height of the seat)
const mid = (o, k) => { o.root.updateMatrixWorld(true); const [a, b] = o.model.meta[k]; return o.head.localToWorld(V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)); };
export const eye = o => mid(o, 'eyes'), lips = o => mid(o, 'mouth');
export const ear = (o, s = 1) => { o.root.updateMatrixWorld(true); return o.head.localToWorld(V(...o.model.meta.ears[s > 0 ? 0 : 1])); };
export const put = (o, from, to) => o.root.position.add(V(...to).sub(from(o)));  // move a body so that its eyes (or lips) land on a point
export const off = (o, x, y, z) => { o.root.updateMatrixWorld(true); return o.root.localToWorld(V(x, y, z)); };   // a point in the space of a body
export const headAt = (o, target, k = 1, max = 0.9) => { // turn the head toward a world point
  o.head.rotation.set(0, 0, 0); o.root.updateMatrixWorld(true); const q = o.root.worldToLocal(V(...(target.isVector3 ? arr(target) : target))).sub(o.head.position), ry = Math.atan2(q.x, q.z), rx = -Math.atan2(q.y - 0.05, Math.hypot(q.x, q.z)); o.head.rotation.set(clamp(rx, -0.55, 0.55) * k, clamp(ry, -max, max) * k, 0); };
export const jitter = (t, a = 1) => a * (Math.sin(t * 31) * 0.5 + Math.sin(t * 47.3 + 1) * 0.3 + Math.sin(t * 71.7 + 2) * 0.2);  // shivering

// ---------- light presets: spread them into the returned object ----------
export const LT = {
  // inside, night. Never darker than this: a phone in daylight must still show it
  night: { key: 0, moon: 2.6, hemi: 2.0, rim: 3.0, exposure: 1.75, vig: 0.5, bloom: 0.35 },
  diya:  { key: 2.4, moon: 0.7, hemi: 0.75, rim: 1.8, exposure: 1.35, vig: 0.55 },
  dawn:  { key: 0, moon: 1.6, hemi: 1.9, rim: 1.4, exposure: 1.25, vig: 0.5 },
  day:   { key: 0, moon: 3.0, hemi: 2.2, rim: 0.8, exposure: 1.05, vig: 0.42 },
};
// a run of shots: each has its end time `to`; start = end of the one before
export function chain(shots) { let p = 0; for (const q of shots) { q.start = p; q.end = p = Math.max(p + 0.04, q.to); } return shots; }
// time helpers of one part: s(3) start of line 3, e(3) its end, w(3, 1) start of its second word, mouth(t) 0..1 from the real voice, say('grandma', t) mouth of that speaker only
export function clock(timing) {
  const L = timing.lines, by = i => L.find(l => l.i === i) || L[L.length - 1], W = timing.words, env = timing.env || [];
  const mouth = t => { const x = t * 30, i = Math.floor(x); return lerp(env[i] || 0, env[i + 1] || 0, x - i); };
  return { s: i => by(i).s, e: i => by(i).e, w: (i, n) => { const q = W.filter(w => w.i === i); return (q[n < 0 ? q.length + n : Math.min(n, q.length - 1)] || { s: by(i).s }).s; }, we: (i, n) => { const q = W.filter(w => w.i === i); return (q[n < 0 ? q.length + n : Math.min(n, q.length - 1)] || { e: by(i).e }).e; }, mouth,
    say: (who, t) => { const l = L.find(l => t >= l.s - 0.05 && t <= l.e + 0.1); return l && l.who === who ? mouth(t) : 0; }, end: timing.duration, has: i => L.some(l => l.i === i) };
}

// ---------- staging ----------
// in bed under the quilt (H = how high it is pulled up at the chin; a shawl round the neck stays on top of it): only the head is left of the body. roll < 0 = face to the room, > 0 = face to the wall, 0 = on the back
export const sleep = (S, p, { bed = 'bed', x = 0, z = 0, y = 0, roll = 0, tilt = 0, h = 0.17, more = null, key = 1, H = p.opts.scarf === false ? 0.205 : 0 } = {}) => {
  const B = S.props[bed].position, c = [B.x + x, 0.625 + y, B.z - 0.76 + z], k = p.root.scale.x / 0.76; p.root.visible = true; p.head.rotation.set(tilt, 0, 0); p.lie([c[0] + Math.sin(roll) * 0.075 * k, c[1] + Math.cos(roll) * 0.075 * k, c[2]], [0, -1], roll); p.tuck(true); p.arms(false);
  if (key !== null) { const a = sleeper(x, h, H), f = more ? (u, v) => Math.max(a(u, v), more(u, v)) : a; S.quilt(S.props[bed], f, key); } };
const st = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const lump0 = (x0, h = 0.17, w = 0.15, z0 = -0.72, z1 = 0.42) => (x, z) => h * Math.exp(-(((x - x0) / w) ** 2)) * (1 - st(z1 - 0.14, z1 + 0.06, z)) * (0.84 + 0.16 * Math.cos((z - z0) * 8));
export const chest = (x0, h = 0.205, z0 = -0.40, z1 = -0.12) => (x, z) => h * (1 - st(0.075, 0.215, Math.abs(x - x0))) * (1 - st(z0, z1, z)); // the quilt is pulled up to the chin and lies on the shoulders
export const sleeper = (x, h, H) => { const a = lump0(x, h), b = chest(x, H); return (u, v) => Math.max(a(u, v), b(u, v)); };
export const only = (p, ...parts) => { for (const c of p.root.children) c.visible = parts.some(q => p.j[q] === c || p[q] === c); };  // only(p, 'RSh') = just the right arm
export const facing = (from, to) => Math.atan2(to[0] - from[0], to[2] - from[2]);
// walk from a to b (k 0..1) at a natural step; returns nothing, moves root and feet
export const stroll = (p, a, b, k, y = 0, amp = 0.10) => { const x = lerp(a[0], b[0], k), z = lerp(a[1], b[1], k), D = Math.hypot(b[0] - a[0], b[1] - a[1]); at(p, x, y, z, Math.atan2(b[0] - a[0], b[1] - a[1])); p.walk(k * D / (4 * amp * p.root.scale.x) * 6.2832, amp); };
// camera on the mark behind an ear: a = degrees round the head from straight behind the mark, positive = toward the face
export const earCam = (p, d = 0.7, a = 25, up = 0.03, fov = 22, roll = 0) => { const T = p.tika.at(), n = p.tika.out(); n.y = 0; n.normalize().applyAxisAngle(V(0, 1, 0), a / 57.3); return { pos: [T.x + n.x * d, T.y + up, T.z + n.z * d], look: [T.x, T.y - d * 0.035, T.z], fov, roll }; };
