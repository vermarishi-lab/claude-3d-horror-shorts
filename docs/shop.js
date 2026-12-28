// The shop. Paste the checkout links and the support address here as soon as the payment accounts are open.
// india = page that takes rupees (UPI, cards), world = page that takes dollars. While both links of a plan are empty,
// its button says "Tell me when it opens" and leads to a GitHub issue; on the Hindi page it says that buying starts soon.
// file = SHA-256 of the id of the pack's file. The id itself never stands here: the payment service sends the buyer to hi/shukriya.html?f=<id>
window.SHOP = window.SHOP || {
  pro:    { india: '', world: '', rupees: '₹799',   dollars: '$15' },
  studio: { india: '', world: '', rupees: '₹2,499', dollars: '$39' },
  email: '',
  file: '',
};

const HI = document.documentElement.lang === 'hi';
for (const box of document.querySelectorAll('[data-shop]')) {
  const p = window.SHOP[box.dataset.shop], short = 'short' in box.dataset, btn = (href, text, quiet) => { const a = document.createElement('a'); a.className = quiet ? 'btn quiet' : 'btn'; a.href = href; a.textContent = text; return a; }, out = [];
  if (p.india) out.push(btn(p.india, short ? 'ख़रीदो' : HI ? `${p.rupees} में ख़रीदो` : `Buy in India, ${p.rupees}`));
  if (p.world && !short) out.push(btn(p.world, HI ? `भारत से बाहर, ${p.dollars}` : `Buy abroad, ${p.dollars}`, out.length > 0));
  if (out.length) box.replaceChildren(...out);
}
if (window.SHOP.pro.india || window.SHOP.pro.world) {
  document.documentElement.classList.add('open');
  for (const e of document.querySelectorAll('[data-closed]')) e.hidden = true;
  for (const e of document.querySelectorAll('[data-open]')) e.hidden = false;
}
if (window.SHOP.email) for (const e of document.querySelectorAll('[data-email]')) {
  const a = document.createElement('a'); a.href = 'mailto:' + window.SHOP.email; a.textContent = window.SHOP.email; e.replaceChildren('Mail: ', a, '. ');
}
document.addEventListener('click', async ev => {
  const b = ev.target.closest('button[data-copy]'); if (!b) return;
  const code = b.parentNode.querySelector('code'), text = b.dataset.text || code.textContent; let ok = true;
  try { await navigator.clipboard.writeText(text); } catch { ok = false; if (code) getSelection().selectAllChildren(code); else prompt(HI ? 'लिंक यहाँ से कॉपी करो' : 'Copy the link from here', text); }
  const old = b.dataset.copy; b.textContent = ok ? (HI ? 'हो गया' : 'Copied') : (HI ? 'चुनकर कॉपी करो' : 'Ctrl+C'); setTimeout(() => { b.textContent = old; }, 1600);
});
