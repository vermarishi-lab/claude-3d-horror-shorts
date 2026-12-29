// The shop: one paid pack. Paste the checkout links and the support address here as soon as the payment accounts are open.
// india = page that takes rupees (UPI, cards), world = page that takes dollars (give it a price in "dollars" too). While nothing is open, the button on the English page says
// "Tell me when it opens" and leads to a GitHub issue; on the Hindi page it says that buying starts soon.
// upi = the seller's own UPI ID, for selling by hand while the rupee link is empty. A web page cannot see whether such a payment has arrived, so the
// buyer sends the screenshot and a Gmail address as a message, and the seller shares the file with that address on Google Drive. The QR code for it is media/upi-pro.svg.
// self = lets the page open the download by itself after a 12-digit payment number was typed in. It believes every number. Empty = by hand.
// from = nothing is sold before this moment; until then the button names the day. Empty = open now.
// file = SHA-256 of the id of the pack's file. While it is empty nothing can be delivered, so the shop stays closed. The id itself never stands here: the payment service sends the buyer to hi/shukriya.html?f=<id>
window.SHOP = window.SHOP || {
  pro: { india: '', world: '', rupees: '₹299', dollars: '' },
  upi: '41197976@ibl',
  self: '',
  from: '',
  email: '',
  file: 'c0b897527b15f4d8f8ac80e4710b9f761148c43057bf8b36bb9a625b06c17082',
};

const S = window.SHOP, P = S.pro, HI = document.documentElement.lang === 'hi', UPI = P.india ? '' : S.upi || '', READY = Boolean(UPI || P.india || P.world);
const SOON = READY && Date.now() < (Date.parse(S.from) || 0), OPEN = READY && !SOON && Boolean(S.file), all = q => document.querySelectorAll(q), show = (q, yes) => { for (const e of all(q)) e.hidden = !yes; };

if (OPEN) {
  for (const box of all('[data-shop]')) {
    const short = 'short' in box.dataset, out = [], btn = (href, text, quiet) => { const a = document.createElement('a'); a.className = quiet ? 'btn quiet' : 'btn'; a.href = href; a.textContent = text; return a; };
    if (P.india || UPI) out.push(btn(P.india || (HI ? '#upi' : 'hi/#upi'), short ? 'ख़रीदो' : HI ? `${P.rupees} में ख़रीदो` : `Buy in India${UPI ? ' by UPI' : ''}, ${P.rupees}`));
    if (P.world && !short) out.push(btn(P.world, HI ? `भारत से बाहर, ${P.dollars}` : `Buy abroad, ${P.dollars}`, out.length > 0));
    if (out.length) box.replaceChildren(...out);
  }
  document.documentElement.classList.add('open'); show('[data-closed]', false); show('[data-open]', true);
  if (UPI) { show('[data-auto]', false); show('[data-upi]', true); show('[data-hand]', !S.self); show('[data-self]', Boolean(S.self)); }
  const box = document.getElementById('upi');
  if (UPI && box) {
    box.querySelector('code').textContent = UPI; const q = box.querySelector('img'); q.src = '../media/upi-pro.svg'; q.alt = `${P.rupees} भेजने का UPI QR`;
    const bar = document.querySelector('.bar'); if (bar) new IntersectionObserver(([e]) => { bar.hidden = e.isIntersecting; }).observe(box);
    const aim = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (aim) { const go = () => aim.scrollIntoView({ behavior: 'instant' }); go(); addEventListener('load', go); } // the box has just moved everything below it
    box.querySelector('form').addEventListener('submit', ev => {
      ev.preventDefault(); const n = ev.target.utr.value.replace(/\D/g, ''), fine = n.length === 12 && !/^(\d)\1+$/.test(n) && !'01234567890123456789'.includes(n);
      box.querySelector('[role=alert]').textContent = fine ? '' : 'यह नंबर सही नहीं है। पेमेंट की रसीद से 12 अंकों वाला UTR नंबर डालो।'; if (fine) location.href = 'shukriya.html?f=' + atob(S.self).split('').reverse().join('');
    });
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
