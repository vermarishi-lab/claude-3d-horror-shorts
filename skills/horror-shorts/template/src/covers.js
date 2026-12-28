import { yard } from './sets.js';
import { WORDS } from './overlay.js';
import { chain, models, people, at, eye, arr } from './kit.js';

// Covers.   node render.mjs p3v poster out.png = the cover of part 3;   p1h = the thumbnail of the film that starts with part 1. Drawn in 4K, needs no voice.
// One big face, one thing that raises a question, three or four words. The answer is never in the picture. Pose the face with eye(b), hang camera and light on that point.
// { set, a: first line (cream), b: second line (bigger, yellow), pill, end: words in the red label, low, max, dy: place and size of the words, pic(S): the pose and the shot }
export const MODELS = models('boy', 'witch');
const cool = (E, dx, dy, dz, c = 0x9cc8ec) => ({ faceColor: c, facePos: [E.x + dx, E.y + dy, E.z + dz], faceAt: arr(E) });

// the boy looks out of the corner of his eye. Behind him the door is not quite shut, and something in the dark has eyes
const door = (S, x) => {
  S.props.door.leaf.rotation.y = 0.62; const b = at(S.p.boy, x, 0, -0.62, 0.10); b.head.rotation.set(0.02, -0.16, -0.06); b.face({ look: [0.95, 0.05], wide: 1, brow: 1, open: 0.26, blink: 0 });
  const w = at(S.p.witch, 0.92, 0, -2.75, -0.12); w.face({ wide: 1, look: [-0.15, -0.1], angry: 0.6 }); const E = eye(b), M = S.mood('night', [0.6, 0, -1]); S.inside.intensity = 0;
  return [E, { ...M, key: 1.3, keyColor: 0xffb070, keyPos: [E.x - 0.45, E.y - 0.25, E.z + 0.62], hemi: 0.9, moon: 1.1, rim: 3.0, rimPos: [2.0, 2.4, -1.6], face: 3.6, ...cool(E, 0.9, 0.35, 0.95), exposure: 1.6, vig: 0.58 }];
};
const C = {
  p1v: { set: () => people(yard(), 'boy', 'witch'), text: { en: ['NEVER MOVE', 'THE SALT'], hi: ['ये नमक', 'मत हटाना'] }, pic: S => { const [E, r] = door(S, 0.44); return { ...r, cam: { pos: [E.x + 0.085, E.y - 0.01, E.z + 1.02], look: [E.x + 0.105, E.y - 0.105, E.z], fov: 34 } }; } },
  p1h: { set: () => people(yard(), 'boy', 'witch'), text: { en: ['NEVER MOVE', 'THE SALT'], hi: ['ये नमक', 'मत हटाना'] }, pic: S => { const [E, r] = door(S, 0.30); return { ...r, exposure: 1.7, cam: { pos: [E.x + 0.02, E.y + 0.01, E.z + 0.86], look: [E.x - 0.135, E.y - 0.010, E.z], fov: 32 }, wide: {} }; } },
};

// ---- the words
const esc = s => s.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
function words(c, { SER, num, wide }) {
  const X = WORDS[SER.lang] || WORDS.en, [a, b] = c.text[SER.lang] || c.text.en, el = document.getElementById('thumb'); el.style.display = 'block'; el.className = wide ? 'w' : 'v';
  el.innerHTML = `<div class="g"></div><div class="blk"><div class="pill">${esc(c.pill || SER.series)}<b>${esc(c.end || (SER.total === 1 ? X.fresh : X.part + ' ' + num))}</b></div><div class="l a"><span>${esc(a)}</span></div><div class="l b"><span>${esc(b)}</span></div></div>`;
  if (c.dark) el.querySelector('.g').style.height = c.dark * 100 + '%'; // the dark behind the words starts lower: it must not lie on a flame
  const W = wide ? 900 : 985, MAX = c.max || (wide ? 270 : 256), blk = el.querySelector('.blk'); // each line is as big as the width allows
  for (const [n, f] of [['.a', wide ? 0.86 : 0.88], ['.b', 1]]) { const l = el.querySelector(n), s = l.firstChild; l.style.fontSize = '100px'; const px = Math.min(MAX * f, 100 * W / (s.getBoundingClientRect().width)); l.style.fontSize = px + 'px'; l.style.height = px * 1.06 + 'px'; s.style.webkitTextStrokeWidth = Math.max(18, px * 0.125) + 'px'; }
  if (!wide) blk.style.top = 1920 * (c.low || 0.862) - blk.offsetHeight + 'px'; else blk.style.top = (1080 - blk.offsetHeight) / 2 + (c.dy || 10) + 'px';
}
export function makeShots({ series, wide, job }) {
  const c = C[job]; if (!c) throw new Error('no cover for ' + job + ' in src/covers.js');
  words(c, { SER: series, num: job.slice(1, -1), wide });
  return { sets: { s: c.set }, shots: chain([{ name: 'cover', set: 's', to: 1, update: ({ S }) => ({ shake: 0, ...c.pic(S) }) }]), duration: 1 };
}
