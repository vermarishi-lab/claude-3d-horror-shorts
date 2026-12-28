import * as THREE from 'three';
import { rng, plaster, wood, ground, glowTex, mandanaTex, cloth } from './tex.js';
import { grid } from './cast.js';
import { V } from './anim.js';

// Two ready sets, both at night: room() (mud-house interior) and village() (lane outside). Each returns
// { scene, lights:{ key, moon, face, hemi, flame }, props, tick(t) }. Light rule: ONE warm source against cold moonlight.
export const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.92, ...o });
export const add = (p, g, m, pos = [0, 0, 0], rot = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(...pos); o.rotation.set(...rot); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
let GLOW = null; export const glow = (col, s, op = 0.8) => { GLOW = GLOW || glowTex('255,255,255', true); const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.scale.setScalar(s); return m; };

function sky(top = 0x050912, mid = 0x12283c, low = 0x2a4a58) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(mid) }, c: { value: new THREE.Color(low) } },
    vertexShader: 'varying vec3 d; void main(){ d=(modelMatrix*vec4(position,1.)).xyz-cameraPosition; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 a,b,c; float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);} void main(){ vec3 n=normalize(d); float y=n.y; vec3 k=mix(mix(c,b,smoothstep(0.,.25,y)),a,smoothstep(.15,.8,y)); vec3 q=floor(n*420.); k+=vec3(.75,.85,1.)*step(.9990,h(q))*smoothstep(.12,.4,y)*.7; gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(70, 40, 24), m); s.renderOrder = -10; s.frustumCulled = false; return s;
}
export function flame(scale = 1) { // a teardrop flame + glow; call .tick(t), set .power 0..1
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(1, 20, 16), P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = y > 0 ? (1 - y) ** 0.75 : 1; P.setXYZ(i, P.getX(i) * 0.011 * k, y * (y > 0 ? 0.040 : 0.012), P.getZ(i) * 0.011 * k); }
  geo.computeVertexNormals();
  // white only in the heart, yellow body, orange rim and tip, a breath of blue at the wick
  const core = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, vertexShader: `varying vec3 n, v; varying float h; void main(){ h = (position.y + .012) / .052; vec4 m = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -m.xyz; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying vec3 n, v; varying float h; void main(){ float f = abs(dot(normalize(n), normalize(v))); vec3 edge = vec3(1.2,.24,.012), c = mix(edge, vec3(1.7,.58,.05), smoothstep(.05, .5, f)); c = mix(c, vec3(2.6,1.4,.30), smoothstep(.4, .95, f) * smoothstep(.06, .28, h) * (1. - smoothstep(.5, .92, h))); c = mix(c, edge, .5 * smoothstep(.7, 1., h)); c = mix(vec3(.20,.28,.9), c, smoothstep(.02, .2, h)); gl_FragColor = vec4(c, smoothstep(0., .25, f) * mix(.55, 1., smoothstep(0., .22, h))); }` })), gl = glow(0xff9a40, 0.50, 0.55); gl.position.y = 0.015; g.add(core, gl); g.scale.setScalar(scale); g.power = 1;
  g.tick = t => { const f = 1 + 0.10 * Math.sin(t * 13) + 0.07 * Math.sin(t * 23.7); const w = g.power < 1 ? 0.25 + 0.75 * Math.sqrt(Math.max(0, g.power)) : 1; core.scale.set(w, f * g.power, w); core.position.y = g.power < 1 ? -0.012 * (1 - g.power) : 0; core.rotation.z = 0.10 * Math.sin(t * 5.1); core.visible = gl.visible = g.power > 0.02; gl.material.opacity = 0.55 * g.power * f; }; return g;
}
export function diya() {
  const g = new THREE.Group(), clay = std({ color: 0x9a4a26 }), pts = [[0, 0], [0.030, 0], [0.046, 0.012], [0.055, 0.030], [0.050, 0.030], [0.040, 0.018], [0, 0.012]].map(p => new THREE.Vector2(...p));
  add(g, new THREE.LatheGeometry(pts, 40), clay); add(g, new THREE.CircleGeometry(0.044, 30), std({ color: 0x5a3410, roughness: 0.1 }), [0, 0.022, 0], [-Math.PI / 2, 0, 0]); add(g, new THREE.CylinderGeometry(0.003, 0.003, 0.03, 6), std({ color: 0x2a1a10 }), [0.036, 0.036, 0], [0, 0, -0.5]);
  const f = flame(1); f.position.set(0.042, 0.062, 0); g.add(f); g.flame = f; return g;
}
export function lantern() {
  const g = new THREE.Group(), iron = std({ color: 0x2a2522, metalness: 0.7, roughness: 0.5 }); add(g, new THREE.CylinderGeometry(0.055, 0.065, 0.035, 24), iron, [0, 0.018, 0]); add(g, new THREE.CylinderGeometry(0.028, 0.055, 0.04, 24), iron, [0, 0.20, 0]);
  add(g, new THREE.CylinderGeometry(0.045, 0.045, 0.14, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xffc070, transparent: true, opacity: 0.22, roughness: 0.05, side: THREE.DoubleSide }), [0, 0.108, 0]).castShadow = false;
  for (let i = 0; i < 4; i++) add(g, new THREE.CylinderGeometry(0.003, 0.003, 0.16, 6), iron, [Math.cos(i * 1.571) * 0.052, 0.11, Math.sin(i * 1.571) * 0.052]); add(g, new THREE.TorusGeometry(0.06, 0.004, 8, 30, Math.PI), iron, [0, 0.215, 0]);
  const f = flame(1.25); f.position.y = 0.085; g.add(f); g.flame = f; return g;
}
export function door(w = 0.95, h = 1.95) { // hinged on its left edge: g.leaf.rotation.y opens it
  const g = new THREE.Group(), wm = std({ map: wood(0x6a4022, { seed: 5, planks: 5 }) }), fm = std({ map: wood(0x3a2414, { seed: 9, planks: 1 }) }), iron = std({ color: 0x1c1a19, metalness: 0.8, roughness: 0.45 });
  add(g, box(0.10, h + 0.1, 0.16), fm, [-w / 2 - 0.05, h / 2, 0]); add(g, box(0.10, h + 0.1, 0.16), fm, [w / 2 + 0.05, h / 2, 0]); add(g, box(w + 0.32, 0.13, 0.2), fm, [0, h + 0.06, 0]);
  const leaf = new THREE.Group(); leaf.position.x = -w / 2; g.add(leaf); add(leaf, box(w, h, 0.05), wm, [w / 2, h / 2, 0]);
  for (const y of [0.35, 1.0, 1.62]) { add(leaf, box(w * 0.94, 0.07, 0.02), iron, [w / 2, y, 0.034]); for (let i = 0; i < 6; i++) add(leaf, new THREE.SphereGeometry(0.013, 10, 8), iron, [0.08 + i * w * 0.165, y, 0.046]); }
  add(leaf, new THREE.TorusGeometry(0.05, 0.008, 10, 28), iron, [w - 0.13, 1.10, 0.055]); g.leaf = leaf; return g;
}
export function charpai() {
  const g = new THREE.Group(), wm = std({ map: wood(0x5c3a20, { seed: 3, planks: 1 }) }), rope = std({ map: cloth(0xb89a68, { seed: 8, repeat: [6, 10] }) });
  for (const x of [-0.42, 0.42]) { add(g, new THREE.CylinderGeometry(0.03, 0.03, 1.8, 12), wm, [x, 0.40, 0], [Math.PI / 2, 0, 0]); for (const z of [-0.88, 0.88]) add(g, new THREE.CylinderGeometry(0.038, 0.030, 0.52, 12), wm, [x, 0.26, z]); }
  for (const z of [-0.88, 0.88]) add(g, new THREE.CylinderGeometry(0.03, 0.03, 0.84, 12), wm, [0, 0.40, z], [0, 0, Math.PI / 2]); add(g, box(0.80, 0.03, 1.74), rope, [0, 0.41, 0]); return g;
}
export function pot(col = 0x8a4526, s = 1) { const pts = [[0, 0], [0.07, 0], [0.13, 0.06], [0.145, 0.13], [0.10, 0.20], [0.06, 0.225], [0.075, 0.25], [0.066, 0.25], [0.05, 0.225]].map(p => new THREE.Vector2(p[0] * s, p[1] * s)); const o = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), std({ color: col, side: THREE.DoubleSide })); o.castShadow = o.receiveShadow = true; return o; }
export function bareTree(seed = 1, H = 4.2) {
  const r = rng(seed), g = new THREE.Group(), m = std({ map: wood(0x2a2320, { seed, planks: 2, repeat: [2, 3] }) });
  const limb = (p, d, L, R, n) => { const pts = [p.clone()]; let q = p.clone(), e = d.clone(); for (let i = 0; i < 4; i++) { e.add(V((r() - 0.5) * 0.55, 0.10 + (r() - 0.5) * 0.3, (r() - 0.5) * 0.55)).normalize(); q = q.clone().addScaledVector(e, L / 4); pts.push(q); }
    const curve = new THREE.CatmullRomCurve3(pts), S = 12; add(g, grid(9, S, (u, v) => { const c = curve.getPoint(v), t = curve.getTangent(v), a = V(t.y, -t.x, 0.01).normalize(), b = t.clone().cross(a), k = u * -6.2832, w = R * (1 - 0.62 * v); return [c.x + (a.x * Math.cos(k) + b.x * Math.sin(k)) * w, c.y + (a.y * Math.cos(k) + b.y * Math.sin(k)) * w, c.z + (a.z * Math.cos(k) + b.z * Math.sin(k)) * w]; }, true), m);
    if (n > 0) for (let i = 0; i < 3; i++) { const k = 0.45 + r() * 0.55; limb(curve.getPoint(k), V((r() - 0.5) * 2, 0.35 + r() * 0.5, (r() - 0.5) * 2).normalize(), L * (0.55 + r() * 0.2), R * 0.42, n - 1); } };
  limb(V(0, 0, 0), V(0, 1, 0), H * 0.55, H * 0.045, 3); return g;
}
export function motes(n, size, col, sz = 0.012, rise = 0.04) { // drifting dust / embers
  const r = rng(21), b = [], a = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) b.push([(r() - 0.5) * size[0], r() * size[1], (r() - 0.5) * size[2], r() * 6.28, 0.3 + r()]); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); GLOW = GLOW || glowTex('255,255,255', true);
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size: sz, map: GLOW, color: col, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })); p.frustumCulled = false;
  p.tick = t => { b.forEach(([x, y, z, f, s], i) => { a[i * 3] = x + Math.sin(t * 0.3 * s + f) * 0.15; a[i * 3 + 1] = (((y + t * rise * s) % size[1]) + size[1]) % size[1]; a[i * 3 + 2] = z + Math.cos(t * 0.26 * s + f) * 0.15; }); g.attributes.position.needsUpdate = true; }; return p;
}
export function lights(scene, { moonPos, moon = 1.3, key = 9, keyPos = [0, 1, 0], hemi = 0.35 }) {
  const L = {}; L.hemi = new THREE.HemisphereLight(0x5f8fb4, 0x2a1a12, hemi); L.moon = new THREE.DirectionalLight(0x8fc0ff, moon); L.moon.position.set(...moonPos); L.moon.castShadow = true; L.moon.shadow.mapSize.set(2048, 2048); L.moon.shadow.normalBias = 0.02; L.moon.shadow.bias = -0.0005; const q = L.moon.shadow.camera; q.left = q.bottom = -5; q.right = q.top = 5; q.far = 30;
  L.key = new THREE.PointLight(0xffa860, key, 9, 1.7); L.key.position.set(...keyPos); L.key.castShadow = true; L.key.shadow.mapSize.set(1024, 1024); L.key.shadow.bias = -0.003; L.key.shadow.normalBias = 0.03; L.key.shadow.radius = 5;
  L.face = new THREE.SpotLight(0xffb070, 0, 6, 0.5, 0.9, 1.4); // soft helper aimed at a face: keep it dim (0..6)
  L.rim = new THREE.DirectionalLight(0x7fb8ff, 0.5); L.rim.position.set(-1.5, 2.4, -3); // cold edge from behind: separates people from the dark
  scene.add(L.rim, L.rim.target, L.hemi, L.moon, L.moon.target, L.key, L.face, L.face.target); return L;
}

export function room() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x04070b); scene.fog = new THREE.FogExp2(0x0a1a22, 0.075); const props = {};
  const wallM = std({ map: plaster(0x3f6a6c, { seed: 3, band: 0x6e3322, repeat: [1.3, 1] }) }), beam = std({ map: wood(0x3c2616, { seed: 12, planks: 1 }) });
  add(scene, new THREE.PlaneGeometry(7, 7), std({ map: ground(0x5a4030, 11, [3, 3]) }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  add(scene, new THREE.PlaneGeometry(5, 2.7), wallM, [0, 1.35, -2.2]); add(scene, new THREE.PlaneGeometry(5, 2.7), wallM, [-2.4, 1.35, 0], [0, Math.PI / 2, 0]); add(scene, new THREE.PlaneGeometry(5, 2.7), wallM, [2.4, 1.35, 0], [0, -Math.PI / 2, 0]);
  add(scene, new THREE.PlaneGeometry(5.2, 5.2), std({ map: wood(0x2a1a10, { seed: 2, planks: 8, repeat: [2, 1] }) }), [0, 2.65, 0], [Math.PI / 2, 0, 0]); for (let i = -2; i <= 2; i++) add(scene, box(0.14, 0.18, 5), beam, [i * 1.0, 2.55, 0]);
  const mt = new THREE.MeshStandardMaterial({ map: mandanaTex(), transparent: true, roughness: 0.95, depthWrite: false }); const md = add(scene, new THREE.PlaneGeometry(1.7, 1.7), mt, [0, 0.004, 0.1], [-Math.PI / 2, 0, 0]); md.castShadow = false;
  props.door = door(); props.door.position.set(0.95, 0, -2.13); scene.add(props.door);
  // barred window with moonlight
  const win = new THREE.Group(); win.position.set(-0.95, 1.45, -2.17); scene.add(win); add(win, new THREE.PlaneGeometry(0.72, 0.82), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.10, 0.30, 0.50) })).castShadow = false; for (let i = -2; i <= 2; i++) add(win, new THREE.CylinderGeometry(0.012, 0.012, 0.86, 8), beam, [i * 0.13, 0, 0.03]); for (const y of [-0.45, 0.45]) add(win, box(0.92, 0.09, 0.12), beam, [0, y, 0.02]); for (const x of [-0.41, 0.41]) add(win, box(0.09, 0.95, 0.12), beam, [x, 0, 0.02]); const wg = glow(0x4a90d0, 2.0, 0.35); wg.position.z = 0.1; win.add(wg);
  add(scene, box(1.3, 0.05, 0.24), beam, [-0.95, 0.86, -2.06]); for (let i = 0; i < 4; i++) { const p = pot([0x8a4526, 0x6b3a22, 0x9a5a30, 0x54301e][i], 0.55 + 0.12 * (i % 2)); p.position.set(-1.42 + i * 0.31, 0.885, -2.05); scene.add(p); }
  const big = pot(0x7c3e22, 1.7); big.position.set(-1.85, 0, -1.6); scene.add(big); const b2 = pot(0x5e3420, 1.3); b2.position.set(-1.45, 0, -1.85); scene.add(b2);
  props.bed = charpai(); props.bed.position.set(1.65, 0, -0.55); scene.add(props.bed); props.diya = diya(); props.diya.position.set(0, 0, 0.45); scene.add(props.diya); props.lantern = lantern(); props.lantern.visible = false; scene.add(props.lantern);
  const L = lights(scene, { moonPos: [-2.4, 3.2, 2.6], moon: 0.55, key: 5, keyPos: [0.04, 0.16, 0.45], hemi: 0.45 }); const d = motes(140, [4, 2.4, 4], 0xffc890, 0.010); scene.add(d);
  const tick = t => { props.diya.flame.tick(t); props.lantern.flame.tick(t); L.key.userData.f = 1 + 0.08 * Math.sin(t * 13) + 0.05 * Math.sin(t * 23.7); d.tick(t); };
  return { scene, lights: L, props, tick };
}

export function village() {
  const scene = new THREE.Scene(), props = {}; scene.fog = new THREE.FogExp2(0x16303e, 0.055); const s = sky(); scene.add(s); scene.userData.sky = s;
  add(scene, new THREE.CircleGeometry(60, 48), std({ map: ground(0x54443a, 11, [26, 26]) }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(3.6, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 1.20, 1.0), fog: false })); moon.position.set(6, 15, -44); const mg = glow(0x9fc8e8, 24, 0.5); mg.position.copy(moon.position); scene.add(moon, mg); props.moon = moon;
  const r = rng(8), winM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 0.95, 0.32) });
  const house = (x, z, ry, w, h, lit) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); const col = [0x7a5a44, 0x4f6a68, 0x84503a, 0x6c5c50][Math.floor(r() * 4)]; add(g, box(w, h, 2.6), std({ map: plaster(col, { seed: 20 + x * 3 + z | 0, band: 0x4a2a1e }) }), [0, h / 2, 0]); add(g, box(w + 0.3, 0.16, 2.9), std({ map: wood(0x3a2616, { seed: 4, planks: 6 }) }), [0, h + 0.05, 0]); for (let i = 0; i < 5; i++) add(g, new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), std({ color: 0x33221a }), [-w / 2 + 0.3 + i * (w - 0.6) / 4, h - 0.12, 1.4], [Math.PI / 2, 0, 0]); const d = door(0.85, 1.75); d.position.set(-w * 0.22, 0, 1.33); g.add(d); if (lit) { const p = add(g, new THREE.PlaneGeometry(0.5, 0.55), winM, [w * 0.25, 1.4, 1.311]); p.castShadow = false; for (let i = -1; i <= 1; i++) add(g, box(0.02, 0.56, 0.03), std({ color: 0x1c120c }), [w * 0.25 + i * 0.14, 1.4, 1.33]); const q = glow(0xff9a48, 1.15, 0.35); q.position.set(w * 0.25, 1.4, 1.95); g.add(q); } };
  house(-3.6, -3.4, 0.75, 3.2, 2.6, true); house(3.7, -3.8, -0.7, 3.4, 2.9, false); house(-4.6, 0.6, 1.45, 3, 2.5, false); house(4.8, 0.2, -1.5, 3.2, 2.7, true); house(-1.8, -9.5, 0.2, 3.6, 3.0, true); house(3.0, -11, -0.2, 3.4, 2.7, false); house(-7.5, -8, 0.6, 3.6, 3.2, false); house(8, -8.5, -0.6, 3.6, 3.0, true);
  for (const [x, z, k, h] of [[-2.1, -5.6, 3, 5.2], [2.3, -7.4, 8, 6.2], [-6.2, -4.5, 12, 6], [6.6, -5, 15, 6.5], [0.6, -15, 19, 7.5], [-4.5, -14, 23, 7]]) { const t = bareTree(k, h); t.position.set(x, 0, z); scene.add(t); }
  // well
  const w = new THREE.Group(); w.position.set(1.35, 0, -2.2); scene.add(w); const st = std({ map: plaster(0x6d6a66, { seed: 31, cracks: 20, repeat: [4, 1] }) }); add(w, new THREE.CylinderGeometry(0.62, 0.68, 0.72, 40, 1, true), st, [0, 0.36, 0]); add(w, new THREE.TorusGeometry(0.62, 0.075, 14, 44), st, [0, 0.72, 0], [Math.PI / 2, 0, 0]); add(w, new THREE.CircleGeometry(0.6, 36), new THREE.MeshBasicMaterial({ color: 0x010203 }), [0, 0.60, 0], [-Math.PI / 2, 0, 0]); for (const x of [-0.62, 0.62]) add(w, new THREE.CylinderGeometry(0.045, 0.055, 1.9, 10), std({ map: wood(0x3a2616, { planks: 1 }) }), [x, 0.95, 0]); add(w, new THREE.CylinderGeometry(0.05, 0.05, 1.45, 12), std({ map: wood(0x4a3020, { planks: 1 }) }), [0, 1.78, 0], [0, 0, Math.PI / 2]); props.well = w;
  // ground mist
  const fogs = []; for (let i = 0; i < 16; i++) { const f = glow(0x6fa0b8, 4 + r() * 3, 0.075); f.material.blending = THREE.NormalBlending; f.position.set((r() - 0.5) * 14, 0.3 + r() * 0.5, -1.5 - r() * 10); f.userData.x = f.position.x; scene.add(f); fogs.push(f); }
  props.lantern = lantern(); props.lantern.position.set(-0.75, 0, -0.5); scene.add(props.lantern);
  const L = lights(scene, { moonPos: [3, 6, -7], moon: 2.1, key: 7, keyPos: [-0.75, 0.16, -0.45], hemi: 0.75 }); const d = motes(120, [8, 3, 8], 0xbfe0ff, 0.012); scene.add(d);
  const tick = t => { props.lantern.flame.tick(t); L.key.userData.f = 1 + 0.07 * Math.sin(t * 12) + 0.05 * Math.sin(t * 21); d.tick(t); fogs.forEach((f, i) => { f.position.x = f.userData.x + Math.sin(t * 0.12 + i) * 0.8; }); };
  return { scene, lights: L, props, tick };
}
