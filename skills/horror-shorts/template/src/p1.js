import { yard } from './sets.js';
import { rng } from './tex.js';
import { THREE, chain, clock, models, people, at, sit, eye, arr, mix, headAt, only, blinkAt, lerp, smooth, range, clamp, V, P } from './kit.js';

// The Salt Line.  An example that is finished and yours to change: 14 shots, three people, one place.
// The ladder of the ghost: a voice behind a door (line 4), two feet in the light under it (shot "voice"), eyes in the dark ("opens"), the face for one second ("face").
// Counts: one grandmother, one thing inside. Whenever the real one is in the picture, the door is shut.
// Every end is a moment of the voice: s(3) = start of line 3, e(3) = its end. So the same shots fit the English and the Hindi words.
export const MODELS = models('boy', 'grandma', 'witch');
const X0 = 0.06, X1 = 1.14, Y = 0.121, Z = -1.80; // where the salt lies: on the doorstep, in front of the door

export function makeShots({ timing, wide }) { // wide = the landscape film: some people stand further apart there
  const T = clock(timing), { s, e } = T;
  const sets = { yard: () => {
    const S = people(yard(), 'boy', 'grandma', 'witch'); S.salt = saltLine(S.scene); S.leak = doorLight(S.scene); const old = S.reset;
    S.reset = t => { old(t); S.salt.set({}); S.leak.visible = false; }; return S; // every frame begins with a whole line and no light under the door
  } };
  const B = S => S.p.boy, G = S => S.p.grandma, W = S => S.p.witch;
  const lamp = (S, x, y, z) => { S.props.diya.visible = true; S.props.diya.position.set(x, y, z); return { keyPos: [x + 0.04, y + 0.20, z + 0.10] }; };
  const carry = (S, p, x, y, z) => { S.props.lantern.visible = true; S.props.lantern.position.set(x, y - 0.272, z); p.clasp('R', P(x, y, z), { palm: V(0, 0, -1), pole: V(x + 0.6, y - 0.4, z + 0.5) }); return { keyPos: [x, y - 0.14, z - 0.10] }; }; // the fist closes round the ring of the lantern

  const shots = [
    { name: 'salt', set: 'yard', to: lerp(s(0), e(0), 0.52), update({ k, t, S }) { // hook: white grains fall from an old hand
      const x = lerp(X0 + 0.16, X1 - 0.20, k), y = 0.255, g = at(G(S), x - 0.20, -0.62, -1.30, Math.PI); g.pinch('R', P(x, y, Z + 0.004), { hint: V(0.1, -1, -0.3), pole: V(x + 0.55, 0.75, -1.0) }); S.salt.set({ draw: (x - X0) / (X1 - X0), fall: [x, y - 0.012, t] });
      const L = lamp(S, 1.34, 0.12, -1.60); return { ...S.mood('dusk', [0.6, 0, -1.8]), ...L, key: 1.5, hemi: 0.75, moon: 1.3, exposure: 1.15, cam: { pos: [x + 0.40, 0.32, -1.12], look: [x - 0.05, 0.165, Z], fov: 30 } };
    } },
    { name: 'doorstep', set: 'yard', to: s(1) - 0.06, update({ k, t, S }) { // the whole line, and the old woman who drew it
      const g = at(G(S), 0.50, -0.38, -1.22, Math.PI); headAt(g, [0.95, 0.12, -1.80], 0.75); g.face({ look: [-0.2, -0.5], blink: Math.max(0.3, blinkAt(t, 2)) }); g.hand('R', P(0.95, 0.36, -1.60), { curl: 0.45, hint: V(0, -1, -0.2), pole: V(1.3, 0.3, -1.0) });
      const L = lamp(S, 1.34, 0.12, -1.72); return { ...S.mood('dusk', [0.6, 0, -1.2]), ...L, key: 1.7, hemi: 0.95, cam: { pos: mix([1.66, 0.98, -0.52], [1.62, 0.92, -0.62], smooth(k)), look: [0.70, 0.44, -1.48], fov: 58 }, wide: { fov: 42 } };
    } },
    { name: 'rule', set: 'yard', to: s(2) - 0.10, update({ k, t, S }) { // the rule, straight into the eyes of the viewer
      const g = at(G(S), 0.60, -0.30, -1.10, 0.10); g.lap(); g.head.rotation.set(-0.02, -0.06, 0.04 * smooth(k)); g.face({ open: 0.55 * T.say('grandma', t), wide: 0.55, brow: 0.6, look: [0.02, 0], blink: blinkAt(t + 1.1, 2) }); const E = eye(g);
      const L = lamp(S, 0.28, 0.12, -0.92); return { ...S.mood('dusk', [0.6, 0, -1]), ...L, key: 1.9, hemi: 0.8, moon: 1.6, face: 1.4, faceColor: 0xffc8a0, facePos: [E.x + 0.8, E.y + 0.3, E.z + 1.0], faceAt: arr(E), cam: { pos: [E.x + 0.05, E.y, E.z + lerp(1.02, 0.82, smooth(k))], look: [E.x + 0.01, E.y - 0.065, E.z], fov: 33 } };
    } },
    { name: 'outside', set: 'yard', to: s(3) - 0.10, update({ k, t, S }) { // he guards the wrong side
      const b = sit(B(S), 0.60, -1.08, 0, 0.12), q = Math.sin(k * 5.2); b.lap(); b.head.rotation.set(0, 0.42 * q, 0); b.face({ look: [0.7 * q, 0.02], wide: 0.35, brow: 0.45, blink: blinkAt(t, 1) });
      const L = lamp(S, 0.98, 0.12, -0.98); return { ...S.mood('night', [0.6, 0, -1]), ...L, key: 2.1, hemi: 1.1, moon: 1.6, cam: { pos: mix([0.42, 0.98, 1.55], [0.48, 0.90, 0.98], smooth(k)), look: [0.60, 0.72, -1.3], fov: 38 }, wide: { fov: 32 } };
    } },
    { name: 'crying', set: 'yard', to: lerp(s(3), e(3), 0.55), update({ k, S }) { // one closed door, one light behind it
      at(B(S), 0.10, 0, -0.50, Math.PI - 0.30); headAt(B(S), [0.6, 1.0, -2.0], 0.8); S.leak.show(0.60, 1);
      return { ...S.mood('night', [0.6, 0, -1]), hemi: 1.5, moon: 2.6, exposure: 1.75, cam: { pos: mix([0.75, 1.36, 2.05], [0.72, 1.28, 1.62], smooth(k)), look: [0.30, 0.84, -2.0], fov: 40 }, wide: { fov: 32 } };
    } },
    { name: 'listen', set: 'yard', to: s(4) - 0.10, update({ k, t, S }) { // his ear at the wood
      const b = at(B(S), 0.34, 0.12, -1.64, Math.PI / 2 - 0.12); b.head.rotation.set(0.04, 0.10, -0.12); b.face({ look: [0.75, 0.1], wide: 0.55, brow: 0.8, blink: blinkAt(t + 0.6, 1), open: 0.10 }); const E = eye(b);
      return { ...S.mood('night', [0.6, 0, -1]), face: 2.6, faceColor: 0xa8d0ff, facePos: [E.x + 0.9, E.y + 0.5, E.z + 1.2], faceAt: arr(E), cam: { pos: [E.x + 0.06, E.y + 0.03, E.z + lerp(1.05, 0.88, smooth(k))], look: [E.x - 0.015, E.y - 0.05, E.z], fov: 32 } };
    } },
    { name: 'voice', set: 'yard', to: s(5) - 0.12, update({ k, t, S }) { // two feet stand in the light under the door. Close to the salt, but not on it
      S.leak.show(0.72 - 0.10 * smooth(range(k, 0.30, 0.55)) + 0.004 * Math.sin(t * 5), 1);
      return { ...S.mood('night', [0.6, 0, -1.8]), hemi: 0.95, moon: 1.1, exposure: 1.5, cam: { pos: mix([0.86, 0.66, -1.12], [0.74, 0.56, -1.22], smooth(k)), look: [0.62, 0.17, -1.95], fov: 38 }, wide: { fov: 30 } };
    } },
    { name: 'hand', set: 'yard', to: s(6) - 0.06, update({ k, S }) { // the rule breaks, out of love
      const q = smooth(range(k, 0.14, 0.86)), x = lerp(0.40, 0.86, q), b = at(B(S), x + 0.02, -0.52, -1.30, Math.PI); only(b, 'RSh'); b.hand('R', P(x + 0.02, 0.205, Z + 0.13), { curl: 0.10, hint: V(0.30, -1, 0.1), pole: V(x + 0.7, 0.75, -1.1) }); S.salt.set({ from: 0.40, to: 0.88, hand: x }); S.leak.show(0.62, 0.8);
      return { ...S.mood('night', [0.6, 0, -1.8]), hemi: 1.0, moon: 1.5, exposure: 1.5, cam: { pos: mix([0.16, 0.44, -1.95], [0.22, 0.40, -1.95], k), look: [0.66, 0.15, -1.74], fov: 44 } };
    } },
    { name: 'silence', set: 'yard', to: s(7) - 0.12, update({ k, t, S }) { // no sound. Far behind him a light comes nearer
      broken(S); const b = sit(B(S), 0.60, -1.20, Math.PI, 0.12), E = eye(b), x = wide ? -1.05 : -0.34, g = at(G(S), x, 0, lerp(5.6, 2.2, smooth(range(k, 0.05, 1))), Math.PI); g.walk(t * 5.2, 0.09); const z = g.root.position.z, L = carry(S, g, x + 0.28, 0.98, z - 0.24); b.face({ look: [0.05, 0], wide: 0.55 + 0.3 * k, brow: 0.7, open: 0.08, blink: blinkAt(t + 0.4, 1) });
      return { ...S.mood('night', [0.6, 0, -1]), ...L, key: 2.4, hemi: 1.0, face: 2.2, faceColor: 0xa8d0ff, facePos: [E.x - 0.8, E.y + 0.5, E.z - 0.7], faceAt: arr(E), cam: { pos: [E.x + 0.04, E.y + 0.05, -1.90], look: [E.x - 0.07, E.y - 0.015, E.z], fov: 46 }, wide: { fov: 40 } };
    } },
    { name: 'behind', set: 'yard', to: s(8) - 0.08, update({ k, t, S }) { // she asks, he does not dare to turn round
      broken(S); const b = sit(B(S), 0.44, -1.16, Math.PI, 0.12), g = at(G(S), 0.92, 0, -0.52, Math.PI + 0.12); headAt(g, eye(b), 0.55); const L = carry(S, g, 1.20, 0.98, -0.78), F = eye(b), E = eye(g); g.face({ open: 0.55 * T.say('grandma', t), wide: 0.35, brow: 0.7, look: [0.2, -0.3], blink: blinkAt(t, 2) }); b.face({ look: [-0.85, 0.1], wide: 1, brow: 1, open: 0.12 });
      return { ...S.mood('night', [0.6, 0, -1]), ...L, key: 2.3, hemi: 0.9, face: 2.0, faceColor: 0xa8d0ff, facePos: [F.x - 0.8, F.y + 0.6, F.z - 0.8], faceAt: arr(F), exposure: 1.25, cam: { pos: mix([0.52, 0.94, -1.94], [0.54, 0.95, -1.92], k), look: [0.665, lerp(F.y, E.y, 0.40), -0.8], fov: 60 }, wide: { fov: 44 } };
    } },
    { name: 'turn', set: 'yard', to: s(9) - 0.10, update({ k, t, S }) { // one grandmother. The door is still shut
      broken(S); const b = sit(B(S), 0.44, -1.16, Math.PI, 0.12), g = at(G(S), 0.92, 0, -0.52, Math.PI + 0.12), q = smooth(range(k, 0.05, 0.40)); const L = carry(S, g, 1.20, 0.98, -0.78); headAt(b, eye(g), q); headAt(g, [0.6, 0.9, -2.0], smooth(range(k, 0.45, 0.8))); b.face({ look: [-0.3, 0.3], wide: 0.9, brow: 1, open: 0.2 * q }); g.face({ wide: 0.3 + 0.6 * smooth(range(k, 0.5, 0.8)), brow: 0.9 });
      return { ...S.mood('night', [0.6, 0, -1]), ...L, key: 2.6, hemi: 1.15, cam: { pos: mix([2.78, 1.20, -1.94], [2.62, 1.17, -1.92], smooth(k)), look: [0.775, 0.90, -0.88], fov: 47 }, wide: { fov: 33 } };
    } },
    { name: 'opens', set: 'yard', to: e(9) + 0.75, update({ k, t, S }) { // the door does it by itself
      broken(S); const q = smooth(range(k, 0.16, 0.80)), w = at(W(S), 0.80, 0, -3.00, -0.05); w.face({ wide: 0.6, look: [0, 0] }); const D = eye(w); S.props.door.leaf.rotation.y = 1.28 * q; const b = sit(B(S), 0.44, -1.16, Math.PI, 0.12), x = wide ? 1.34 : 0.98, g = at(G(S), x, 0, -0.50, Math.PI + 0.12), L = carry(S, g, x + 0.26, 0.98, -0.72); headAt(b, [0.6, 1.2, -3], 0.8); headAt(g, [0.6, 1.3, -3], 0.9);
      const M = S.mood('night', [0.6, 0, -1]); S.inside.intensity = 0; return { ...M, ...L, key: 2.6, keyFar: 3.2, hemi: 1.5, moon: 2.4, exposure: 1.8, face: 0.55, faceColor: 0xa8d0ff, facePos: [D.x + 0.1, D.y + 0.4, -1.4], faceAt: arr(D), cam: { pos: mix([0.30, 1.40, 1.30], [0.48, 1.34, 0.55], smooth(k)), look: [0.64, 1.10, -2.4], fov: 36 }, wide: { fov: 31 } };
    } },
    { name: 'face', set: 'yard', to: T.has(10) ? s(10) - 0.12 : T.end, update({ k, S }) { // one second, not more
      broken(S); S.props.door.leaf.rotation.y = 1.28; const w = at(W(S), 0.60, 0.04, lerp(-2.62, -2.36, smooth(range(k, 0, 0.3))), 0); w.face({ scream: smooth(range(k, 0.02, 0.18)), open: 0.7, angry: 0.7, wide: 1 }); w.head.rotation.set(-0.06, 0.05 * Math.sin(k * 40), 0.14); const E = eye(w), M = S.mood('night', [0.6, 0, -2]); S.inside.intensity = 0;
      return { ...M, key: 2.0, keyColor: 0xff8a50, keyPos: [E.x + 0.25, E.y - 0.45, E.z + 0.55], hemi: 0.9, rim: 2.4, face: 2.6, faceColor: 0xa8d0ff, facePos: [E.x - 0.7, E.y + 0.5, E.z + 0.9], faceAt: arr(E), red: 0.30 * Math.exp(-k * 5), shake: 7 * (1 - k), exposure: 1.5, cam: { pos: [E.x + 0.02, E.y - 0.02, E.z + 0.86], look: [E.x, E.y - 0.07, E.z], fov: 33 } };
    } },
    { name: 'cta', set: 'yard', to: T.end, update({ k, S }) { // what is left: a gap in a white line
      broken(S); const M = S.mood('night', [0.6, 0, -1.8]); S.inside.intensity = 0; S.props.door.leaf.rotation.y = 1.28;
      return { ...M, hemi: 2.4, moon: 4.2, exposure: 1.9, cam: { pos: mix([0.12, 0.74, -0.92], [0.34, 0.68, -1.00], k), look: [0.62, 0.30, -1.90], fov: 40 }, fade: smooth(range(k, 0.965, 1)) };
    } },
  ];
  const broken = S => S.salt.set({ from: 0.40, to: 0.88, hand: 9 }); // as his hand left it
  return { shots: chain(shots.filter(q => q.name !== 'cta' || T.has(10))), sets, duration: T.end };
}

// A line of salt on the doorstep.  .set({ draw: 0..1 how much of it is strewn, from, to, hand: the piece that is brushed away up to the hand, fall: [x, y, t] grains on their way down })
function saltLine(scene) {
  const r = rng(5), N = 2800, F = 80, g = new THREE.Group(); g.position.set(0, Y, Z); scene.add(g);
  const mat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.8 }), I = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.0027, 0), mat, N + F); I.receiveShadow = true; I.frustumCulled = false; g.add(I);
  const grain = [...Array(N)].map(() => { const x = lerp(X0, X1, r()); return { x, z: (r() + r() + r() - 1.5) * 0.034 + 0.006 * Math.sin(x * 34), h: r(), s: 0.55 + r() * 0.9, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), out: 0.4 + r() * 1.6 }; });
  const NX = 240, NZ = 12, geo = new THREE.PlaneGeometry(X1 - X0, 0.075, NX, NZ); geo.rotateX(-Math.PI / 2); geo.translate((X0 + X1) / 2, 0, 0); const A = geo.attributes.position, base = A.array.slice(), bump = [...Array(NX + 1)].map(() => 0.72 + 0.5 * r()), heap = new THREE.Mesh(geo, mat); heap.receiveShadow = true; g.add(heap);
  const M = new THREE.Matrix4(), p = V(0, 0, 0), sc = V(1, 1, 1), none = V(0, 0, 0); let last = '';
  g.set = ({ draw = 1, from = 0, to = 0, hand = -9, fall = null }) => {
    const key = [draw, from, to, hand, fall && fall.join()].join(); if (key === last) return; last = key; const end = lerp(X0, X1, draw), gone = x => x < from || x > to ? 0 : smooth((hand - x) / 0.05) * smooth((x - from) / 0.02) * smooth((to - x) / 0.02);
    for (let i = 0; i < A.count; i++) { const x = base[i * 3], z = base[i * 3 + 2], c = 0.006 * Math.sin(x * 34), h = 0.0095 * bump[i % (NX + 1)] * Math.exp(-(((z - c) / 0.013) ** 2)) * (1 - gone(x)) * smooth((end - x) / 0.03); A.array[i * 3 + 1] = h > 0.0007 ? h : -0.003; } A.needsUpdate = true; geo.computeVertexNormals();
    grain.forEach((q, i) => { const w = gone(q.x), on = q.x < end; p.set(q.x + 0.10 * w * q.out, 0.0014 + (1 - w) * 0.0075 * q.h * Math.exp(-(((q.z - 0.006 * Math.sin(q.x * 34)) / 0.014) ** 2)), q.z + w * (q.h - 0.35) * 0.16 * q.out); I.setMatrixAt(i, M.compose(p, q.q, on ? sc.setScalar(q.s) : none)); });
    for (let i = 0; i < F; i++) { if (!fall) { I.setMatrixAt(N + i, M.compose(p.set(0, -1, 0), grain[i].q, none)); continue; } const u = (fall[2] * 2.6 + i * 0.6180) % 1, d = grain[i]; p.set(fall[0] + (d.h - 0.5) * 0.030 * (0.4 + u), (fall[1] - Y) * (1 - u * u), (d.out - 1.2) * 0.012 * (0.4 + u)); I.setMatrixAt(N + i, M.compose(p, d.q, sc.setScalar(d.s))); }
    I.instanceMatrix.needsUpdate = true;
  };
  g.set({}); return g;
}

// Light that comes out under the door, and the two feet of whoever stands behind it.  .show(x of the feet, strength)
function doorLight(scene) {
  const U = { f: { value: 0.6 }, k: { value: 1 } }, m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.30), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2,
    vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 q; uniform float f, k; float foot(float c){ return smoothstep(.062 + .05 * q.y, .030, abs(q.x - c)); }
    void main(){ float d = 1. - q.y, a = exp(-3.6 * (1. - d)) * smoothstep(0., .03, q.x) * smoothstep(1., .97, q.x) * (1. - .96 * max(foot(f - .075), foot(f + .075))); gl_FragColor = vec4(vec3(1.5, .70, .24) * a * k, 1.); }` }));
  m.rotation.x = -Math.PI / 2; m.position.set(0.60, Y + 0.002, -1.995 + 0.15); m.scale.y = -1; m.material.side = THREE.DoubleSide; scene.add(m); m.visible = false;
  m.show = (x, k) => { m.visible = true; U.f.value = (x - 0.125) / 0.95; U.k.value = k; }; return m;
}
