import { village, room } from './world.js';
import { person, models, COST, eye, ear, lerp, V, arr } from './kit.js';

// Test sheet of the characters: REEL_GALLERY=1 REEL_ONLY=boy,witch node render.mjs p1v shots build/gallery
const only = new URLSearchParams(location.search).get('only'), NAMES = only ? only.split(',') : Object.keys(COST);
export const MODELS = models(...NAMES);
export function makeShots() {
  const sets = {}, shots = [], L = { key: 6, keyPos: [-0.65, 1.0, 0.35], moon: 2.0, hemi: 0.8, rim: 1.8, face: 1.0, faceColor: 0x9cc0e8, facePos: [1.3, 1.3, 0.6], exposure: 1.15 };
  for (const n of NAMES) {
    sets[n] = () => { const S = room(), c = person(n); S.scene.add(c.root); S.p = c; return S; };
    const add = (view, f) => shots.push({ name: `${n}_${view}`, set: n, update: a => { const p = a.S.p; p.root.rotation.set(0, 0, 0); p.root.position.set(0, 0, 0); p.head.rotation.set(0, 0, 0); p.rest('L'); p.rest('R'); p.clay(0); p.stand(); const k = p.root.scale.x, E = eye(p); return { ...L, faceAt: arr(E), ...f(p, E, k, a) }; } });
    add('face', (p, E, k) => { p.face({ brow: 0.25 }); return { cam: { pos: [0.02, E.y + 0.02 * k, E.z + 1.45 * k], look: [0, E.y - 0.03 * k, 0], fov: 22 } }; });
    add('fear', (p, E, k) => { p.root.rotation.y = 0.5; const Q = eye(p); p.face({ wide: 1, open: 0.55, brow: 1, look: [-0.5, 0.1] }); return { cam: { pos: [0.02, Q.y + 0.02 * k, Q.z + 1.45 * k], look: [Q.x * 0.6, Q.y - 0.03 * k, 0], fov: 22 } }; });
    add('ear', (p, E, k) => { p.root.rotation.y = -2.25; const e = ear(p, 1); p.face({ blink: 1 }); if (p.tika) p.tika.shine(1); return { key: 7, keyPos: [e.x - 0.5, e.y + 0.4, e.z + 0.9], faceAt: arr(e), facePos: [e.x + 0.9, e.y + 0.2, e.z + 0.9], cam: { pos: [e.x + 0.05, e.y + 0.02, e.z + 0.85 * k], look: [e.x - 0.01, e.y - 0.01, e.z], fov: 20 } }; });
    add('full', (p, E, k) => { p.face({ smile: 0.5 }); p.touch('R', V(-0.16 * k, 0.98 * k, 0.40 * k), { hint: V(0.2, -0.3, 1) }); return { cam: { pos: [0.1, 0.95 * k, 3.5 * k], look: [0, 0.76 * k, 0], fov: 30 } }; });
  }
  shots.forEach((s, i) => { s.start = i; s.end = i + 1; }); return { shots, sets, duration: shots.length };
}
