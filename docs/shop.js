// Small things for all pages. Prices, plans and the UPI ID stand in the pages themselves, so they work without this file too.

// hi/index.html: choosing a plan changes the amount, the QR code and the words of the box. A link such as hi/?plan=seekho#upi chooses one from outside.
const box = document.getElementById('upi');
if (box) {
  const pick = plan => {
    const r = [...box.querySelectorAll('input[name=plan]')].find(x => x.value === plan); if (!r) return; r.checked = true;
    box.querySelector('[data-amount]').textContent = r.dataset.rupees; for (const e of box.querySelectorAll('[data-only]')) e.hidden = e.dataset.only !== plan;
    const q = box.querySelector('img'); q.src = `../media/upi-${plan}.svg`; q.alt = `${r.dataset.rupees} भेजने का UPI QR`;
  };
  box.addEventListener('change', e => { if (e.target.name === 'plan') pick(e.target.value); });
  document.addEventListener('click', e => { const a = e.target.closest('a[data-plan]'); if (a) pick(a.dataset.plan); });
  pick(new URLSearchParams(location.search).get('plan') || box.querySelector('input:checked').value);
  const bar = document.querySelector('.bar'); if (bar) new IntersectionObserver(([e]) => { bar.hidden = e.isIntersecting; }).observe(document.getElementById('plans'));
}
if (location.hash === '#pro-lagao') location.replace('shukriya.html'); // the steps for buyers stood here until 29 December 2026

document.addEventListener('click', async ev => {
  const b = ev.target.closest('button[data-copy]'); if (!b) return; const HI = document.documentElement.lang === 'hi';
  const code = b.parentNode.querySelector('code'), text = b.dataset.text || code.textContent; let ok = true;
  try { await navigator.clipboard.writeText(text); } catch { ok = false; if (code) getSelection().selectAllChildren(code); else prompt(HI ? 'लिंक यहाँ से कॉपी करो' : 'Copy the link from here', text); }
  const old = b.dataset.copy; b.textContent = ok ? (HI ? 'हो गया' : 'Copied') : (HI ? 'चुनकर कॉपी करो' : 'Ctrl+C'); setTimeout(() => { b.textContent = old; }, 1600);
});
