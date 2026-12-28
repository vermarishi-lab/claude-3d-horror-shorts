// Four faults the eye misses on small stills.   node tools/check_shots.mjs p1v [p2v p1h ...]   about fifteen seconds a job
//   order   every shot is drawn at three moments, forward and then backward. A picture that differs depends on what was drawn before it (a prop that nobody put back).
//           The video is made in three pieces that start in the middle, so such a shot jumps there.
//   arms    five points of each arm are tested against every robe. A hug or a hand on a shoulder is listed too, so this is a list of shots to look at LARGE, not a list of faults:
//           a cuff or fingers that come out of somebody's cloth need another target or a pole for that arm.
//   bowls   every flat round surface up to 25 cm (oil in a lamp, milk, water) is tested against every point of every hand. A finger that is meant to dip is listed too;
//           any other one has gone through the wall of the bowl: lower the wrist, or open the hand.
//   shells  solid things whose surface is turned inside out: they show their far inner wall, so the end looks like a hole and the light falls on the wrong side.
//           A tube made with grid() needs the angle to run backward: k = u * -6.2832.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), JOBS = process.argv.slice(2);
if (!JOBS.length || JOBS.some(j => !/^p\d+[vh]$/.test(j))) { console.log('How to call it: node tools/check_shots.mjs p1v [p2v p1h ...]'); process.exit(1); }
for (const j of JOBS) if (!fs.existsSync(path.join(ROOT, 'build', j, 'timing.json'))) { console.log(`no plan for ${j} yet: python tools/plan.py ${j}`); process.exit(1); }
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((q, s) => { const p = path.resolve(ROOT, '.' + path.posix.normalize('/' + decodeURIComponent(q.url.split('?')[0]))); if (!p.startsWith(ROOT + path.sep)) { s.writeHead(403); s.end(); return; } fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); s.end(d); }); }).listen(0, '127.0.0.1');
await new Promise(ok => server.once('listening', ok)); let faults = 0;
const launch = ch => chromium.launch({ ...(ch ? { channel: ch } : {}), args: ['--enable-gpu', '--ignore-gpu-blocklist'] }), browser = await launch(process.env.REEL_BROWSER || 'chrome').catch(() => launch('msedge')).catch(() => launch());

const order = () => { // in the page
  const C = document.querySelector('#stage canvas'), w = C.width / 8, h = C.height / 8, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
  const snap = t => { window.renderAt(t); g.drawImage(C, 0, 0, w, h); return g.getImageData(0, 0, w, h).data.slice(); }, T = [], out = [];
  for (const s of window.SHOTS) for (const k of [0.1, 0.5, 0.9]) T.push([s.name, s.start + (s.end - s.start) * k]);
  const A = T.map(x => snap(x[1]));
  for (let i = T.length - 1; i >= 0; i--) { const b = snap(T[i][1]), a = A[i]; let n = 0; for (let j = 0; j < a.length; j += 4) if (Math.max(Math.abs(a[j] - b[j]), Math.abs(a[j + 1] - b[j + 1]), Math.abs(a[j + 2] - b[j + 2])) > 12) n++; if (n > w * h * 0.0006) out.push(`${T[i][0]} at ${T[i][1].toFixed(2)} s (${(n / (w * h) * 100).toFixed(1)} % of the picture)`); }
  return out.reverse();
};
const arms = async () => { // in the page
  const T = await import('three'), V = (x, y, z) => new T.Vector3(x, y, z), ray = new T.Raycaster(), D = [V(1, 0, 0), V(-1, 0, 0), V(0, 0, 1), V(0, 0, -1)], found = {}, robes = new Map();
  const robeOf = p => { if (!robes.has(p)) { const tall = c => { c.geometry.computeBoundingBox(); return c.geometry.boundingBox.max.y - c.geometry.boundingBox.min.y; }; robes.set(p, p.root.children.filter(c => c.isMesh).sort((a, b) => tall(b) - tall(a))[0]); } return robes.get(p); };
  const inside = (q, robe) => { const side = robe.material.side, world = robe.matrixWorld, at = robe.worldToLocal(q.clone()); robe.material.side = T.DoubleSide; robe.matrixWorld = new T.Matrix4(); let n = 0; for (const d of D) { const hits = []; ray.set(at, d); robe.raycast(ray, hits); n += hits.length % 2; } robe.matrixWorld = world; robe.material.side = side; return n >= 3; };
  for (const sh of window.FILM.shots) for (const k of [0.12, 0.5, 0.88]) {
    window.renderAt(sh.start + (sh.end - sh.start) * k); const S = window.FILM.sets[sh.set]; if (!S.p) continue; const L = Object.entries(S.p).filter(([, p]) => p.root.visible); S.scene.updateMatrixWorld(true);
    for (const [a, A] of L) for (const s of ['L', 'R']) {
      const j = A.j; if (!j || !j[s + 'Sh'] || !j[s + 'Sh'].visible) continue; const w = o => o.getWorldPosition(V()), P0 = w(j[s + 'Sh']), P1 = w(j[s + 'El']), P2 = w(j[s + 'Wr']);
      const pts = { 'upper arm': P0.clone().lerp(P1, 0.6), elbow: P1, forearm: P1.clone().lerp(P2, 0.5), wrist: P2, hand: j[s + 'Hand'].localToWorld(V(0, -0.07, 0)) };
      for (const [b, B] of L) { const robe = robeOf(B); if (!robe || !robe.visible) continue; for (const [n, q] of Object.entries(pts)) if (!(a === b && (n === 'upper arm' || n === 'elbow')) && inside(q, robe)) ((found[`${sh.name}: ${a}.${s} in ${a === b ? 'the own robe' : b}`] ||= {})[n] ||= []).push(k); }
    }
  }
  return Object.entries(found).map(([k, v]) => k + ' (' + Object.keys(v).join(', ') + ')');
};

const bowls = async () => { // in the page
  const T = await import('three'), M = new T.Matrix4(), found = {}, on = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  for (const sh of window.FILM.shots) for (const k of [0.06, 0.28, 0.5, 0.72, 0.94]) {
    window.renderAt(sh.start + (sh.end - sh.start) * k); const S = window.FILM.sets[sh.set]; if (!S.p) continue; S.scene.updateMatrixWorld(true); const D = [];
    S.scene.traverse(o => { if (!o.isMesh || o.geometry.type !== 'CircleGeometry') return; const r = o.geometry.parameters.radius, e = o.matrixWorld.elements; if (r > 0.012 && r < 0.25 && e[9] / Math.hypot(e[8], e[9], e[10]) > 0.6 && on(o)) D.push(o); });
    for (const [n, A] of Object.entries(S.p)) if (A.root.visible && A.j) for (const s of ['L', 'R']) {
      const g = A.j[s + 'Hand'], h = g && g.children.find(c => c.isMesh); if (!h || !on(h)) continue; const a = h.geometry.attributes.position.array;
      for (const d of D) {
        const e = M.copy(d.matrixWorld).invert().multiply(h.matrixWorld).elements, R = (0.92 * d.geometry.parameters.radius) ** 2; let top = 0;
        for (let i = 0; i < a.length; i += 3) { const z = e[2] * a[i] + e[6] * a[i + 1] + e[10] * a[i + 2] + e[14]; if (z < 0.0005 || z > 0.035 || z < top) continue; const x = e[0] * a[i] + e[4] * a[i + 1] + e[8] * a[i + 2] + e[12], y = e[1] * a[i] + e[5] * a[i + 1] + e[9] * a[i + 2] + e[13]; if (x * x + y * y < R) top = z; }
        if (top) { const w = `${sh.name}: ${n}.${s}`; found[w] = Math.max(found[w] || 0, top); }
      }
    }
  }
  return Object.entries(found).map(([w, mm]) => `${w} (${(mm * 1000).toFixed(0)} mm above the surface)`);
};

const shells = async () => { // in the page: the volume a surface encloses is negative when it is inside out
  const T = await import('three'), done = new Set(), out = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (const sh of window.FILM.shots) {
    window.renderAt((sh.start + sh.end) / 2); const S = window.FILM.sets[sh.set]; if (!S.scene) continue;
    S.scene.traverseVisible(m => {
      if (!m.isMesh || done.has(m.uuid) || !m.geometry.attributes.position) return; done.add(m.uuid); const mat = [m.material].flat()[0]; if (mat.side !== T.FrontSide || mat.transparent || mat.colorWrite === false) return;
      const q = m.geometry.attributes.position, I = m.geometry.index, at = (v, i) => v.fromBufferAttribute(q, I ? I.getX(i) : i).sub(mid), box = new T.Box3().setFromBufferAttribute(q), mid = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3()); if (Math.max(size.x, size.y, size.z) < 0.16) return; let V = 0, A = 0; // smaller things (teeth) are open strips
      for (let i = 0, n = I ? I.count : q.count; i < n; i += 3) { at(a, i); at(b, i + 1); at(c, i + 2); V += a.dot(b.clone().cross(c)) / 6; A += b.clone().sub(a).cross(c.clone().sub(a)).length() / 2; }
      if (V / A ** 1.5 < -0.004) { let nm = '', x = m; while (x && !nm) { nm = x.name; x = x.parent; } const w = m.getWorldPosition(new T.Vector3()); out.push(`${sh.name}: ${nm || m.geometry.type}, ${size.toArray().map(v => v.toFixed(2)).join(' x ')} m, at ${w.toArray().map(v => v.toFixed(1)).join(', ')}`); }
    });
  }
  return out;
};

const one = async job => {
  const wide = job.endsWith('h'), p = await browser.newPage({ viewport: wide ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 } }); p.on('pageerror', e => { faults++; console.log('[page error]', job, e.message); });
  await p.goto(`http://127.0.0.1:${server.address().port}/index.html?render=1&job=${job}`); await p.waitForFunction(() => window.renderAt && window.ready, null, { timeout: 90000 });
  const a = await p.evaluate(order), b = await p.evaluate(arms), c = await p.evaluate(bowls), d = await p.evaluate(shells); faults += a.length + d.length; await p.close();
  console.log(`== ${job}\norder: ${a.length ? 'DEPENDS ON THE SHOTS BEFORE IT:\n  ' + a.join('\n  ') : 'every picture is the same forward and backward'}\narms:  ${b.length ? 'look at these shots large:\n  ' + b.join('\n  ') : 'no arm goes into a robe'}\nbowls: ${c.length ? 'fingers inside:\n  ' + c.join('\n  ') : 'no finger goes through a bowl'}\nshells: ${d.length ? 'INSIDE OUT:\n  ' + d.join('\n  ') : 'every surface is the right way round'}`);
};
let i = 0; await Promise.all([0, 1, 2].map(async () => { while (i < JOBS.length) await one(JOBS[i++]); }));
await browser.close(); server.close(); process.exit(faults ? 1 : 0);
