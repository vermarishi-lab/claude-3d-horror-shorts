// The shop. Paste the checkout links and the support address here as soon as the payment accounts are open.
// india = page that takes rupees (UPI, cards), world = page that takes dollars. While both links of a plan are empty,
// its button says "Tell me when it opens" and leads to a GitHub issue; on the Hindi page it says that buying starts soon.
// upi = the seller's own UPI ID, for selling by hand while the rupee links are empty: the buyer pays to it and gets the download link
// as the answer to a message. The QR codes for it are media/upi-pro.svg and media/upi-studio.svg.
// from = nothing is sold before this moment; until then the buttons name the day.
// file = SHA-256 of the id of the pack's file. While it is empty nothing can be delivered, so the shop stays closed. The id itself never stands here: the payment service sends the buyer to hi/shukriya.html?f=<id>
window.SHOP = window.SHOP || {
  pro:    { india: '', world: '', rupees: '₹799',   dollars: '$15' },
  studio: { india: '', world: '', rupees: '₹2,499', dollars: '$39' },
  upi: '41197976@ibl',
  from: '2027-01-01T00:00:00+05:30',
  email: '',
  file: '13af4288065ffead12c0e09958a3be0089a725b4ac7ef885f801de92f678fad9',
};

const S = window.SHOP, HI = document.documentElement.lang === 'hi', UPI = S.pro.india ? '' : S.upi || '', READY = Boolean(UPI || S.pro.india || S.pro.world);
const SOON = READY && Date.now() < (Date.parse(S.from) || 0), OPEN = READY && !SOON && Boolean(S.file), all = q => document.querySelectorAll(q);

if (OPEN) {
  for (const box of all('[data-shop]')) {
    const plan = box.dataset.shop, p = S[plan], short = 'short' in box.dataset, out = [];
    const btn = (href, text, quiet) => { const a = document.createElement('a'); a.className = quiet ? 'btn quiet' : 'btn'; a.href = href; a.textContent = text; a.dataset.pick = plan; return a; };
    if (p.india) out.push(btn(p.india, short ? 'ख़रीदो' : HI ? `${p.rupees} में ख़रीदो` : `Buy in India, ${p.rupees}`));
    else if (UPI) out.push(btn(HI ? '#upi' : `hi/?pack=${plan}#upi`, short ? 'ख़रीदो' : HI ? `${p.rupees} में ख़रीदो` : `Buy in India by UPI, ${p.rupees}`));
    if (p.world && !short) out.push(btn(p.world, HI ? `भारत से बाहर, ${p.dollars}` : `Buy abroad, ${p.dollars}`, out.length > 0));
    if (out.length) box.replaceChildren(...out);
  }
  document.documentElement.classList.add('open');
  for (const e of all('[data-closed]')) e.hidden = true;
  for (const e of all('[data-open]')) e.hidden = false;
  if (UPI) { for (const e of all('[data-auto]')) e.hidden = true; for (const e of all('[data-upi]')) e.hidden = false; }
  const box = document.getElementById('upi');
  if (UPI && box) {
    const pick = plan => {
      for (const b of box.querySelectorAll('[data-plan]')) b.setAttribute('aria-pressed', String(b.dataset.plan === plan));
      for (const e of box.querySelectorAll('[data-amount]')) e.textContent = S[plan].rupees;
      for (const e of box.querySelectorAll('[data-word]')) e.textContent = plan.toUpperCase();
      const q = box.querySelector('img'); q.src = `../media/upi-${plan}.svg`; q.alt = `${S[plan].rupees} भेजने का UPI QR`;
    };
    box.querySelector('code').textContent = UPI; pick(new URLSearchParams(location.search).get('pack') === 'studio' ? 'studio' : 'pro');
    document.addEventListener('click', ev => { const b = ev.target.closest('[data-pick],[data-plan]'); if (b) pick(b.dataset.pick || b.dataset.plan); });
    const bar = document.querySelector('.bar'); if (bar) new IntersectionObserver(([e]) => { bar.hidden = e.isIntersecting; }).observe(box);
    if (location.hash === '#upi') { const go = () => box.scrollIntoView({ behavior: 'instant' }); go(); addEventListener('load', go); }
  }
}
if (SOON) {
  const day = new Date(S.from).toLocaleDateString(HI ? 'hi-IN' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });
  for (const e of all('.btn.off')) e.textContent = `${day} से मिलेगा`;
  for (const e of all('[data-soon]')) e.textContent = HI ? `ख़रीदना ${day} से शुरू होगा। उससे पहले कोई पैसा नहीं लिया जाता।` : `The sale starts on ${day}. No payment is taken before that.`;
}
if (S.email) for (const e of all('[data-email]')) {
  const a = document.createElement('a'); a.href = 'mailto:' + S.email; a.textContent = S.email; e.replaceChildren('Mail: ', a, '. ');
}
document.addEventListener('click', async ev => {
  const b = ev.target.closest('button[data-copy]'); if (!b) return;
  const code = b.parentNode.querySelector('code'), text = b.dataset.text || code.textContent; let ok = true;
  try { await navigator.clipboard.writeText(text); } catch { ok = false; if (code) getSelection().selectAllChildren(code); else prompt(HI ? 'लिंक यहाँ से कॉपी करो' : 'Copy the link from here', text); }
  const old = b.dataset.copy; b.textContent = ok ? (HI ? 'हो गया' : 'Copied') : (HI ? 'चुनकर कॉपी करो' : 'Ctrl+C'); setTimeout(() => { b.textContent = old; }, 1600);
});
