import { clamp, smooth, easeOut, range, lerp } from './anim.js';

// Everything that lies on top of the 3D picture: captions, part label, channel lower third, title cards, end card. All of it is a function of time.
// "lang" in series.json picks the words. Another language: one more line here (and its font in index.html).
export const WORDS = {
  en: { part: 'Part', chapter: 'Chapter', film: 'A horror story', one: 'More stories on the channel', last: 'The whole series is on the channel', soon: 'The story goes on soon', next: n => `Next: part ${n}`, cta: 'Like · Follow · Subscribe', fresh: 'New story' },
  hi: { part: 'भाग', chapter: 'अध्याय', film: 'एक डरावनी कहानी', one: 'और कहानियाँ चैनल पर', last: 'पूरी सीरीज़ चैनल पर', soon: 'आगे की कहानी जल्द', next: n => `अगला: भाग ${n}`, cta: 'लाइक · फ़ॉलो · सब्सक्राइब', fresh: 'नई कहानी' },
};
const YT = '<svg viewBox="0 0 48 34"><rect width="48" height="34" rx="9" fill="#FF0033"/><path d="M19 9.5v15l13-7.5z" fill="#fff"/></svg>';
const IG = '<svg viewBox="0 0 48 48"><defs><linearGradient id="ig" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FFC24A"/><stop offset=".45" stop-color="#F0317A"/><stop offset="1" stop-color="#7A38D8"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#ig)"/><rect x="11" y="11" width="26" height="26" rx="8" fill="none" stroke="#fff" stroke-width="3.6"/><circle cx="24" cy="24" r="6.4" fill="none" stroke="#fff" stroke-width="3.6"/><circle cx="32" cy="16" r="2.2" fill="#fff"/></svg>';
const LIKE = '<svg viewBox="0 0 24 24"><path d="M2 21h4V9H2v12zM22 10c0-1.1-.9-2-2-2h-6.3l1-4.6v-.3c0-.4-.2-.8-.4-1.1L13.200 1 6.600 7.600C6.200 8 6 8.500 6 9v10c0 1.100.9 2 2 2h9c.8 0 1.500-.5 1.800-1.200l3-7.100c.1-.2.2-.5.2-.7v-2z" fill="#fff"/></svg>';
export const LOW_LEN = 5.4;
export const lowAt = (timing, wide) => { // when the channel bar comes in: after the hook, never over a scare
  const n = timing.lines.length; if (!n) return null; if (wide && (timing.film || {}).place % 2) return null; // a film: every second chapter
  const want = wide ? 14 : 9.5, l = timing.lines.find(l => l.s > want); return l ? l.s : want;
};

export function overlay({ $, SER, timing, part, wide, off }) {
  const X = WORDS[SER.lang] || WORDS.en, P = SER.parts[part], num = P ? P.part : 0, last = num >= (SER.total || Object.keys(SER.parts).filter(k => /^p\d+$/.test(k)).length), name = SER.channel || '', esc = s => String(s).replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m])), bare = s => s.replace(/[,।.?!…—"“”']/g, '');
  const src = l => { const [p, i] = l.id.split('.'); return SER.parts[p].lines[+i]; }, chunks = [], MAXW = wide ? 7 : 4, MAXC = wide ? 26 : 13;
  for (const ln of timing.lines) {
    const q = src(ln), ws = timing.words.filter(w => w.i === ln.i); let cur = [];
    const flush = () => { if (cur.length) chunks.push({ s: cur[0].s, e: cur[cur.length - 1].e, ws: cur, who: q.who, hot: q.hot || [], warm: q.warm || [] }); cur = []; };
    ws.forEach((w, k) => { cur.push(w); const n = cur.map(x => x.w).join(' ').length, left = ws.length - k - 1; if (/[।.?!…—]$/.test(w.w) || (!wide && /,$/.test(w.w)) || (n >= MAXC && left !== 1) || cur.length >= MAXW) flush(); }); flush();
  }
  chunks.forEach((c, i) => { const n = chunks[i + 1]; c.e = Math.max(c.e + 0.14, Math.min(c.s + 0.7, n ? n.s : 1e9)); if (n) c.e = Math.min(c.e, n.s); });
  const caption = (t, r) => {
    const el = $('cap'), c = r.nocap ? null : chunks.find(c => t >= c.s - 0.04 && t < c.e); if (!c) { el.innerHTML = ''; return; }
    el.style.color = (SER.speakers[c.who] || {}).color || '#FFF3DC'; const k = Math.min(1, (t - c.s + 0.04) / 0.10); el.style.opacity = k; el.style.transform = `scaleX(${wide ? .92 : .88}) scale(${0.94 + 0.06 * k})`; el.style.top = r.capTop ? r.capTop + '%' : '';
    el.innerHTML = c.ws.map(w => { const b = bare(w.w); return `<span class="${c.hot.includes(b) ? 'hot' : c.warm.includes(b) ? 'warm' : ''}">${esc(w.w)}</span>`; }).join(' ');
  };

  $('tag').innerHTML = off || wide ? '' : esc(SER.series) + (SER.total === 1 ? '' : ` <b>${X.part} ${num}</b>`); $('mark').textContent = off ? '' : SER.yt;
  // ---- lower third
  $('low').innerHTML = off ? '' : `<div class="bar"><div class="in"><div class="row yt"><i>${YT}</i><span>${SER.yt}</span><b>Subscribe</b></div><div class="row ig"><i>${IG}</i><span>${SER.insta}</span><b>Follow</b></div></div></div><div class="logo"><img src="assets/brand/logo.jpg"></div>`;
  const L0 = off ? null : lowAt(timing, wide), q = s => $('low').querySelector(s);
  const low = t => {
    const el = $('low'), a = L0 === null ? -1 : t - L0; if (a < 0 || a > LOW_LEN) { el.style.display = 'none'; return; } el.style.display = 'block';
    const pop = easeOut(range(a, 0, 0.35)) * (1 + 0.10 * Math.sin(range(a, 0.12, 0.45) * Math.PI)), out = smooth(range(a, LOW_LEN - 0.40, LOW_LEN)), open = easeOut(range(a, 0.28, 0.75)) * (1 - smooth(range(a, LOW_LEN - 0.85, LOW_LEN - 0.42))), flip = smooth(range(a, 2.55, 2.95));
    q('.logo').style.transform = `scale(${pop * (1 - out)}) rotate(${(1 - pop) * -60}deg)`; q('.bar').style.transform = `scaleX(${Math.max(0.001, open)})`; q('.bar').style.opacity = open > 0.01 ? 1 : 0; q('.in').style.opacity = range(open, 0.75, 1);
    for (const [n, y] of [['.yt', -flip], ['.ig', 1 - flip]]) { const e = q(n); e.style.transform = `translateY(${y * 100}%)`; e.style.opacity = 1 - Math.min(1, Math.abs(y) * 1.3); }
    const pulse = c => 1 + 0.08 * Math.max(0, Math.sin((a - c) * 7)) * (a > c && a < c + 0.9 ? 1 : 0); q('.yt b').style.transform = `scale(${pulse(1.2)})`; q('.ig b').style.transform = `scale(${pulse(3.3)})`;
  };
  // ---- cards of the long film
  const card = t => { const c = (timing.cards || []).find(c => t >= c.s && t < c.e), el = $('card'); if (!c) { el.style.display = 'none'; return; } el.style.display = 'flex'; const k = Math.min(range(t, c.s, c.s + 0.35), 1 - range(t, c.e - 0.45, c.e)), g = (t - c.s) / (c.e - c.s); el.style.opacity = 1;
    el.innerHTML = c.kind === 'title' ? `<div class="t" style="opacity:${k};transform:scale(${1 + 0.05 * g})"><h1><em style="opacity:${range(t, c.s + 0.5, c.s + 0.8)}"></em>${esc(SER.series)}</h1><p>${esc((timing.film || {}).title || X.film)}</p></div>` : `<div class="t" style="opacity:${k};transform:scale(${1 + 0.04 * g})"><p>${X.chapter} ${num}</p><h2>${esc(P.title)}</h2></div>`; };
  // ---- end card: over the last picture while the narrator asks to follow
  const cta = timing.lines.find(l => src(l).cta), E0 = cta ? (src(cta).card ? timing.words.filter(w => w.i === cta.i)[src(cta).card].s - 0.10 : cta.s) : 1e9, tail = timing.lines.length ? timing.lines.at(-1).e : 0;
  $('end').innerHTML = off || !cta ? '' : `<div class="box"><div class="who"><img src="assets/brand/logo.jpg"><div><strong>${esc(name)}</strong><small>${SER.total === 1 ? X.one : last ? X.last : wide ? X.soon : X.next(num + 1)}</small></div></div><div class="r"><i>${YT}</i><span>${SER.yt}</span><b class="s">Subscribe</b></div><div class="r"><i>${IG}</i><span>${SER.insta}</span><b class="f">Follow</b></div><div class="r l"><i>${LIKE}</i><span>${X.cta}</span></div></div>`;
  const end = t => { const el = $('end'); if (off || t < E0) { el.style.display = 'none'; return; } el.style.display = 'block'; const a = t - E0, box = el.querySelector('.box'); el.style.opacity = smooth(range(a, 0, 0.6)); box.style.transform = `translateY(${(1 - easeOut(range(a, 0.05, 0.65))) * 70}px)`;
    [...el.querySelectorAll('.r')].forEach((e, i) => { const k = easeOut(range(a, 0.35 + i * 0.22, 0.75 + i * 0.22)); e.style.opacity = k; e.style.transform = `translateX(${(1 - k) * -60}px)`; const b = e.querySelector('b'); if (b) b.style.transform = `scale(${1 + 0.07 * Math.max(0, Math.sin((a - i * 0.4) * 5.2)) ** 4})`; });
    if (wide) { const w = smooth(range(t, tail + 0.4, tail + 1.4)); el.classList.toggle('last', w > 0); el.style.setProperty('--w', w); } };

  return (t, r) => { if (off) { $('cap').innerHTML = ''; for (const n of ['low', 'card', 'end']) $(n).style.display = 'none'; return; }
    const inCard = (timing.cards || []).some(c => t >= c.s && t < c.e); caption(t, inCard ? { nocap: true } : r); $('tag').style.opacity = t < 3.6 ? Math.min(1, t / 0.15 + 0.3, (3.6 - t) / 0.4) : 0; $('mark').style.opacity = inCard || t >= E0 ? 0 : 0.5; low(t); card(t); end(t); };
}
