// The shop. Paste the checkout links and the support address here as soon as the payment accounts are open.
// india = page that takes rupees (UPI, cards), world = page that takes dollars. While both links of a plan are empty,
// its button says "Tell me when it opens" and leads to a GitHub issue.
window.SHOP = window.SHOP || {
  pro:    { india: '', world: '', rupees: '₹799',   dollars: '$15' },
  studio: { india: '', world: '', rupees: '₹2,499', dollars: '$39' },
  email: '',
};

for (const box of document.querySelectorAll('[data-shop]')) {
  const p = window.SHOP[box.dataset.shop], btn = (href, text, quiet) => { const a = document.createElement('a'); a.className = quiet ? 'btn quiet' : 'btn'; a.href = href; a.textContent = text; return a; }, out = [];
  if (p.india) out.push(btn(p.india, `Buy in India, ${p.rupees}`));
  if (p.world) out.push(btn(p.world, `Buy abroad, ${p.dollars}`, out.length > 0));
  if (out.length) box.replaceChildren(...out);
}
if (window.SHOP.pro.india || window.SHOP.pro.world) for (const e of document.querySelectorAll('[data-closed]')) e.hidden = true;
if (window.SHOP.email) for (const e of document.querySelectorAll('[data-email]')) {
  const a = document.createElement('a'); a.href = 'mailto:' + window.SHOP.email; a.textContent = window.SHOP.email; e.replaceChildren('Mail: ', a, '. ');
}
document.addEventListener('click', async ev => {
  const b = ev.target.closest('button[data-copy]'); if (!b) return;
  const code = b.parentNode.querySelector('code'); let ok = true;
  try { await navigator.clipboard.writeText(code.textContent); } catch { getSelection().selectAllChildren(code); ok = false; }
  const old = b.dataset.copy; b.textContent = ok ? 'Copied' : 'Ctrl+C'; setTimeout(() => { b.textContent = old; }, 1600);
});
